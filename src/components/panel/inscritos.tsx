"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Download, FileText, LogOut, RefreshCw, Search } from "lucide-react";
import { COLOR_ESTADO, ESTADO_TEXTO, type EstadoPublico } from "@/lib/inscripcion/publico";
import { cn } from "@/lib/utils";

type Fila = {
  id: string; creada: string; nombre: string; correo: string; whatsapp: string; metodo: "tarjeta" | "transferencia"; monto: number;
  estado: EstadoPublico; transaccion: string; autorizacion: string; verificada: string; aviso: string; nota: string; comprobante: boolean;
};

const ORDEN: EstadoPublico[] = ["sin_verificar", "por_revisar", "verificado", "pago_en_proceso", "cancelado"];
const boton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#1A1426]/25 bg-white px-4 text-[15px] font-medium text-[#1A1426] transition-colors hover:border-[#1A1426] hover:text-[#1A1426] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426] disabled:opacity-60";
const fuerte = "border-[var(--ia-accent)] bg-[var(--ia-accent)] text-white hover:border-[#1A1426] hover:bg-[#1A1426] hover:text-white";

export default function Inscritos({ filas, conBase }: { filas: Fila[]; conBase: boolean }) {
  const router = useRouter();
  const [cargando, iniciar] = useTransition();
  const [filtro, setFiltro] = useState<EstadoPublico | "todos">("todos");
  const [texto, setTexto] = useState("");
  const q = texto.trim().toLowerCase();
  const visibles = filas.filter((f) => (filtro === "todos" || f.estado === filtro) && (!q || `${f.id} ${f.nombre} ${f.correo} ${f.whatsapp}`.toLowerCase().includes(q)));
  const cobrado = filas.filter((f) => f.estado === "verificado").reduce((s, f) => s + f.monto, 0) / 100;
  const salir = async () => {
    await fetch("/api/panel/entrar", { method: "DELETE" }).catch(() => undefined);
    router.refresh();
  };

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <p className="mr-auto px-1 text-[16px] text-[#4A4650]">
          {conBase ? `Verificados: ${filas.filter((f) => f.estado === "verificado").length} · Cobrado: $${cobrado.toFixed(2)}` : "Todavía no hay conexión con la base de inscritos."}
        </p>
        {conBase && (
          <>
            <button type="button" onClick={() => iniciar(() => router.refresh())} disabled={cargando} className={boton}><RefreshCw aria-hidden="true" className={cn("size-4", cargando && "animate-spin")} /> Actualizar</button>
            <a href="/api/panel/excel" className={boton}><Download aria-hidden="true" className="size-4" /> Descargar Excel</a>
          </>
        )}
        <button type="button" onClick={salir} className={boton}><LogOut aria-hidden="true" className="size-4" /> Salir</button>
      </div>
      {conBase && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {(["todos", ...ORDEN] as const).map((e) => {
              const n = e === "todos" ? filas.length : filas.filter((f) => f.estado === e).length;
              return (
                <button key={e} type="button" aria-pressed={filtro === e} onClick={() => setFiltro(e)} className={cn(boton, filtro === e && "border-[#1A1426] bg-[#1A1426] text-white hover:text-white")}>
                  {e === "todos" ? "Todos" : ESTADO_TEXTO[e]} <span className="tabular-nums">{n}</span>
                </button>
              );
            })}
            <label className="relative min-w-[220px] flex-1">
              <span className="sr-only">Buscar por nombre, correo, WhatsApp o código</span>
              <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#59565F]" />
              <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar" className="h-11 w-full rounded-full border border-[#8A8791] bg-white pl-11 pr-4 text-[16px] outline-none focus:border-[var(--ia-accent)] focus:ring-2 focus:ring-[#9E06E4]/20" />
            </label>
          </div>
          <ul className="mt-4 grid gap-3">
            {visibles.map((f) => <Tarjeta key={f.id} f={f} />)}
          </ul>
          {!visibles.length && <p className="mt-4 rounded-[20px] bg-white p-8 text-center text-[16px] text-[#4A4650]">{filas.length ? "Nadie coincide con esa búsqueda." : "Aún no hay inscripciones. Aparecerán aquí cuando alguien se inscriba."}</p>}
        </>
      )}
    </>
  );
}

