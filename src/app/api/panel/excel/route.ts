import writeExcelFile from "write-excel-file/node";
import { listar } from "@/lib/inscripcion/base";
import { haySesion } from "@/lib/inscripcion/panel";
import { COLOR_ESTADO, ESTADO_TEXTO, fechaLocal } from "@/lib/inscripcion/publico";
import { registrar } from "@/lib/inscripcion/red";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const COLUMNAS = [
  ["N.º inscripción", 18], ["Fecha y hora", 18], ["Nombre", 30], ["Correo", 32], ["WhatsApp", 16], ["Método", 15], ["Monto", 10],
  ["Estado", 17], ["ID de Payphone", 17], ["Autorización", 15], ["Verificada", 18], ["Aviso", 38], ["Nota", 38],
] as const;

export async function GET() {
  if (!(await haySesion())) return new Response("Entra al panel para descargar la lista.", { status: 401 });
  try {
    // Todo va como texto, salvo el monto: Excel no ejecuta nada de lo que alguien haya escrito.
    const t = (value: string) => ({ type: String, value });
    const filas = (await listar()).map((f) => [
      t(f.id), t(fechaLocal(f.creada)), t(f.nombre), t(f.correo), t(f.whatsapp), t(f.metodo === "tarjeta" ? "Tarjeta" : "Transferencia"),
      { type: Number, value: f.monto / 100, format: "$#,##0.00" },
      { ...t(ESTADO_TEXTO[f.estado]), fontWeight: "bold" as const, textColor: COLOR_ESTADO[f.estado].letra, backgroundColor: COLOR_ESTADO[f.estado].fondo },
      t(f.transaccion), t(f.autorizacion), t(f.verificada ? fechaLocal(f.verificada) : ""), t(f.aviso), t(f.nota),
    ]);
    const cabeza = COLUMNAS.map(([value]) => ({ ...t(value), fontWeight: "bold" as const, textColor: "#FFFFFF", backgroundColor: "#1F0B33" }));
    const libro = await writeExcelFile([cabeza, ...filas], { sheet: "Inscripciones", columns: COLUMNAS.map(([, width]) => ({ width })), stickyRowsCount: 1 }).toBuffer();
    return new Response(new Uint8Array(libro), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Inscripciones taller de IA.xlsx"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    registrar("excel", null, e);
    return new Response("No se pudo crear el archivo. Inténtalo de nuevo.", { status: 503 });
  }
}
