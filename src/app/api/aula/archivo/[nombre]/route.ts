import { readFile } from "node:fs/promises";
import path from "node:path";
import { rolActual } from "@/lib/aula/acceso";
import { RECURSOS, type Recurso } from "@/lib/aula/recursos";

export const dynamic = "force-dynamic";

const TIPOS: Record<string, string> = {
  pdf: "application/pdf",
  mp3: "audio/mpeg",
  csv: "text/csv; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const PERMITIDOS = new Map<string, Recurso>(Object.values(RECURSOS).map((r) => [r.archivo, r]));

export async function GET(req: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const recurso = PERMITIDOS.get((await params).nombre);
  const rol = await rolActual();
  if (!rol) return new Response("Entra al aula para descargar los materiales.", { status: 401 });
  // La lista cerrada impide pedir cualquier otro archivo del servidor.
  if (!recurso || (recurso.docente && rol !== "docente")) return new Response("No encontrado", { status: 404 });

  const datos = await readFile(path.join(process.cwd(), "contenido/aula/recursos", recurso.archivo));
  const ver = new URL(req.url).searchParams.has("ver");
  const cabeceras: Record<string, string> = {
    "Content-Type": TIPOS[recurso.archivo.split(".").pop()!],
    "Content-Disposition": `${ver ? "inline" : "attachment"}; filename="${recurso.archivo}"`,
    "Cache-Control": "private, no-cache",
    "Accept-Ranges": "bytes",
  };
  // Los navegadores piden el audio por partes para poder adelantarlo.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (m && (m[1] || m[2])) {
    const total = datos.length;
    const desde = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]));
    const hasta = m[1] && m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
    if (desde > hasta) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    return new Response(new Uint8Array(datos.subarray(desde, hasta + 1)), {
      status: 206,
      headers: { ...cabeceras, "Content-Range": `bytes ${desde}-${hasta}/${total}` },
    });
  }
  return new Response(new Uint8Array(datos), { headers: cabeceras });
}