function Tarjeta({ f }: { f: Fila }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [nota, setNota] = useState(f.nota);
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState("");

  const guardar = (cambio: { estado: EstadoPublico } | { nota: string }) =>
    iniciar(async () => {
      setError("");
      setConfirmar(false);
      try {
        const r = await fetch("/api/panel/inscrito", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: f.id, ...cambio }) });
        const v = (await r.json()) as { ok: boolean; mensaje?: string };
        if (!v.ok) return setError(v.mensaje ?? "No se pudo guardar.");
        router.refresh();
      } catch {
        setError("Se cortó la conexión. Inténtalo de nuevo.");
      }
    });

  const color = COLOR_ESTADO[f.estado];
  return (
    <li className="grid gap-x-8 gap-y-4 rounded-[20px] bg-white p-5 lg:grid-cols-[1.25fr_1fr_1.3fr]">
      <div className="min-w-0">
        <span style={{ background: color.fondo, color: color.letra }} className={cn("inline-block rounded-full border px-3 py-1 text-[14px] font-semibold", f.estado === "verificado" ? "border-[#1A1426]/30" : "border-transparent")}>{ESTADO_TEXTO[f.estado]}</span>
        <h2 className="mt-2.5 break-words text-[19px] font-semibold leading-[1.3]">{f.nombre}</h2>
        <p className="mt-1 break-all text-[15px]"><a href={`mailto:${f.correo}`} className="underline underline-offset-2">{f.correo}</a></p>
        <p className="mt-1 text-[15px]"><a href={`https://wa.me/${f.whatsapp}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">WhatsApp {f.whatsapp}</a></p>
      </div>
      <dl className="grid content-start gap-1 text-[15px] leading-[1.5] text-[#4A4650] [&_dt]:inline [&_dd]:inline [&_dd]:text-[#1A1426]">
        <div><dt>Pago: </dt><dd>{f.metodo === "tarjeta" ? "Tarjeta" : "Transferencia"}, ${(f.monto / 100).toFixed(2)}</dd></div>
        <div><dt>Fecha: </dt><dd className="tabular-nums">{f.creada}</dd></div>
        {f.verificada && <div><dt>Verificada: </dt><dd className="tabular-nums">{f.verificada}</dd></div>}
        <div><dt>Código: </dt><dd className="break-all">{f.id}</dd></div>
        {f.transaccion && <div><dt>Payphone: </dt><dd>{f.transaccion}{f.autorizacion && `, autorización ${f.autorizacion}`}</dd></div>}
      </dl>
      <div className="min-w-0">
        {f.aviso && <p className="mb-3 rounded-xl bg-[#F3EEF9] px-3.5 py-2.5 text-[15px] font-medium">{f.aviso}</p>}
        <div className="flex flex-wrap gap-2">
          {f.comprobante && <a href={`/api/panel/comprobante/${f.id}`} target="_blank" rel="noopener noreferrer" className={boton}><FileText aria-hidden="true" className="size-4" /> Ver comprobante</a>}
          {f.estado !== "pago_en_proceso" && f.estado !== "verificado" && <button type="button" disabled={pendiente} onClick={() => guardar({ estado: "verificado" })} className={cn(boton, fuerte)}>Marcar verificado</button>}
          {f.estado === "verificado" && <button type="button" disabled={pendiente} onClick={() => guardar({ estado: "sin_verificar" })} className={boton}>Quitar verificación</button>}
          {f.estado !== "cancelado" && !confirmar && <button type="button" disabled={pendiente} onClick={() => setConfirmar(true)} className={boton}>Cancelar inscripción</button>}
        </div>
        {confirmar && (
          <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
            <span className="mr-1">{f.estado === "pago_en_proceso" ? "¿Cancelar este intento de pago? El correo queda libre para inscribirse otra vez." : "¿Cancelar esta inscripción? No devuelve el dinero."}</span>
            <button type="button" onClick={() => guardar({ estado: "cancelado" })} className={cn(boton, "border-[#B01F26] text-[#B01F26] hover:text-[#B01F26]")}>Sí, cancelar</button>
            <button type="button" onClick={() => setConfirmar(false)} className={boton}>No</button>
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Nota sobre {f.nombre}</span>
            <input value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} placeholder="Agregar una nota" className="h-11 w-full rounded-xl border border-[#8A8791] px-3.5 text-[15px] outline-none focus:border-[var(--ia-accent)] focus:ring-2 focus:ring-[#9E06E4]/20" />
          </label>
          {nota.trim() !== f.nota && <button type="button" disabled={pendiente} onClick={() => guardar({ nota })} className={boton}>Guardar</button>}
        </div>
        {error && <p role="alert" className="mt-2 text-[15px] text-[#B01F26]">{error}</p>}
      </div>
    </li>
  );
}
