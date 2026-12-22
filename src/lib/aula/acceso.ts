import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { dentroDelLimite } from "@/lib/inscripcion/almacen";

export type Rol = "participante" | "docente";
export const GALLETA = "aula";
const DURACION = 60 * 86400;

const codigo = (rol: Rol) => process.env[rol === "docente" ? "AULA_CODIGO_DOCENTE" : "AULA_CODIGO"]?.trim() || null;
const normal = (t: string) => t.trim().toUpperCase();
const huella = (t: string) => createHash("sha256").update(t).digest();

/** Vista completa de docente sin código: solo en desarrollo y en las vistas previas de Vercel; nunca en producción. */
const vistaPrevia = () =>
  !codigo("participante") && !codigo("docente") && (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview");
/** Sin `AULA_CODIGO`, cualquiera entra como participante. Al definirlo en Vercel, el aula vuelve a pedir código. */
const accesoLibre = () => !codigo("participante");
export const hayCodigo = (rol: Rol) => Boolean(codigo(rol));

/** La firma depende del código de cada rol: al cambiarlo, los accesos anteriores dejan de servir. */
const firma = (rol: Rol, vence: number) =>
  createHmac("sha256", `${codigo(rol)}|${process.env.INSCRIPCION_SECRETO ?? ""}`).update(`aula:${rol}:${vence}`).digest("base64url");

export function rolDeCodigo(texto: string): Rol | null {
  for (const rol of ["docente", "participante"] as const) {
    const c = codigo(rol);
    if (c && timingSafeEqual(huella(normal(c)), huella(normal(texto)))) return rol;
  }
  return null;
}

export function galletaPara(rol: Rol) {
  const vence = Math.floor(Date.now() / 1000) + DURACION;
  return { valor: `${rol}.${vence}.${firma(rol, vence)}`, duracion: DURACION };
}

export async function rolActual(): Promise<Rol | null> {
  if (vistaPrevia()) return "docente";
  return (await rolDeGalleta()) ?? (accesoLibre() ? "participante" : null);
}

async function rolDeGalleta(): Promise<Rol | null> {
  const [rol, vence, f] = ((await cookies()).get(GALLETA)?.value ?? "").split(".");
  if ((rol !== "docente" && rol !== "participante") || !f || !codigo(rol)) return null;
  if (!(Number(vence) > Date.now() / 1000)) return null;
  return timingSafeEqual(huella(f), huella(firma(rol, Number(vence)))) ? rol : null;
}

const intentos = new Map<string, { n: number; hasta: number }>();
/** Diez intentos cada diez minutos por conexión. Usa Redis si está configurado; si no, la memoria del servidor. */
export async function puedeIntentar(ip: string) {
  const quien = huella(ip).toString("hex").slice(0, 24);
  try {
    return await dentroDelLimite(`aula:${quien}`, 10, 600);
  } catch {
    const ahora = Date.now();
    const v = intentos.get(quien);
    if (!v || v.hasta < ahora) {
      if (intentos.size > 5000) intentos.clear();
      intentos.set(quien, { n: 1, hasta: ahora + 600_000 });
      return true;
    }
    return ++v.n <= 10;
  }
}
