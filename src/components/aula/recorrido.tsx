"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowLeft, ExternalLink, PartyPopper, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { sora } from "@/components/curso-ia/fonts";
import Lienzo from "./lienzo";
import { RECORRIDOS, type PasoRecorrido, type Recorrido, type RecorridoId } from "./recorridos-datos";

const W = 900;
const H = 560;
type Tocar = (foco: string) => void;
type Zona = { id: string; x: number; y: number; w: number; h: number; foco: string; tocar: Tocar; children?: ReactNode; estilo?: CSSProperties };

/** Una parte de la pantalla simulada. Si es la que toca, se ilumina. */
function Z({ id, x, y, w, h, foco, tocar, children, estilo }: Zona) {
  const activa = foco === id;
  return (
    <div
      data-zona={id}
      onClick={(e) => {
        e.stopPropagation();
        tocar(id);
      }}
      style={{ position: "absolute", left: x, top: y, width: w, height: h, display: "flex", alignItems: "center", borderRadius: 10, padding: "0 12px", cursor: "pointer", zIndex: activa ? 30 : undefined, ...estilo }}
    >
      {children}
      {activa && (
        <motion.span
          layoutId="foco"
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
          style={{ position: "absolute", inset: -7, borderRadius: 16, border: "4px solid #9E06E4", boxShadow: "0 0 0 1400px rgba(26,20,38,.42)", pointerEvents: "none" }}
        >
          <motion.span animate={{ scale: [1, 1.08, 1], opacity: [0.7, 0, 0.7] }} transition={{ duration: 1.6, repeat: Infinity }} style={{ position: "absolute", inset: -6, borderRadius: 20, border: "3px solid #D6A9F5" }} />
        </motion.span>
      )}
    </div>
  );
}

const caja: CSSProperties = { background: "#fff", border: "2px solid #D9CDE9" };

function Chat({ v, ...z }: { v: Record<string, string | boolean | undefined>; foco: string; tocar: Tocar }) {
  const texto = v.texto as string | undefined;
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 48, width: 210, bottom: 0, background: "#F5F0FC" }} />
      <Z {...z} id="nuevo" x={18} y={70} w={174} h={50} estilo={{ ...caja, fontSize: 20, fontWeight: 600 }}>+ Nuevo chat</Z>
      {["Memorando interno", "Notas de reunión"].map((t, i) => <div key={t} style={{ position: "absolute", left: 30, top: 146 + i * 40, fontSize: 17, color: "#59565F" }}>{t}</div>)}
      {!v.pregunta && <div style={{ position: "absolute", left: 210, right: 0, top: 170, textAlign: "center", fontSize: 32, fontWeight: 600 }}>¿En qué te ayudo?</div>}
      {v.pregunta && <div style={{ position: "absolute", right: 34, top: 74, maxWidth: 480, background: "#E3D0F7", borderRadius: 18, padding: "12px 18px", fontSize: 19 }}>{v.pregunta}</div>}
      {v.respuesta && (
        <>
          <Z {...z} id="respuesta" x={244} y={148} w={612} h={190} estilo={{ ...caja, alignItems: "flex-start", padding: 20, fontSize: 21, lineHeight: 1.45, whiteSpace: "pre-line" }}>{v.respuesta}</Z>
          <Z {...z} id="copiar" x={250} y={354} w={104} h={40} estilo={{ ...caja, fontSize: 18, fontWeight: 600, justifyContent: "center" }}>Copiar</Z>
        </>
      )}
      <div style={{ position: "absolute", left: 244, top: 412, width: 612, height: 124, borderRadius: 24, ...caja }} />
      {v.adjunto && <Z {...z} id="adjunto" x={262} y={352} w={340} h={48} estilo={{ background: "#D5F0DF", color: "#17683A", whiteSpace: "nowrap", fontSize: 18, fontWeight: 600 }}>✓ {v.adjunto}</Z>}
      <Z {...z} id="caja" x={258} y={422} w={584} h={58} estilo={{ fontSize: 18, lineHeight: 1.3, color: texto ? "#1A1426" : "#6B6772" }}>{texto ?? "Escribe tu mensaje"}</Z>
      <Z {...z} id="mas" x={260} y={486} w={42} h={42} estilo={{ background: "#F5F0FC", borderRadius: 21, justifyContent: "center", fontSize: 28, padding: 0 }}>+</Z>
      <Z {...z} id="enviar" x={798} y={486} w={42} h={42} estilo={{ background: texto ? "#1A1426" : "#CFC2E0", color: "#fff", borderRadius: 21, justifyContent: "center", fontSize: 24, padding: 0 }}>↑</Z>
      {v.menu && (
        <div style={{ position: "absolute", left: 256, top: 322, width: 290, height: 156, borderRadius: 16, boxShadow: "0 12px 30px rgba(26,20,38,.2)", ...caja }} />
      )}
      {v.menu && <Z {...z} id="subir" x={266} y={334} w={270} h={44} estilo={{ fontSize: 19, fontWeight: 600 }}>Subir archivos</Z>}
      {v.menu && ["Agregar desde Drive", "Más opciones"].map((t, i) => <div key={t} style={{ position: "absolute", left: 278, top: 388 + i * 40, fontSize: 19, color: "#59565F" }}>{t}</div>)}
    </>
  );
}

