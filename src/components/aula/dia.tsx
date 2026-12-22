"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Clock, Copy, Download, FileArchive, FileAudio, FileSpreadsheet, FileText, MousePointerClick, Presentation } from "lucide-react";
import { cn } from "@/lib/utils";
import { sora } from "@/components/curso-ia/fonts";
import { enlace, RECURSOS, type RecursoId } from "@/lib/aula/recursos";
import type { Dia } from "./dias";
import Escenario from "./escenario";
import { RECORRIDOS, type RecorridoId } from "./recorridos-datos";

const RecorridoGuiado = dynamic(() => import("./recorrido"), { ssr: false });

export type Prompt = { id: string; dia: number; titulo: string; texto: string };

const tarjeta = "rounded-[20px] bg-white p-5 sm:p-7";
const titulo = cn(sora.className, "text-[20px] font-semibold tracking-[-0.02em]");

const ICONOS: Record<string, typeof FileText> = { mp3: FileAudio, xlsx: FileSpreadsheet, csv: FileSpreadsheet, zip: FileArchive, pptx: Presentation };

export function Descarga({ id }: { id: RecursoId }) {
  const r = RECURSOS[id];
  const ext = r.archivo.split(".").pop()!;
  const Icono = ICONOS[ext] ?? FileText;
  return (
    <a href={enlace(id)} download={r.archivo} className="group flex items-center gap-4 rounded-2xl border border-[#D9CDE9] bg-white px-4 py-3.5 text-[#1A1426] transition-colors hover:border-[var(--ia-accent)] hover:text-[#1A1426]">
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
  const alternar = (id: string) =>
    setHechos((h) => {
      const n = h.includes(id) ? h.filter((x) => x !== id) : [...h, id];
      try {
        localStorage.setItem(clave, JSON.stringify(n));
      } catch {}
      return n;
    });
  return { hechos, alternar };
}

export default function DiaAula({ dia, prompts, docente }: { dia: Dia; prompts: Prompt[]; docente: boolean }) {
  const [lugar, setLugar] = useState({ tema: 0, paso: 0 });
  const [recorrido, setRecorrido] = useState<RecorridoId | null>(null);
  const { hechos, alternar } = useHechos(dia.slug);
  const practica = useRef<HTMLElement>(null);
  const { tema, paso } = lugar;
  const t = dia.temas[tema];

  // El tema va en la dirección (#tema-3) para poder compartirlo o recargar la página.
  useEffect(() => {
    const leer = () => {
      const n = Number(/^#tema-(\d+)$/.exec(window.location.hash)?.[1]);
      if (n >= 1 && n <= dia.temas.length) setLugar((l) => (l.tema === n - 1 ? l : { tema: n - 1, paso: 0 }));
    };
    leer();
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, [dia]);

  const ir = useCallback((nTema: number, nPaso: number) => {
    setLugar({ tema: nTema, paso: nPaso });
    window.history.replaceState(window.history.state, "", `#tema-${nTema + 1}`);
  }, []);
  const verPractica = useCallback(() => {
    requestAnimationFrame(() => {
      practica.current?.scrollIntoView({ block: "start" });
      practica.current?.focus({ preventScroll: true });
    });
  }, []);

  const completo = (i: number) => dia.temas[i].practica.every((_, k) => hechos.includes(`${i}-${k}`));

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
                  {completo(i) ? <Check aria-label="Completado" className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                {x.titulo}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex min-w-0 flex-col gap-5">
        <Escenario dia={dia} tema={tema} paso={paso} ir={ir} notas={docente} alPracticar={verPractica} />

        <section ref={practica} tabIndex={-1} aria-labelledby="practica-titulo" className={cn(tarjeta, "scroll-mt-4 outline-none")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="practica-titulo" className={titulo}>Ahora, a practicar</h3>
            <span className="inline-flex items-center gap-1.5 text-[14.5px] text-[#59565F]"><Clock aria-hidden="true" className="size-4" /> {t.minutos} min con la explicación</span>
          </div>
          <ul className="mt-4 flex flex-col">
            {t.practica.map((x, k) => {
              const id = `${tema}-${k}`;
              const si = hechos.includes(id);
              return (
                <li key={id} className="border-t border-[#EEE6F7] first:border-0">
                  <label className="flex cursor-pointer items-start gap-3.5 py-3.5 text-[16.5px] leading-[1.5]">
                    <input type="checkbox" checked={si} onChange={() => alternar(id)} className="mt-0.5 size-[22px] shrink-0 accent-[#9E06E4]" />
                    <span className={cn(si && "text-[#6B6772] line-through")}>{x}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 rounded-2xl bg-[#F5F0FC] px-5 py-4 text-[16px] leading-[1.5]"><b className="font-semibold">Comprueba:</b> {t.comprueba}</p>
        </section>

        {t.recorridos && (
          <section className={tarjeta}>
            <h3 className={titulo}>Aprende dónde está cada cosa</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(t.recorridos as RecorridoId[]).map((id) => (
                <button key={id} type="button" onClick={() => setRecorrido(id)} className="flex items-center gap-4 rounded-2xl bg-[#1A1426] px-5 py-4 text-left text-white transition-colors hover:bg-[#3A1160]">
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
            {t.recursos.includes("audio") && <audio controls preload="none" src={enlace("audio", true)} className="mt-4 w-full" aria-label="Audio de la reunión simulada" />}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{t.recursos.map((id) => <Descarga key={id} id={id} />)}</div>
          </section>
        )}

        {tema < dia.temas.length - 1 && (
          <button
            type="button"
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
      </div>
      {recorrido && <RecorridoGuiado key={recorrido} id={recorrido} onClose={() => setRecorrido(null)} />}
    </div>
  );
}
