/**
 * Pruebas de la inscripción con servicios simulados y un PostgreSQL local vacío.
 * Uso: npm run build && PRUEBA_BASE=postgres://usuario@localhost:5432/prueba npm run probar:inscripcion
 * Borra las tablas de esa base: por eso solo acepta localhost.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import pg from "pg";
import sharp from "sharp";

const BASE = process.env.PRUEBA_BASE;
if (!BASE || !["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) throw new Error("Define PRUEBA_BASE con un PostgreSQL local de pruebas.");
const base = new pg.Pool({ connectionString: BASE });
const sql = async (t, v = []) => (await base.query(t, v)).rows;
await sql("drop table if exists comprobantes, inscripciones");
await sql("drop function if exists fallar");

const WEB = "http://localhost:3123";
const env = {
  ...process.env,
  NODE_OPTIONS: `--import ${new URL("./simulador.mjs", import.meta.url).href}`,
  PRUEBA_PUERTO: "4123",
  SITIO_URL: WEB, INSCRIPCION_SECRETO: "solo-pruebas", CRON_SECRET: "cron-pruebas",
  KV_REST_API_URL: "https://redis.prueba", KV_REST_API_TOKEN: "x",
  DATABASE_URL: BASE, PANEL_CLAVE: "panel-de-pruebas",
  TURNSTILE_SITE_KEY: "x", TURNSTILE_SECRET_KEY: "x", PAYPHONE_TOKEN: "x", PAYPHONE_STORE_ID: "x",
  AULA_CODIGO: "ALUMNO-PRUEBA", AULA_CODIGO_DOCENTE: "DOCENTE-PRUEBA",
  BANCO_NOMBRE: "Banco de Prueba", BANCO_TIPO_CUENTA: "ahorros", BANCO_NUMERO_CUENTA: "0000000000", BANCO_TITULAR: "Titular de Prueba", BANCO_IDENTIFICACION: "0000000000",
};
const web = spawn("node_modules/.bin/next", ["start", "-p", "3123"], { env, stdio: ["ignore", "ignore", process.env.DETALLE ? "inherit" : "ignore"] });
const sim = async (b = {}) => (await fetch("http://127.0.0.1:4123", { method: "POST", body: JSON.stringify(b) })).json();
if (process.argv.includes("--servir")) {
  console.log(`Simulación abierta en ${WEB}/curso-ia. Ctrl+C para cerrar.`);
  await new Promise(() => {});
}
for (let i = 0; ; i++) {
  try {
    await sim();
    if ((await fetch(WEB + "/api/inscripcion/opciones")).ok) break;
  } catch {
    if (i > 80) throw new Error("El sitio no arrancó");
  }
  await new Promise((r) => setTimeout(r, 250));
}

let n = 0;
const persona = (extra = {}) => ({ intento: randomUUID(), nombre: "Ana Prueba", correo: `ana${++n}@ejemplo.com`, whatsapp: "0991234567", acepta: true, turnstile: `humano-${randomUUID()}`, ...extra });
let foto = await sharp({ create: { width: 400, height: 600, channels: 3, background: "#abc" } }).png().toBuffer();
const nuevaFoto = () => sharp({ create: { width: 400 + n, height: 600, channels: 3, background: "#abc" } }).png().toBuffer();
const enviar = async (metodo, p, { archivo = foto, nombre = "c.png", cab = {} } = {}) => {
  let body = JSON.stringify(p);
  if (metodo === "transferencia") {
    body = new FormData();
    for (const [k, v] of Object.entries(p)) body.set(k, String(v));
    if (archivo) body.set("comprobante", new File([archivo], nombre));
  }
  const r = await fetch(`${WEB}/api/inscripcion/${metodo}`, { method: "POST", body, headers: { origin: WEB, ...cab } });
  return { status: r.status, ...(await r.json()) };
};
const volver = (id, tx) => fetch(`${WEB}/api/pagos/payphone/retorno?id=${tx}&clientTransactionId=${id}`, { redirect: "manual" });
const avisar = async (b) => (await fetch(`${WEB}/api/pagos/payphone/NotificacionPago`, { method: "POST", body: JSON.stringify(b) })).json();
const fila = async (id) => (await sql("select * from inscripciones where id = $1", [id]))[0];
const contar = async (correo) => (await sql("select 1 from inscripciones where correo = $1", [correo])).length;
const comprobantes = async () => (await sql("select 1 from comprobantes").catch(() => [])).length;
/** Hace fallar la base al insertar o al actualizar, como si Neon no respondiera. */
const romper = (evento) => sql(`create or replace function fallar() returns trigger language plpgsql as $f$ begin raise exception 'base caída'; end $f$; create trigger falla before ${evento} on inscripciones for each statement execute function fallar()`);
const arreglar = () => sql("drop trigger if exists falla on inscripciones");

