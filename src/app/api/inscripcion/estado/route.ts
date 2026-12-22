import { dentroDelLimite, leerInscripcion } from "@/lib/inscripcion/almacen";
import { fallo, json, resolverPago } from "@/lib/inscripcion/flujo";
import { registrar } from "@/lib/inscripcion/red";
import { huella, ipDe, llaveValida } from "@/lib/inscripcion/seguridad";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Estado de una inscripción. Exige el código y su llave. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("ref");
  if (!llaveValida(id, q.get("t"))) return fallo("Enlace no válido.", 404);
  try {
    if (!(await dentroDelLimite(`estado:${huella("ip", ipDe(req))}`, 120, 600))) return fallo("Espera un momento.", 429);
    const i = await leerInscripcion(id);
    if (!i || i.estado === "creando") return fallo("No encontramos esta inscripción.", 404);
    const estado = i.estado === "pago_en_proceso" && i.transaccion ? await resolverPago(id) : i.estado;
    return json({ ok: true, id, metodo: i.metodo, estado: estado ?? i.estado });
  } catch (e) {
    registrar("estado", id, e);
    return fallo("No pudimos consultar el estado.", 503);
  }
}
