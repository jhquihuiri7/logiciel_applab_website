"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Clock, Copy, Download, FileArchive, FileAudio, FileSpreadsheet, FileText, Hand, MousePointerClick, Presentation, Route } from "lucide-react";
import { cn } from "@/lib/utils";
import { sora } from "@/components/curso-ia/fonts";
import { enlace, RECURSOS, type RecursoId } from "@/lib/aula/recursos";
import type { Dia, HerramientaId } from "./dias";
import Escenario from "./escenario";
import { RECORRIDOS, type RecorridoId } from "./recorridos-datos";

import { HERRAMIENTAS, pasosDe, type PasoGuia } from "./pasos-guia";

const RecorridoGuiado = dynamic(() => import("./recorrido"), { ssr: false });
const Guia = dynamic(() => import("./guia"), { ssr: false });

export type Prompt = { id: string; dia: number; titulo: string; texto: string };

const tarjeta = "rounded-[20px] bg-white p-5 sm:p-7";
const titulo = cn(sora.className, "text-[20px] font-semibold tracking-[-0.02em]");

const ICONOS: Record<string, typeof FileText> = { mp3: FileAudio, xlsx: FileSpreadsheet, csv: FileSpreadsheet, zip: FileArchive, pptx: Presentation };

export function Descarga({ id }: { id: RecursoId }) {
  const r = RECURSOS[id];
  const ext = r.archivo.split(".").pop()!;
  const Icono = ICONOS[ext] ?? FileText;
  return (
    <a data-guia={`recurso-${id}`} href={enlace(id)} download={r.archivo} className="group flex items-center gap-4 rounded-2xl border border-[#D9CDE9] bg-white px-4 py-3.5 text-[#1A1426] transition-colors hover:border-[var(--ia-accent)] hover:text-[#1A1426]">
      <Icono aria-hidden="true" className="size-7 shrink-0 text-[var(--ia-accent)]" strokeWidth={1.6} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold leading-[1.35]">{r.nombre}</span>
        <span className="block text-[14px] text-[#59565F]">{r.detalle} · {ext === "docx" ? "Word" : ext === "xlsx" ? "Excel" : ext === "pptx" ? "PowerPoint" : ext.toUpperCase()}</span>
      </span>
      <Download aria-hidden="true" className="size-5 shrink-0 text-[#59565F] group-hover:text-[var(--ia-accent)]" />
    </a>
  );
}

function TarjetaPrompt({ p }: { p: Prompt }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <article className="rounded-2xl border border-[#D9CDE9] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-[16px] font-semibold" style={{ fontFamily: "inherit" }}><span className="text-[var(--ia-accent)]">{p.id}</span> {p.titulo}</h4>
        <button
          type="button"
          data-guia={`prompt-${p.id}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(p.texto);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2000);
            } catch {}
          }}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#1A1426] px-4 text-[14.5px] font-medium text-white hover:bg-[#3A1160]"
        >
          {copiado ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          <span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span>
        </button>
      </div>
      <p className="mt-3 whitespace-pre-line text-[15px] leading-[1.6] text-[#3B3742]">{p.texto}</p>
    </article>
  );
}

const ASISTENTES = [
  ["ChatGPT", "chatgpt", "https://chatgpt.com"],
  ["Gemini", "gemini", "https://gemini.google.com"],
  ["Claude", "claude", "https://claude.ai"],
  ["Qwen", "qwen", "https://chat.qwen.ai"],
  ["DeepSeek", "deepseek", "https://chat.deepseek.com"],
];

/** Enlaces a los sitios oficiales. Sin `ids`, los cinco asistentes. */
function Accesos({ ids }: { ids?: HerramientaId[] }) {
  const lista = ids ? ids.map((id) => [HERRAMIENTAS[id].nombre, id, HERRAMIENTAS[id].href]) : ASISTENTES;
  return (
    <ul data-guia={ids ? undefined : "abre"} aria-label={ids ? "Otras herramientas" : "Asistentes, sitios oficiales"} className="flex w-fit flex-wrap gap-2">
      {lista.map(([nombre, logo, href]) => (
        <li key={logo}>
          <a data-guia={ids ? `abre-${logo}` : undefined} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-[#D9CDE9] bg-white px-4 text-[15px] font-medium text-[#1A1426] transition-colors hover:border-[var(--ia-accent)] hover:text-[#1A1426]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/curso-ia/herramientas/${logo}.svg`} alt="" width={20} height={20} className="size-5" />
            {nombre}
            <ArrowUpRight aria-hidden="true" className="size-4 text-[#59565F]" />
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Preparación previa al día 1: sale en la portada del aula y en el primer tema. */
export function AntesDeClase({ className }: { className?: string }) {
  return (
    <section aria-labelledby="antes-titulo" className={cn(tarjeta, className)}>
      <div data-guia="antes">
        <h2 id="antes-titulo" className={titulo}>Antes de la primera clase</h2>
        <p className="mt-2 text-[16px] leading-[1.5] text-[#4A4650]">Hazlo con calma en tu casa u oficina: unos 20 minutos.</p>
      </div>
      <div className="mt-4 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div>
          <p className="text-[16.5px] leading-[1.5]"><b className="font-semibold">1. Resuelve la prueba inicial.</b> Guárdala: la repetirás el viernes.</p>
          <div className="mt-3"><Descarga id="prueba" /></div>
        </div>
        <div>
          <p className="text-[16.5px] leading-[1.5]"><b className="font-semibold">2. Crea tu cuenta en dos asistentes.</b> Basta la versión gratuita.</p>
          <div className="mt-3"><Accesos /></div>
        </div>
        <p className="text-[16.5px] leading-[1.5] lg:col-span-2"><b className="font-semibold">3. Crea en Google Drive una carpeta llamada «Taller IA».</b> Ahí guardarás todo lo de la semana.</p>
      </div>
    </section>
  );
}

/** Marcas de avance de esta persona, en este navegador. */
function useHechos(slug: string) {
  const clave = `aula:${slug}`;
  const [hechos, setHechos] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(clave) ?? "[]");
      if (Array.isArray(v)) setHechos(v.filter((x) => typeof x === "string"));
    } catch {}
  }, [clave]);
  const poner = (id: string, si?: boolean) =>
    setHechos((h) => {
      const quitar = si === undefined ? h.includes(id) : !si;
      const n = h.filter((x) => x !== id);
      if (!quitar) n.push(id);
      try {
        localStorage.setItem(clave, JSON.stringify(n));
      } catch {}
      return n;
    });
  return { hechos, poner };
}