const MENUS = ["Archivo", "Editar", "Ver", "Insertar", "Formato", "Herramientas"];
const DATOS = [["A-01", "Isla Norte", "400", "360", "90 %"], ["A-04", "Isla Norte", "12", "12", "100 %"], ["A-08", "Isla Norte", "8", "6", "75 %"], ["A-19", "Isla Centro", "0", "0", "Sin meta"]];

function Oficina({ v, foco, tocar }: { v: Record<string, string | boolean | undefined>; foco: string; tocar: Tocar }) {
  const z = { foco, tocar };
  const menu = v.menu as string | undefined;
  const ops = (v.opciones as string | undefined)?.split("|") ?? [];
  const lista = (v.lista as string | undefined)?.split("|");
  const esForm = v.vista === "form" || v.vista === "respuestas";
  const mx = (m: string) => 24 + MENUS.indexOf(m) * 118;
  return (
    <>
      {!esForm && MENUS.map((m) => <Z key={m} {...z} id={`m-${m}`} x={mx(m)} y={58} w={112} h={38} estilo={{ fontSize: 18, justifyContent: "center", padding: 0, background: menu === m ? "#E3D0F7" : undefined }}>{m}</Z>)}
      {!esForm && <div style={{ position: "absolute", left: 0, right: 0, top: 104, height: 2, background: "#E3D8F0" }} />}

      {v.vista === "doc" && (
        <>
          <Z {...z} id="estilos" x={30} y={114} w={190} h={40} estilo={{ ...caja, fontSize: 18, justifyContent: "space-between" }}><span>{v.titulo ? "Título 1" : "Texto normal"}</span><span>▾</span></Z>
          <div style={{ position: "absolute", left: 0, right: 0, top: 164, bottom: 0, background: "#F1ECF7" }} />
          <div style={{ position: "absolute", left: 200, top: 184, width: 500, bottom: 0, background: "#fff", border: "2px solid #E3D8F0", borderBottom: 0 }} />
          <Z {...z} id="linea1" x={236} y={214} w={400} h={46} estilo={{ fontSize: v.titulo ? 30 : 19, fontWeight: v.titulo ? 700 : 400, color: v.titulo ? "#7A04B3" : "#1A1426", background: v.sel ? "#E3D0F7" : undefined }}>1. Antecedentes</Z>
          {[100, 92, 97, 60].map((w, i) => <div key={i} style={{ position: "absolute", left: 248, top: 280 + i * 26, width: w * 4, height: 11, borderRadius: 6, background: "#DDD3EA" }} />)}
          {v.numero && <div style={{ position: "absolute", left: 440, top: 520, fontSize: 18, color: "#59565F" }}>1</div>}
          {lista && <div style={{ position: "absolute", left: 30, top: 158, width: 220, height: lista.length * 46 + 14, borderRadius: 12, zIndex: 5, ...caja }} />}
          {lista?.map((o, i) => <Z key={o} {...z} id={`op-${o}`} x={37} y={165 + i * 46} w={206} h={44} estilo={{ fontSize: 17 + i, fontWeight: i ? 700 : 400, zIndex: foco === `op-${o}` ? 30 : 6 }}>{o}</Z>)}
        </>
      )}

      {v.vista === "hoja" && (
        <>
          <Z {...z} id="barra" x={30} y={114} w={840} h={42} estilo={{ ...caja, fontSize: 20, fontFamily: "ui-monospace, monospace" }}><span style={{ color: "#59565F", marginRight: 14, fontFamily: "inherit" }}>fx</span>{v.formula}</Z>
          <Z {...z} id="tabla" x={30} y={172} w={840} h={260} estilo={{ padding: 0, borderRadius: 0, display: "block" }}>
            {[["ID", "Isla", "E · Meta", "F · Ejecutado", v.avance ? "Avance" : ""], ...DATOS].map((f, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "120px 220px 150px 180px 170px", height: 52, background: i || !v.datos ? "#fff" : "#EADFF8" }}>
                {f.map((c, j) => <div key={j} style={{ borderRight: "1px solid #D9CDE9", borderBottom: "1px solid #D9CDE9", display: "flex", alignItems: "center", padding: "0 12px", fontSize: 20, fontWeight: i ? 400 : 600 }}>{v.datos && (j < 4 || !i || v.avance === "todo" || (v.avance === "uno" && i === 1)) ? c : ""}</div>)}
              </div>
            ))}
          </Z>
          {v.avance && <Z {...z} id="celda" x={700} y={224} w={170} h={52} estilo={{ borderRadius: 0, border: v.avance === "vacio" || v.avance === "uno" ? "3px solid #17683A" : undefined }} />}
          {v.tirador && <Z {...z} id="tirador" x={856} y={262} w={24} h={24} estilo={{ background: "#17683A", borderRadius: 12, padding: 0 }} />}
          {v.avance === "todo" && <Z {...z} id="ultima" x={700} y={380} w={170} h={52} />}
          {v.ventana && (
            <>
              <div style={{ position: "absolute", inset: 0, top: 48, background: "rgba(26,20,38,.3)" }} />
              <div style={{ position: "absolute", left: 180, top: 130, width: 540, height: 340, borderRadius: 18, ...caja }}><div style={{ padding: 24, fontSize: 25, fontWeight: 600 }}>{v.ventana}</div></div>
              {ops.map((o, i) => <Z key={o} {...z} id={`op-${o}`} x={204} y={210 + i * 72} w={492} h={56} estilo={{ background: foco === `op-${o}` ? "#E3D0F7" : "#F5F0FC", fontSize: 21, fontWeight: 600 }}>{o}</Z>)}
            </>
          )}
        </>
      )}

      {v.vista === "resumen" && (
        <>
          <Z {...z} id="tabla" x={30} y={134} w={330} h={208} estilo={{ padding: 0, borderRadius: 0, display: "block", outline: v.sel ? "3px solid #17683A" : undefined }}>
            {[["Isla", "Avance"], ["Isla Norte", "64,2 %"], ["Isla Centro", "79,9 %"], ["Isla Sur", "42,1 %"]].map((f, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", height: 52, background: v.sel ? "#D5F0DF" : i ? "#fff" : "#EADFF8" }}>{f.map((c) => <div key={c} style={{ border: "1px solid #D9CDE9", display: "flex", alignItems: "center", padding: "0 12px", fontSize: 21, fontWeight: i ? 400 : 600 }}>{c}</div>)}</div>
            ))}
          </Z>
          {v.grafico && (
            <Z {...z} id="grafico" x={384} y={134} w={270} h={300} estilo={{ ...caja, borderRadius: 12, display: "block", padding: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{v.grafico === "columnas" ? "Isla Sur es la más atrasada" : "Avance"}</div>
              {v.grafico === "columnas" ? (
                <div style={{ position: "absolute", left: 24, right: 24, bottom: 20, height: 190, display: "flex", alignItems: "flex-end", gap: 16 }}>{[64, 80, 42].map((h, i) => <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} style={{ flex: 1, background: i === 2 ? "#9E06E4" : "#CDB3E8", borderRadius: "8px 8px 0 0" }} />)}</div>
              ) : <div style={{ width: 170, height: 170, borderRadius: 85, margin: "26px auto", background: "conic-gradient(#CDB3E8 0 34%, #9E06E4 34% 77%, #3A1160 77%)" }} />}
            </Z>
          )}
          {v.panel && <><div style={{ position: "absolute", left: 676, top: 106, right: 0, bottom: 0, background: "#F5F0FC" }} /><div style={{ position: "absolute", left: 696, top: 126, fontSize: 21, fontWeight: 600 }}>Editor de gráficos</div><div style={{ position: "absolute", left: 696, top: 166, fontSize: 17, color: "#59565F" }}>Tipo de gráfico</div><Z {...z} id="panel" x={694} y={194} w={190} h={48} estilo={{ ...caja, fontSize: 15, whiteSpace: "nowrap", padding: "0 9px" }}>{v.panel} ▾</Z></>}
        </>
      )}

      {esForm && (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 48, bottom: 0, background: "#F1E6FB" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 48, height: 58, background: "#fff" }} />
          <div style={{ position: "absolute", left: 330, top: 64, fontSize: 20, fontWeight: 600, color: v.vista === "form" ? "#7A04B3" : "#59565F" }}>Preguntas</div>
          <Z {...z} id="respuestas" x={452} y={56} w={128} h={42} estilo={{ fontSize: 20, fontWeight: 600, justifyContent: "center", color: v.vista === "form" ? "#59565F" : "#7A04B3" }}>Respuestas</Z>
          <div style={{ position: "absolute", left: 130, top: 124, width: 640, height: 74, borderRadius: 14, ...caja, padding: "18px 24px", fontSize: 26, fontWeight: 600 }}>{v.vista === "form" ? "Seguimiento de actividades" : "0 respuestas"}</div>
          {v.vista === "form" ? (
            <>
              <div style={{ position: "absolute", left: 130, top: 214, width: 640, height: v.mas ? 200 : 250, borderRadius: 14, ...caja }} />
              <Z {...z} id="pregunta" x={152} y={234} w={350} h={54} estilo={{ background: "#F5F0FC", fontSize: 21, color: v.preg ? "#1A1426" : "#6B6772" }}>{v.preg ? "ID de la actividad" : "Pregunta sin título"}</Z>
              <Z {...z} id="tipoPregunta" x={526} y={234} w={222} h={54} estilo={{ ...caja, fontSize: 18, justifyContent: "space-between" }}><span>{v.desp ? "Desplegable" : "Varias opciones"}</span><span>▾</span></Z>
              {["1. A-01", "2. A-02"].map((t, i) => <div key={t} style={{ position: "absolute", left: 166, top: 308 + i * 34, fontSize: 19, color: "#59565F" }}>{v.desp ? t : `○ Opción ${i + 1}`}</div>)}
              <Z {...z} id="obligatoria" x={556} y={v.mas ? 362 : 408} w={192} h={42} estilo={{ fontSize: 18, justifyContent: "space-between" }}><span>Obligatoria</span><span style={{ width: 44, height: 24, borderRadius: 12, background: v.obl ? "#9E06E4" : "#BDB3C9", position: "relative" }}><motion.span animate={{ x: v.obl ? 22 : 2 }} style={{ position: "absolute", top: 2, width: 20, height: 20, borderRadius: 10, background: "#fff" }} /></span></Z>
              {v.mas && <div style={{ position: "absolute", left: 130, top: 430, width: 640, height: 90, borderRadius: 14, ...caja, padding: "26px 24px", fontSize: 21 }}>Isla</div>}
              <Z {...z} id="agregar" x={790} y={234} w={56} h={56} estilo={{ ...caja, borderRadius: 14, justifyContent: "center", fontSize: 30, padding: 0 }}>+</Z>
              {lista && <div style={{ position: "absolute", left: 526, top: 292, width: 240, height: lista.length * 46 + 14, borderRadius: 12, ...caja }} />}
              {lista?.map((o, i) => <Z key={o} {...z} id={`op-${o}`} x={533} y={299 + i * 46} w={226} h={44} estilo={{ fontSize: 19 }}>{o}</Z>)}
            </>
          ) : <Z {...z} id="vincular" x={470} y={138} w={284} h={46} estilo={{ background: "#D5F0DF", color: "#17683A", fontSize: 16, fontWeight: 600, justifyContent: "center", padding: 0 }}>Vincular con Hojas de cálculo</Z>}
        </>
      )}

      {v.vista === "slides" && (
        <>
          <Z {...z} id="exponer" x={744} y={56} w={138} h={42} estilo={{ background: "#FFE6AE", fontSize: 18, fontWeight: 600, justifyContent: "center", padding: 0 }}>Presentación</Z>
          <div style={{ position: "absolute", left: 0, top: 106, width: 180, bottom: 0, background: "#F5F0FC" }} />
          {(v.cargada ? [1, 2, 3, 4, 5] : [1]).map((n) => <Z key={n} {...z} id={`lamina${n}`} x={34} y={116 + (n - 1) * 88} w={126} h={76} estilo={{ ...caja, background: v.cargada && n === 1 ? "#3A1160" : "#fff", color: v.cargada && n === 1 ? "#fff" : "#1A1426", fontSize: 20, fontWeight: 600, borderRadius: 8, outline: (v.dos ? n === 2 : n === 1) ? "3px solid #7A04B3" : undefined }}>{n}</Z>)}
          <div style={{ position: "absolute", left: 220, top: 134, width: 640, height: 376, borderRadius: 8, ...caja, background: v.cargada && !v.dos ? "#3A1160" : "#fff", color: v.cargada && !v.dos ? "#fff" : "#1A1426", padding: 32 }}>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{!v.cargada ? "Haz clic para agregar un título" : v.dos ? "Isla Sur necesita apoyo: va en 42,1 %" : "[Situación: qué pasa y por qué importa]"}</div>
            {v.graf && <div style={{ position: "absolute", left: 200, right: 60, bottom: 30, height: 220, display: "flex", alignItems: "flex-end", gap: 26 }}>{[64, 80, 42].map((h, i) => <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} style={{ flex: 1, background: i === 2 ? "#9E06E4" : "#CDB3E8", borderRadius: "8px 8px 0 0" }} />)}</div>}
          </div>
        </>
      )}

      {menu && !v.ventana && (
        <>
          <div style={{ position: "absolute", left: mx(menu), top: 98, width: 264, height: ops.length * 46 + 14, borderRadius: 12, boxShadow: "0 12px 30px rgba(26,20,38,.2)", ...caja }} />
          {ops.map((o, i) => <Z key={o} {...z} id={`op-${o}`} x={mx(menu) + 7} y={105 + i * 46} w={250} h={44} estilo={{ fontSize: 19 }}>{o}</Z>)}
        </>
      )}
    </>
  );
}

