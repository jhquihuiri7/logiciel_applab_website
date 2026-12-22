import { leerComprobante } from "@/lib/inscripcion/base";
import { haySesion } from "@/lib/inscripcion/panel";
import { registrar } from "@/lib/inscripcion/red";
import { FORMATO_ID } from "@/lib/inscripcion/seguridad";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await haySesion())) return new Response("Entra al panel para ver los comprobantes.", { status: 401 });
  if (!FORMATO_ID.test(id)) return new Response("No encontrado", { status: 404 });
  try {
    const c = await leerComprobante(id);
    if (!c) return new Response("No encontrado", { status: 404 });
    const pdf = c.tipo === "application/pdf";
    return new Response(new Uint8Array(c.contenido), {
      headers: {
        "Content-Type": pdf ? "application/pdf" : "image/jpeg",
        "Content-Disposition": `inline; filename="${id}.${pdf ? "pdf" : "jpg"}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    registrar("comprobante", id, e);
    return new Response("No se pudo abrir. Inténtalo de nuevo.", { status: 503 });
  }
}
