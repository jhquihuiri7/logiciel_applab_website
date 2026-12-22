import { after } from "next/server";
import { anotarPendiente, borrarInscripcion, conCandado, guardarInscripcion, leerInscripcion, ligarCorreo, reservarInscripcion, type Inscripcion } from "@/lib/inscripcion/almacen";
import { hayPayphone } from "@/lib/inscripcion/config";
import { cancelarPago, fallo, inscripcionVigente, portero, respuestaDe, sincronizar } from "@/lib/inscripcion/flujo";
import { agregarFila } from "@/lib/inscripcion/google";
import { prepararPago } from "@/lib/inscripcion/payphone";
import { validarDatos } from "@/lib/inscripcion/publico";
import { registrar } from "@/lib/inscripcion/red";
import { codigoDeIntento, esHumano, esIntento, huella, ipDe } from "@/lib/inscripcion/seguridad";

export const maxDuration = 60;

export async function POST(req: Request) {
  let id: string | null = null;
  try {
    const rechazo = await portero(req, 10_000);
    if (rechazo) return rechazo;
    if (!hayPayphone()) return fallo("El pago con tarjeta no está disponible por ahora.", 503);

    const cuerpo = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!cuerpo || typeof cuerpo !== "object" || !esIntento(cuerpo.intento) || cuerpo.sitio_web) return fallo("Solicitud no válida.", 400);
    const { datos, errores } = validarDatos(cuerpo);
    if (Object.keys(errores).length) return fallo("Revisa los datos marcados.", 422, { errores });

    id = codigoDeIntento(cuerpo.intento);
    const codigo = id;
    const previa = await leerInscripcion(codigo);
    if (previa) return respuestaDe(previa);

    const correo = huella("correo", datos.correo);
    const respuesta = await conCandado(`correo:${correo}`, 60, async () => {
      const vigente = await inscripcionVigente(correo, codigo);
      if (vigente?.estado === "pago_en_proceso")
        return fallo("Hay un pago con este correo en curso. Termínalo en la otra ventana o espera 15 minutos.", 409);
      if (vigente) return fallo("Ya existe una inscripción con este correo. Si necesitas otra, escríbenos por WhatsApp.", 409);

      const nueva: Inscripcion = { id: codigo, metodo: "tarjeta", estado: "creando", correo, creada: Date.now() };
      if (!(await reservarInscripcion(nueva))) {
        const otra = await leerInscripcion(codigo);
        return otra ? respuestaDe(otra) : fallo("Estamos procesando tu envío.", 409, { procesando: true });
      }
      let conFila = false;
      try {
        if (!(await esHumano(cuerpo.turnstile, ipDe(req)))) {
          await borrarInscripcion(codigo);
          return fallo("No pudimos comprobar que eres una persona. Inténtalo otra vez.", 403, { verificar: true });
        }
        // Primero queda registrada; si Google falla, no se cobra.
        await agregarFila(codigo, datos, "Tarjeta", "pago_en_proceso");
        conFila = true;
        await anotarPendiente(codigo);
        const pagoUrl = await prepararPago(codigo);
        const lista: Inscripcion = { ...nueva, estado: "pago_en_proceso", pagoUrl };
        await guardarInscripcion(lista);
        await ligarCorreo(correo, codigo);
        return respuestaDe(lista);
      } catch (e) {
        if (conFila) {
          await guardarInscripcion({ ...nueva, estado: "pago_en_proceso" }).catch(() => undefined);
          await cancelarPago(codigo, "No se pudo abrir Payphone").catch(() => undefined);
        } else await borrarInscripcion(codigo).catch(() => undefined);
        registrar("tarjeta", codigo, e);
        return fallo("No pudimos abrir el pago. No se hizo ningún cobro; inténtalo de nuevo.", 503, { verificar: true, nuevoIntento: conFila });
      }
    });
    after(() => sincronizar().catch(() => undefined));
    return respuesta ?? fallo("Estamos procesando tu envío.", 409, { procesando: true });
  } catch (e) {
    registrar("tarjeta", id, e);
    return fallo("No pudimos abrir el pago. No se hizo ningún cobro; inténtalo de nuevo.", 503, { verificar: true });
  }
}
