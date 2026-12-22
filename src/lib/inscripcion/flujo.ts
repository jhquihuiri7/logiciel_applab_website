import "server-only";
import {
  conCandado, dentroDelLimite, guardarInscripcion, leerInscripcion, leerPorCorreo, ligarCorreo,
  listarPendientes, quitarPendiente, type Inscripcion,
} from "./almacen";
import { MONTO } from "./config";
import { actualizar, cambiarAMano } from "./base";
import { confirmarPago } from "./payphone";
import { inscripcionesAbiertas, type EstadoPublico } from "./publico";
import { registrar } from "./red";
import { huella, ipDe, llave, origenValido } from "./seguridad";

export const json = (cuerpo: unknown, status = 200) =>
  Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

export const fallo = (mensaje: string, status: number, extra: object = {}) => json({ ok: false, mensaje, ...extra }, status);

/** Controles comunes de todo envío. Devuelve una respuesta si hay que rechazarlo. */
export async function portero(req: Request, maxBytes: number) {
  if (!origenValido(req)) return fallo("Solicitud no permitida.", 403);
  const largo = Number(req.headers.get("content-length") ?? NaN);
  if (!(largo > 0 && largo <= maxBytes)) return fallo("El envío es demasiado grande.", 413);
  if (!inscripcionesAbiertas()) return fallo("Las inscripciones ya cerraron.", 410, { cerradas: true });
  if (!(await dentroDelLimite(`envio:${huella("ip", ipDe(req))}`, 30, 600)))
    return fallo("Hiciste muchos intentos. Espera unos minutos y vuelve a probar.", 429);
  return null;
}

export const VENTANA_PAGO = 15 * 60_000;

/** ¿Este correo ya tiene una inscripción que impida cobrar otra vez? */
export async function inscripcionVigente(correo: string, idActual: string) {
  const id = await leerPorCorreo(correo);
  if (!id || id === idActual) return null;
  const previa = await leerInscripcion(id);
  if (!previa) return null;
  if (previa.estado === "verificado" || previa.estado === "sin_verificar" || previa.estado === "por_revisar") return previa;
  if (previa.estado === "pago_en_proceso" && Date.now() - previa.creada < VENTANA_PAGO) return previa;
  return null;
}

/** Respuesta única para una inscripción ya creada: repetir el envío devuelve siempre lo mismo. */
export function respuestaDe(i: Inscripcion) {
  if (i.estado === "creando") return fallo("Estamos procesando tu envío.", 409, { procesando: true });
  if (i.estado === "pago_en_proceso" && i.pagoUrl && Date.now() - i.creada < 9 * 60_000) return json({ ok: true, id: i.id, pago: i.pagoUrl });
  if (i.estado === "cancelado" || i.estado === "pago_en_proceso")
    return fallo("Ese intento de pago terminó. Vuelve a intentarlo.", 409, { nuevoIntento: true });
  return json({ ok: true, id: i.id, estado: i.estado, resultado: `/curso-ia/inscripcion?ref=${i.id}&t=${llave(i.id)}` });
}

/** Lleva a la base lo que ya se decidió. Si falla, queda pendiente y se reintenta después. */
async function reflejar(i: Inscripcion) {
  if (i.estado === "creando") return;
  try {
    await actualizar(i.id, i.estado, i);
    await quitarPendiente(i.id);
  } catch (e) {
    registrar("base_pendiente", i.id, e);
  }
}

/**
 * Único lugar donde un pago con tarjeta pasa a verificado. Lo usan el regreso
 * de Payphone, su aviso externo y la página de resultado. Repetirlo no hace daño.
 */
