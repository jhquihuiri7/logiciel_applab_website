import "server-only";
import { redis } from "./config";
import { pedir } from "./red";

/**
 * Redis guarda el estado real de cada inscripción y los candados que impiden
 * duplicados. La base de datos es el registro; no se usa para decidir pagos.
 */
async function orden<T>(...args: (string | number)[]): Promise<T> {
  const { url, token } = redis();
  const r = await pedir(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args.map(String)),
  }, 5000);
  const cuerpo = (await r.json()) as { result?: T; error?: string };
  if (!r.ok || cuerpo.error) throw new Error("Redis no respondió bien");
  return cuerpo.result as T;
}

export type Inscripcion = {
  id: string;
  metodo: "tarjeta" | "transferencia";
  estado: "creando" | "pago_en_proceso" | "verificado" | "sin_verificar" | "cancelado" | "por_revisar";
  /** Huella del correo; no se guarda el correo. */
  correo: string;
  creada: number;
  pagoUrl?: string;
  transaccion?: number;
  autorizacion?: string;
  nota?: string;
  /** Decidida en el panel de inscritos: Payphone ya no la cambia. */
  manual?: true;
};

const DIAS = 86400;
const clave = (id: string) => `insc:${id}`;

export async function leerInscripcion(id: string) {
  const v = await orden<string | null>("GET", clave(id));
  return v ? (JSON.parse(v) as Inscripcion) : null;
}

export const guardarInscripcion = (i: Inscripcion) =>
  orden("SET", clave(i.id), JSON.stringify(i), "EX", 180 * DIAS);

/** Crea la inscripción solo si no existe. Es atómico: de dos clics simultáneos, gana uno. */
export const reservarInscripcion = async (i: Inscripcion) =>
  (await orden<string | null>("SET", clave(i.id), JSON.stringify(i), "NX", "EX", 90)) === "OK";

export const borrarInscripcion = (id: string) => orden("DEL", clave(id));

/** Candado con dueño: solo quien lo tomó puede soltarlo. */
export async function conCandado<T>(nombre: string, segundos: number, tarea: () => Promise<T>): Promise<T | null> {
  const dueno = crypto.randomUUID();
  if ((await orden<string | null>("SET", `candado:${nombre}`, dueno, "NX", "EX", segundos)) !== "OK") return null;
  try {
    return await tarea();
  } finally {
    await orden(
      "EVAL",
      "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",
      1,
      `candado:${nombre}`,
      dueno,
    ).catch(() => undefined);
  }
}

/** Inscripción vigente de un correo. */
export const leerPorCorreo = (huella: string) => orden<string | null>("GET", `correo:${huella}`);
export const ligarCorreo = (huella: string, id: string) => orden("SET", `correo:${huella}`, id, "EX", 180 * DIAS);

/** Devuelve el id que ya usó este archivo, o null si es la primera vez. */
export async function marcarArchivo(huella: string, id: string) {
  if ((await orden<string | null>("SET", `archivo:${huella}`, id, "NX", "EX", 180 * DIAS)) === "OK") return null;
  const previo = await orden<string | null>("GET", `archivo:${huella}`);
  return previo && previo !== id ? previo : null;
}

/** true si aún puede intentar. */
export async function dentroDelLimite(quien: string, maximo: number, segundos: number) {
  const k = `limite:${quien}:${Math.floor(Date.now() / 1000 / segundos)}`;
  const n = await orden<number>("INCR", k);
  if (n === 1) await orden("EXPIRE", k, segundos);
  return n <= maximo;
}

/** Pendientes: cambios por escribir en la base y pagos con tarjeta sin cerrar. */
export const anotarPendiente = (id: string) => orden("SADD", "pendientes", id);
export const quitarPendiente = (id: string) => orden("SREM", "pendientes", id);
export const listarPendientes = () => orden<string[]>("SMEMBERS", "pendientes");

export const probarRedis = () => orden("GET", "prueba");
