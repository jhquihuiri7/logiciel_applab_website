import "server-only";

/** fetch con tiempo límite y sin caché. */
export const pedir = (url: string, opciones: RequestInit = {}, ms = 8000) =>
  fetch(url, { ...opciones, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(ms) });

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Registro técnico sin datos personales: solo código de inscripción y motivo. */
export function registrar(evento: string, id: string | null, error?: unknown) {
  const motivo = error instanceof Error ? `${error.name}: ${error.message}`.slice(0, 200) : undefined;
  console.error(JSON.stringify({ evento, id, motivo }));
}
