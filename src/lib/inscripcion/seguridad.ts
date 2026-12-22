import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { enProduccion, exigir, sitio } from "./config";
import { pedir } from "./red";

const hmac = (uso: string, texto: string) => createHmac("sha256", exigir("INSCRIPCION_SECRETO")).update(`${uso}:${texto}`).digest();

const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const FORMATO_ID = /^IA[A-HJ-NP-Z2-9]{12}$/;

/**
 * El navegador crea un identificador por intento y lo repite en cada reenvío.
 * El mismo intento siempre produce el mismo código, así que un doble clic
 * nunca crea dos inscripciones. 14 caracteres: cabe en Payphone.
 */
export function codigoDeIntento(intento: string) {
  return "IA" + [...hmac("codigo", intento).subarray(0, 12)].map((b) => LETRAS[b % 32]).join("");
}
export const esIntento = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);

export const huella = (uso: "correo" | "ip" | "archivo", texto: string) => hmac(uso, texto).toString("hex").slice(0, 32);

/** Llave que acompaña al código en la página de resultado. */
export const llave = (id: string) => hmac("llave", id).toString("base64url").slice(0, 32);
export function llaveValida(id: unknown, t: unknown): id is string {
  if (typeof id !== "string" || typeof t !== "string" || !FORMATO_ID.test(id)) return false;
  const a = Buffer.from(llave(id));
  const b = Buffer.from(t);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function secretoIgual(a: string, b: string) {
  return timingSafeEqual(hmac("comparar", a), hmac("comparar", b));
}

/** Solo acepta envíos hechos desde el propio sitio. */
export function origenValido(req: Request) {
  const origen = req.headers.get("origin");
  if (!origen) return false;
  if (origen === new URL(sitio()).origin) return true;
  return !enProduccion && origen === new URL(req.url).origin;
}

export const ipDe = (req: Request) =>
  req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "sin-ip";

/** Comprueba en Cloudflare que no sea un bot. En producción es obligatorio. */
export async function esHumano(token: unknown, ip: string) {
  const secreto = process.env.TURNSTILE_SECRET_KEY;
  if (!secreto) return !enProduccion;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const r = await pedir("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: secreto, response: token, remoteip: ip }),
  });
  const v = (await r.json()) as { success?: boolean; hostname?: string; action?: string };
  return v.success === true && v.action === "inscripcion" && v.hostname === new URL(sitio()).hostname;
}
