import { cuentaBancaria, hayBase, hayPayphone } from "@/lib/inscripcion/config";
import { json } from "@/lib/inscripcion/flujo";
import { inscripcionesAbiertas, type Opciones } from "@/lib/inscripcion/publico";

export const dynamic = "force-dynamic";

/** Qué puede usar el formulario ahora mismo. No devuelve ninguna clave privada. */
export function GET() {
  const lista = hayBase();
  const abiertas = inscripcionesAbiertas();
  return json({
    abiertas,
    tarjeta: lista && hayPayphone(),
    transferencia: lista && abiertas ? cuentaBancaria() : null,
    turnstile: process.env.TURNSTILE_SITE_KEY ?? null,
  } satisfies Opciones);
}
