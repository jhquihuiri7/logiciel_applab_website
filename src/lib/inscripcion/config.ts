import "server-only";

/** Valor del curso en centavos. Los $50 ya incluyen 15 % de IVA: 43,48 + 6,52. */
export const MONTO = { total: 5000, base: 4348, iva: 652, moneda: "USD" } as const;

const leer = (nombre: string) => process.env[nombre]?.trim() || undefined;

export class FaltaConfiguracion extends Error {}

export function exigir(nombre: string): string {
  const valor = leer(nombre);
  if (!valor) throw new FaltaConfiguracion(`Falta la variable ${nombre}`);
  return valor;
}

export const enProduccion = process.env.NODE_ENV === "production";

/** Dirección pública del sitio, sin barra final. Debe coincidir con el dominio registrado en Payphone. */
export const sitio = () => exigir("SITIO_URL").replace(/\/+$/, "");

export const redis = () => ({
  url: leer("KV_REST_API_URL") ?? exigir("UPSTASH_REDIS_REST_URL"),
  token: leer("KV_REST_API_TOKEN") ?? exigir("UPSTASH_REDIS_REST_TOKEN"),
});

export const hayBase = () =>
  Boolean(
    leer("INSCRIPCION_SECRETO") &&
      leer("SITIO_URL") &&
      (leer("KV_REST_API_URL") ?? leer("UPSTASH_REDIS_REST_URL")) &&
      leer("GOOGLE_REFRESH_TOKEN") &&
      leer("GOOGLE_HOJA_ID") &&
      (!enProduccion || (leer("TURNSTILE_SECRET_KEY") && leer("TURNSTILE_SITE_KEY"))),
  );

export const hayPayphone = () => Boolean(leer("PAYPHONE_TOKEN") && leer("PAYPHONE_STORE_ID"));

export function cuentaBancaria() {
  const c = {
    banco: leer("BANCO_NOMBRE"),
    tipo: leer("BANCO_TIPO_CUENTA"),
    numero: leer("BANCO_NUMERO_CUENTA"),
    titular: leer("BANCO_TITULAR"),
    identificacion: leer("BANCO_IDENTIFICACION"),
  };
  return Object.values(c).every(Boolean) ? (c as Record<keyof typeof c, string>) : null;
}
