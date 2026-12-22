import "server-only";
import { exigir } from "./config";
import type { Archivo } from "./comprobante";
import { pedir } from "./red";
import type { Datos } from "./publico";

/** Nombre visible de cada estado; el formato condicional de la hoja usa estos textos. */
export const ESTADO_HOJA = {
  verificado: "Verificado",
  sin_verificar: "Sin verificar",
  pago_en_proceso: "Pago en proceso",
  por_revisar: "Por revisar",
  cancelado: "Cancelado",
} as const;
export type EstadoHoja = keyof typeof ESTADO_HOJA;

const HOJA = "Inscripciones";
const COLUMNAS = 13; // A..M

let acceso: { token: string; vence: number } | null = null;

async function tokenGoogle() {
  if (acceso && acceso.vence > Date.now() + 60_000) return acceso.token;
  const r = await pedir("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: exigir("GOOGLE_CLIENT_ID"),
      client_secret: exigir("GOOGLE_CLIENT_SECRET"),
      refresh_token: exigir("GOOGLE_REFRESH_TOKEN"),
      grant_type: "refresh_token",
    }).toString(),
  });
  if (!r.ok) throw new Error(`Google no renovó el acceso (${r.status})`);
  const v = (await r.json()) as { access_token: string; expires_in: number };
  acceso = { token: v.access_token, vence: Date.now() + v.expires_in * 1000 };
  return acceso.token;
}

async function hojas<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const r = await pedir(`https://sheets.googleapis.com/v4/spreadsheets/${exigir("GOOGLE_HOJA_ID")}${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${await tokenGoogle()}`, "Content-Type": "application/json" },
  }, 12_000);
  if (!r.ok) throw new Error(`Google Sheets respondió ${r.status}`);
  return (await r.json()) as T;
}

/** 21/12/2026 17:05, hora de Galápagos. */
export const fechaLocal = (ms = Date.now()) =>
  new Intl.DateTimeFormat("es-EC", { timeZone: "Pacific/Galapagos", dateStyle: "short", timeStyle: "short", hourCycle: "h23" })
    .format(ms)
    .replace(",", "");

async function buscarFila(id: string) {
  const { values = [] } = await hojas<{ values?: string[][] }>(`/values/${encodeURIComponent(`${HOJA}!A2:H`)}`);
  const i = values.findIndex((f) => f[0] === id);
  return i < 0 ? null : { numero: i + 2, estado: values[i][7] ?? "" };
}

/** Agrega la fila una sola vez, aunque se llame de nuevo tras un corte de conexión. */
export async function agregarFila(
  id: string,
  datos: Datos,
  metodo: "Tarjeta" | "Transferencia",
  estado: EstadoHoja,
  enlace = "",
  nota = "",
) {
  if (await buscarFila(id)) return;
  const fila = [id, fechaLocal(), datos.nombre, datos.correo, datos.whatsapp, metodo, 50, ESTADO_HOJA[estado], enlace, "", "", "", nota];
  // RAW: Google guarda el texto tal cual; una fórmula escrita por alguien no se ejecuta.
  await hojas(`/values/${encodeURIComponent(`${HOJA}!A:M`)}:append?valueInputOption=RAW&insertDataOption=OVERWRITE`, {
    method: "POST",
    body: JSON.stringify({ values: [fila.slice(0, COLUMNAS)] }),
  });
}

/** Actualiza un pago con tarjeta. Si ya cambiaste el estado a mano, respeta tu decisión. */
export async function actualizarFila(
  id: string,
  estado: EstadoHoja,
  extra: { transaccion?: number; autorizacion?: string; nota?: string } = {},
) {
  const fila = await buscarFila(id);
  if (!fila) throw new Error("La fila todavía no existe en la hoja");
  const automaticos: string[] = [ESTADO_HOJA.pago_en_proceso, ESTADO_HOJA.cancelado, ESTADO_HOJA[estado]];
  const n = fila.numero;
  const data = [
    { range: `${HOJA}!J${n}:L${n}`, values: [[extra.transaccion ? String(extra.transaccion) : "", extra.autorizacion ?? "", estado === "verificado" ? fechaLocal() : ""]] },
    // Sin nota nueva no se toca la columna M: puede tener una nota tuya.
    ...(extra.nota ? [{ range: `${HOJA}!M${n}`, values: [[extra.nota]] }] : []),
    ...(automaticos.includes(fila.estado) ? [{ range: `${HOJA}!H${n}`, values: [[ESTADO_HOJA[estado]]] }] : []),
  ];
  await hojas("/values:batchUpdate", { method: "POST", body: JSON.stringify({ valueInputOption: "RAW", data }) });
}

/** Sube el comprobante a la carpeta privada. Nunca lo comparte. */
export async function subirComprobante(id: string, archivo: Archivo) {
  const limite = `limite-${crypto.randomUUID()}`;
  const meta = { name: `${id}.${archivo.extension}`, parents: [exigir("GOOGLE_CARPETA_COMPROBANTES_ID")], mimeType: archivo.tipo };
  const cuerpo = Buffer.concat([
    Buffer.from(`--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${limite}\r\nContent-Type: ${archivo.tipo}\r\n\r\n`),
    archivo.contenido,
    Buffer.from(`\r\n--${limite}--`),
  ]);
  const r = await pedir("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: { Authorization: `Bearer ${await tokenGoogle()}`, "Content-Type": `multipart/related; boundary=${limite}` },
    body: new Uint8Array(cuerpo),
  }, 20_000);
  if (!r.ok) throw new Error(`Google Drive respondió ${r.status}`);
  const { id: archivoId } = (await r.json()) as { id: string };
  return `https://drive.google.com/file/d/${encodeURIComponent(archivoId)}/view`;
}
