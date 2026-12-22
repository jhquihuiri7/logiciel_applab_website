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

/** Neon, conectada desde Vercel. */
export const baseUrl = () => leer("DATABASE_URL") ?? leer("POSTGRES_URL") ?? exigir("DATABASE_URL");

/** Si no defines INSCRIPCION_SECRETO, se usa la clave de Redis, que también es privada y estable. */
export const secretoFirmas = () => leer("INSCRIPCION_SECRETO") ?? `firmas:${redis().token}`;

const hayRedis = () => Boolean((leer("KV_REST_API_URL") ?? leer("UPSTASH_REDIS_REST_URL")) && (leer("KV_REST_API_TOKEN") ?? leer("UPSTASH_REDIS_REST_TOKEN")));
const hayNeon = () => Boolean(leer("DATABASE_URL") ?? leer("POSTGRES_URL"));

export const hayBase = () =>
  Boolean(leer("SITIO_URL") && hayRedis() && hayNeon() && (!enProduccion || (leer("TURNSTILE_SECRET_KEY") && leer("TURNSTILE_SITE_KEY"))));

/** Nombres de las variables que faltan, por servicio. Nunca devuelve valores. */
export const configuracion = () => {
  const faltan = (...nombres: string[]) => nombres.filter((n) => !leer(n));
  return [
    { nombre: "Dirección del sitio", faltan: faltan("SITIO_URL") },
    { nombre: "Neon (inscritos)", faltan: hayNeon() ? [] : ["DATABASE_URL"] },
    { nombre: "Upstash Redis (evita pagos dobles)", faltan: hayRedis() ? [] : ["KV_REST_API_URL", "KV_REST_API_TOKEN"] },
    { nombre: "Turnstile (bloquea bots)", faltan: faltan("TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY") },
    { nombre: "Payphone (tarjeta)", faltan: faltan("PAYPHONE_TOKEN", "PAYPHONE_STORE_ID") },
    { nombre: "Cuenta bancaria (transferencia)", faltan: faltan("BANCO_NOMBRE", "BANCO_TIPO_CUENTA", "BANCO_NUMERO_CUENTA", "BANCO_TITULAR", "BANCO_IDENTIFICACION") },
  ];
};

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