export async function resolverPago(id: string, transaccion?: number): Promise<EstadoPublico | null> {
  const actual = await leerInscripcion(id);
  if (!actual || actual.metodo !== "tarjeta" || actual.estado === "creando") return null;
  if (actual.manual || actual.estado === "verificado" || actual.estado === "por_revisar") return actual.estado;
  const tx = transaccion ?? actual.transaccion;
  if (!tx) return actual.estado;

  const final = await conCandado(`pago:${id}`, 45, async () => {
    const i = await leerInscripcion(id);
    if (!i || i.estado === "creando") return null;
    if (i.manual || i.estado === "verificado" || i.estado === "por_revisar") return i;
    const c = await confirmarPago(tx, id);
    if (c === "no_existe") return i;
    if (c === "sin_respuesta") {
      registrar("payphone_sin_respuesta", id);
      // Sin respuesta: se recuerda la transacción para volver a preguntar.
      if (!i.transaccion) await guardarInscripcion({ ...i, transaccion: tx });
      return i;
    }
    let nueva: Inscripcion;
    if (c.statusCode === 3) {
      const coincide = c.amount === MONTO.total && (c.currency ?? "").toUpperCase() === MONTO.moneda;
      const otra = await inscripcionVigente(i.correo, id);
      const repetida = otra && otra.estado !== "pago_en_proceso" ? otra.id : null;
      nueva = {
        ...i,
        estado: coincide ? "verificado" : "por_revisar",
        transaccion: tx,
        autorizacion: String(c.authorizationCode ?? "").slice(0, 40),
        nota: !coincide ? "El monto o la moneda no coincide con Payphone" : repetida ? `Posible pago doble con ${repetida}` : undefined,
      };
      await guardarInscripcion(nueva);
      await ligarCorreo(i.correo, id);
    } else if (c.statusCode === 2) {
      nueva = { ...i, estado: "cancelado", transaccion: tx, nota: "Pago cancelado o rechazado" };
      await guardarInscripcion(nueva);
    } else {
      return i;
    }
    await reflejar(nueva);
    return nueva;
  });
  const estado = final?.estado ?? (await leerInscripcion(id))?.estado;
  return !estado || estado === "creando" ? null : estado;
}

/** La persona salió del pago. Si aun así Payphone cobró, resolverPago lo corrige. */
export async function cancelarPago(id: string, nota = "La persona canceló el pago") {
  await conCandado(`pago:${id}`, 45, async () => {
    const i = await leerInscripcion(id);
    if (!i || i.estado !== "pago_en_proceso" || i.transaccion) return;
    const nueva: Inscripcion = { ...i, estado: "cancelado", nota };
    await guardarInscripcion(nueva);
    await reflejar(nueva);
  });
}

/**
 * Cierra desde el panel un pago que se quedó a medias y libera el correo.
 * No es una decisión definitiva: si Payphone confirma ese cobro después,
 * resolverPago lo pasa a verificado y el dinero no queda sin registro.
 */
export async function cerrarPago(id: string): Promise<"cerrado" | "pagado" | "sin_respuesta"> {
  await resolverPago(id);
  await cancelarPago(id, "Pago sin terminar, cerrado desde el panel");
  const estado = (await leerInscripcion(id))?.estado;
  if (estado === "cancelado") return "cerrado";
  return estado === "verificado" || estado === "por_revisar" ? "pagado" : "sin_respuesta";
}

/** Cambio hecho por ti en el panel de inscritos. Vale por encima de lo automático. */
export async function decidirAMano(id: string, estado: "verificado" | "sin_verificar" | "cancelado") {
  return conCandado(`pago:${id}`, 45, async () => {
    const i = await leerInscripcion(id);
    if (i?.estado === "creando" || i?.estado === "pago_en_proceso") return false;
    if (!(await cambiarAMano(id, estado))) return false;
    // Así el correo queda libre si cancelas y la persona ve el estado nuevo.
    if (i) await guardarInscripcion({ ...i, estado, manual: true });
    await quitarPendiente(id);
    return true;
  });
}

/** Cierra pagos abandonados y escribe en la base lo que quedó pendiente. */
export async function sincronizar() {
  let revisadas = 0;
  for (const id of (await listarPendientes()).slice(0, 40)) {
    revisadas++;
    try {
      const i = await leerInscripcion(id);
      if (!i) await quitarPendiente(id);
      else if (i.estado === "pago_en_proceso") {
        if (Date.now() - i.creada < 30 * 60_000) continue;
        if (i.transaccion && (await resolverPago(id)) !== "pago_en_proceso") continue;
        const vencida: Inscripcion = { ...i, estado: i.transaccion ? "por_revisar" : "cancelado", nota: i.transaccion ? "Payphone no confirmó el pago; revisa en Payphone Business" : "Pago no completado" };
        await guardarInscripcion(vencida);
        await reflejar(vencida);
      } else await reflejar(i);
    } catch (e) {
      registrar("sincronizar", id, e);
    }
  }
  return revisadas;
}