/** Ventana con el recorrido. Se avanza pulsando la zona iluminada, como en el tutorial de un juego. */
export default function RecorridoGuiado({ id, onClose }: { id: RecorridoId; onClose: (terminado: boolean) => void }) {
  const r: Recorrido = RECORRIDOS[id];
  const dialogo = useRef<HTMLDialogElement>(null);
  const [n, setN] = useState(0);
  const [fallo, setFallo] = useState(false);
  const fin = n >= r.pasos.length;
  const paso: PasoRecorrido = r.pasos[Math.min(n, r.pasos.length - 1)];
  const v = paso.ve ?? {};

  useEffect(() => {
    dialogo.current?.showModal();
    const raiz = document.documentElement;
    const previo = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => {
      raiz.style.overflow = previo;
    };
  }, []);

  const mover = (k: number) => {
    setFallo(false);
    setN(k);
  };
  const tocar: Tocar = (zona) => (zona === paso.foco ? mover(n + 1) : setFallo(true));
  const Pantalla = r.tipo === "chat" ? Chat : Oficina;

  return (
    <dialog
      ref={dialogo}
      data-recorrido
      onClose={() => onClose(fin)}
      aria-labelledby="recorrido-titulo"
      className="m-auto max-h-[96dvh] w-[calc(100%_-_20px)] max-w-[980px] overflow-y-auto rounded-[24px] bg-white p-4 text-[#1A1426] backdrop:bg-[#1A1426]/70 sm:p-6"
    >
      <MotionConfig reducedMotion="user">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="recorrido-titulo" className={cn(sora.className, "text-[20px] font-semibold tracking-[-0.02em] sm:text-[23px]")}>{r.nombre}</h2>
            <p className="mt-0.5 text-[14px] text-[#59565F]">Pantalla simplificada. El diseño real puede cambiar.</p>
          </div>
          <button type="button" onClick={() => dialogo.current?.close()} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-full border border-[#1A1426]/20 hover:border-[#1A1426]">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#D9CDE9]">
          <Lienzo w={W} h={H}>
            <div aria-hidden="true" onClick={() => !fin && setFallo(true)} style={{ position: "relative", width: W, height: H, background: "#fff", overflow: "hidden", color: "#1A1426" }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 48, background: "#EADFF8", display: "flex", alignItems: "center", gap: 10, padding: "0 16px" }}>
                {["#C9B6DF", "#C9B6DF", "#C9B6DF"].map((c, i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
                <span style={{ marginLeft: 12, background: "#fff", borderRadius: 14, padding: "4px 18px", fontSize: 17, display: "flex", alignItems: "center", gap: 10, width: 420 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/curso-ia/herramientas/${r.logo}.svg`} alt="" width={20} height={20} />
                  {r.sitio}
                </span>
              </div>
              <Pantalla v={v} foco={fin ? "" : paso.foco} tocar={tocar} />
            </div>
          </Lienzo>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="min-w-[min(100%,300px)] flex-1">
              {fin ? (
                <>
                  <p className="flex items-center gap-2.5 text-[20px] font-semibold"><PartyPopper aria-hidden="true" className="size-6 text-[var(--ia-accent)]" /> Ya sabes hacerlo</p>
                  <p className="mt-1 text-[16px] text-[#59565F]">Ahora repítelo en la herramienta real.</p>
                </>
              ) : (
                <>
                  <p className="text-[20px] font-semibold"><span className="mr-2 text-[var(--ia-accent)]">{n + 1} de {r.pasos.length}</span>{paso.t}</p>
                  <p className="mt-1 text-[16px] leading-[1.5] text-[#4A4650]">{fallo ? "Ahí no es. Pulsa la zona con el borde morado." : paso.x}</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center gap-2.5">
            {n > 0 && (
              <button type="button" onClick={() => mover(fin ? 0 : n - 1)} aria-label={fin ? "Repetir" : "Paso anterior"} className="grid size-12 place-items-center rounded-full border border-[#1A1426]/20 hover:border-[#1A1426]">
                {fin ? <RotateCcw aria-hidden="true" className="size-5" /> : <ArrowLeft aria-hidden="true" className="size-5" />}
              </button>
            )}
            {fin ? (
              <a href={r.abrir} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--ia-accent)] px-5 text-[16px] font-semibold text-white hover:bg-[#8305BE] hover:text-white">
                Abrir {r.sitio}
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
            ) : (
              <button type="button" onClick={() => mover(n + 1)} className="h-12 rounded-full border border-[#1A1426]/20 px-5 text-[16px] font-medium hover:border-[#1A1426]">Hazlo por mí</button>
            )}
          </div>
        </div>
      </MotionConfig>
    </dialog>
  );
}
