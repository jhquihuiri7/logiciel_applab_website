import "server-only";
import { exigir, MONTO, sitio } from "./config";
import { esperar, pedir } from "./red";
import { llave } from "./seguridad";

const API = "https://pay.payphonetodoesposible.com/api/button";
const cabeceras = () => ({ Authorization: `Bearer ${exigir("PAYPHONE_TOKEN")}`, "Content-Type": "application/json" });

const dominioPayphone = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)(payphonetodoesposible\.com|payphone\.app)$/.test(u.hostname);
  } catch {
    return false;
  }
};

/** Pide a Payphone el enlace de pago. El monto sale del servidor, nunca del navegador. */
export async function prepararPago(id: string) {
  const r = await pedir(`${API}/Prepare`, {
    method: "POST",
    headers: cabeceras(),
    body: JSON.stringify({
      amount: MONTO.total,
      amountWithTax: MONTO.base,
      amountWithoutTax: 0,
      tax: MONTO.iva,
      currency: MONTO.moneda,
      storeId: exigir("PAYPHONE_STORE_ID"),
      clientTransactionId: id,
      reference: "Taller virtual de IA",
      responseUrl: `${sitio()}/api/pagos/payphone/retorno`,
      cancellationUrl: `${sitio()}/api/pagos/payphone/cancelado?ref=${id}&t=${llave(id)}`,
      lang: "es",
    }),
  }, 12_000);
  const v = (await r.json().catch(() => ({}))) as { payWithCard?: string };
  if (!r.ok || !v.payWithCard || !dominioPayphone(v.payWithCard)) throw new Error(`Payphone no preparó el pago (${r.status})`);
  return v.payWithCard;
}

export type Confirmacion = {
  statusCode?: number;
  clientTransactionId?: string;
  transactionId?: number;
  authorizationCode?: string;
  amount?: number;
  currency?: string;
};

/**
 * Pregunta a Payphone por el resultado real. Reintenta los cortes de conexión:
 * sin confirmación en 5 minutos, Payphone devuelve el dinero.
 */
export async function confirmarPago(transaccion: number, id: string): Promise<Confirmacion | "no_existe" | "sin_respuesta"> {
  for (const pausa of [0, 700, 2000]) {
    if (pausa) await esperar(pausa);
    try {
      const r = await pedir(`${API}/V2/Confirm`, {
        method: "POST",
        headers: cabeceras(),
        body: JSON.stringify({ id: transaccion, clientTxId: id }),
      });
      const v = (await r.json()) as Confirmacion;
      if (r.ok && v.clientTransactionId === id && v.transactionId === transaccion) return v;
      if (r.ok || r.status === 400 || r.status === 404) return "no_existe";
      if (r.status === 401 || r.status === 403) return "sin_respuesta";
    } catch {
      // Se reintenta.
    }
  }
  return "sin_respuesta";
}
