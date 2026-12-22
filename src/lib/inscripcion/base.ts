import "server-only";
import { Pool, type PoolClient } from "pg";
import type { Archivo } from "./comprobante";
import { baseUrl, MONTO } from "./config";
import type { Datos, EstadoPublico } from "./publico";

/**
 * PostgreSQL (Neon) guarda los datos de cada inscripción y su comprobante.
 * Redis sigue decidiendo los pagos y evitando duplicados.
 */
export type Metodo = "tarjeta" | "transferencia";
export type Fila = {
  id: string;
  creada: Date;
  nombre: string;
  correo: string;
  whatsapp: string;
  metodo: Metodo;
  monto: number;
  estado: EstadoPublico;
  transaccion: string;
  autorizacion: string;
  verificada: Date | null;
  aviso: string;
  nota: string;
  comprobante: boolean;
};

const ESQUEMA = `
create table if not exists inscripciones (
  id text primary key,
  creada timestamptz not null default now(),
  nombre text not null,
  correo text not null,
  whatsapp text not null,
  metodo text not null check (metodo in ('tarjeta', 'transferencia')),
  monto integer not null,
  estado text not null check (estado in ('verificado', 'sin_verificar', 'pago_en_proceso', 'por_revisar', 'cancelado')),
  manual boolean not null default false,
  transaccion text not null default '',
  autorizacion text not null default '',
  verificada timestamptz,
  aviso text not null default '',
  nota text not null default ''
);
create index if not exists inscripciones_creada on inscripciones (creada desc);
create table if not exists comprobantes (
  id text primary key references inscripciones (id) on delete cascade,
  tipo text not null,
  contenido bytea not null
);`;

let pool: Pool | null = null;
let lista: Promise<void> | null = null;

function conexiones() {
  if (!pool) {
    pool = new Pool({ connectionString: baseUrl(), max: 4, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10_000, query_timeout: 15_000 });
    // Neon se duerme sin uso y corta conexiones libres: no debe tumbar el servidor.
    pool.on("error", () => undefined);
  }
  return pool;
}

async function enTransaccion<T>(tarea: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await conexiones().connect();
  let rota = false;
  try {
    await c.query("begin");
    const r = await tarea(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => (rota = true));
    throw e;
  } finally {
    c.release(rota);
  }
}

/** Crea las tablas la primera vez. El candado evita que dos servidores lo hagan a la vez. */
function preparar() {
  lista ??= enTransaccion(async (c) => {
    const { rows } = await c.query("select to_regclass('inscripciones') is not null and to_regclass('comprobantes') is not null as hay");
    if (rows[0].hay) return;
    await c.query("select pg_advisory_xact_lock(724001)");
    await c.query(ESQUEMA);
  }).catch((e) => {
    lista = null;
    throw e;
  });
  return lista;
}

async function consultar<T extends object>(texto: string, valores: unknown[] = []) {
  await preparar();
  return conexiones().query<T>(texto, valores);
}

export const probarBase = () => consultar("select 1 from inscripciones limit 1");

/** Guarda la inscripción y su comprobante juntos, o nada. Repetirlo no crea otra. */
export async function agregar(id: string, datos: Datos, metodo: Metodo, estado: EstadoPublico, archivo?: Archivo, aviso = "") {
  await preparar();
  await enTransaccion(async (c) => {
    const { rowCount } = await c.query(
      `insert into inscripciones (id, nombre, correo, whatsapp, metodo, monto, estado, aviso)
       values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (id) do nothing`,
      [id, datos.nombre, datos.correo, datos.whatsapp, metodo, MONTO.total, estado, aviso],
    );
    if (rowCount && archivo) await c.query("insert into comprobantes (id, tipo, contenido) values ($1, $2, $3)", [id, archivo.tipo, archivo.contenido]);
  });
}

/** Refleja lo que decidió Payphone. Si ya cambiaste el estado a mano, lo respeta y deja un aviso. */
export async function actualizar(id: string, estado: EstadoPublico, extra: { transaccion?: number; autorizacion?: string; nota?: string } = {}) {
  const { rowCount } = await consultar(
    `update inscripciones set
       transaccion = case when $3 <> '' then $3 else transaccion end,
       autorizacion = case when $4 <> '' then $4 else autorizacion end,
       aviso = case when manual and estado <> $2 and $2 = 'verificado' then 'Payphone confirmó este pago' when $5 <> '' then $5 else aviso end,
       verificada = case when manual then verificada when $2 = 'verificado' then coalesce(verificada, now()) else null end,
       estado = case when manual then estado else $2 end
     where id = $1`,
    [id, estado, extra.transaccion ? String(extra.transaccion) : "", extra.autorizacion ?? "", extra.nota ?? ""],
  );
  if (!rowCount) throw new Error("La inscripción todavía no está en la base");
}

export async function cambiarAMano(id: string, estado: EstadoPublico) {
  const { rowCount } = await consultar(
    `update inscripciones set estado = $2, manual = true, verificada = case when $2 = 'verificado' then coalesce(verificada, now()) else null end
     where id = $1 and estado <> 'pago_en_proceso'`,
    [id, estado],
  );
  return (rowCount ?? 0) > 0;
}

export async function anotar(id: string, nota: string) {
  return ((await consultar("update inscripciones set nota = $2 where id = $1", [id, nota])).rowCount ?? 0) > 0;
}

export async function listar() {
  const { rows } = await consultar<Fila>(
    `select i.id, creada, nombre, correo, whatsapp, metodo, monto, estado, transaccion, autorizacion, verificada, aviso, nota, c.id is not null as comprobante
     from inscripciones i left join comprobantes c on c.id = i.id order by creada desc, i.id limit 2000`,
  );
  return rows;
}

export async function leerComprobante(id: string) {
  const { rows } = await consultar<{ tipo: string; contenido: Buffer }>("select tipo, contenido from comprobantes where id = $1", [id]);
  return rows[0] ?? null;
}
