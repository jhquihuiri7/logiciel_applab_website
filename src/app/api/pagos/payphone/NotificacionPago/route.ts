import { dentroDelLimite, leerInscripcion } from "@/lib/inscripcion/almacen";
import { json, resolverPago } from "@/lib/inscripcion/flujo";
import { registrar } from "@/lib/inscripcion/red";
import { FORMATO_ID, huella, ipDe } from "@/lib/inscripcion/seguridad";

export const maxDuration = 60;

const responder = (ErrorCode: string) => json({ Response: ErrorCode === "000", ErrorCode });

/**
 * Aviso externo de Payphone. No trae firma, así que solo se usa como pista:
 * el resultado siempre se vuelve a preguntar a Payphone.
 */
export async function POST(req: Request) {
  let id: string | null = null;
  try {
    const largo = Number(req.headers.get("content-length") ?? 0);
    if (largo > 20_000) return responder("111");
    if (!(await dentroDelLimite(`aviso:${huella("ip", ipDe(req))}`, 300, 600))) return responder("222");
    const texto = await req.text();
    if (texto.length > 20_000) return responder("111");
    let v: { ClientTransactionId?: unknown; TransactionId?: unknown };
    try {
      v = JSON.parse(texto);
    } catch {
      return responder("111");
    }
    const tx = Number(v?.TransactionId);
    if (typeof v?.ClientTransactionId !== "string" || !Number.isSafeInteger(tx) || tx <= 0) return responder("444");
    // Otros cobros de la misma tienda no son de este curso: se aceptan sin hacer nada.
    if (!FORMATO_ID.test(v.ClientTransactionId)) return responder("000");
    id = v.ClientTransactionId;
    const i = await leerInscripcion(id);
    if (!i) return responder("000");
    if (i.estado === "verificado") return responder("333");
    const estado = await resolverPago(id, tx);
    return responder(estado && estado !== "pago_en_proceso" ? "000" : "222");
  } catch (e) {
    registrar("aviso", id, e);
    return responder("222");
  }
}