export default function DiaAula({ dia, prompts, docente, siguiente }: { dia: Dia; prompts: Prompt[]; docente: boolean; siguiente?: Pick<Dia, "slug" | "n" | "titulo"> }) {
  const [lugar, setLugar] = useState({ tema: 0, paso: 0 });
  const [recorrido, setRecorrido] = useState<RecorridoId | null>(null);
  const { hechos, poner } = useHechos(dia.slug);
  const [guia, setGuia] = useState<{ pasos: PasoGuia[]; k: number } | null>(null);
  const [visitados, setVisitados] = useState<number[]>([]);
  const practica = useRef<HTMLElement>(null);
  const { tema, paso } = lugar;
  const t = dia.temas[tema];
  // La bienvenida no cuenta como tema: es el número 0.
  const base = dia.temas[0].escena === "bienvenida" ? 0 : 1;

  // La guía se descarga antes de necesitarla, para que aparezca al instante.
  useEffect(() => void import("./guia"), []);

  // El tema va en la dirección (#tema-3) para poder compartirlo o recargar la página.
  useEffect(() => {
    const leer = () => {
      const n = Number(/^#tema-(\d+)$/.exec(window.location.hash)?.[1]);
      if (window.location.hash && n >= base && n < dia.temas.length + base) setLugar((l) => (l.tema === n - base ? l : { tema: n - base, paso: 0 }));
    };
    leer();
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, [dia, base]);

  const ir = useCallback((nTema: number, nPaso: number) => {
    setLugar({ tema: nTema, paso: nPaso });
    setGuia(null);
    window.history.replaceState(window.history.state, "", `#tema-${nTema + base}`);
  }, [base]);

  const idTarea = (i: number, k: number) => `${i + base - 1}-${k}`;
  const hecha = (k: number) => hechos.includes(idTarea(tema, k));
  const completo = (i: number) => dia.temas[i].practica.every((_, k) => hechos.includes(idTarea(i, k)));
  const listas = t.practica.filter((_, k) => hecha(k)).length;

  const empezarGuia = () => setGuia({ pasos: pasosDe(dia, tema, completo(tema) ? () => false : hecha), k: 0 });
  const verPractica = () => {
    setVisitados((v) => [...v, tema]);
    requestAnimationFrame(() => {
      practica.current?.scrollIntoView({ block: "start" });
      practica.current?.focus({ preventScroll: true });
    });
    if (!completo(tema)) empezarGuia();
  };
  const mover = (k: number) => setGuia((g) => g && (k < g.pasos.length ? { ...g, k: Math.max(0, k) } : null));
  const avanzar = (marcar: boolean) => {
    if (!guia) return;
    const { marca } = guia.pasos[guia.k];
    if (marcar && marca !== undefined) poner(idTarea(tema, marca), true);
    mover(guia.k + 1);
  };
  const saltarTarea = () => {
    if (!guia) return;
    const { tarea } = guia.pasos[guia.k];
    const n = guia.pasos.findIndex((x, i) => i > guia.k && x.tarea !== tarea);
    mover(n < 0 ? guia.pasos.length : n);
  };
  const cerrarRecorrido = (terminado: boolean) => {
    setRecorrido(null);
    if (terminado && guia?.pasos[guia.k].recorre) avanzar(true);
  };

  // Herramientas que piden las tareas de este tema.
  const acciones = t.practica.flatMap((x) => x.haz);
  const otras = [...new Set(acciones.filter((a) => a.startsWith("abre:")).map((a) => a.slice(5) as HerramientaId))];
  const asistentes = acciones.includes("abre");

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
      <nav aria-label="Temas del día" className="min-w-0 lg:sticky lg:top-5">
        <ol className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin] lg:flex-col lg:overflow-visible lg:pb-0">
          {dia.temas.map((x, i) => (
            <li key={x.titulo} className="shrink-0 lg:shrink">
              <button
                type="button"
                onClick={() => ir(i, 0)}
                aria-current={i === tema ? "true" : undefined}
                className={cn(
                  "flex h-full w-[220px] items-start gap-3 rounded-2xl px-3.5 py-3 text-left text-[14.5px] leading-[1.35] transition-colors lg:w-full",
                  i === tema ? "bg-[#1A1426] font-semibold text-white" : "bg-white hover:bg-[#EFE6FA] lg:bg-transparent",
                )}
              >
                <span className={cn("mt-px grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-semibold", completo(i) ? "bg-[#17683A] text-white" : i === tema ? "bg-white text-[#1A1426]" : "bg-[#E3D0F7] text-[#3A1160]")}>
                  {completo(i) ? <Check aria-label="Completado" className="size-3.5" strokeWidth={3} /> : i + base || <Hand aria-hidden="true" className="size-3.5" strokeWidth={2.5} />}
                </span>
                {x.titulo}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex min-w-0 flex-col gap-5">
        <Escenario dia={dia} tema={tema} paso={paso} ir={ir} notas={docente} alPracticar={verPractica} pendiente={!completo(tema) && !visitados.includes(tema)} quieto={guia !== null} />

        <section ref={practica} tabIndex={-1} aria-labelledby="practica-titulo" className={cn(tarjeta, "scroll-mt-4 outline-none")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="practica-titulo" className={titulo}>Ahora, a practicar</h3>
            <span className="inline-flex items-center gap-1.5 text-[14.5px] text-[#59565F]"><Clock aria-hidden="true" className="size-4" /> {t.minutos} min con la explicación</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-[#F5F0FC] p-4">
            <button type="button" onClick={empezarGuia} className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[var(--ia-accent)] px-5 text-[16px] font-semibold text-white hover:bg-[#8305BE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426]">
              <Route aria-hidden="true" className="size-5" />
              {completo(tema) ? "Repetir la guía" : listas ? "Continuar donde me quedé" : "Guíame paso a paso"}
            </button>
            <div className="min-w-[180px] flex-1">
              <p className="text-[15px] text-[#4A4650]">{listas} de {t.practica.length} tareas listas</p>
              <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E3D0F7]"><div className="h-full rounded-full bg-[#17683A] transition-[width] duration-300" style={{ width: `${(listas / t.practica.length) * 100}%` }} /></div>
            </div>
          </div>
          <ul className="mt-2 flex flex-col">
            {t.practica.map(({ x }, k) => {
              const id = idTarea(tema, k);
              const si = hechos.includes(id);
              return (
                <li key={id} data-guia={`tarea-${k}`} className="border-t border-[#EEE6F7] first:border-0">
                  <label className="flex cursor-pointer items-start gap-3.5 py-3.5 text-[16.5px] leading-[1.5]">
                    <input type="checkbox" checked={si} onChange={() => poner(id)} className="mt-0.5 size-[22px] shrink-0 accent-[#9E06E4]" />
                    <span className={cn(si && "text-[#6B6772] line-through")}>{x}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {t.comprueba && <div data-guia="comprueba" className="mt-3 rounded-2xl bg-[#F5F0FC] px-5 py-4 text-[16px] leading-[1.5]">
            <p><b className="font-semibold">Comprueba:</b> {t.comprueba}</p>
            {t.respuesta && (
              <details key={tema} className="group mt-1">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg font-semibold text-[#7A04B3] underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">Ver respuesta</span><span className="hidden group-open:inline">Ocultar respuesta</span>
                  <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <p className="pb-1">{t.respuesta}</p>
              </details>
            )}
          </div>}
        </section>

        {dia.previa && tema === 0 && <AntesDeClase />}

        {(asistentes || otras.length > 0) && (
          <section className={tarjeta}>
            <h3 className={titulo}>Abre la herramienta</h3>
            <div className="mt-4 flex flex-col gap-3">
              {asistentes && <Accesos />}
              {otras.length > 0 && <Accesos ids={otras} />}
            </div>
          </section>
        )}

        {t.recorridos && (
          <section className={tarjeta}>
            <h3 className={titulo}>Aprende dónde está cada cosa</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(t.recorridos as RecorridoId[]).map((id) => (
                <button key={id} type="button" data-guia={`recorrido-${id}`} onClick={() => setRecorrido(id)} className="flex items-center gap-4 rounded-2xl bg-[#1A1426] px-5 py-4 text-left text-white transition-colors hover:bg-[#3A1160]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/curso-ia/herramientas/${RECORRIDOS[id].logo}.svg`} alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl bg-white p-2" />
                  <span className="flex-1"><span className="block text-[16.5px] font-semibold">{RECORRIDOS[id].nombre}</span><span className="block text-[14px] text-[#DCCBEC]">{RECORRIDOS[id].resumen}</span></span>
                  <MousePointerClick aria-hidden="true" className="size-6 shrink-0 text-[#D6A9F5]" />
                </button>
              ))}
            </div>
          </section>
        )}

        {t.prompts && (
          <section className={tarjeta}>
            <h3 className={titulo}>{t.prompts.length > 1 ? "Prompts de este tema" : "Prompt de este tema"}</h3>
            <div className="mt-4 flex flex-col gap-3">
              {t.prompts.map((id) => {
                const p = prompts.find((x) => x.id === id);
                return p && <TarjetaPrompt key={id} p={p} />;
              })}
            </div>
          </section>
        )}

        {t.recursos && (
          <section className={tarjeta}>
            <h3 className={titulo}>Descargas</h3>
            {t.recursos.includes("audio") && <audio data-guia="audio" controls preload="none" src={enlace("audio", true)} className="mt-4 w-full" aria-label="Audio de la reunión simulada" />}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{t.recursos.map((id) => <Descarga key={id} id={id} />)}</div>
          </section>
        )}

        {tema < dia.temas.length - 1 && (
          <button
            type="button"
            data-guia="siguiente"
            onClick={() => {
              ir(tema + 1, 0);
              window.scrollTo({ top: 0 });
            }}
            className="flex items-center justify-between gap-4 rounded-[20px] bg-[#E3D0F7] px-6 py-5 text-left text-[17px] font-semibold transition-colors hover:bg-[#D9C0F2]"
          >
            <span><span className="block text-[14px] font-medium text-[#3A1160]">Siguiente tema</span>{dia.temas[tema + 1].titulo}</span>
            <ArrowRight aria-hidden="true" className="size-6 shrink-0" />
          </button>
        )}

        {tema === dia.temas.length - 1 && dia.cierre && (
          <section data-guia="cierre" className="rounded-[20px] bg-[#1A1426] p-6 text-white sm:p-7">
            <h3 className={titulo}>{siguiente ? `Terminaste el Día ${dia.n}` : "Terminaste el taller"}</h3>
            <p className="mt-2 text-[16.5px] leading-[1.5] text-[#DCCBEC]">Antes de salir, guarda:</p>
            <ul className="mt-3 flex flex-col gap-2.5 text-[16.5px] leading-[1.5]">
              {dia.cierre.map((x) => <li key={x} className="flex gap-3"><Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#D6A9F5]" />{x}</li>)}
            </ul>
            {siguiente && (
              <Link href={`/curso-ia/aula/${siguiente.slug}`} className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-[#E3D0F7] px-5 py-4 text-[17px] font-semibold text-[#1A1426] transition-colors hover:bg-white hover:text-[#1A1426]">
                <span><span className="block text-[14px] font-medium text-[#3A1160]">Día {siguiente.n}</span>{siguiente.titulo}</span>
                <ArrowRight aria-hidden="true" className="size-6 shrink-0" />
              </Link>
            )}
          </section>
        )}
      </div>
      {recorrido && <RecorridoGuiado key={recorrido} id={recorrido} onClose={cerrarRecorrido} />}
      {guia && <Guia pasos={guia.pasos} k={guia.k} pausa={recorrido !== null} avanzar={avanzar} saltarTarea={saltarTarea} volver={() => mover(guia.k - 1)} salir={() => setGuia(null)} />}
    </div>
  );
}
