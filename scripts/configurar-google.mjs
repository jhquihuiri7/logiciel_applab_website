/**
 * Conecta tu Google Drive y crea la carpeta privada, la hoja de inscripciones y
 * la carpeta de comprobantes. Se ejecuta una sola vez, en tu computadora:
 *
 *   npm run configurar:google
 *
 * Guarda los resultados en .env.local. No muestra claves en pantalla.
 * El permiso pedido (drive.file) solo alcanza a los archivos que crea esta app.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const RUTA = ".env.local";
if (!existsSync(RUTA)) writeFileSync(RUTA, readFileSync(".env.example", "utf8"), { mode: 0o600 });
let texto = readFileSync(RUTA, "utf8");
const leer = (k) => texto.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1].trim().replace(/^"|"$/g, "") ?? "";
const poner = (k, v) => {
  const linea = `${k}=${v}`;
  texto = new RegExp(`^${k}=.*$`, "m").test(texto) ? texto.replace(new RegExp(`^${k}=.*$`, "m"), () => linea) : `${texto.trimEnd()}\n${linea}\n`;
  writeFileSync(RUTA, texto, { mode: 0o600 });
};

for (const k of ["INSCRIPCION_SECRETO", "CRON_SECRET"]) if (!leer(k)) poner(k, randomBytes(32).toString("base64url"));

const cliente = leer("GOOGLE_CLIENT_ID");
const secreto = leer("GOOGLE_CLIENT_SECRET");
if (!cliente || !secreto) {
  console.log("Falta GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET.\nEscríbelos en el archivo .env.local y vuelve a ejecutar este comando.");
  process.exit(1);
}

async function autorizar() {
  const estado = randomBytes(24).toString("base64url");
  const verificador = randomBytes(48).toString("base64url");
  const servidor = createServer();
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  const retorno = `http://127.0.0.1:${servidor.address().port}`;
  const url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: cliente,
    redirect_uri: retorno,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/drive.file",
    access_type: "offline",
    prompt: "consent",
    state: estado,
    code_challenge: createHash("sha256").update(verificador).digest("base64url"),
    code_challenge_method: "S256",
  })}`;
  console.log(`\nAbre esta dirección en tu navegador y acepta con la cuenta donde quieres la hoja:\n\n${url}\n`);
  const codigo = await new Promise((ok, mal) => {
    servidor.on("request", (req, res) => {
      const q = new URL(req.url, retorno).searchParams;
      if (!q.has("state")) return res.writeHead(404).end();
      const bien = q.get("state") === estado && q.get("code");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(bien ? "Listo. Vuelve a la terminal." : "No se completó el permiso.");
      if (bien) ok(q.get("code"));
      else mal(new Error("Google no dio el permiso."));
    });
  });
  servidor.close();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: cliente, client_secret: secreto, code: codigo, code_verifier: verificador, redirect_uri: retorno, grant_type: "authorization_code" }),
  });
  const v = await r.json();
  if (!v.refresh_token) throw new Error(`Google no entregó el acceso permanente (${v.error ?? r.status}).`);
  poner("GOOGLE_REFRESH_TOKEN", v.refresh_token);
  return v.access_token;
}

const token = await autorizar();
async function google(url, cuerpo) {
  const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const v = await r.json();
  if (!r.ok) throw new Error(`Google respondió: ${v.error?.message ?? r.status}`);
  return v;
}

if (leer("GOOGLE_HOJA_ID") && leer("GOOGLE_CARPETA_COMPROBANTES_ID")) {
  console.log("Permiso renovado. La hoja y la carpeta ya existían y no se tocaron.");
  process.exit(0);
}

const DRIVE = "https://www.googleapis.com/drive/v3/files?fields=id";
const carpeta = (await google(DRIVE, { name: "Inscripciones taller de IA", mimeType: "application/vnd.google-apps.folder" })).id;
const comprobantes = (await google(DRIVE, { name: "Comprobantes", mimeType: "application/vnd.google-apps.folder", parents: [carpeta] })).id;
const hoja = (await google(DRIVE, { name: "Inscripciones", mimeType: "application/vnd.google-apps.spreadsheet", parents: [carpeta] })).id;

const COLUMNAS = [
  ["N.º inscripción", 150], ["Fecha y hora", 130], ["Nombre", 210], ["Correo", 220], ["WhatsApp", 125], ["Método", 115], ["Monto", 75],
  ["Estado", 130], ["Comprobante", 260], ["ID de Payphone", 125], ["Autorización", 115], ["Fecha de verificación", 150], ["Notas", 260],
];
const ESTADOS = ["Sin verificar", "Verificado", "Pago en proceso", "Por revisar", "Cancelado"];
const rgb = (hex) => ({ red: parseInt(hex.slice(0, 2), 16) / 255, green: parseInt(hex.slice(2, 4), 16) / 255, blue: parseInt(hex.slice(4, 6), 16) / 255 });
const columnaEstado = { sheetId: 0, startRowIndex: 1, startColumnIndex: 7, endColumnIndex: 8 };
const regla = (estado, fondo, letra, extra = {}) => ({
  addConditionalFormatRule: {
    index: 0,
    rule: {
      ranges: [columnaEstado],
      booleanRule: {
        condition: { type: "TEXT_EQ", values: [{ userEnteredValue: estado }] },
        format: { backgroundColor: rgb(fondo), textFormat: { foregroundColor: rgb(letra), ...extra } },
      },
    },
  },
});

await google(`https://sheets.googleapis.com/v4/spreadsheets/${hoja}:batchUpdate`, {
  requests: [
    { updateSpreadsheetProperties: { properties: { timeZone: "Pacific/Galapagos", locale: "es_EC" }, fields: "timeZone,locale" } },
    { updateSheetProperties: { properties: { sheetId: 0, title: "Inscripciones", gridProperties: { rowCount: 2000, columnCount: 13, frozenRowCount: 1 } }, fields: "title,gridProperties(rowCount,columnCount,frozenRowCount)" } },
    {
      updateCells: {
        start: { sheetId: 0, rowIndex: 0, columnIndex: 0 },
        rows: [{ values: COLUMNAS.map(([t]) => ({ userEnteredValue: { stringValue: t }, userEnteredFormat: { backgroundColor: rgb("1F0B33"), textFormat: { bold: true, foregroundColor: rgb("FFFFFF") } } })) }],
        fields: "userEnteredValue,userEnteredFormat",
      },
    },
    ...COLUMNAS.map(([, ancho], i) => ({ updateDimensionProperties: { range: { sheetId: 0, dimension: "COLUMNS", startIndex: i, endIndex: i + 1 }, properties: { pixelSize: ancho }, fields: "pixelSize" } })),
    { repeatCell: { range: { sheetId: 0, startRowIndex: 1, startColumnIndex: 6, endColumnIndex: 7 }, cell: { userEnteredFormat: { numberFormat: { type: "CURRENCY", pattern: "$0.00" } } }, fields: "userEnteredFormat.numberFormat" } },
    { setDataValidation: { range: columnaEstado, rule: { condition: { type: "ONE_OF_LIST", values: ESTADOS.map((v) => ({ userEnteredValue: v })) }, strict: true, showCustomUi: true } } },
    // "Verificado" no lleva regla: queda con el color normal.
    regla("Sin verificar", "FFE08A", "5C4300", { bold: true }),
    regla("Por revisar", "F6B8B8", "7A1016", { bold: true }),
    regla("Pago en proceso", "E3E3E8", "4A4A52"),
    regla("Cancelado", "F1F1F3", "7A7A82", { strikethrough: true }),
    { setBasicFilter: { filter: { range: { sheetId: 0, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: 13 } } } },
  ],
});

poner("GOOGLE_HOJA_ID", hoja);
poner("GOOGLE_CARPETA_COMPROBANTES_ID", comprobantes);
console.log(`Listo. Tu hoja: https://docs.google.com/spreadsheets/d/${hoja}\nCopia los valores de .env.local a las variables de entorno de Vercel.`);
