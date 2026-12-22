import { fallo, json, sincronizar } from "@/lib/inscripcion/flujo";
import { registrar } from "@/lib/inscripcion/red";
import { secretoIgual } from "@/lib/inscripcion/seguridad";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Tarea diaria de Vercel (vercel.json). Vercel envía CRON_SECRET en la cabecera. */
export async function GET(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !secretoIgual(req.headers.get("authorization") ?? "", `Bearer ${secreto}`)) return fallo("No autorizado.", 401);
  try {
    return json({ ok: true, revisadas: await sincronizar() });
  } catch (e) {
    registrar("tarea", null, e);
    return fallo("Error", 503);
  }
}
