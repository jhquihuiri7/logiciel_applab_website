"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUp, Hammer, Maximize2, Minimize2, NotebookPen } from "lucide-react";
import { cn } from "@/lib/utils";
import { sora } from "@/components/curso-ia/fonts";
import type { Dia } from "./dias";
import { ESCENAS } from "./escenas";
import "./guia.css";
import Lienzo from "./lienzo";

type Props = {
  dia: Dia;
  tema: number;
  paso: number;
  ir: (tema: number, paso: number) => void;
  notas: boolean;
  alPracticar: () => void;
  /** La práctica del tema está sin hacer: después de la última lámina se pasa a ella. */
  pendiente: boolean;
  /** Con la guía abierta, el teclado no mueve las láminas. */
  quieto: boolean;
};

const redondo =
  "grid size-12 shrink-0 place-items-center rounded-full border border-[#1A1426]/20 bg-white text-[#1A1426] transition-colors hover:border-[#1A1426] disabled:opacity-35 disabled:hover:border-[#1A1426]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426]";

/** Diapositiva animada. Avanza con clic, flechas, barra espaciadora o un control de presentaciones. */
export default function Escenario({ dia, tema, paso, ir, notas, alPracticar, pendiente, quieto }: Props) {
  const caja = useRef<HTMLElement>(null);
  const [grande, setGrande] = useState(false);
  const [verNotas, setVerNotas] = useState(false);
  const t = dia.temas[tema];
  const actual = t.pasos[paso];
  const ultimo = paso === t.pasos.length - 1;
  const Escena = ESCENAS[t.escena];
  const primero = tema === 0 && paso === 0;
  const final = tema === dia.temas.length - 1 && ultimo && !pendiente;

  const vuelve = useCallback(() => {
    if (paso > 0) ir(tema, paso - 1);
    else if (tema > 0) ir(tema - 1, dia.temas[tema - 1].pasos.length - 1);
  }, [paso, tema, ir, dia]);

  const cerrar = useCallback(() => {
    setGrande(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);
  const practicar = useCallback(() => {
    cerrar();
    alPracticar();
  }, [cerrar, alPracticar]);
  const sigue = useCallback(() => {
    if (!ultimo) ir(tema, paso + 1);
    else if (pendiente) practicar();
    else if (!final) ir(tema + 1, 0);
  }, [ultimo, pendiente, practicar, final, ir, tema, paso]);
  const alternar = useCallback(() => {
    if (grande) return cerrar();
    setGrande(true);
    // En iPhone no existe la pantalla completa real; la diapositiva igual ocupa toda la ventana.
    void caja.current?.requestFullscreen?.().catch(() => undefined);
  }, [grande, cerrar]);

  useEffect(() => {
    const salir = () => {
      if (!document.fullscreenElement) setGrande(false);
    };
    document.addEventListener("fullscreenchange", salir);
    return () => document.removeEventListener("fullscreenchange", salir);
  }, []);

  useEffect(() => {
    if (!grande) return;
    const raiz = document.documentElement;
    const previo = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => {
      raiz.style.overflow = previo;
    };
  }, [grande]);

  useEffect(() => {
    if (quieto) return;
    const tecla = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest("input, textarea, select, audio, dialog, [data-recorrido]")) return;
      const accion: Record<string, () => void> = { ArrowRight: sigue, PageDown: sigue, ArrowLeft: vuelve, PageUp: vuelve, f: alternar, F: alternar };
      if (grande) accion.Escape = cerrar;
      // La barra solo avanza si no hay un botón enfocado: ahí ya tiene su función.
      if (!el.closest("button, a, summary, label")) accion[" "] = sigue;
      const f = accion[e.key];
      if (!f) return;
      e.preventDefault();
      f();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [sigue, vuelve, alternar, cerrar, grande, quieto]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={caja}
        aria-label={`Diapositiva: ${t.titulo}`}
        className={cn(
          "flex flex-col bg-[linear-gradient(160deg,#EADFF8_0%,#F5F0FC_55%,#FFFFFF_100%)] text-[#1A1426]",
          grande ? "fixed inset-0 z-50 overflow-y-auto p-5 sm:p-8" : "rounded-[24px] p-4 sm:p-7",
        )}
      >
        <div
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("button, a")) sigue();
          }}
          className={cn("grid cursor-pointer items-center gap-5 md:grid-cols-[minmax(0,34fr)_minmax(0,66fr)] md:gap-8", grande && "min-h-0 flex-1 landscape:grid-cols-[minmax(0,34fr)_minmax(0,66fr)]")}
        >
          <div className={cn("order-2 md:order-1", grande && "landscape:order-1")}>
            <p className={cn("font-semibold text-[var(--ia-accent)]", grande ? "text-[clamp(14px,1.3vw,22px)]" : "text-[13.5px]")}>{t.titulo}</p>
            <div aria-live="polite">
              <motion.div key={`${tema}-${paso}`} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
                <h2
                  className={cn(
                    sora.className,
                    "mt-3 text-balance font-semibold tracking-[-0.025em]",
                    grande ? "text-[clamp(26px,3.7vw,64px)]" : "text-[clamp(25px,2.7vw,36px)]",
                    "leading-[1.15]",
                  )}
                >
                  {actual.t}
                </h2>
                <p className={cn("mt-3 text-[#4A4650]", grande ? "text-[clamp(17px,1.9vw,32px)]" : "text-[17px]", "leading-[1.45]")}>{actual.x}</p>
              </motion.div>
            </div>
            <div className={cn("mt-5 flex flex-wrap items-center gap-3", ultimo ? "visible" : "invisible")}>
              <button
                type="button"
                tabIndex={ultimo ? 0 : -1}
                onClick={practicar}
                className={cn(ultimo && pendiente && "aula-pulso", "inline-flex h-12 items-center gap-2.5 rounded-full bg-[var(--ia-accent)] px-5 text-[16px] font-semibold text-white hover:bg-[#8305BE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426]")}
              >
                <Hammer aria-hidden="true" className="size-5" strokeWidth={2} />
                Ir a la práctica
              </button>
              {pendiente && (
                <span className="inline-flex basis-full items-center gap-2 pl-5 text-[15px] font-semibold text-[#7A04B3]">
                  <motion.span aria-hidden="true" animate={{ y: [0, -5, 0] }} transition={{ duration: 1.1, repeat: Infinity }}><ArrowUp className="size-5" /></motion.span>
                  Haz clic aquí
                </span>
              )}
            </div>
          </div>
          <div aria-hidden="true" className={cn("order-1 select-none md:order-2", grande && "landscape:order-2 md:h-full landscape:h-full")}>
            {grande ? (
              <div className="h-full min-h-[44vh]">
                <Lienzo w={800} h={600} ajustarAlto>
                  <Escena key={t.escena} p={paso} />
                </Lienzo>
              </div>
            ) : (
              <Lienzo w={800} h={600}>
                <Escena key={t.escena} p={paso} />
              </Lienzo>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 sm:gap-3">
          <button type="button" onClick={vuelve} disabled={primero} aria-label="Anterior" className={redondo}>
            <ArrowLeft aria-hidden="true" className="size-5" />
          </button>
          <button type="button" onClick={sigue} disabled={final} aria-label={!ultimo ? "Siguiente" : pendiente ? "Pasar a la práctica" : "Siguiente tema"} className={cn(redondo, "border-[var(--ia-accent)] bg-[var(--ia-accent)] text-white hover:bg-[#8305BE]")}>
            <ArrowRight aria-hidden="true" className="size-5" />
          </button>
          <div className="flex items-center" role="group" aria-label="Pasos">
            {t.pasos.map((q, i) => (
              <button key={i} type="button" onClick={() => ir(tema, i)} aria-label={`Paso ${i + 1}: ${q.t}`} aria-current={i === paso ? "step" : undefined} className="grid h-11 w-6 place-items-center sm:w-7 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1A1426]">
                <span className={cn("h-2.5 rounded-full transition-all", i === paso ? "w-6 bg-[var(--ia-accent)]" : i < paso ? "w-2.5 bg-[#B77BE3]" : "w-2.5 bg-[#CFC2E0]")} />
              </button>
            ))}
          </div>
          <span className="ml-auto" />
          {notas && !grande && (
            <button type="button" onClick={() => setVerNotas((v) => !v)} aria-pressed={verNotas} aria-label="Notas del docente" title="Notas del docente" className={cn(redondo, verNotas && "bg-[#1A1426] text-white")}>
              <NotebookPen aria-hidden="true" className="size-5" />
            </button>
          )}
          <button type="button" onClick={alternar} aria-label={grande ? "Salir de pantalla completa" : "Pantalla completa"} title={grande ? "Salir (F)" : "Pantalla completa (F)"} className={redondo}>
            {grande ? <Minimize2 aria-hidden="true" className="size-5" /> : <Maximize2 aria-hidden="true" className="size-5" />}
          </button>
        </div>
        {notas && verNotas && !grande && (
          <p className="mt-4 rounded-2xl bg-[#1A1426] px-5 py-4 text-[16px] leading-[1.55] text-white">
            <span className="block text-[13px] font-semibold text-[#D6A9F5]">Solo tú ves esta nota. No aparece en pantalla completa.</span>
            {actual.di}
          </p>
        )}
      </section>
    </MotionConfig>
  );
}
