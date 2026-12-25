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
const DATOS = [["OP-001", "Isabela", "Muelle", "11", "1"], ["OP-002", "San Cristóbal", "Terrestre", "4", "0"], ["OP-003", "Floreana", "Muelle", "10", "1"], ["OP-004", "Santa Cruz", "Marino", "6", "0"]];
const POR_ISLA = [["Santa Cruz", "46", "28", "5"], ["San Cristóbal", "13", "13", "0"], ["Isabela", "27", "27", "8"], ["Floreana", "1", "1", "0"]];

function Oficina({ v, foco, tocar }: { v: Record<string, string | boolean | undefined>; foco: string; tocar: Tocar }) {
  const z = { foco, tocar };
  const menu = v.menu as string | undefined;
  const ops = (v.opciones as string | undefined)?.split("|") ?? [];
  const lista = (v.lista as string | undefined)?.split("|");
  const esForm = v.vista === "form" || v.vista === "respuestas";
  const menus = (v.menus as string | undefined)?.split("|") ?? (v.vista === "dinamica" ? ["Archivo", "Inicio", "Insertar", "Fórmulas", "Datos", "Vista"] : MENUS);
  const sinMenu = esForm || v.vista === "codigo";
  const mx = (m: string) => 24 + menus.indexOf(m) * 118;
  return (
    <>
      {!sinMenu && menus.map((m) => <Z key={m} {...z} id={`m-${m}`} x={mx(m)} y={58} w={112} h={38} estilo={{ fontSize: 18, justifyContent: "center", padding: 0, background: menu === m ? "#E3D0F7" : undefined }}>{m}</Z>)}
      {!sinMenu && <div style={{ position: "absolute", left: 0, right: 0, top: 104, height: 2, background: "#E3D8F0" }} />}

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
          <div style={{ position: "absolute", left: 30, top: 114, width: 840, height: 42, borderRadius: 10, ...caja, padding: "6px 14px", fontSize: 20, color: "#59565F" }}>fx</div>
          <Z {...z} id="tabla" x={30} y={172} w={840} h={260} estilo={{ padding: 0, borderRadius: 0, display: "block" }}>
            {[["Codigo", "Isla", "Tipo_control", "Inspecciones", "Infracciones"], ...DATOS].map((f, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "130px 210px 170px 165px 165px", height: 52, background: i || !v.datos ? "#fff" : "#EADFF8" }}>
                {f.map((c, j) => <div key={j} style={{ borderRight: "1px solid #D9CDE9", borderBottom: "1px solid #D9CDE9", display: "flex", alignItems: "center", padding: "0 12px", fontSize: 20, fontWeight: i ? 400 : 600 }}>{v.datos ? c : ""}</div>)}
              </div>
            ))}
          </Z>
          {v.ventana && (
            <>
              <div style={{ position: "absolute", inset: 0, top: 48, background: "rgba(26,20,38,.3)" }} />
              <div style={{ position: "absolute", left: 180, top: 130, width: 540, height: 340, borderRadius: 18, ...caja }}><div style={{ padding: 24, fontSize: 25, fontWeight: 600 }}>{v.ventana}</div></div>
              {ops.map((o, i) => <Z key={o} {...z} id={`op-${o}`} x={204} y={210 + i * 72} w={492} h={56} estilo={{ background: foco === `op-${o}` ? "#E3D0F7" : "#F5F0FC", fontSize: 21, fontWeight: 600 }}>{o}</Z>)}
            </>
          )}
        </>
      )}

      {v.vista === "codigo" && (
        <>
          <div style={{ position: "absolute", left: 24, top: 62, fontSize: 21, fontWeight: 600 }}>Apps Script</div>
          <Z {...z} id="guardar" x={420} y={56} w={130} h={42} estilo={{ ...caja, fontSize: 18, fontWeight: 600, justifyContent: "center", padding: 0 }}>{v.guardado ? "✓ Guardado" : "Guardar"}</Z>
          <Z {...z} id="ejecutar" x={564} y={56} w={130} h={42} estilo={{ background: "#D5F0DF", color: "#17683A", fontSize: 18, fontWeight: 600, justifyContent: "center", padding: 0 }}>▶ Ejecutar</Z>
          <div style={{ position: "absolute", left: 708, top: 64, fontSize: 17, color: "#59565F", whiteSpace: "nowrap" }}>crearDashboard</div>
          <Z {...z} id="codigo" x={30} y={118} w={840} h={410} estilo={{ background: "#1A1426", color: "#E3D0F7", alignItems: "flex-start", padding: 24, fontSize: 19, lineHeight: 1.7, whiteSpace: "pre", fontFamily: "ui-monospace, monospace" }}>{v.pegado ? 'function crearDashboard() {\n  const libro = SpreadsheetApp\n    .getActiveSpreadsheet();\n  prepararBase(base);\n  armarTablero(tablero, calculos);\n  tablaDinamica(libro, base);\n}' : "function myFunction() {\n\n}"}</Z>
          {v.permiso && (
            <>
              <div style={{ position: "absolute", inset: 0, top: 48, background: "rgba(26,20,38,.35)" }} />
              <div style={{ position: "absolute", left: 170, top: 130, width: 560, height: 310, borderRadius: 18, ...caja, padding: 28 }}><div style={{ fontSize: 26, fontWeight: 600 }}>Se necesita tu permiso</div><div style={{ fontSize: 20, lineHeight: 1.45, marginTop: 14, color: "#59565F" }}>Este código verá y cambiará tus hojas de cálculo.<br />Google no ha verificado esta aplicación.</div></div>
              <Z {...z} id="permitir" x={526} y={368} w={176} h={50} estilo={{ background: "#7A04B3", color: "#fff", fontSize: 20, fontWeight: 600, justifyContent: "center", padding: 0 }}>Permitir</Z>
            </>
          )}
        </>
      )}

      {v.vista === "tablero" && (
        <>
          <div style={{ position: "absolute", left: 30, top: 118, width: 840, height: 50, background: "#3A1160", color: "#fff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 23, fontWeight: 600 }}>Control y vigilancia</div>
          <Z {...z} id="filtro" x={30} y={180} w={270} h={62} estilo={{ background: "#7A04B3", color: "#fff", fontSize: 22, fontWeight: 600, justifyContent: "space-between" }}><span>Isla: {v.isla ?? "Todos"}</span><span>▾</span></Z>
          {["Mes: Todos", "Control: Todos"].map((t, i) => <div key={t} style={{ position: "absolute", left: 316 + i * 285, top: 180, width: 269, height: 62, background: "#EADFF8", borderRadius: 10, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 21, fontWeight: 600 }}>{t}</div>)}
          <Z {...z} id="indicador" x={30} y={256} w={840} h={116} estilo={{ ...caja, padding: 0, display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
            {(v.isla ? [["30", "Operativos"], ["27", "Infracciones"], ["10,1", "Por cada 100"]] : [["145", "Operativos"], ["69", "Infracciones"], ["5,6", "Por cada 100"]]).map(([n, t]) => <div key={t} style={{ textAlign: "center" }}><motion.div key={n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 42, fontWeight: 700, color: "#7A04B3", lineHeight: 1.1 }}>{n}</motion.div><div style={{ fontSize: 18, color: "#59565F" }}>{t}</div></div>)}
          </Z>
          <div style={{ position: "absolute", left: 30, top: 388, width: 840, height: 144, borderRadius: 12, ...caja, display: "flex", alignItems: "flex-end", gap: 40, padding: "14px 60px 0" }}>{(v.isla ? [0, 0, 92, 0] : [50, 33, 92, 12]).map((h, i) => <motion.div key={i} initial={false} animate={{ height: `${h}%` }} style={{ flex: 1, background: i === 2 ? "#9E06E4" : "#CDB3E8", borderRadius: "8px 8px 0 0" }} />)}</div>
        </>
      )}

      {v.vista === "dinamica" && (
        <>
          <Z {...z} id="resultado" x={30} y={124} w={400} h={262} estilo={{ padding: 0, borderRadius: 0, display: "block", borderTop: "2px solid #D9CDE9" }}>
            {[["Isla_limpia", "Infracciones", "Infracciones", "Infracciones"], ...POR_ISLA].map((f, i) => <div key={f[0]} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", height: 52, background: i ? "#fff" : "#EADFF8", border: "2px solid #D9CDE9", borderTop: 0, fontSize: 21, fontWeight: i ? 400 : 600, alignItems: "center", padding: "0 14px" }}><span>{v.filas ? f[0] : ""}</span><span>{v.valores ? f[v.octubre ? 3 : v.listo ? 2 : 1] : ""}</span></div>)}
          </Z>
          {v.botones ? (
            <>
              <div style={{ position: "absolute", left: 470, top: 124, width: 400, height: 250, borderRadius: 12, ...caja, padding: "12px 20px", fontSize: 21, fontWeight: 600 }}>Mes</div>
              {["Agosto", "Septiembre", "Octubre", "Noviembre"].map((m, i) => <Z key={m} {...z} id={`boton-${m}`} x={490 + (i % 2) * 184} y={176 + Math.floor(i / 2) * 84} w={172} h={66} estilo={{ background: v.octubre && m === "Octubre" ? "#7A04B3" : "#F5F0FC", color: v.octubre && m === "Octubre" ? "#fff" : undefined, fontSize: 20, fontWeight: 600, justifyContent: "center", padding: 0 }}>{m}</Z>)}
            </>
          ) : (
            <>
              <div style={{ position: "absolute", left: 470, top: 124, width: 400, height: 404, borderRadius: 12, background: "#F5F0FC", padding: "12px 20px", fontSize: 21, fontWeight: 600 }}>Campos de tabla dinámica</div>
              {["Isla_limpia", "Infracciones", "Revision"].map((c, i) => <Z key={c} {...z} id={`campo-${c}`} x={490} y={168 + i * 54} w={360} h={46} estilo={{ ...caja, fontSize: 19 }}>{[v.filas, v.valores, v.listo][i] ? "☑" : "☐"}&nbsp; {c}</Z>)}
              {([["Filas", v.filas && "Isla_limpia"], ["Valores", v.valores && "Infracciones"], ["Filtros", v.listo && "Revision: Correcto"]] as const).map(([t, x], i) => <div key={t} style={{ position: "absolute", left: 490, top: 346 + i * 58, width: 360, height: 50, borderRadius: 10, background: x ? "#D5F0DF" : "#fff", border: "2px dashed #CFC2E0", display: "flex", alignItems: "center", padding: "0 14px", fontSize: 18 }}><b style={{ width: 90, fontWeight: 600 }}>{t}</b>{x}</div>)}
            </>
          )}
        </>
      )}

      {esForm && (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 48, bottom: 0, background: "#F1E6FB" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 48, height: 58, background: "#fff" }} />
          <div style={{ position: "absolute", left: 330, top: 64, fontSize: 20, fontWeight: 600, color: v.vista === "form" ? "#7A04B3" : "#59565F" }}>Preguntas</div>
          <Z {...z} id="respuestas" x={452} y={56} w={128} h={42} estilo={{ fontSize: 20, fontWeight: 600, justifyContent: "center", color: v.vista === "form" ? "#59565F" : "#7A04B3" }}>Respuestas</Z>
          <div style={{ position: "absolute", left: 130, top: 124, width: 640, height: 74, borderRadius: 14, ...caja, padding: "18px 24px", fontSize: 26, fontWeight: 600 }}>{v.vista === "form" ? "Registro de operativos" : "0 respuestas"}</div>
          {v.vista === "form" ? (
            <>
              <div style={{ position: "absolute", left: 130, top: 214, width: 640, height: v.mas ? 200 : 250, borderRadius: 14, ...caja }} />
              <Z {...z} id="pregunta" x={152} y={234} w={350} h={54} estilo={{ background: "#F5F0FC", fontSize: 21, color: v.preg ? "#1A1426" : "#6B6772" }}>{v.preg ? "Isla" : "Pregunta sin título"}</Z>
              <Z {...z} id="tipoPregunta" x={526} y={234} w={222} h={54} estilo={{ ...caja, fontSize: 18, justifyContent: "space-between" }}><span>{v.desp ? "Desplegable" : "Varias opciones"}</span><span>▾</span></Z>
              {["1. Santa Cruz", "2. San Cristóbal"].map((t, i) => <div key={t} style={{ position: "absolute", left: 166, top: 308 + i * 34, fontSize: 19, color: "#59565F" }}>{v.desp ? t : `○ Opción ${i + 1}`}</div>)}
              <Z {...z} id="obligatoria" x={556} y={v.mas ? 362 : 408} w={192} h={42} estilo={{ fontSize: 18, justifyContent: "space-between" }}><span>Obligatoria</span><span style={{ width: 44, height: 24, borderRadius: 12, background: v.obl ? "#9E06E4" : "#BDB3C9", position: "relative" }}><motion.span animate={{ x: v.obl ? 22 : 2 }} style={{ position: "absolute", top: 2, width: 20, height: 20, borderRadius: 10, background: "#fff" }} /></span></Z>
              {v.mas && <div style={{ position: "absolute", left: 130, top: 430, width: 640, height: 90, borderRadius: 14, ...caja, padding: "26px 24px", fontSize: 21 }}>Tipo de control</div>}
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
            <div style={{ fontSize: 30, fontWeight: 700 }}>{!v.cargada ? "Haz clic para agregar un título" : v.dos ? "Isabela casi duplica el promedio" : "[Situación: qué pasa y por qué importa]"}</div>
            {v.graf && <div style={{ position: "absolute", left: 200, right: 60, bottom: 30, height: 220, display: "flex", alignItems: "flex-end", gap: 26 }}>{[50, 33, 96, 12].map((h, i) => <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} style={{ flex: 1, background: i === 2 ? "#9E06E4" : "#CDB3E8", borderRadius: "8px 8px 0 0" }} />)}</div>}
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
