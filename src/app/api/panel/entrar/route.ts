import { fallo, json } from "@/lib/inscripcion/flujo";
import { abrirSesion, cerrarSesion, claveCorrecta, propio, puedeIntentar } from "@/lib/inscripcion/panel";
import { ipDe } from "@/lib/inscripcion/seguridad";

export async function POST(req: Request) {
  if (!propio(req)) return fallo("Solicitud no permitida.", 403);
  if (!(await puedeIntentar(ipDe(req)))) return fallo("Hiciste muchos intentos. Espera quince minutos.", 429);
  const v = (await req.json().catch(() => null)) as { clave?: unknown } | null;
  if (!claveCorrecta(v?.clave)) return fallo("La contraseña no es correcta.", 401);
  await abrirSesion();
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!propio(req)) return fallo("Solicitud no permitida.", 403);
  await cerrarSesion();
  return json({ ok: true });
}
