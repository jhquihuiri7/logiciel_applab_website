/**
 * Se carga antes de Next con NODE_OPTIONS=--import. Sustituye Google, Payphone,
 * Cloudflare y Redis por versiones en memoria. No se usa en producción.
 */
import { createServer } from "node:http";
import { setTimeout as dormir } from "node:timers/promises";

if (process.env.PRUEBA_PUERTO && !globalThis.__sim && process.argv.some((a) => a === "start")) {
  const s = (globalThis.__sim = { kv: new Map(), hoja: [["ID"]], archivos: [], pagos: new Map(), prepares: 0, confirms: 0, falla: {}, desfase: 0, siguiente: 9000 });
  const original = globalThis.fetch;
  const ahora = Date.now.bind(Date);
  Date.now = () => ahora() + s.desfase;
  const R = (v, status = 200) => Response.json(v, { status });
  const vivo = (k) => {
    const e = s.kv.get(k);
    if (e && e.vence && e.vence < Date.now()) s.kv.delete(k);
    return s.kv.get(k);
  };
  function redis([op, k, ...a]) {
    const seg = () => (a.includes("EX") ? Date.now() + Number(a[a.indexOf("EX") + 1]) * 1000 : 0);
    if (op === "GET") return vivo(k)?.v ?? null;
    if (op === "SET") {
      if (a.includes("NX") && vivo(k)) return null;
      s.kv.set(k, { v: a[0], vence: seg() });
      return "OK";
    }
    if (op === "DEL") return Number(s.kv.delete(k));
    if (op === "INCR") {
      const n = Number(vivo(k)?.v ?? 0) + 1;
      s.kv.set(k, { v: n, vence: vivo(k)?.vence ?? 0 });
      return n;
    }
    if (op === "EXPIRE") return 1;
    if (op === "EVAL") return vivo(a[1])?.v === a[2] ? Number(s.kv.delete(a[1])) : 0;
    const c = s.kv.get(k)?.v ?? new Set();
    if (op === "SMEMBERS") return [...c];
    if (op === "SADD") c.add(a[0]);
    if (op === "SREM") c.delete(a[0]);
    s.kv.set(k, { v: c });
    return 1;
  }
  globalThis.fetch = async (entrada, o = {}) => {
    const u = new URL(typeof entrada === "string" ? entrada : entrada.url ?? entrada);
    const h = u.hostname;
    if (h === "redis.prueba") {
      if (s.falla.redis) throw new Error("redis caído");
      return R({ result: redis(JSON.parse(o.body)) });
    }
    if (h === "oauth2.googleapis.com") return R({ access_token: "a", expires_in: 3600 });
    if (h === "challenges.cloudflare.com") {
      const { response } = JSON.parse(o.body);
      const usado = s.kv.has(`ts:${response}`);
      s.kv.set(`ts:${response}`, { v: 1 });
      return R({ success: response.startsWith("humano") && !usado, action: "inscripcion", hostname: "localhost" });
    }
    if (h === "www.googleapis.com") {
      await dormir(120);
      if (s.falla.google) return R({}, 500);
      s.archivos.push(Buffer.from(o.body).toString("latin1").match(/"name":"([^"]+)"/)[1]);
      return R({ id: `archivo${s.archivos.length}` });
    }
    if (h === "sheets.googleapis.com") {
      await dormir(60);
      if (s.falla.google || (s.falla.actualizar && u.pathname.endsWith(":batchUpdate"))) return R({}, 500);
      if (u.pathname.endsWith(":append")) {
        if (u.searchParams.get("valueInputOption") !== "RAW") throw new Error("Debe ser RAW");
        s.hoja.push(JSON.parse(o.body).values[0]);
        if (s.falla.cortarAppend) {
          s.falla.cortarAppend = false;
          throw new Error("conexión cortada después de guardar");
        }
        return R({});
      }
      if (u.pathname.endsWith(":batchUpdate")) {
        for (const { range, values } of JSON.parse(o.body).data) {
          const [, c, n] = range.match(/!([A-M])(\d+)/);
          values[0].forEach((v, i) => (s.hoja[n - 1][c.charCodeAt(0) - 65 + i] = v));
        }
        return R({});
      }
      return R({ values: s.hoja.slice(1).map((f) => f.slice(0, 8)) });
    }
    if (h === "pay.payphonetodoesposible.com") {
      const b = JSON.parse(o.body);
      await dormir(80);
      if (s.falla.payphone) return R({ message: "error" }, 500);
      if (u.pathname.endsWith("/Prepare")) {
        s.prepares++;
        s.ultimo = b;
        return R({ paymentId: "p", payWithCard: `https://pay.payphonetodoesposible.com/Anonymous/Index?paymentId=${b.clientTransactionId}` });
      }
      s.confirms++;
      const p = s.pagos.get(b.id);
      return p && p.clientTransactionId === b.clientTxId ? R(p) : R({ message: "La transacción no existe", errorCode: 20 }, 400);
    }
    return original(entrada, o);
  };
  createServer(async (req, res) => {
    let t = "";
    for await (const c of req) t += c;
    const b = t ? JSON.parse(t) : {};
    if (b.pagar) {
      const id = s.siguiente++;
      s.pagos.set(id, { statusCode: 3, amount: 5000, currency: "USD", authorizationCode: "W1", transactionId: id, clientTransactionId: b.pagar, ...b.con });
      return res.end(JSON.stringify({ id }));
    }
    if (b.falla) s.falla = b.falla;
    if (b.desfase !== undefined) s.desfase = b.desfase;
    if (b.celda) s.hoja.find((f) => f[0] === b.celda[0])[b.celda[1]] = b.celda[2];
    if (b.limpiarLimites) for (const k of s.kv.keys()) if (k.startsWith("limite:")) s.kv.delete(k);
    res.end(JSON.stringify({ hoja: s.hoja.slice(1), archivos: s.archivos, prepares: s.prepares, confirms: s.confirms, ultimo: s.ultimo, claves: [...s.kv.keys()] }));
  }).listen(Number(process.env.PRUEBA_PUERTO), "127.0.0.1");
}
