"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Dibuja su contenido a tamaño fijo y lo escala al ancho (y alto) disponible. */
export default function Lienzo({ w, h, children, ajustarAlto }: { w: number; h: number; children: ReactNode; ajustarAlto?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const c = el.getBoundingClientRect();
      setEscala(ajustarAlto ? Math.min(c.width / w, c.height / h) : c.width / w);
    };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, [w, h, ajustarAlto]);
  return (
    <div ref={ref} className={ajustarAlto ? "relative size-full" : "relative w-full"} style={ajustarAlto ? undefined : { aspectRatio: `${w} / ${h}` }}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{ width: w, height: h, transform: `translate(-50%, -50%) scale(${escala})`, visibility: escala ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}
