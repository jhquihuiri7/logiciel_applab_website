import { anotar } from "@/lib/inscripcion/base";
import { cerrarPago, decidirAMano, fallo, json } from "@/lib/inscripcion/flujo";
import { haySesion, propio } from "@/lib/inscripcion/panel";
import { registrar } from "@/lib/inscripcion/red";
import { FORMATO_ID } from "@/lib/inscripcion/seguridad";

const ESTADOS = ["verificado", "sin_verificar", "cancelado"] as const;

/** Cambia el estado o la nota de una inscripción. */
export async function POST(req: Request) {
  if (!propio(req)) return fallo("Solicitud no permitida.", 403);
  if (!(await haySesion())) return fallo("Tu sesión terminó. Vuelve a entrar.", 401);
  const v = (await req.json().catch(() => null)) as { id?: unknown; estado?: unknown; nota?: unknown } | null;
  if (typeof v?.id !== "string" || !FORMATO_ID.test(v.id)) return fallo("Solicitud no válida.", 400);
  try {
    if (typeof v.nota === "string") {
      if (v.nota.length > 500) return fallo("La nota admite hasta 500 caracteres.", 422);
      return (await anotar(v.id, v.nota.trim())) ? json({ ok: true }) : fallo("No encontramos esta inscripción.", 404);
    }
    const estado = ESTADOS.find((e) => e === v.estado);
    if (!estado) return fallo("Solicitud no válida.", 400);
    if (await decidirAMano(v.id, estado)) return json({ ok: true });
    if (estado !== "cancelado") return fallo("Este pago está en proceso. Espera a que termine y vuelve a intentarlo.", 409);
    const cierre = await cerrarPago(v.id);
    if (cierre === "pagado") return fallo("Payphone ya confirmó este pago. Pulsa Actualizar para verlo.", 409);
    if (cierre === "sin_respuesta") return fallo("Payphone todavía no responde por este pago. Inténtalo en unos minutos.", 409);
    return json({ ok: true });
  } catch (e) {
    registrar("panel", v.id, e);
    return fallo("No se pudo guardar. Inténtalo de nuevo.", 503);
  }
}
