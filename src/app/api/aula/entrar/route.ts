import { cookies } from "next/headers";
import { GALLETA, galletaPara, puedeIntentar, rolDeCodigo } from "@/lib/aula/acceso";
import { fallo, json } from "@/lib/inscripcion/flujo";
import { ipDe } from "@/lib/inscripcion/seguridad";

const propio = (req: Request) => {
  const o = req.headers.get("origin");
  try {
    return o !== null && new URL(o).host === req.headers.get("host");
  } catch {
    return false;
  }
};

export async function POST(req: Request) {
  if (!propio(req)) return fallo("Solicitud no permitida.", 403);
  if (!(await puedeIntentar(ipDe(req)))) return fallo("Hiciste muchos intentos. Espera diez minutos y vuelve a probar.", 429);
  const v = (await req.json().catch(() => null)) as { codigo?: unknown } | null;
  const rol = typeof v?.codigo === "string" && v.codigo.length <= 80 ? rolDeCodigo(v.codigo) : null;
  if (!rol) return fallo("Ese código no es válido. Revísalo en el correo o WhatsApp donde lo recibiste.", 401);
  const g = galletaPara(rol);
  (await cookies()).set(GALLETA, g.valor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: g.duracion,
  });
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!propio(req)) return fallo("Solicitud no permitida.", 403);
  (await cookies()).delete(GALLETA);
  return json({ ok: true });
}