const casos = [];
const caso = (t, f) => casos.push([t, f]);

caso("20 envíos simultáneos de la misma transferencia crean una sola fila y un solo archivo", async () => {
  const p = persona(), antes = await comprobantes();
  await sim({ limpiarLimites: true });
  const rs = await Promise.all(Array.from({ length: 20 }, () => enviar("transferencia", p)));
  assert.ok(rs.filter((r) => r.ok).length >= 1);
  assert.ok(rs.every((r) => r.ok || r.procesando));
  assert.equal(await contar(p.correo), 1);
  assert.equal(await comprobantes(), antes + 1);
  const f = await fila(rs.find((r) => r.ok).id);
  assert.equal(f.estado, "sin_verificar");
});
caso("doble clic con tarjeta: un solo cobro preparado y el mismo enlace al repetir", async () => {
  const p = persona(), antes = (await sim()).prepares;
  await Promise.all(Array.from({ length: 8 }, () => enviar("tarjeta", p)));
  const a = await enviar("tarjeta", p), b = await enviar("tarjeta", p);
  assert.match(a.pago, /^https:\/\/pay\.payphone/);
  assert.equal(a.pago, b.pago);
  const s = await sim();
  assert.equal(s.prepares, antes + 1);
  assert.equal(await contar(p.correo), 1);
  assert.deepEqual([s.ultimo.amount, s.ultimo.amountWithTax, s.ultimo.tax, s.ultimo.currency], [5000, 4348, 652, "USD"]);
});
caso("dos ventanas con el mismo correo no abren dos cobros", async () => {
  const p = persona();
  const rs = await Promise.all([enviar("tarjeta", p), enviar("tarjeta", { ...p, intento: randomUUID(), turnstile: `humano-${randomUUID()}` })]);
  assert.equal(rs.filter((r) => r.ok).length, 1);
  assert.equal(await contar(p.correo), 1);
});
caso("pago aprobado queda Verificado; confirmarlo muchas veces no lo repite", async () => {
  const p = persona(), { id } = await enviar("tarjeta", p), { id: tx } = await sim({ pagar: id }), antes = (await sim()).confirms;
  const rs = await Promise.all([volver(id, tx), volver(id, tx), avisar({ ClientTransactionId: id, TransactionId: tx, StatusCode: 3 }), volver(id, tx)]);
  assert.equal(rs[0].status, 303);
  assert.equal((await sim()).confirms, antes + 1);
  const f = await fila(id);
  assert.deepEqual([f.estado, f.transaccion, f.autorizacion], ["verificado", String(tx), "W1"]);
  assert.equal((await avisar({ ClientTransactionId: id, TransactionId: tx })).ErrorCode, "333");
  const otra = await enviar("tarjeta", { ...p, intento: randomUUID(), turnstile: `humano-${randomUUID()}` });
  assert.equal(otra.status, 409);
});
caso("regreso o aviso falsos no verifican nada", async () => {
  const { id } = await enviar("tarjeta", persona());
  await volver(id, 123456);
  await avisar({ ClientTransactionId: id, TransactionId: 123456, StatusCode: 3, TransactionStatus: "Approved" });
  assert.equal((await fila(id)).estado, "pago_en_proceso");
  const { id: tx } = await sim({ pagar: id });
  await volver(id, tx);
  assert.equal((await fila(id)).estado, "verificado", "un id falso previo no bloquea el pago real");
});
caso("el pago de otra persona no sirve para la mía", async () => {
  const a = await enviar("tarjeta", persona()), b = await enviar("tarjeta", persona());
  const { id: tx } = await sim({ pagar: a.id });
  await volver(b.id, tx);
  assert.equal((await fila(b.id)).estado, "pago_en_proceso");
});
caso("monto o moneda distintos quedan Por revisar", async () => {
  for (const con of [{ amount: 100 }, { currency: "COP" }]) {
    const { id } = await enviar("tarjeta", persona());
    await volver(id, (await sim({ pagar: id, con })).id);
    assert.equal((await fila(id)).estado, "por_revisar");
  }
});
caso("precio enviado desde el navegador se ignora", async () => {
  await enviar("tarjeta", persona({ amount: 1, monto: 1, precio: 1 }));
  assert.equal((await sim()).ultimo.amount, 5000);
});
caso("cancelar permite reintentar; una llave falsa no cancela", async () => {
  await sim({ limpiarLimites: true });
  const p = persona(), { id } = await enviar("tarjeta", p), url = (await sim()).ultimo.cancellationUrl;
  await fetch(url.replace(/t=.*/, "t=falsa"), { redirect: "manual" });
  assert.equal((await fila(id)).estado, "pago_en_proceso");
  await fetch(url, { redirect: "manual" });
  assert.equal((await fila(id)).estado, "cancelado");
  assert.equal((await enviar("tarjeta", p)).nuevoIntento, true);
  assert.equal((await enviar("tarjeta", { ...p, intento: randomUUID(), turnstile: `humano-${randomUUID()}` })).ok, true);
});
caso("la base falla después del pago: se guarda y se completa luego", async () => {
  const { id } = await enviar("tarjeta", persona()), { id: tx } = await sim({ pagar: id, });
  await romper("update");
  await volver(id, tx);
  assert.equal((await fila(id)).estado, "pago_en_proceso");
  await arreglar();
  assert.equal((await fetch(`${WEB}/api/tareas/sincronizar`)).status, 401);
  await fetch(`${WEB}/api/tareas/sincronizar`, { headers: { authorization: "Bearer cron-pruebas" } });
  assert.equal((await fila(id)).estado, "verificado");
});
caso("Payphone no responde al volver: se resuelve al consultar el estado", async () => {
  const { id } = await enviar("tarjeta", persona()), { id: tx } = await sim({ pagar: id });
  await sim({ falla: { payphone: true } });
  const r = await volver(id, tx);
  await sim({ falla: {} });
  const e = await fetch(WEB + "/api/inscripcion/estado" + new URL(r.headers.get("location")).search);
  assert.equal((await e.json()).estado, "verificado");
});
caso("base caída antes de pagar: no se abre ningún cobro", async () => {
  await romper("insert");
  const antes = (await sim()).prepares, p = persona();
  assert.equal((await enviar("tarjeta", p)).status, 503);
  assert.equal((await enviar("transferencia", { ...p, correo: `z${p.correo}`, turnstile: `humano-${randomUUID()}` })).status, 503);
  await arreglar();
  assert.equal((await sim()).prepares, antes);
});
caso("conexión cortada justo después de guardar: reintentar no duplica", async () => {
  await sim({ falla: { cortarGuardado: true } });
  const p = persona();
  assert.equal((await enviar("transferencia", p, { archivo: await nuevaFoto() })).status, 503);
  assert.equal((await enviar("transferencia", { ...p, turnstile: `humano-${randomUUID()}` }, { archivo: await nuevaFoto() })).ok, true);
  assert.equal(await contar(p.correo), 1);
});
caso("Redis caído: se rechaza en vez de arriesgar duplicados", async () => {
  await sim({ falla: { redis: true } });
  const p = persona();
  assert.equal((await enviar("tarjeta", p)).status, 503);
  await sim({ falla: {} });
  assert.equal(await contar(p.correo), 0);
});
const panel = async (clave = "panel-de-pruebas", origen = WEB) => {
  const r = await fetch(`${WEB}/api/panel/entrar`, { method: "POST", headers: { origin: origen }, body: JSON.stringify({ clave }) });
  return { status: r.status, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0], completa: r.headers.get("set-cookie") ?? "" };
};
const mandar = async (cookie, cambio, origen = WEB) => (await fetch(`${WEB}/api/panel/inscrito`, { method: "POST", headers: { origin: origen, cookie }, body: JSON.stringify(cambio) })).status;
const ver = (ruta, cookie = "") => fetch(WEB + ruta, { headers: { cookie }, redirect: "manual" });
caso("panel: sin contraseña no se ve ni se cambia nada", async () => {
  const p = persona(), { id } = await enviar("transferencia", p, { archivo: await nuevaFoto() });
  for (const c of ["", "panel=9999999999.falsa", "panel=9999999999"]) {
    assert.equal((await ver("/api/panel/excel", c)).status, 401);
    assert.equal((await ver(`/api/panel/comprobante/${id}`, c)).status, 401);
    assert.equal(await mandar(c, { id, estado: "verificado" }), 401);
    assert.ok(!(await (await ver("/curso-ia/inscritos", c)).text()).includes(p.correo));
  }
  assert.equal((await panel("otra-clave-larga")).status, 401);
  assert.equal((await panel(undefined, "https://malo.com")).status, 403);
  assert.equal((await fila(id)).estado, "sin_verificar");
});
caso("panel: ver, verificar, anotar, cancelar y descargar", async () => {
  const p = persona({ nombre: "Rosa Panel" }), { id, resultado } = await enviar("transferencia", p, { archivo: await nuevaFoto() });
  const { cookie, completa } = await panel();
  assert.match(completa, /HttpOnly/i);
  assert.match(completa, /SameSite=strict/i);
  assert.ok((await (await ver("/curso-ia/inscritos", cookie)).text()).includes(p.correo));
  const c = await ver(`/api/panel/comprobante/${id}`, cookie);
  assert.equal(c.headers.get("content-type"), "image/jpeg");
  assert.equal((await sharp(Buffer.from(await c.arrayBuffer())).metadata()).format, "jpeg");
  assert.equal(await mandar(cookie, { id, estado: "verificado" }, "https://malo.com"), 403);
  assert.equal(await mandar(cookie, { id, estado: "verificado" }), 200);
  const f = await fila(id);
  assert.ok(f.estado === "verificado" && f.verificada);
  const q = new URL(resultado, WEB).search;
  assert.equal((await (await ver(`/api/inscripcion/estado${q}`)).json()).estado, "verificado", "la persona ve el cambio");
  assert.equal(await mandar(cookie, { id, nota: "'; drop table inscripciones; --" }), 200);
  assert.equal((await fila(id)).nota, "'; drop table inscripciones; --");
  assert.equal(await mandar(cookie, { id, estado: "inventado" }), 400);
  assert.equal(await mandar(cookie, { id: "IAAAAAAAAAAAAA", nota: "x" }), 404);
  const x = await ver("/api/panel/excel", cookie);
  assert.equal(Buffer.from(await x.arrayBuffer()).subarray(0, 2).toString(), "PK");
  assert.equal(await mandar(cookie, { id, estado: "cancelado" }), 200);
  assert.equal((await enviar("transferencia", { ...p, intento: randomUUID(), turnstile: `humano-${randomUUID()}` }, { archivo: await nuevaFoto() })).ok, true, "al cancelar, el correo queda libre");
});
caso("panel: un pago en proceso no se cambia y lo decidido a mano se respeta", async () => {
  const { cookie } = await panel(), { id } = await enviar("tarjeta", persona());
  assert.equal(await mandar(cookie, { id, estado: "verificado" }), 409);
  const { id: tx } = await sim({ pagar: id, con: { amount: 100 } });
  await volver(id, tx);
  assert.equal((await fila(id)).estado, "por_revisar");
  await mandar(cookie, { id, estado: "cancelado" });
  await volver(id, tx);
  await avisar({ ClientTransactionId: id, TransactionId: tx, StatusCode: 3 });
  assert.equal((await fila(id)).estado, "cancelado");
});
caso("panel: cancelar un pago en proceso libera el correo y no pierde un cobro tardío", async () => {
  await sim({ limpiarLimites: true });
  const { cookie } = await panel(), p = persona(), { id } = await enviar("tarjeta", p);
  assert.equal(await mandar(cookie, { id, estado: "cancelado" }), 200);
  assert.equal((await fila(id)).estado, "cancelado");
  assert.equal((await enviar("tarjeta", { ...p, intento: randomUUID(), turnstile: `humano-${randomUUID()}` })).ok, true);
  await volver(id, (await sim({ pagar: id })).id);
  assert.equal((await fila(id)).estado, "verificado");
});
caso("panel: probar contraseñas se frena", async () => {
  const rs = [];
  for (let i = 0; i < 10; i++) rs.push((await panel(`intento-numero-${i}`)).status);
  assert.deepEqual([rs[7], rs[8]], [401, 429]);
});
caso("archivos disfrazados, con código o vacíos se rechazan", async () => {
  await sim({ limpiarLimites: true });
  const pdf = (x) => Buffer.from(`%PDF-1.4\n${x}\n${" ".repeat(120)}\n%%EOF`);
  for (const [archivo, nombre] of [[Buffer.from("<script>alert(1)</script>".repeat(20)), "foto.png"], [Buffer.from("MZ" + "x".repeat(300)), "c.pdf"], [pdf("/OpenAction /JavaScript"), "c.pdf"], [Buffer.concat([foto.subarray(0, 60), Buffer.alloc(200)]), "c.png"], [null, ""]]) {
    const p = persona();
    assert.equal((await enviar("transferencia", p, { archivo, nombre })).status, 422);
    assert.equal(await contar(p.correo), 0);
  }
  assert.equal((await enviar("transferencia", persona(), { archivo: pdf("/Type /Catalog"), nombre: "c.pdf" })).ok, true);
});
caso("un archivo de más de 4 MB se rechaza", async () => {
  assert.equal((await enviar("transferencia", persona(), { archivo: Buffer.alloc(5_000_000) })).status, 413);
});
caso("el mismo comprobante en otra inscripción queda anotado", async () => {
  const archivo = await sharp({ create: { width: 777, height: 600, channels: 3, background: "#fed" } }).png().toBuffer();
  const a = await enviar("transferencia", persona(), { archivo }), b = await enviar("transferencia", persona(), { archivo });
  assert.match((await fila(b.id)).aviso, new RegExp(a.id));
});
caso("fórmulas y datos inválidos se rechazan", async () => {
  await sim({ limpiarLimites: true });
  for (const x of [{ nombre: '=HYPERLINK("http://x","a") b' }, { nombre: "Ana <script> x" }, { correo: "=a@b.com" }, { correo: "sin-arroba" }, { whatsapp: "12" }, { acepta: false }])
    assert.equal((await enviar("tarjeta", persona(x))).status, 422);
  assert.equal((await enviar("tarjeta", persona({ intento: "1" }))).status, 400);
});
caso("otro sitio, sin origen o un bot se rechazan", async () => {
  await sim({ limpiarLimites: true });
  assert.equal((await enviar("tarjeta", persona(), { cab: { origin: "https://malo.com" } })).status, 403);
  assert.equal((await fetch(`${WEB}/api/inscripcion/tarjeta`, { method: "POST", body: JSON.stringify(persona()) })).status, 403);
  assert.equal((await enviar("tarjeta", persona({ turnstile: "bot" }))).status, 403);
  assert.equal((await enviar("tarjeta", persona({ sitio_web: "http://spam" }))).status, 400);
});
caso("el estado ajeno no se puede consultar", async () => {
  const { resultado } = await enviar("transferencia", persona(), { archivo: await nuevaFoto() });
  const q = new URL(resultado, WEB).searchParams, ver = (ref, t) => fetch(`${WEB}/api/inscripcion/estado?ref=${ref}&t=${t}`);
  assert.equal((await ver(q.get("ref"), q.get("t"))).status, 200);
  assert.equal((await ver(q.get("ref"), "x".repeat(32))).status, 404);
});
caso("demasiados intentos se frenan", async () => {
  await sim({ limpiarLimites: true });
  const rs = [];
  for (let i = 0; i < 32; i++) rs.push((await enviar("tarjeta", persona({ nombre: "x" }))).status);
  assert.deepEqual([rs[29], rs[30]], [422, 429]);
  await sim({ limpiarLimites: true });
});
caso("un pago abandonado se cierra solo", async () => {
  const { id } = await enviar("tarjeta", persona());
  await sim({ desfase: 40 * 60_000 });
  await fetch(`${WEB}/api/tareas/sincronizar`, { headers: { authorization: "Bearer cron-pruebas" } });
  assert.equal((await fila(id)).estado, "cancelado");
  await sim({ desfase: 0 });
});
caso("4 de enero: abierto a las 16:59 y cerrado a las 17:00 de Galápagos", async () => {
  await sim({ limpiarLimites: true });
  const cierre = Date.parse("2027-01-04T23:00:00Z");
  await sim({ desfase: cierre - 60_000 - Date.now() });
  const ultimo = await enviar("tarjeta", persona());
  assert.equal(ultimo.ok, true);
  const { id: tx } = await sim({ pagar: ultimo.id, desfase: cierre - Date.now() + 1000 });
  await sim({ desfase: cierre - Date.now() + 1000 });
  assert.equal((await enviar("tarjeta", persona())).status, 410);
  assert.equal((await (await fetch(WEB + "/api/inscripcion/opciones")).json()).transferencia, null);
  await volver(ultimo.id, tx);
  assert.equal((await fila(ultimo.id)).estado, "verificado", "un pago iniciado a tiempo se respeta");
  await sim({ desfase: 0 });
});
const aula = async (codigo, origen = WEB) => {
  const r = await fetch(`${WEB}/api/aula/entrar`, { method: "POST", headers: { origin: origen }, body: JSON.stringify({ codigo }) });
  return { status: r.status, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0], completa: r.headers.get("set-cookie") ?? "" };
};
const bajar = (archivo, cookie = "", cab = {}) => fetch(`${WEB}/api/aula/archivo/${archivo}`, { headers: { cookie, ...cab }, redirect: "manual" });
caso("aula: sin código no hay páginas ni descargas", async () => {
  assert.equal((await bajar("D1-antecedentes.docx")).status, 401);
  assert.equal((await fetch(`${WEB}/curso-ia/aula/dia-1`, { redirect: "manual" })).status, 307);
  assert.equal((await aula("OTRO")).status, 401);
  assert.equal((await aula("ALUMNO-PRUEBA", "https://malo.com")).status, 403);
  assert.equal((await bajar("D1-antecedentes.docx", "aula=docente.9999999999.falsa")).status, 401);
});
caso("aula: participante descarga lo suyo, pero no el solucionario ni otros archivos", async () => {
  const { cookie, completa } = await aula(" alumno-prueba ");
  assert.match(completa, /HttpOnly/i);
  assert.equal((await bajar("D1-antecedentes.docx", cookie)).status, 200);
  assert.equal((await bajar("Docente-solucionario.docx", cookie)).status, 404);
  assert.equal((await bajar("..%2F..%2F..%2F.env.example", cookie)).status, 404);
  assert.equal((await bajar("Docente-solucionario.docx", cookie.replace("participante", "docente"))).status, 401);
  const html = await (await fetch(`${WEB}/curso-ia/aula/dia-1`, { headers: { cookie } })).text();
  assert.ok(html.includes("Completa la frase") && !html.includes("Pide que respondan en el chat"), "las notas del docente no se envían a participantes");
});
caso("aula: docente ve el solucionario y el audio se puede adelantar", async () => {
  const { cookie } = await aula("DOCENTE-PRUEBA");
  assert.equal((await bajar("Docente-solucionario.docx", cookie)).status, 200);
  const r = await bajar("D3-audio-reunion-simulada.mp3?ver=1", cookie, { range: "bytes=1000-1999" });
  assert.equal(r.status, 206);
  assert.equal((await r.arrayBuffer()).byteLength, 1000);
});
caso("aula: probar códigos al azar se frena", async () => {
  const rs = [];
  for (let i = 0; i < 12; i++) rs.push((await aula(`x${i}`)).status);
  assert.deepEqual([rs[9], rs[10]], [401, 429]);
});
caso("Redis no guarda correos y las cabeceras de seguridad están activas", async () => {
  assert.ok(!(await sim()).claves.some((k) => k.includes("@")));
  const { headers: h } = await fetch(WEB + "/curso-ia");
  assert.match(h.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(h.get("referrer-policy"), "origin-when-cross-origin");
  assert.equal(h.get("x-powered-by"), null);
});

let mal = 0;
for (const [t, f] of casos) {
  try {
    await sim({ limpiarLimites: true });
    await f();
    console.log(`  bien  ${t}`);
  } catch (e) {
    mal++;
    console.log(`  MAL   ${t}\n        ${String(e.message).split("\n").slice(0, 6).join("\n        ")}`);
    await arreglar().catch(() => undefined);
    await sim({ falla: {}, desfase: 0, limpiarLimites: true });
  }
}
console.log(`\n${casos.length - mal} de ${casos.length} pruebas pasaron.`);
web.kill();
await base.end();
process.exit(mal ? 1 : 0);
