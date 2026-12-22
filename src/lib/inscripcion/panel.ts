import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { dentroDelLimite } from "./almacen";
import { enProduccion } from "./config";

/** Acceso a /curso-ia/inscritos con la contraseña PANEL_CLAVE. */
const GALLETA = "panel";
const DURACION = 12 * 3600;
export const MINIMO = 12;

const huella = (t: string) => createHash("sha256").update(t).digest();
const clave = () => process.env.PANEL_CLAVE?.trim() || null;
export const estadoClave = () => (!clave() ? "falta" : clave()!.length < MINIMO ? "corta" : "lista");
const util = () => (estadoClave() === "lista" ? clave() : null);

/** La firma depende de la contraseña: al cambiarla se cierran todas las sesiones. */
const firma = (vence: number) => createHmac("sha256", `panel|${util()}`).update(String(vence)).digest("base64url");

export function claveCorrecta(texto: unknown) {
  const c = util();
  return Boolean(c) && typeof texto === "string" && texto.length <= 200 && timingSafeEqual(huella(c!), huella(texto.trim()));
}

const opciones = { httpOnly: true, sameSite: "strict", secure: enProduccion, path: "/" } as const;
export async function abrirSesion() {
  const vence = Math.floor(Date.now() / 1000) + DURACION;
  (await cookies()).set(GALLETA, `${vence}.${firma(vence)}`, { ...opciones, maxAge: DURACION });
}
export const cerrarSesion = async () => void (await cookies()).set(GALLETA, "", { ...opciones, maxAge: 0 });

export async function haySesion() {
  if (!util()) return false;
  const [vence, f] = ((await cookies()).get(GALLETA)?.value ?? "").split(".");
  if (!f || !(Number(vence) > Date.now() / 1000)) return false;
  return timingSafeEqual(huella(f), huella(firma(Number(vence))));
}

/** Ocho intentos cada quince minutos por conexión. Si Redis no está, cuenta en memoria. */
const memoria = new Map<string, { n: number; hasta: number }>();
export async function puedeIntentar(ip: string) {
  const quien = huella(ip).toString("hex").slice(0, 24);
  try {
    return await dentroDelLimite(`panel:${quien}`, 8, 900);
  } catch {
    const v = memoria.get(quien);
    if (!v || v.hasta < Date.now()) {
      if (memoria.size > 5000) memoria.clear();
      memoria.set(quien, { n: 1, hasta: Date.now() + 900_000 });
      return true;
    }
    return ++v.n <= 8;
  }
}

/** Solo desde la propia página. No depende de SITIO_URL, para poder entrar aunque falte configurar algo. */
export function propio(req: Request) {
  try {
    return new URL(req.headers.get("origin") ?? "").host === req.headers.get("host");
  } catch {
    return false;
  }
}
