import { NextResponse } from "next/server";
import { sitio } from "@/lib/inscripcion/config";
import { cancelarPago } from "@/lib/inscripcion/flujo";
import { registrar } from "@/lib/inscripcion/red";
import { llaveValida } from "@/lib/inscripcion/seguridad";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const id = q.get("ref");
  const t = q.get("t");
  const base = `${sitio()}/curso-ia`;
  const opciones = { status: 303, headers: { "Cache-Control": "no-store" } };
  if (!llaveValida(id, t)) return NextResponse.redirect(base, opciones);
  await cancelarPago(id).catch((e) => registrar("cancelado", id, e));
  return NextResponse.redirect(`${base}/inscripcion?ref=${id}&t=${t}`, opciones);
}
