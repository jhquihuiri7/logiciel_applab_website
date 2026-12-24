"use client";

import "driver.js/dist/driver.css";
import { useEffect, useRef } from "react";
import { driver, type Driver } from "driver.js";
import type { PasoGuia } from "./pasos-guia";

type Props = {
  pasos: PasoGuia[];
  k: number;
  /** Mientras hay un recorrido abierto, la guía se esconde. */
  pausa: boolean;
  avanzar: (marcar: boolean) => void;
  /** La persona marcó la casilla por su cuenta. */
  saltarTarea: () => void;
  volver: () => void;
  salir: () => void;
};

const buscar = (id: string) => document.querySelector<HTMLElement>(`[data-guia="${id}"]`);

/** Tutorial guiado sobre la página real. La lógica está en DiaAula; aquí solo se ilumina el paso actual. */
export default function Guia(props: Props) {
  const { pasos, k, pausa } = props;
  const actual = useRef(props);
  const drv = useRef<Driver | null>(null);
  useEffect(() => {
    actual.current = props;
  });

  useEffect(() => {
    if (pausa) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = driver({
      animate: !quieto,
      smoothScroll: !quieto,
      duration: 300,
      overlayColor: "#1A1426",
      overlayOpacity: 0.62,
      stagePadding: 8,
      stageRadius: 18,
      popoverOffset: 14,
      popoverClass: "aula-guia",
      overlayClickBehavior: "none",
      allowKeyboardControl: true,
      closeBtnLabel: "Salir de la guía",
      onDestroyed: (_e, _s, { reason }) => {
        if (reason === "close" || reason === "escape") actual.current.salir();
      },
    });
    drv.current = d;
    return () => {
      drv.current = null;
      d.destroy();
    };
  }, [pausa, pasos]);

  useEffect(() => {
    const d = drv.current;
    if (!d || pausa) return;
    const paso = pasos[k];
    const el = buscar(paso.id);
    if (!el) return actual.current.avanzar(false);

    const siguiente = () => {
      if (paso.copia) void navigator.clipboard.writeText(paso.copia).catch(() => undefined);
      actual.current.avanzar(true);
    };
    const clic = (e: Event) => {
      const boton = (e.target as HTMLElement).closest("a, button");
      // En la lista de asistentes solo cuenta el clic en un enlace.
      if (boton) setTimeout(() => actual.current.avanzar(true), 0);
    };
    const casilla = (e: Event) => {
      if ((e.target as HTMLInputElement).checked) actual.current.saltarTarea();
    };
    if (paso.clic) el.addEventListener("click", clic);
    if (paso.id.startsWith("tarea-")) el.addEventListener("change", casilla);
    // «Ver respuesta» cambia el alto del recuadro iluminado.
    const alto = new ResizeObserver(() => d.isActive() && d.refresh());
    alto.observe(el);

    d.highlight({
      element: el,
      popover: {
        title: paso.t,
        description: paso.x,
        side: "bottom",
        align: "start",
        showButtons: k > 0 ? ["next", "previous", "close"] : ["next", "close"],
        nextBtnText: paso.boton,
        prevBtnText: "Atrás",
        showProgress: true,
        progressText: `${k + 1} de ${pasos.length}`,
        popoverClass: `aula-guia${paso.clic || paso.recorre ? " aula-guia-clic" : ""}`,
        onNextClick: siguiente,
        onPrevClick: () => actual.current.volver(),
        onPopoverRender: ({ wrapper }) => {
          wrapper.style.setProperty("--driver-popover-font-family", getComputedStyle(el).fontFamily);
        },
      },
    });
    return () => {
      el.removeEventListener("click", clic);
      el.removeEventListener("change", casilla);
      alto.disconnect();
    };
  }, [k, pasos, pausa]);

  return null;
}
