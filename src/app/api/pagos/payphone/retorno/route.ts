import { NextResponse } from "next/server";
import { sitio } from "@/lib/inscripcion/config";
import { resolverPago } from "@/lib/inscripcion/flujo";
import { registrar } from "@/lib/inscripcion/red";
import { FORMATO_ID, llave } from "@/lib/inscripcion/seguridad";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ir = (ruta: string) => NextResponse.redirect(`${sitio()}${ruta}`, { status: 303, headers: { "Cache-Control": "no-store" } });

/** Payphone devuelve aquí a la persona. Los datos de la dirección no prueban nada: se confirma en el servidor. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("clientTransactionId") ?? "";
  const tx = Number(q.get("id"));
  if (!FORMATO_ID.test(id)) return ir("/curso-ia");
  try {
    await resolverPago(id, Number.isSafeInteger(tx) && tx > 0 ? tx : undefined);
  } catch (e) {
    registrar("retorno", id, e);
  }
  return ir(`/curso-ia/inscripcion?ref=${id}&t=${llave(id)}`);
}
