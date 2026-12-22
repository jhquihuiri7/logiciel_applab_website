import { after } from "next/server";
import { borrarInscripcion, conCandado, guardarInscripcion, leerInscripcion, ligarCorreo, marcarArchivo, reservarInscripcion, type Inscripcion } from "@/lib/inscripcion/almacen";
import { revisarComprobante } from "@/lib/inscripcion/comprobante";
import { cuentaBancaria } from "@/lib/inscripcion/config";
import { fallo, inscripcionVigente, portero, respuestaDe, sincronizar } from "@/lib/inscripcion/flujo";
import { agregarFila, subirComprobante } from "@/lib/inscripcion/google";
import { validarDatos } from "@/lib/inscripcion/publico";
import { registrar } from "@/lib/inscripcion/red";
import { codigoDeIntento, esHumano, esIntento, huella, ipDe } from "@/lib/inscripcion/seguridad";

export const maxDuration = 60;

export async function POST(req: Request) {
  let id: string | null = null;
  try {
    const rechazo = await portero(req, 4_400_000);
    if (rechazo) return rechazo;
    if (!cuentaBancaria()) return fallo("La transferencia no está disponible por ahora.", 503);

    const form = await req.formData().catch(() => null);
    if (!form) return fallo("No pudimos leer el formulario.", 400);
    const intento = form.get("intento");
    if (!esIntento(intento) || form.get("sitio_web")) return fallo("Solicitud no válida.", 400);
    const { datos, errores } = validarDatos(Object.fromEntries(form));
    if (Object.keys(errores).length) return fallo("Revisa los datos marcados.", 422, { errores });

    id = codigoDeIntento(intento);
    const codigo = id;
    const previa = await leerInscripcion(codigo);
    if (previa) return respuestaDe(previa);

    const correo = huella("correo", datos.correo);
    const respuesta = await conCandado(`correo:${correo}`, 60, async () => {
      if (await inscripcionVigenteBloquea(correo, codigo))
        return fallo("Ya existe una inscripción con este correo. Si necesitas otra, escríbenos por WhatsApp.", 409);
      const nueva: Inscripcion = { id: codigo, metodo: "transferencia", estado: "creando", correo, creada: Date.now() };
      if (!(await reservarInscripcion(nueva))) {
        const otra = await leerInscripcion(codigo);
        return otra ? respuestaDe(otra) : fallo("Estamos procesando tu envío.", 409, { procesando: true });
      }
      try {
        if (!(await esHumano(form.get("turnstile"), ipDe(req)))) {
          await borrarInscripcion(codigo);
          return fallo("No pudimos comprobar que eres una persona. Inténtalo otra vez.", 403, { verificar: true });
        }
        const archivo = await revisarComprobante(form.get("comprobante"));
        if (!archivo) {
          await borrarInscripcion(codigo);
          const texto = "Adjunta una foto JPG o PNG, o un PDF sencillo, de hasta 4 MB.";
          return fallo(texto, 422, { errores: { comprobante: texto }, verificar: true });
        }
        const repetido = await marcarArchivo(huella("archivo", archivo.original.toString("base64")), codigo);
        const enlace = await subirComprobante(codigo, archivo);
        await agregarFila(codigo, datos, "Transferencia", "sin_verificar", enlace, repetido ? `Comprobante igual al de ${repetido}` : "");
        const lista: Inscripcion = { ...nueva, estado: "sin_verificar" };
        await guardarInscripcion(lista);
        await ligarCorreo(correo, codigo);
        return respuestaDe(lista);
      } catch (e) {
        await borrarInscripcion(codigo).catch(() => undefined);
        throw e;
      }
    });
    after(() => sincronizar().catch(() => undefined));
    return respuesta ?? fallo("Estamos procesando tu envío.", 409, { procesando: true });
  } catch (e) {
    registrar("transferencia", id, e);
    return fallo("No pudimos guardar tu inscripción. No cierres esta ventana e inténtalo de nuevo.", 503, { verificar: true });
  }
}

/** Un pago con tarjeta a medias no impide pasarse a transferencia. */
async function inscripcionVigenteBloquea(correo: string, id: string) {
  const previa = await inscripcionVigente(correo, id);
  return previa !== null && previa.estado !== "pago_en_proceso";
}
