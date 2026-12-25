"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "motion/react";

/**
 * Animaciones de las diapositivas. Cada escena se dibuja en un lienzo de
 * 800 × 600 y recibe el paso actual (`p`, desde 0): los objetos se mueven a la
 * posición que les toca en ese paso, hacia delante o hacia atrás.
 */
export type Escena = (props: { p: number }) => ReactNode;

const K = {
  a: "#9E06E4", // acento
  o: "#3A1160", // oscuro
  s: "#E3D0F7", // suave
  l: "#F5F0FC", // lila
  t: "#1A1426", // tinta
  g: "#59565F", // gris
  b: "#FFFFFF",
  ok: "#17683A",
  okf: "#D5F0DF",
  am: "#7A4900",
  amf: "#FFE6AE",
  ro: "#A31B22",
  rof: "#FBD9DB",
} as const;

const muelle = { type: "spring", stiffness: 170, damping: 24 } as const;

type CajaProps = {
  ver?: boolean;
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** Retraso de entrada en segundos. */
  d?: number;
  fondo?: string;
  color?: string;
  borde?: string;
  r?: number;
  tam?: number;
  peso?: number;
  centro?: boolean;
  giro?: number;
  escala?: number;
  relleno?: string;
  z?: number;
  /** Desde dónde entra. */
  desde?: "abajo" | "izquierda" | "derecha" | "arriba" | "centro";
  children?: ReactNode;
};

const DESDE = { abajo: [0, 36], arriba: [0, -36], izquierda: [-60, 0], derecha: [60, 0], centro: [0, 0] } as const;

function Caja({
  ver = true, x, y, w, h, d = 0, fondo, color = K.t, borde, r = 14, tam = 22, peso = 500, centro, giro = 0, escala = 1,
  relleno, z, desde = "abajo", children,
}: CajaProps) {
  const [dx, dy] = DESDE[desde];
  const estado = ver
    ? { opacity: 1, x, y, scale: escala, rotate: giro, backgroundColor: fondo ?? "rgba(255,255,255,0)", color }
    : { opacity: 0, x: x + dx, y: y + dy, scale: 0.92 * escala, rotate: giro, backgroundColor: fondo ?? "rgba(255,255,255,0)", color };
  return (
    <motion.div
      initial={{ ...estado, opacity: 0, x: x + dx, y: y + dy, scale: 0.92 * escala }}
      animate={{ ...estado, ...(w !== undefined ? { width: w } : {}), ...(h !== undefined ? { height: h } : {}) }}
      transition={{ ...muelle, delay: ver ? d : 0 }}
      style={{
        position: "absolute", left: 0, top: 0, width: w, height: h, borderRadius: r, fontSize: tam, fontWeight: peso, lineHeight: 1.28,
        border: borde ? `2px solid ${borde}` : undefined, padding: relleno ?? (fondo || borde ? "10px 16px" : 0), zIndex: z,
        display: "flex", flexDirection: "column", justifyContent: "center", alignItems: centro ? "center" : "stretch", textAlign: centro ? "center" : "left",
      }}
    >
      {children}
    </motion.div>
  );
}

/** Hoja de papel con título. */
const Papel = ({ titulo, children, tono = K.g, ...c }: CajaProps & { titulo?: string; tono?: string }) => (
  <Caja fondo={K.b} borde="#D9CDE9" r={18} relleno="0" {...c}>
    <div style={{ position: "absolute", inset: 0, padding: "18px 22px", display: "flex", flexDirection: "column", gap: 8 }}>
      {titulo && <div style={{ fontSize: 20, fontWeight: 600, color: tono }}>{titulo}</div>}
      {children}
    </div>
  </Caja>
);

/** Renglón gris que se escribe solo. */
const Renglon = ({ ver = true, w = "100%", d = 0, c = "#DDD3EA", h = 10 }: { ver?: boolean; w?: string; d?: number; c?: string; h?: number }) => (
  <motion.div
    initial={{ width: 0 }}
    animate={{ width: ver ? w : 0, backgroundColor: c }}
    transition={{ duration: 0.55, delay: ver ? d : 0, ease: "easeOut" }}
    style={{ height: h, borderRadius: 6, flexShrink: 0 }}
  />
);

/** Texto que aparece palabra por palabra. */
const Escribe = ({ t, ver = true, d = 0, paso = 0.05 }: { t: string; ver?: boolean; d?: number; paso?: number }) => (
  <span>
    {t.split(" ").map((x, i) => (
      <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: ver ? 1 : 0 }} transition={{ delay: ver ? d + i * paso : 0, duration: 0.2 }}>
        {x}{" "}
      </motion.span>
    ))}
  </span>
);

const Flecha = ({ ver = true, de, a, c = K.a, d = 0, curva = 0, punta = true }: { ver?: boolean; de: [number, number]; a: [number, number]; c?: string; d?: number; curva?: number; punta?: boolean }) => {
  const [x1, y1] = de;
  const [x2, y2] = a;
  const mx = (x1 + x2) / 2 + (y1 - y2) * curva;
  const my = (y1 + y2) / 2 + (x2 - x1) * curva;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const ala = (s: number) => `${x2 - 14 * Math.cos(ang + s)},${y2 - 14 * Math.sin(ang + s)}`;
  return (
    <svg width={800} height={600} style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }} aria-hidden="true">
      <motion.path
        d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`}
        fill="none" stroke={c} strokeWidth={4} strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: ver ? 1 : 0, opacity: ver ? 1 : 0 }}
        transition={{ duration: 0.5, delay: ver ? d : 0 }}
      />
      {punta && (
        <motion.polyline
          points={`${ala(0.5)} ${x2},${y2} ${ala(-0.5)}`}
          fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"
          initial={{ opacity: 0 }}
          animate={{ opacity: ver ? 1 : 0 }}
          transition={{ delay: ver ? d + 0.4 : 0, duration: 0.15 }}
        />
      )}
    </svg>
  );
};

/** Número que cuenta hasta su valor. */
function Numero({ v, dec = 0, fin = "", d = 0 }: { v: number; dec?: number; fin?: string; d?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previo = useRef(0);
  const quieto = useReducedMotion();
  const texto = (n: number) => n.toFixed(dec).replace(".", ",") + fin;
  useEffect(() => {
    const pon = (n: number) => {
      if (ref.current) ref.current.textContent = n.toFixed(dec).replace(".", ",") + fin;
    };
    if (quieto) return pon(v);
    const c = animate(previo.current, v, { duration: 0.9, delay: d, ease: "easeOut", onUpdate: pon });
    previo.current = v;
    return () => c.stop();
  }, [v, dec, fin, d, quieto]);
  return <span ref={ref} style={{ fontVariantNumeric: "tabular-nums" }}>{texto(quieto ? v : 0)}</span>;
}

/** Barra horizontal o vertical que crece. */
const Barra = ({ x, y, w, h, v, c = K.a, d = 0, vertical, fondo = "#EDE4F7" }: { x: number; y: number; w: number; h: number; v: number; c?: string; d?: number; vertical?: boolean; fondo?: string }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: fondo, borderRadius: 10, overflow: "hidden" }}>
    <motion.div
      initial={false}
      animate={vertical ? { height: `${v * 100}%`, backgroundColor: c } : { width: `${v * 100}%`, backgroundColor: c }}
      transition={{ ...muelle, delay: d }}
      style={vertical ? { position: "absolute", bottom: 0, left: 0, right: 0 } : { height: "100%" }}
    />
  </div>
);

const Logo = ({ n, t = 48 }: { n: string; t?: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/images/curso-ia/herramientas/${n}.svg`} alt="" width={t} height={t} style={{ width: t, height: t, objectFit: "contain" }} />
);

const Persona = ({ c = K.o, t = 64 }: { c?: string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="21" r="13" fill={c} />
    <path d="M8 60c0-14 10.5-22 24-22s24 8 24 22z" fill={c} />
  </svg>
);
const Signo = ({ si, t = 34 }: { si: boolean; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 34 34" aria-hidden="true">
    <circle cx="17" cy="17" r="17" fill={si ? K.ok : K.ro} />
    <path d={si ? "M9 17.5l5.5 5.5L25 12" : "M11 11l12 12M23 11L11 23"} fill="none" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Fila = ({ children, sep = 12 }: { children: ReactNode; sep?: number }) => <div style={{ display: "flex", alignItems: "center", gap: sep }}>{children}</div>;
const PC = ({ children = "[POR CONFIRMAR]" }: { children?: ReactNode }) => <span style={{ background: K.amf, color: K.am, borderRadius: 6, padding: "0 6px", fontWeight: 600 }}>{children}</span>;

/** Fondo de color que se pinta detrás de una frase. */
const Marca = ({ ver, tono, children, d = 0 }: { ver: boolean; tono: "ok" | "am" | "ro"; children: ReactNode; d?: number }) => (
  <motion.span
    initial={false}
    animate={{ backgroundColor: ver ? { ok: K.okf, am: K.amf, ro: K.rof }[tono] : "rgba(255,255,255,0)", color: ver ? K[tono] : K.t }}
    transition={{ duration: 0.4, delay: ver ? d : 0 }}
    style={{ borderRadius: 6, padding: "1px 5px", margin: "0 -5px" }}
  >
    {children}
  </motion.span>
);

const ease = { duration: 0.4 };
const Tacha = ({ ver, children, d = 0 }: { ver: boolean; children: ReactNode; d?: number }) => (
  <span style={{ position: "relative", whiteSpace: "nowrap" }}>
    {children}
    <motion.span initial={false} animate={{ scaleX: ver ? 1 : 0 }} transition={{ ...ease, delay: ver ? d : 0 }} style={{ position: "absolute", left: 0, right: 0, top: "52%", height: 3, background: K.ro, transformOrigin: "left" }} />
  </span>
);

// ================================================================== Día 1

const DOCENTES = [["docente-jhonatan", "Jhonatan Quihuiri", "Prompts y documentos"], ["docente-jackson", "Jackson Bautista", "Actas, datos y láminas"]];
const SEMANA = [["Lunes", "5 prompts reutilizables"], ["Martes", "Informe, memorando y oficio"], ["Miércoles", "Acta y compromisos"], ["Jueves", "Dashboard con filtros"], ["Viernes", "Presentación final"]];
const bienvenida: Escena = ({ p }) => (
  <>
    {DOCENTES.map(([f, n, x], i) => (
      <Caja key={f} ver={p === 0} x={50 + i * 370} y={90} w={330} h={420} d={i * 0.2} fondo={K.b} borde="#D9CDE9" r={26} relleno="24px" centro>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/curso-ia/${f}.webp`} alt="" width={240} height={240} style={{ borderRadius: 24, marginBottom: 20 }} />
        <span style={{ fontSize: 28, fontWeight: 700 }}>{n}</span>
        <span style={{ fontSize: 21, color: K.g, marginTop: 4 }}>{x}</span>
      </Caja>
    ))}
    {SEMANA.map(([d, x], i) => (
      <Caja key={d} ver={p === 1} x={50} y={24 + i * 112} w={700} h={98} d={i * 0.14} fondo={i === 0 ? K.a : K.b} color={i === 0 ? K.b : K.t} borde={i === 0 ? K.a : "#D9CDE9"} r={20} relleno="0 28px" desde="izquierda">
        <Fila sep={20}><span style={{ fontSize: 24, fontWeight: 600, width: 150 }}>{d}</span><span style={{ fontSize: 28, fontWeight: 700 }}>{x}</span></Fila>
      </Caja>
    ))}
    <Papel ver={p === 2} x={50} y={60} w={330} h={400} titulo="Tus 5 prompts" tono={K.a} desde="izquierda">
      {[1, 2, 3, 4, 5].map((i) => <Fila key={i}><span style={{ fontSize: 24, fontWeight: 700, color: K.a, width: 24, lineHeight: 2.1 }}>{i}</span><Renglon ver={p === 2} d={0.2 + i * 0.12} w={i % 2 ? "82%" : "66%"} h={14} /></Fila>)}
    </Papel>
    <Papel ver={p === 2} x={420} y={60} w={330} h={400} titulo="Una comparación" tono={K.a} d={0.25} desde="derecha">
      {["Respuesta A", "Respuesta B"].map((t, i) => <div key={t} style={{ marginTop: 14 }}><Fila><Signo si={i === 0} t={38} /><span style={{ fontSize: 24, fontWeight: 600 }}>{t}</span></Fila><div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}><Renglon ver={p === 2} d={0.5 + i * 0.2} h={14} /><Renglon ver={p === 2} d={0.6 + i * 0.2} w="60%" h={14} /></div></div>)}
    </Papel>
    <Caja ver={p === 2} x={50} y={490} w={700} d={0.8} centro tam={26} peso={600} color={K.a}>Los guardas y los usas en tu oficina</Caja>
    {[["Prueba al mismo tiempo", "Ten el asistente abierto junto a la clase"], ["Pregunta cuando quieras", "Por el chat o con el micrófono"], ["Si te atrasas, avisa", "Las láminas y los archivos quedan en el aula"]].map(([t, x], i) => (
      <Caja key={t} ver={p >= 3} x={50} y={50 + i * 172} w={700} h={150} d={i * 0.18} fondo={i === 1 ? K.a : K.o} color={K.b} r={24} relleno="0 34px" desde="derecha">
        <b style={{ fontSize: 31 }}>{t}</b><span style={{ fontSize: 23, marginTop: 4 }}>{x}</span>
      </Caja>
    ))}
  </>
);

const prediccion: Escena = ({ p }) => {
  const op = [["lunes", 0.42], ["viernes", 0.31], ["martes", 0.18], ["12 de marzo", 0.09]] as const;
  return (
    <>
      {"El informe se entregó el".split(" ").map((x, i) => (
        <Caja key={i} x={[40, 106, 248, 312, 466][i]} y={p === 0 ? 260 : p >= 3 ? 24 : 60} d={i * 0.12} fondo={K.b} borde="#D9CDE9" tam={25} relleno="8px 13px">{x}</Caja>
      ))}
      <Caja x={526} y={p === 0 ? 260 : p >= 3 ? 24 : 60} w={234} h={52} d={0.7} borde={K.a} fondo={p >= 2 ? K.a : K.l} color={p >= 2 ? K.b : K.a} tam={25} peso={600} centro relleno="6px">
        {p >= 2 ? "lunes" : "¿ ?"}
      </Caja>
      {op.map(([t, v], i) => (
        <div key={t}>
          <Caja ver={p === 1 || p === 2} x={60} y={176 + i * 76} w={180} d={i * 0.1} tam={24} peso={i === 0 ? 700 : 500} desde="izquierda">{t}</Caja>
          <Caja ver={p === 1 || p === 2} x={250} y={170 + i * 76} w={420} h={42} d={i * 0.1} relleno="0">
            <Barra x={0} y={0} w={420} h={42} v={p >= 1 ? v * 2.2 : 0} d={0.2 + i * 0.1} c={i === 0 ? K.a : "#C99BEF"} />
          </Caja>
          <Caja ver={p === 1 || p === 2} x={690} y={176 + i * 76} w={80} tam={24} d={i * 0.1}><Numero v={p >= 1 ? v * 100 : 0} fin=" %" /></Caja>
        </div>
      ))}
      <Caja ver={p === 1} x={60} y={500} w={680} tam={20} color={K.g}>Porcentajes de ejemplo: así elige la palabra que suena más probable.</Caja>
      <Caja ver={p === 2} x={130} y={490} w={540} h={78} fondo={K.amf} color={K.am} tam={27} peso={700} centro giro={-2} desde="centro">Suena bien. ¿Alguien lo comprobó?</Caja>
      {[["Practica con el caso del taller", "En tu trabajo, pregunta antes qué puedes subir"], ["Compara con el original", "Sobre todo fechas, cifras y nombres"], ["Lee todo antes de firmar", "El documento sale con tu nombre"]].map(([t, x], i) => (
        <Caja key={t} ver={p >= 3} x={50} y={130 + i * 148} w={700} h={128} d={i * 0.18} fondo={i === 1 ? K.a : K.o} color={K.b} r={22} relleno="0 28px" desde="derecha">
          <Fila sep={24}><span style={{ fontSize: 58, fontWeight: 700, color: K.s, width: 50 }}>{i + 1}</span><span><b style={{ fontSize: 30, display: "block" }}>{t}</b><span style={{ fontSize: 22 }}>{x}</span></span></Fila>
        </Caja>
      ))}
    </>
  );
};

const asistentes: Escena = ({ p }) => {
  const L = [["chatgpt", "ChatGPT", "chatgpt.com"], ["gemini", "Gemini", "gemini.google.com"], ["claude", "Claude", "claude.ai"], ["qwen", "Qwen", "chat.qwen.ai"], ["deepseek", "DeepSeek", "chat.deepseek.com"]];
  return (
    <>
      {L.map(([n, t, u], i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const enLista = p === 1;
        const x = p === 0 ? 400 + 220 * Math.cos(a) - 75 : enLista ? 70 : 40 + i * 148;
        const y = p === 0 ? 300 + 200 * Math.sin(a) - 65 : enLista ? 30 + i * 110 : 20;
        return (
          <Caja key={n} x={x} y={y} w={enLista ? 660 : p === 0 ? 150 : 128} h={enLista ? 92 : p === 0 ? 130 : 104} d={p === 0 ? i * 0.12 : i * 0.04} fondo={K.b} borde="#D9CDE9" r={20} relleno="8px">
            <div style={{ display: "flex", flexDirection: enLista ? "row" : "column", alignItems: "center", justifyContent: enLista ? "flex-start" : "center", gap: enLista ? 22 : 8, paddingLeft: enLista ? 14 : 0 }}>
              <Logo n={n} t={p === 0 ? 56 : 44} />
              <b style={{ fontSize: enLista ? 26 : 20, fontWeight: 600, width: enLista ? 150 : undefined }}>{t}</b>
              {enLista && <span style={{ fontSize: 25, color: K.a, fontWeight: 600 }}>{u}</span>}
            </div>
          </Caja>
        );
      })}
      <Caja ver={p === 0} x={300} y={262} w={200} d={0.7} centro tam={26} peso={700} desde="centro">Cinco asistentes, una misma forma de pedir</Caja>
      <Papel ver={p >= 2} x={60} y={156} w={680} h={410}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 176, background: K.l, borderRadius: "16px 0 0 16px" }} />
      </Papel>
      {([["+  Nuevo chat", 78, 186, 144, "Empieza de cero cada tema", 250, 192], ["+", 268, 484, 52, "Adjunta archivos", 236, 404], ["Escribe aquí tu mensaje", 334, 484, 290, "La caja de mensaje", 378, 330], ["↑", 640, 484, 60, "Enviar", 640, 404]] as const).map(([t, x, y, w, e, ex, ey], i) => (
        <div key={t}>
          <Caja ver={p >= 2} x={x} y={y} w={w} h={52} d={0.2 + i * 0.1} fondo={p >= 3 ? (i === 2 ? K.s : K.a) : K.l} color={p >= 3 && i !== 2 ? K.b : K.t} borde={p >= 3 ? K.a : "#D9CDE9"} tam={i === 0 || i === 2 ? 19 : 28} peso={600} centro={i !== 2} relleno="4px 10px">{t}</Caja>
          <Caja ver={p >= 3} x={ex} y={ey} d={0.25 + i * 0.22} tam={21} peso={600} color={K.a}>{e}</Caja>
        </div>
      ))}
      <Flecha ver={p >= 3} de={[288, 438]} a={[293, 478]} d={0.55} />
      <Flecha ver={p >= 3} de={[470, 364]} a={[474, 478]} d={0.75} />
      <Flecha ver={p >= 3} de={[668, 438]} a={[670, 478]} d={1} />
    </>
  );
};

const LETRAS = [
  ["R", "Rol", "Actúa como analista administrativo."],
  ["O", "Objetivo", "Redacta un informe de seguimiento."],
  ["C", "Contexto", "Es para la coordinación. Reunión simulada."],
  ["I", "Insumos", "Usa solo las notas adjuntas."],
  ["F", "Formato", "Una página, con resultados y conclusiones."],
  ["V", "Verificación", "Escribe [POR CONFIRMAR] en lo que falte."],
] as const;
const formula: Escena = ({ p }) => {
  const hasta = [0, 2, 4, 6][p];
  return (
    <>
      {LETRAS.map(([l, n, x], i) => {
        const activa = i < hasta;
        const nueva = activa && i >= hasta - 2;
        return (
          <div key={l}>
            <Caja x={p === 0 ? 40 + i * 122 : 30} y={p === 0 ? 170 : 14 + i * 97} w={p === 0 ? 108 : 84} h={p === 0 ? 150 : 84} d={p === 0 ? i * 0.12 : 0} desde="arriba" fondo={activa ? K.a : p === 0 ? K.o : K.s} color={activa || p === 0 ? K.b : K.o} r={20} centro tam={p === 0 ? 76 : 46} peso={700} relleno="0" escala={nueva ? 1.06 : 1}>{l}</Caja>
            <Caja ver={p === 0} x={40 + i * 122} y={336} w={108} d={0.4 + i * 0.12} centro tam={20} peso={600}>{n === "Verificación" ? "Verifica" : n}</Caja>
            <Caja ver={activa} x={136} y={14 + i * 97} w={634} h={84} d={nueva ? (i % 2) * 0.35 : 0} desde="izquierda" fondo={nueva ? K.b : K.l} borde={nueva ? K.a : "#E3D8F0"} r={20} relleno="0 22px">
              <span style={{ fontSize: 19, color: K.a, fontWeight: 700 }}>{n}</span>
              <span style={{ fontSize: 25, fontWeight: 600 }}>{x}</span>
            </Caja>
          </div>
        );
      })}
      <Caja ver={p === 0} x={100} y={440} w={600} d={1.1} centro tam={28} peso={600} color={K.a}>Seis preguntas antes de pulsar Enviar</Caja>
    </>
  );
};

const mejora: Escena = ({ p }) => {
  const partes = ["Actúa como analista.", "Es para la coordinación.", "Usa solo las notas adjuntas.", "Una página, con tabla.", "Marca lo que falte."];
  const n = [0, 2, 4, 5][p];
  return (
    <>
      <Papel x={20} y={20} w={360} h={440} titulo="Lo que pido" tono={K.a}>
        <div style={{ fontSize: 24, fontWeight: 600, marginTop: 6 }}>Hazme un informe{p > 0 ? " de seguimiento." : "."}</div>
        {partes.map((t, i) => (
          <motion.div key={t} initial={false} animate={{ opacity: i < n ? 1 : 0, x: i < n ? 0 : -30 }} transition={{ ...muelle, delay: i < n ? (i % 2) * 0.2 : 0 }} style={{ background: K.s, borderRadius: 12, padding: "9px 14px", fontSize: 21, fontWeight: 500 }}>{t}</motion.div>
        ))}
      </Papel>
      <Papel x={420} y={20} w={360} h={440} titulo="Lo que recibo" tono={K.g}>
        {[["Resumen general", 0], ["Afectaciones por isla", 1], ["Tabla de datos", 2], ["Datos por confirmar", 3]].map(([t, en], i) => (
          <motion.div key={t} initial={false} animate={{ opacity: p >= (en as number) ? 1 : 0.12 }} style={{ marginTop: 4 }}>
            <div style={{ fontSize: 21, fontWeight: 600, marginBottom: 7, color: i === 3 && p >= 3 ? K.am : K.t }}>{t}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <Renglon ver={p >= (en as number)} d={0.25} c={i === 3 ? "#F3C768" : undefined} />
              <Renglon ver={p >= (en as number)} d={0.4} w="70%" c={i === 3 ? "#F3C768" : undefined} />
            </div>
          </motion.div>
        ))}
      </Papel>
      <Caja x={20} y={490} w={760} tam={24} peso={600}>Qué tan útil es la respuesta</Caja>
      <Barra x={20} y={534} w={760} h={34} v={[0.14, 0.42, 0.74, 0.96][p]} c={p === 0 ? K.ro : p < 3 ? "#C99BEF" : K.a} />
    </>
  );
};

const hechos: Escena = ({ p }) => (
  <>
    <Papel x={20} y={20} w={p >= 3 ? 370 : 760} h={p >= 3 ? 560 : 440} titulo="Notas del equipo" tono={K.a}>
      <div style={{ fontSize: p >= 3 ? 22 : 27, lineHeight: 1.55, marginTop: 6 }}>
        <Marca ver={p >= 1} tono="ok">Van 24 eventos en Galápagos.</Marca>{" "}
        <Marca ver={p >= 2} tono="am">La gente está más tranquila.</Marca>{" "}
        <Marca ver={p >= 1} tono="ok" d={0.25}>Hay 3 albergues abiertos en Santa Cruz.</Marca>{" "}
        <Marca ver={p >= 2} tono="am" d={0.25}>La reunión es, creo, el lunes.</Marca>{" "}
        <Marca ver={p >= 1} tono="ok" d={0.5}>La marea anegó la vía Antonio Gil.</Marca>
      </div>
    </Papel>
    <Caja ver={p === 1 || p === 2} x={40} y={492} w={340} h={74} fondo={K.okf} color={K.ok} tam={24} peso={600} centro>Tiene fuente</Caja>
    <Caja ver={p === 2} x={420} y={492} w={340} h={74} fondo={K.amf} color={K.am} tam={24} peso={600} centro>Opinión o duda</Caja>
    {[["24 eventos", "Con fuente"], ["3 albergues", "Con fuente"], ["Vía Antonio Gil", "Con fuente"], ["Tranquilidad", "Sin respaldo"], ["Fecha de reunión", "Por confirmar"]].map(([a, b], i) => (
      <Caja key={a} ver={p >= 3} x={420} y={76 + i * 100} w={360} h={84} d={i * 0.13} desde="izquierda" fondo={K.b} borde={i < 3 ? "#A9DDBD" : "#F0CF85"} relleno="0 18px">
        <span style={{ fontSize: 24, fontWeight: 600 }}>{a}</span><span style={{ fontSize: 20, color: i < 3 ? K.ok : K.am, fontWeight: 600 }}>{b}</span>
      </Caja>
    ))}
    <Caja ver={p >= 3} x={420} y={26} tam={22} peso={600} color={K.a}>Tabla de hechos</Caja>
  </>
);

const comparar: Escena = ({ p }) => {
  const F = [["Respeta los hechos", true, true], ["Es clara", true, true], ["No inventa datos", true, false], ["Cumple el formato", false, true]] as const;
  return (
    <>
      {(["A", "B"] as const).map((l, k) => (
        <Papel key={l} x={k ? 415 : 20} y={p >= 1 ? 10 : 90} w={365} h={p >= 1 ? 232 : 400} d={k * 0.15} desde={k ? "derecha" : "izquierda"} titulo={`Respuesta ${l}`} tono={K.a}>
          <Renglon d={0.3} /><Renglon d={0.4} w="86%" />
          <div style={{ fontSize: 23, fontWeight: 600, margin: "4px 0" }}>{k ? <Marca ver={p >= 2} tono="ro">Isabela: 540 personas</Marca> : <span>Isabela: <PC /></span>}</div>
          <Renglon d={0.6} w="92%" /><Renglon d={0.7} w="60%" />
        </Papel>
      ))}
      {F.map(([t, a, b], i) => (
        <Caja key={t} ver={p >= 1} x={20} y={262 + i * 62} w={760} h={54} d={i * 0.12} fondo={p >= 2 && i === 2 ? K.rof : K.l} relleno="0 20px">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px", alignItems: "center", fontSize: 23, fontWeight: 600 }}>
            {t}<span style={{ justifySelf: "center" }}><Signo si={a} /></span><span style={{ justifySelf: "center" }}><Signo si={b} /></span>
          </div>
        </Caja>
      ))}
      <Caja ver={p === 2} x={20} y={522} w={760} h={62} fondo={K.ro} color={K.b} tam={24} peso={600} centro>El 540 no está en las notas: lo inventó</Caja>
      <Caja ver={p >= 3} x={20} y={522} w={760} h={62} fondo={K.a} color={K.b} tam={24} peso={600} centro>Uso A como base y le pido el formato de B</Caja>
    </>
  );
};

// ================================================================== Día 2

const NuevoDoc = ({ t, lleno, ver, alto = 7 }: { t: string; lleno: boolean; ver: boolean; alto?: number }) => (
  <>
    <div style={{ fontSize: 23, fontWeight: 700, color: lleno ? K.a : K.g }}>{t}</div>
    {Array.from({ length: alto }, (_, i) => <Renglon key={i} ver={ver && (lleno || i % 3 === 0)} w={`${94 - ((i * 19) % 38)}%`} c={lleno ? "#C99BEF" : undefined} d={0.25 + i * 0.07} h={12} />)}
  </>
);

const TRAMITE = [["Revisar", "40 filas de Excel"], ["Informe", "8 secciones"], ["Memorando", "Para enviarlo"], ["Oficio", "Para pedir copias"]] as const;
const tramite: Escena = ({ p }) => (
  <>
    {TRAMITE.map(([t, x], i) => (
      <Caja key={t} ver={p < 2} x={60} y={24 + i * 142} w={p === 1 ? 330 : 680} h={122} d={i * 0.16} fondo={i ? K.b : K.o} color={i ? K.t : K.b} borde={i ? "#D9CDE9" : K.o} r={22} relleno="0 28px" desde="izquierda">
        <b style={{ fontSize: 31 }}>{t}</b><span style={{ fontSize: 23, color: i ? K.g : K.s }}>{x}</span>
      </Caja>
    ))}
    {["Cambian los datos", "Mismo formato", "Mismo formato", "Mismo formato"].map((t, i) => (
      <Caja key={i} ver={p === 1} x={420} y={44 + i * 142} w={330} h={82} d={0.2 + i * 0.14} fondo={i ? K.okf : K.amf} color={i ? K.ok : K.am} r={18} tam={26} peso={700} centro desde="derecha">{t}</Caja>
    ))}
    <Papel ver={p === 2} x={30} y={40} w={250} h={230} titulo="Tus datos" tono={K.g} desde="izquierda">{[80, 92, 66, 86].map((w, i) => <Renglon key={i} w={`${w}%`} d={i * 0.08} h={14} />)}</Papel>
    <Papel ver={p === 2} x={30} y={310} w={250} h={230} titulo="Tu formato" tono={K.g} d={0.15} desde="izquierda">{[50, 92, 50, 86].map((w, i) => <Renglon key={i} w={`${w}%`} d={i * 0.08} h={14} />)}</Papel>
    <Flecha ver={p === 2} de={[290, 170]} a={[372, 260]} d={0.3} /><Flecha ver={p === 2} de={[290, 410]} a={[372, 320]} d={0.4} />
    <Caja ver={p === 2} x={380} y={220} w={140} h={140} fondo={K.a} color={K.b} r={34} centro tam={46} peso={700} d={0.4} desde="centro">IA</Caja>
    <Flecha ver={p === 2} de={[528, 290]} a={[566, 290]} d={0.6} />
    <Papel ver={p === 2} x={574} y={130} w={206} h={320} borde={K.a} d={0.7} desde="derecha"><NuevoDoc t="Informe lleno" lleno ver={p === 2} alto={9} /></Papel>
    {([["Tú revisas", "Con el caso al lado"], ["Tú corriges", "Lo que falte o no cuadre"], ["Tú firmas y envías", "Por Quipux, como siempre"]] as const).map(([t, x], i) => (
      <Caja key={t} ver={p >= 3} x={60} y={44 + i * 178} w={680} h={150} d={i * 0.18} fondo={i === 2 ? K.a : K.o} color={K.b} r={26} relleno="0 34px" desde="derecha"><Fila sep={26}><Signo si t={54} /><span style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 32 }}>{t}</b><span style={{ fontSize: 23 }}>{x}</span></span></Fila></Caja>
    ))}
  </>
);

const FILAS_INV = [["ITT-2021-001", "42", "30", "Fojas distintas"], ["ITT-2022-003", "Cerró en 2025", "", "Todavía no pasa"], ["ITT-2023-002", "En la lista", "No está", "Falta en la caja"], ["RES-2022-002", "Público", "", "Es confidencial"]] as const;
const inventario: Escena = ({ p }) => (
  <>
    <Caja ver={p !== 1} x={20} y={16} w={760} h={64} fondo={K.o} color={K.b} r={14} relleno="0 22px">
      <div style={{ display: "grid", gridTemplateColumns: "200px 190px 130px 1fr", fontSize: 23, fontWeight: 600 }}><span>Expediente</span><span>Inventario</span><span>Caja</span><span>{p >= 2 ? "Novedad" : ""}</span></div>
    </Caja>
    {FILAS_INV.map(([n, a, b, m], i) => (
      <Caja key={n} ver={p !== 1} x={20} y={92 + i * 84} w={760} h={74} d={i * 0.1} fondo={K.b} borde={p >= 3 && i < 3 ? K.ok : "#D9CDE9"} r={14} relleno="0 22px">
        <div style={{ display: "grid", gridTemplateColumns: "200px 190px 130px 1fr", alignItems: "center", fontSize: 23, fontWeight: 500 }}>
          <b style={{ fontWeight: 600 }}>{n}</b><span>{a}</span><span>{b}</span>
          <motion.span initial={false} animate={{ opacity: p >= 2 ? 1 : 0, x: p >= 2 ? 0 : 20 }} transition={{ delay: p >= 2 ? 0.25 + i * 0.18 : 0 }} style={{ fontWeight: 600, fontSize: 21, color: i === 1 ? K.am : K.ro, background: i === 1 ? K.amf : K.rof, borderRadius: 10, padding: "6px 12px", justifySelf: "start", whiteSpace: "nowrap" }}>{m}</motion.span>
        </div>
      </Caja>
    ))}
    <Caja ver={p === 0} x={20} y={460} w={760} h={96} fondo={K.l} centro tam={26} peso={600} d={0.5}>40 filas y 5 cajas para comparar</Caja>
    {([["Está cerrado", "Con fecha de cierre correcta"], ["Cumplió dos años", "Cerrado hasta el 5 de enero de 2025"], ["Coincide con la caja", "Las mismas fojas"], ["Tiene el acceso correcto", "Residencia es confidencial"]] as const).map(([t, x], i) => (
      <Caja key={t} ver={p === 1} x={50} y={20 + i * 142} w={700} h={124} d={i * 0.15} fondo={K.b} borde="#D9CDE9" r={22} relleno="0 28px" desde="izquierda"><Fila sep={24}><Signo si t={48} /><span style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 28 }}>{t}</b><span style={{ fontSize: 22, color: K.g }}>{x}</span></span></Fila></Caja>
    ))}
    <Caja ver={p === 2} x={20} y={460} w={760} h={96} fondo={K.a} color={K.b} centro tam={26} peso={600} d={1}>Cada novedad con su motivo</Caja>
    {([[26, "listos", K.okf, K.ok], [9, "por corregir", K.rof, K.ro], [4, "todavía no", K.amf, K.am]] as const).map(([v, t, f, c], i) => (
      <Caja key={t} ver={p >= 3} x={20 + i * 258} y={444} w={244} h={130} d={0.2 + i * 0.15} fondo={f} color={c} r={20} centro><span style={{ fontSize: 54, fontWeight: 700, lineHeight: 1 }}><Numero v={p >= 3 ? v : 0} d={0.3} /></span><span style={{ fontSize: 23, fontWeight: 600, marginTop: 6 }}>{t}</span></Caja>
    ))}
  </>
);

const SEC_INFORME = ["Antecedentes", "Base normativa", "Objetivo", "Análisis", "Resultados", "Conclusiones", "Recomendaciones", "Anexos"];
const informe: Escena = ({ p }) => {
  const lado = p === 1 || p === 2;
  return (
    <>
      <Papel x={lado ? 20 : 170} y={10} w={lado ? 400 : 460} h={580} titulo="Informe técnico" tono={K.a}>
        <span style={{ fontSize: 20, fontWeight: 600 }}>Nro. <PC /></span>
        {SEC_INFORME.map((t, i) => (
          <div key={t}>
            <div style={{ fontSize: 20, fontWeight: 600, color: lado && i === 4 ? K.a : K.t }}>{i + 1}. {t}{p === 0 && <span style={{ color: K.g, fontWeight: 500 }}> [ … ]</span>}</div>
            <div style={{ marginTop: 6, marginBottom: p === 0 ? 22 : 3 }}>
              {p === 0 ? null : i === 4 ? <span style={{ fontSize: 20, fontWeight: 600 }}>26 de 39 listos</span> : <Renglon ver={p >= 3 || i < 4} d={0.15 + (i % 4) * 0.12} w={`${92 - (i * 17) % 40}%`} c={p >= 3 ? "#C99BEF" : undefined} />}
            </div>
          </div>
        ))}
      </Papel>
      <Papel ver={lado} x={490} y={40} w={290} h={270} titulo="Hoja «Resumen»" tono={K.g} desde="derecha">
        {[["Listos", "26"], ["Por corregir", "9"], ["Todavía no", "4"]].map(([a, b]) => (
          <div key={a} style={{ display: "flex", justifyContent: "space-between", fontSize: 24, borderTop: "2px solid #EEE6F7", paddingTop: 10 }}><span style={{ color: K.g }}>{a}</span><b style={{ fontWeight: 600 }}>{b}</b></div>
        ))}
      </Papel>
      <Flecha ver={lado} de={[488, 180]} a={[392, 368]} curva={-0.15} d={0.4} />
      <Caja ver={p === 2} x={490} y={350} w={290} h={190} fondo={K.o} color={K.b} r={20} desde="derecha" relleno="0 24px">
        <span style={{ fontSize: 26 }}>26 + 9 + 4</span><span style={{ fontSize: 62, fontWeight: 700 }}><Numero v={p >= 2 ? 39 : 0} d={0.3} /></span><span style={{ fontSize: 20, color: K.s }}>La suma cuadra</span>
      </Caja>
    </>
  );
};

const oficioMemo: Escena = ({ p }) => {
  const Casa = ({ t, c }: { t: string; c: string }) => (
    <><div style={{ position: "absolute", inset: 0, borderRadius: 22, border: `3px solid ${c}`, background: K.b }} /><div style={{ position: "absolute", top: 16, left: 0, right: 0, textAlign: "center", fontSize: 24, fontWeight: 700, color: c }}>{t}</div></>
  );
  return (
    <>
      <Caja ver={p < 3} x={20} y={60} w={430} h={480} relleno="0"><Casa t="Consejo de Gobierno" c={K.o} /></Caja>
      <Caja ver={p === 0 || p === 2} x={540} y={150} w={240} h={300} relleno="0" d={0.2}><Casa t="Parque Nacional" c={K.g} /></Caja>
      {([[p === 2 ? "Secretaría Técnica" : "Gestión Documental", 60, 150], ["Dirección Financiera", 60, 390]] as const).map(([t, x, y], i) => (
        <Caja key={y} ver={p < 3} x={x} y={y} w={350} h={104} fondo={K.l} d={0.2 + i * 0.1} relleno="0 20px"><Fila sep={18}><Persona c={K.a} t={56} /><b style={{ fontSize: 24, fontWeight: 600 }}>{t}</b></Fila></Caja>
      ))}
      <Flecha ver={p === 1} de={[235, 262]} a={[235, 384]} d={0.2} />
      <Caja ver={p === 1} x={258} y={292} w={190} h={62} d={0.4} fondo={K.a} color={K.b} tam={24} peso={700} centro z={3}>Memorando</Caja>
      <Caja ver={p === 1} x={490} y={200} w={290} d={0.6} tam={25} peso={500} desde="derecha"><b style={{ color: K.a }}>Hacia adentro.</b> Envía el informe y pide las correcciones.</Caja>
      <Flecha ver={p === 2} de={[412, 200]} a={[600, 262]} curva={-0.2} d={0.2} />
      <Caja ver={p === 2} x={440} y={84} w={150} h={62} d={0.4} fondo={K.a} color={K.b} tam={26} peso={700} centro z={3}>Oficio</Caja>
      <Caja ver={p === 2} x={490} y={476} w={300} d={0.6} tam={24}><span><b style={{ color: K.a }}>Hacia afuera.</b> Pide copia de dos expedientes.</span></Caja>
      {[["", "Memorando", "Oficio"], ["Destino", "Un área interna", "Otra institución"], ["Tono", "Directo", "Formal"], ["Lleva", "El informe", "Una solicitud"], ["Hechos", "Los mismos", "Los mismos"]].map((f, i) => (
        <Caja key={i} ver={p >= 3} x={30} y={40 + i * 106} w={740} h={94} d={i * 0.1} fondo={i === 0 ? K.o : i === 4 ? K.s : K.b} color={i === 0 ? K.b : K.t} borde={i && i < 4 ? "#E3D8F0" : undefined} relleno="0 24px">
          <div style={{ display: "grid", gridTemplateColumns: "150px 1fr 1fr", fontSize: 24, fontWeight: 600 }}>{f.map((x, j) => <span key={j} style={{ fontWeight: j ? 500 : 600, color: j === 0 && i ? K.a : undefined }}>{x}</span>)}</div>
        </Caja>
      ))}
    </>
  );
};

const resumen: Escena = ({ p }) => (
  <>
    {Array.from({ length: 8 }, (_, i) => (
      <Papel key={i} ver={p < 2 || i === 0} x={p >= 2 ? 20 : 180 + i * 26} y={p >= 2 ? 90 : 40 + i * 14} w={p >= 2 ? 250 : 300} h={p >= 2 ? 340 : 400} d={p === 0 ? i * 0.07 : 0} z={8 - i} titulo={i === 0 ? "Guía de archivo" : undefined}>
        {i === 0 && [92, 80, 96, 70, 88, 60, 84].map((w, k) => <Renglon key={k} w={`${w}%`} c={p >= 1 && (k === 1 || k === 4) ? "#C99BEF" : undefined} d={k * 0.06} h={12} />)}
      </Papel>
    ))}
    <Caja ver={p === 1} x={150} y={500} w={500} h={70} fondo={K.a} color={K.b} tam={25} peso={600} centro z={20}>Resume para quien tiene 3 minutos</Caja>
    <Flecha ver={p >= 2} de={[284, 260]} a={[356, 260]} />
    <Papel ver={p >= 2} x={370} y={20} w={410} h={p >= 3 ? 480 : 480} titulo="Resumen de una página" tono={K.a} desde="derecha">
      {[["Idea central", ""], ["Sin hojas numeradas, no pasa", "pág. 2"], ["Se compara con el inventario", "pág. 3"], ["Se piden tres decisiones", "pág. 4"]].map(([t, g], i) => (
        <motion.div key={t} initial={{ opacity: 0, x: 20 }} animate={{ opacity: p >= 2 ? 1 : 0, x: 0 }} transition={{ delay: 0.3 + i * 0.18 }} style={{ fontSize: 22, fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, borderTop: "2px solid #EEE6F7", padding: "17px 0 9px" }}>
          <span>{t}</span>
          {g && <motion.span initial={false} animate={{ backgroundColor: p >= 3 ? K.a : K.s, color: p >= 3 ? K.b : K.o }} style={{ borderRadius: 10, padding: "4px 10px", fontSize: 20, whiteSpace: "nowrap" }}>{g}</motion.span>}
        </motion.div>
      ))}
    </Papel>
    <Caja ver={p >= 3} x={20} y={516} w={760} h={64} fondo={K.o} color={K.b} tam={24} peso={600} centro d={0.3}>Abre dos páginas al azar y comprueba la cita</Caja>
  </>
);

const control: Escena = ({ p }) => {
  const N = [["chatgpt", "Un asistente redacta", 300, 20], ["gemini", "Otro revisa", 540, 380], ["", "Tú decides", 60, 380]] as const;
  return (
    <>
      {N.map(([l, t, x, y], i) => (
        <Caja key={t} ver={p >= i} x={x} y={y} w={210} h={180} fondo={i === 2 ? K.a : K.b} color={i === 2 ? K.b : K.t} borde={i === 2 ? K.a : "#D9CDE9"} r={24} centro tam={24} peso={600}>
          {l ? <Logo n={l} t={64} /> : <Persona c={K.b} t={70} />}<span style={{ marginTop: 12 }}>{t}</span>
        </Caja>
      ))}
      <Flecha ver={p >= 1} de={[520, 130]} a={[650, 368]} curva={-0.2} />
      <Flecha ver={p >= 2} de={[530, 480]} a={[282, 480]} />
      <Flecha ver={p >= 3} de={[150, 370]} a={[288, 130]} curva={-0.2} />
      <Papel ver={p === 1 || p === 2} x={280} y={206} w={250} h={168} titulo="Observaciones" tono={K.ro} desde="centro">
        {["Cifra sin origen", "Fecha distinta", "Falta quién firma"].map((t, i) => <div key={t} style={{ fontSize: 21, fontWeight: 600 }}><Marca ver tono="ro" d={0.3 + i * 0.2}>{t}</Marca></div>)}
      </Papel>
      <Caja ver={p >= 3} x={270} y={212} w={270} h={150} fondo={K.okf} color={K.ok} r={20} centro tam={25} peso={700} desde="centro"><Signo si t={46} /><span style={{ marginTop: 8 }}>Corrige desde el caso original</span></Caja>
    </>
  );
};

const repetir: Escena = ({ p }) => (
  <>
    {([["San Cristóbal y Santa Cruz", "39 expedientes", K.b, K.t], ["Isabela", "12 expedientes", K.a, K.b]] as const).map(([t, x, f, c], i) => (
      <Caja key={t} ver={p === 0} x={90} y={70 + i * 240} w={620} h={200} d={i * 0.35} fondo={f} color={c} borde={i ? K.a : "#D9CDE9"} r={28} relleno="0 36px" desde={i ? "derecha" : "izquierda"}>
        <Fila sep={26}>{i ? <Persona c={K.b} t={76} /> : <Signo si t={64} />}<span style={{ display: "flex", flexDirection: "column" }}><b style={{ fontSize: 34 }}>{t}</b><span style={{ fontSize: 26 }}>{x}</span></span></Fila>
      </Caja>
    ))}
    <Caja ver={p === 1} x={70} y={150} w={660} h={230} fondo={K.o} color={K.b} r={32} relleno="0 40px" tam={34} peso={600}><Escribe t="Haz lo mismo con el inventario de Isabela. Usa las mismas reglas y los mismos formatos." ver={p === 1} d={0.3} paso={0.07} /></Caja>
    <Caja ver={p === 1} x={70} y={410} w={660} centro tam={26} peso={600} color={K.a} d={1.4}>Sin volver a explicar nada</Caja>
    {["Novedades", "Informe", "Memorando"].map((t, i) => (
      <Papel key={t} ver={p === 2} x={20 + i * 262} y={50} w={236} h={350} d={i * 0.22} borde={K.a}><NuevoDoc t={t} lleno ver={p === 2} alto={10} /></Papel>
    ))}
    {([[9, "listos"], [2, "por corregir"], [1, "todavía no"]] as const).map(([v, t], i) => (
      <Caja key={t} ver={p === 2} x={20 + i * 262} y={430} w={236} h={130} d={0.5 + i * 0.15} fondo={K.l} r={20} centro><span style={{ fontSize: 50, fontWeight: 700, lineHeight: 1, color: K.a }}><Numero v={p === 2 ? v : 0} d={0.5} /></span><span style={{ fontSize: 23, fontWeight: 600, marginTop: 6 }}>{t}</span></Caja>
    ))}
    {([["A mano", "#A999BD"], ["Con la IA", K.a]] as const).map(([t, c], i) => (
      <Caja key={t} ver={p >= 3} x={60} y={50 + i * 170} w={680} h={140} d={i * 0.3} desde="izquierda"><b style={{ fontSize: 28, marginBottom: 12 }}>{t}</b><Fila sep={18}><div style={{ height: 52, width: 460, borderRadius: 14, border: `3px dashed ${c}` }} /><span style={{ fontSize: 26, fontWeight: 600 }}>¿… min?</span></Fila></Caja>
    ))}
    <Caja ver={p >= 3} x={60} y={410} w={680} h={140} fondo={K.o} color={K.b} r={26} centro tam={30} peso={700} d={0.7}>¿Qué trámite de tu oficina se repite así?</Caja>
  </>
);

// ================================================================== Día 3

const Onda = ({ x, y, w, h, n = 40, vivo = true, c = K.a }: { x: number; y: number; w: number; h: number; n?: number; vivo?: boolean; c?: string }) => {
  const quieto = useReducedMotion();
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: x, top: y, width: w, height: h, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      {Array.from({ length: n }, (_, i) => {
        const a = 0.2 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.61));
        return <motion.div key={i} initial={{ scaleY: a }} animate={{ scaleY: vivo && !quieto ? [a, 0.15 + (1 - a) * 0.7, a] : a }} transition={vivo && !quieto ? { duration: 0.9 + (i % 5) * 0.13, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }} style={{ width: (w / n) * 0.52, height: h, background: c, borderRadius: 6 }} />;
      })}
    </div>
  );
};

const consentimiento: Escena = ({ p }) => (
  <>
    <Caja x={p === 0 ? 210 : 20} y={p === 0 ? 180 : 20} w={370} h={200} fondo={K.okf} r={24} centro color={K.ok} tam={27} peso={700}><Onda x={60} y={28} w={250} h={64} n={22} c={K.ok} /><span style={{ marginTop: 86 }}>Audio simulado</span></Caja>
    <Caja ver={p >= 1} x={410} y={20} w={370} h={200} fondo={K.rof} r={24} centro color={K.ro} tam={27} peso={700} desde="derecha"><Onda x={60} y={28} w={250} h={64} n={22} c={K.ro} /><span style={{ marginTop: 86 }}>Reunión real</span></Caja>
    <Flecha ver={p >= 1} de={[205, 228]} a={[205, 292]} c={K.ok} />
    <Caja ver={p >= 1} x={20} y={306} w={370} h={120} fondo={K.b} borde="#A9DDBD" tam={25} peso={600} centro d={0.3}>Se puede usar en clase</Caja>
    {["¿Todos aceptaron?", "¿Para qué se graba?", "¿Dónde se guarda?"].map((t, i) => (
      <Caja key={t} ver={p >= 2} x={410} y={250 + i * 84} w={370} h={70} d={i * 0.2} fondo={K.b} borde="#E8A9AD" tam={25} peso={600}><Fila sep={16}><span style={{ color: K.ro, fontWeight: 700, fontSize: 28 }}>{i + 1}</span>{t}</Fila></Caja>
    ))}
    <Caja ver={p >= 3} x={20} y={516} w={760} h={68} fondo={K.o} color={K.b} tam={25} peso={600} centro>Si falta una respuesta, no se sube a ninguna IA</Caja>
  </>
);

const escucha: Escena = ({ p }) => {
  const B = [["Propongo colocar piedras en la playa", "Rosa, vecina", "Propuesta", "am"], ["Hoy no lo podemos aprobar", "Paula, Parque Nacional", "No aprobado", "ro"], ["Entrego el plano el viernes 8", "Andrés, Municipio", "Compromiso", "ok"], ["Se compararán tres opciones", "Lucía, Consejo de Gobierno", "Acuerdo", "ok"]] as const;
  const F = { am: [K.am, K.amf], ro: [K.ro, K.rof], ok: [K.ok, K.okf] } as const;
  return (
    <>
      <Onda x={40} y={14} w={720} h={56} n={64} vivo={p === 0} />
      {B.map(([t, q, e, c], i) => {
        const marcado = (p >= 1 && i < 2) || (p >= 2 && i >= 2);
        return (
          <div key={t}>
            <Caja x={i % 2 ? 210 : 30} y={92 + i * 106} w={560} h={90} d={i * 0.18} desde={i % 2 ? "derecha" : "izquierda"} fondo={marcado ? F[c][1] : K.b} borde={marcado ? F[c][0] : "#D9CDE9"} r={24} relleno="0 24px">
              <span style={{ fontSize: 19, color: K.g }}>{q}</span><span style={{ fontSize: 25, fontWeight: 600 }}>«{t}»</span>
            </Caja>
            <Caja ver={marcado} x={i % 2 ? 24 : 604} y={114 + i * 106} w={172} h={48} d={0.2 + (i % 2) * 0.2} fondo={F[c][0]} color={K.b} tam={22} peso={700} centro relleno="0" desde="centro">{e}</Caja>
          </div>
        );
      })}
      <Caja ver={p >= 3} x={30} y={522} w={740} h={62} fondo={K.o} color={K.b} tam={24} peso={600} centro>Solo es acuerdo si alguien con autoridad lo acepta</Caja>
    </>
  );
};

const audioTexto: Escena = ({ p }) => (
  <>
    <Caja x={p === 0 ? 150 : 20} y={p === 0 ? 170 : 30} w={p === 0 ? 500 : 300} h={p === 0 ? 220 : 170} fondo={K.o} r={26} color={K.b} centro><Onda x={p === 0 ? 60 : 30} y={p === 0 ? 40 : 28} w={p === 0 ? 380 : 240} h={p === 0 ? 100 : 66} n={28} c={K.s} vivo={p < 2} /><span style={{ marginTop: p === 0 ? 142 : 92, fontSize: 22 }}>Reunión, 4 min 52 s</span></Caja>
    <Flecha ver={p >= 1} de={[170, 208]} a={[170, 262]} />
    <Caja ver={p >= 1} x={70} y={272} w={200} h={150} fondo={K.b} borde="#D9CDE9" r={24} centro tam={24} peso={600}><Logo n="gemini" t={62} /><span style={{ marginTop: 8 }}>Gemini</span></Caja>
    <Flecha ver={p >= 2} de={[276, 346]} a={[356, 300]} />
    <Papel ver={p >= 2} x={370} y={30} w={410} h={p >= 3 ? 390 : 540} titulo="Transcripción" tono={K.a} desde="derecha">
      {[["00:16", "Andrés Molina, de obras públicas."], ["01:17", "¿Cuántos metros mediría el muro?"], ["01:22", "Todavía no. Falta un plano."], ["01:37", "Lo entrego el viernes ocho."]].map(([m, t], i) => (
        <div key={m} style={{ fontSize: 22, marginTop: 7 }}><motion.b initial={{ opacity: 0 }} animate={{ opacity: p >= 2 ? 1 : 0 }} transition={{ delay: 0.2 + i * 0.4 }} style={{ color: K.a, fontWeight: 600 }}>{m} </motion.b><Escribe t={t} ver={p >= 2} d={0.3 + i * 0.4} /></div>
      ))}
    </Papel>
    <Caja ver={p >= 3} x={20} y={452} w={760} h={126} fondo={K.amf} color={K.am} r={22} relleno="0 28px"><b style={{ fontSize: 26 }}>¿Tu cuenta no permite subir audio?</b><span style={{ fontSize: 23 }}>Descarga la transcripción de respaldo y sigue igual.</span></Caja>
  </>
);

const revision: Escena = ({ p }) => {
  const E = [["Andrés", "Medina", "Molina", "Nombre", 1], ["viernes", "diez", "ocho", "Fecha", 2], ["Poner piedras", "queda", "NO queda", "Negación", 3]] as const;
  return (
    <>
      <Caja x={30} y={14} tam={24} peso={600} color={K.g}>Lo que escribió la IA</Caja>
      {E.map(([a, m, b, t, en], i) => (
        <Caja key={t} x={30} y={62 + i * 172} w={740} h={150} d={i * 0.15} fondo={K.b} borde={p >= en ? K.ok : "#D9CDE9"} r={22} relleno="0 30px">
          <Fila sep={14}>
            <motion.span initial={false} animate={{ backgroundColor: p >= en ? K.a : K.s, color: p >= en ? K.b : K.o }} style={{ borderRadius: 10, padding: "6px 14px", fontSize: 21, fontWeight: 600, width: 128, textAlign: "center" }}>{t}</motion.span>
            <span style={{ fontSize: 30, fontWeight: 600, marginLeft: 14 }}>{a} <Tacha ver={p >= en}>{m}</Tacha>{i === 2 ? " aprobado" : ""}</span>
          </Fila>
          <motion.div initial={false} animate={{ opacity: p >= en ? 1 : 0, y: p >= en ? 0 : 14 }} transition={{ delay: p >= en ? 0.35 : 0 }} style={{ marginLeft: 156, marginTop: 8, fontSize: 28, fontWeight: 700, color: K.ok }}>{b}</motion.div>
        </Caja>
      ))}
    </>
  );
};

const acta: Escena = ({ p }) => {
  const S = [["Fecha y asistentes", "Martes 22 de diciembre, 5 personas", 0], ["Acuerdos", "Sin cifras hasta tener el plano. Comparar tres opciones.", 1], ["Compromisos", "4, con responsable y fecha", 2], ["No se aprobó", "Construir el muro ni colocar piedras", 3]] as const;
  return (
    <>
      <Papel x={110} y={10} w={580} h={580} titulo="Acta de reunión" tono={K.o}>
        {S.map(([t, x, en], i) => (
          <motion.div key={t} initial={false} animate={{ opacity: p >= en ? 1 : 0.13, backgroundColor: p === en ? (en === 3 ? K.rof : K.l) : "rgba(255,255,255,0)" }} transition={{ duration: 0.4 }} style={{ borderRadius: 14, padding: "10px 16px", margin: "0 -8px" }}>
            <div style={{ fontSize: 25, fontWeight: 700, color: en === 3 ? K.ro : K.a }}>{t}</div>
            <div style={{ fontSize: 23, marginTop: 4, minHeight: 59 }}>{p >= en && <Escribe key={i} t={x} d={0.2} />}</div>
          </motion.div>
        ))}
      </Papel>
      <Caja x={500} y={26} fondo={K.amf} color={K.am} tam={21} peso={700} giro={6} d={0.5} desde="centro" z={4} relleno="6px 16px">BORRADOR</Caja>
    </>
  );
};

const COMP = [["Plano con medidas", "Andrés", "vie 8"], ["Requisitos y mapa", "Paula", "lun 11"], ["Lista de casas y negocios", "Rosa", "mié 13"], ["Borrador del perfil", "Lucía", "vie 22"]] as const;
const matriz: Escena = ({ p }) => (
  <>
    <Caja x={20} y={20} w={760} h={64} fondo={K.o} color={K.b} relleno="0 24px"><div style={{ display: "grid", gridTemplateColumns: "1fr 170px 130px", fontSize: 23, fontWeight: 600 }}><span>Qué</span><span>Quién</span><span>Cuándo</span></div></Caja>
    {COMP.map((f, i) => (
      <Caja key={f[0]} x={20} y={98 + i * 92} w={760} h={80} d={i * 0.12} fondo={K.b} borde="#E3D8F0" relleno="0 24px" desde="izquierda">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 170px 130px", fontSize: 25, fontWeight: 600, alignItems: "center" }}>
          {f.map((x, j) => <motion.span key={j} initial={{ opacity: 0, y: 14 }} animate={{ opacity: p >= j ? 1 : 0, y: p >= j ? 0 : 14, color: j === p ? K.a : K.t }} transition={{ delay: p >= j ? 0.15 + i * 0.12 : 0 }}>{x}</motion.span>)}
        </div>
      </Caja>
    ))}
    <Caja ver={p === 2} x={20} y={486} w={760} h={92} fondo={K.amf} color={K.am} tam={23} centro peso={600} d={0.6}>«El diez… no, perdón. El viernes ocho». Vale la última fecha.</Caja>
    <Caja ver={p >= 3} x={20} y={486} w={760} h={92} fondo={K.rof} color={K.ro} tam={25} centro peso={600}><Fila sep={16}><Signo si={false} /><Tacha ver d={0.5}>Colocar piedras en la playa</Tacha><span>no entra</span></Fila></Caja>
  </>
);

const triangulo: Escena = ({ p }) => {
  const N = [["Transcripción", 290, 20], ["Acta", 30, 250], ["Matriz", 290, 250], ["Correo", 550, 250]] as const;
  return (
    <>
      {N.map(([t, x, y], i) => (
        <Papel key={t} ver={i < 3 || p >= 1} x={x} y={y} w={220} h={150} d={i * 0.12} titulo={t} tono={K.a}>
          <motion.span key={`${i}-${p === 2 && i === 3}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontSize: 27, fontWeight: 700, marginTop: 8 }}><Marca ver={p === 2 || p >= 3} tono={p === 2 && i === 3 ? "ro" : "ok"} d={i * 0.15}>{p === 2 && i === 3 ? "viernes 10" : "viernes 8"}</Marca></motion.span>
        </Papel>
      ))}
      <Flecha de={[300, 176]} a={[170, 244]} d={0.5} /><Flecha de={[400, 176]} a={[400, 244]} d={0.6} />
      <Flecha ver={p >= 1} de={[500, 176]} a={[640, 244]} d={0.3} />
      <Caja ver={p === 1} x={90} y={450} w={620} h={90} fondo={K.a} color={K.b} centro tam={26} peso={600}>El correo copia la matriz, sin reescribirla</Caja>
      <Caja ver={p === 2} x={90} y={450} w={620} h={90} fondo={K.ro} color={K.b} centro tam={26} peso={600} d={0.5}>Diferencia: el correo dice 10</Caja>
      <Caja ver={p >= 3} x={90} y={450} w={620} h={90} fondo={K.ok} color={K.b} centro tam={26} peso={600} d={0.5}>Los cuatro dicen lo mismo. Ya se puede enviar</Caja>
    </>
  );
};

// ================================================================== Día 4

const FILAS = [["OP-013", "Isabela", "13", "0"], ["OP-014", "Sta. Cruz", "8", "1"], ["OP-061", "Floreana", "", "0"], ["OP-091", "Santa Cruz", "7", "17"], ["OP-129", "Santa Cruz", "9", "1"], ["OP-129", "Santa Cruz", "9", "1"]] as const;
const Rejilla = ({ x, y, w, p, marcas, ver = true, extra }: { x: number; y: number; w: number; p: number; ver?: boolean; marcas?: Record<string, string>; extra?: (i: number) => ReactNode }) => (
  <Caja ver={ver} x={x} y={y} w={w} fondo={K.b} borde="#CFC2E0" r={12} relleno="0">
    {[["Codigo", "Isla", "Inspecc.", "Infracc."], ...FILAS].map((f, i) => (
      <div key={i} style={{ display: "grid", gridTemplateColumns: extra ? "112px 150px 112px 112px 1fr" : "1fr 1.4fr 1fr 1fr", height: 58, borderTop: i ? "1px solid #E3D8F0" : undefined, background: i ? undefined : K.o, color: i ? K.t : K.b, borderRadius: i ? 0 : "10px 10px 0 0" }}>
        {f.map((c, j) => {
          const m = marcas?.[`${i}-${j}`];
          return <motion.div key={j} initial={false} animate={{ backgroundColor: m ?? "rgba(255,255,255,0)" }} transition={{ duration: 0.4, delay: p * 0.05 + i * 0.05 }} style={{ padding: "0 14px", display: "flex", alignItems: "center", fontSize: 22, whiteSpace: "nowrap", fontWeight: i ? 500 : 600, borderLeft: j ? "1px solid #E3D8F0" : undefined }}>{c || (i ? "—" : "")}</motion.div>;
        })}
        {extra && <div style={{ padding: "0 14px", display: "flex", alignItems: "center", fontSize: 21, fontWeight: 600, borderLeft: "1px solid #E3D8F0", color: i ? K.am : K.b }}>{i ? extra(i) : "Revision"}</div>}
      </div>
    ))}
  </Caja>
);

const importar: Escena = ({ p }) => (
  <>
    {["Santa Cruz", "San Cristóbal", "Isabela", "Floreana"].map((t, i) => (
      <Caja key={t} ver={p === 0} x={40 + (i % 2) * 370} y={40 + Math.floor(i / 2) * 190} w={350} h={170} d={i * 0.13} fondo={i === 0 ? K.o : K.b} color={i === 0 ? K.b : K.t} borde="#D9CDE9" r={26} centro><span style={{ fontSize: 33, fontWeight: 700 }}>{t}</span><span style={{ fontSize: 22, color: i === 0 ? K.s : K.g }}>Mar, muelle y tierra</span></Caja>
    ))}
    <Caja ver={p === 0} x={40} y={450} w={720} h={96} fondo={K.a} color={K.b} centro tam={28} peso={600} d={0.6}>150 operativos simulados de 2026</Caja>
    <Papel ver={p === 1} x={20} y={110} w={330} h={340} titulo="base.csv" tono={K.a}>
      {["Codigo,Fecha,Isla", "OP-013,2026-01-29,Isab", "OP-014,2026-02-04,Sta.", "OP-061,2026-06-14,Flor", "OP-091,2026-09-02,Santa"].map((t, i) => <div key={t} style={{ fontFamily: "ui-monospace,monospace", fontSize: 18, whiteSpace: "nowrap", marginTop: 8, overflow: "hidden" }}><Escribe t={t} d={0.2 + i * 0.12} /></div>)}
    </Papel>
    <Flecha ver={p === 1} de={[360, 280]} a={[452, 280]} />
    <Caja ver={p === 1} x={470} y={110} w={300} h={155} fondo={K.b} borde="#D9CDE9" r={24} centro tam={24} peso={600}><Logo n="sheets" t={64} /><span style={{ marginTop: 8 }}>Archivo, Importar</span></Caja>
    <Caja ver={p === 1} x={470} y={295} w={300} h={155} fondo={K.b} borde="#D9CDE9" r={24} centro tam={24} peso={600} d={0.2}><span style={{ fontSize: 40, fontWeight: 700, color: K.ok }}>Excel</span><span style={{ marginTop: 6 }}>Abre el libro</span></Caja>
    <Rejilla ver={p >= 2} x={40} y={20} w={720} p={p} marcas={p >= 3 ? Object.fromEntries([1, 2, 4, 5, 6].flatMap((i) => [[`${i}-2`, K.okf], [`${i}-3`, K.okf]])) : undefined} />
    <Caja ver={p === 2} x={40} y={470} w={720} h={90} fondo={K.a} color={K.b} centro tam={26} peso={600} d={0.4}>Una fila por operativo, una columna por dato</Caja>
    <Caja ver={p >= 3} x={40} y={470} w={720} h={90} fondo={K.o} color={K.b} centro tam={25} peso={600} d={0.3}>¿Llegaron 150 filas? ¿Los números son números?</Caja>
  </>
);

const calidad: Escena = ({ p }) => {
  const m: Record<string, string> = {};
  if (p >= 1) m["2-1"] = K.amf;
  if (p >= 2) { m["3-2"] = K.rof; m["4-3"] = K.rof; [0, 1, 2, 3].forEach((j) => { m[`5-${j}`] = K.s; m[`6-${j}`] = K.s; }); }
  const O = ["", "Correcto", "Correcto", "Por confirmar", "Por confirmar", "Correcto", "Repetido"];
  return (
    <>
      <Rejilla x={10} y={20} w={780} p={p} marcas={m} extra={(i) => <motion.span initial={false} animate={{ opacity: p >= 3 ? 1 : 0, x: p >= 3 ? 0 : 20 }} transition={{ delay: p >= 3 ? i * 0.1 : 0 }} style={{ color: O[i] === "Correcto" ? K.ok : O[i] === "Repetido" ? K.a : K.am }}>{O[i]}</motion.span>} />
      <Caja ver={p === 1} x={40} y={470} w={720} h={90} fondo={K.amf} color={K.am} centro tam={26} peso={600}>La misma isla, escrita de dos formas</Caja>
      <Caja ver={p === 2} x={40} y={470} w={720} h={90} fondo={K.rof} color={K.ro} centro tam={25} peso={600}>Falta un dato, sobra un repetido y 17 en 7 no cuadra</Caja>
      <Caja ver={p >= 3} x={40} y={470} w={720} h={90} fondo={K.a} color={K.b} centro tam={26} peso={600} d={0.6}>Se marca. No se borra nada</Caja>
    </>
  );
};

const CRUCE = [["Santa Cruz", 18, 25, 17], ["San Cristóbal", 21, 15, 8], ["Isabela", 8, 12, 10], ["Floreana", 5, 4, 2]] as const;
const tablas: Escena = ({ p }) => (
  <>
    {([["Google Sheets", "La IA te da un código y lo pegas"], ["Excel", "La IA te da el archivo listo"]] as const).map(([t, x], i) => (
      <Caja key={t} ver={p === 0} x={20 + i * 390} y={90} w={370} h={270} d={i * 0.2} fondo={K.b} borde={i ? K.ok : K.a} r={28} centro><span style={{ height: 82, display: "flex", alignItems: "center" }}>{i ? <span style={{ fontSize: 50, fontWeight: 700, color: K.ok }}>XLSX</span> : <Logo n="sheets" t={78} />}</span><b style={{ fontSize: 32, marginTop: 10 }}>{t}</b><span style={{ fontSize: 22, color: K.g, marginTop: 6 }}>{x}</span></Caja>
    ))}
    <Caja ver={p === 0} x={20} y={410} w={760} h={100} fondo={K.o} color={K.b} centro tam={28} peso={600} d={0.5}>El mismo prompt para los dos</Caja>
    {([["Resultado escrito", "69", "Se queda en 69", K.rof, K.ro], ["Fórmula", "=SUMA(…)", "Cambia sola a 71", K.okf, K.ok]] as const).map(([t, v, x, f, c], i) => (
      <Caja key={t} ver={p === 1} x={20 + i * 390} y={60} w={370} h={360} d={i * 0.25} fondo={f} color={c} r={28} centro><span style={{ fontSize: 26, fontWeight: 600 }}>{t}</span><span style={{ fontSize: i ? 46 : 78, fontWeight: 700, height: 110, display: "flex", alignItems: "center", fontFamily: i ? "ui-monospace,monospace" : undefined }}>{v}</span><Fila sep={12}><Signo si={i === 1} /><span style={{ fontSize: 25, fontWeight: 600 }}>{x}</span></Fila></Caja>
    ))}
    <Caja ver={p === 1} x={20} y={452} w={760} h={100} fondo={K.l} centro tam={26} peso={600} d={0.6}>Llega un operativo nuevo con 2 infracciones</Caja>
    <Caja ver={p >= 2} x={20} y={20} w={760} h={70} fondo={K.o} color={K.b} r={14} relleno="0 24px"><div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1fr", fontSize: 24, fontWeight: 600, textAlign: "center" }}><span style={{ textAlign: "left" }}>Operativos</span><span>Marino</span><span>Muelle</span><span>Terrestre</span></div></Caja>
    {CRUCE.map(([t, ...v], i) => (
      <Caja key={t} ver={p >= 2} x={20} y={102 + i * 84} w={760} h={76} d={i * 0.1} fondo={K.b} borde="#E3D8F0" r={12} relleno="0 24px"><div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1fr", alignItems: "center", fontSize: 26, fontWeight: 600, gap: 8 }}><span>{t}</span>{v.map((n, k) => <motion.span key={k} initial={{ backgroundColor: "rgba(158,6,228,0)" }} animate={{ backgroundColor: `rgba(158,6,228,${p >= 2 ? n / 48 : 0})` }} transition={{ delay: 0.4 + (i + k) * 0.08 }} style={{ textAlign: "center", borderRadius: 10, padding: "8px 0" }}>{n}</motion.span>)}</div></Caja>
    ))}
    <Caja ver={p === 2} x={20} y={462} w={760} h={96} fondo={K.a} color={K.b} centro tam={26} peso={600} d={0.8}>Más color, más operativos</Caja>
    <Caja ver={p >= 3} x={20} y={462} w={500} h={96} fondo={K.ok} color={K.b} centro tam={28} peso={700}>145 correctos</Caja>
    <Caja ver={p >= 3} x={540} y={462} w={240} h={96} fondo={K.amf} color={K.am} centro tam={26} peso={700} d={0.2}>5 marcados</Caja>
  </>
);

const VISTAS = [
  { isla: "Todos", mes: "Todos", k: [145, 69, "5,6", 24], b: [5.4, 3.5, 10.1, 1.3] },
  { isla: "Isabela", mes: "Todos", k: [30, 27, "10,1", 6], b: [0, 0, 10.1, 0] },
  { isla: "Isabela", mes: "Octubre", k: [5, 8, "17,4", 2], b: [0, 0, 17.4, 0] },
];
const MESES_D = [[13, 8, 10, 19, 9, 9, 7, 12, 9, 21, 18, 10], [5, 1, 1, 4, 2, 2, 2, 1, 3, 5, 3, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0]];
const tablero: Escena = ({ p }) => {
  const n = [0, 1, 2, 2][p];
  const v = VISTAS[n];
  return (
    <>
      <Caja x={10} y={10} w={780} h={56} fondo={K.o} color={K.b} r={12} centro tam={25} peso={700}>Control y vigilancia</Caja>
      {([["Isla", v.isla], ["Mes", v.mes], ["Control", "Todos"], ["Trámite", "Todos"]] as const).map(([t, x], i) => {
        const act = (p === 1 && i === 0) || (p === 2 && i === 1);
        return <Caja key={t} x={10 + i * 197} y={78} w={189} h={74} d={0.1 + i * 0.06} fondo={x === "Todos" ? K.l : K.a} color={x === "Todos" ? K.t : K.b} borde={act ? K.o : undefined} r={12} relleno="0 16px"><span style={{ fontSize: 17, opacity: 0.8 }}>{t}</span><span style={{ fontSize: 24, fontWeight: 700 }}>{x} ▾</span></Caja>;
      })}
      {(["Operativos", "Infracciones", "Por cada 100", "Pendientes"] as const).map((t, i) => (
        <Caja key={t} x={10 + i * 197} y={164} w={189} h={112} d={0.2 + i * 0.06} fondo={K.b} borde={p >= 3 && i === 2 ? K.a : "#E3D8F0"} r={12} centro relleno="0"><motion.span key={`${n}-${i}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 44, fontWeight: 700, color: K.a, lineHeight: 1.1 }}>{v.k[i]}</motion.span><span style={{ fontSize: 19, color: K.g, fontWeight: 600 }}>{t}</span></Caja>
      ))}
      <Caja ver={p < 3} x={10} y={288} w={386} h={298} d={0.4} fondo={K.b} borde="#E3D8F0" r={12} relleno="0">
        <span style={{ position: "absolute", left: 18, top: 10, fontSize: 19, fontWeight: 600 }}>Operativos por mes</span>
        {MESES_D[n].map((x, i) => <Barra key={i} x={18 + i * 29.5} y={50} w={23} h={230} v={x / 22} vertical c="#CDB3E8" fondo="rgba(255,255,255,0)" d={i * 0.03} />)}
      </Caja>
      <Caja ver={p < 3} x={404} y={288} w={386} h={298} d={0.5} fondo={K.b} borde="#E3D8F0" r={12} relleno="0">
        <span style={{ position: "absolute", left: 18, top: 10, fontSize: 19, fontWeight: 600 }}>Infracciones por cada 100</span>
        {v.b.map((x, i) => <Barra key={i} x={24 + i * 90} y={50} w={68} h={196} v={x / 18} vertical fondo="rgba(255,255,255,0)" c={i === 2 ? K.a : "#CDB3E8"} d={i * 0.06} />)}
        {["S. Cruz", "S. Crist.", "Isabela", "Floreana"].map((t, i) => <span key={t} style={{ position: "absolute", left: 14 + i * 90, width: 90, textAlign: "center", top: 254, fontSize: 18, fontWeight: 600 }}>{t}</span>)}
      </Caja>
      <Flecha ver={p >= 3} de={[498, 372]} a={[498, 284]} />
      <Caja ver={p >= 3} x={60} y={380} w={680} h={92} fondo={K.b} borde={K.a} r={18} centro><span style={{ fontFamily: "ui-monospace,monospace", fontSize: 28, fontWeight: 600 }}>=SI(D8=0;0;F8/D8*100)</span></Caja>
      <Caja ver={p >= 3} x={60} y={494} w={680} h={80} fondo={K.ok} color={K.b} centro tam={26} peso={600} d={0.4}>Es una fórmula: se actualiza sola</Caja>
    </>
  );
};

const TASAS = [["Santa Cruz", 28, 515, 5.4], ["San Cristóbal", 13, 367, 3.5], ["Isabela", 27, 267, 10.1], ["Floreana", 1, 80, 1.3]] as const;
const dec = (n: number) => n.toFixed(1).replace(".", ",");
const interpretar: Escena = ({ p }) => (
  <>
    <Caja x={20} y={10} tam={24} peso={600} color={K.g}>{p === 0 ? "Infracciones" : "Infracciones por cada 100 inspecciones"}</Caja>
    {TASAS.map(([t, a, , c], i) => (
      <Caja key={t} x={20} y={52 + i * 62} w={760} h={54} relleno="0" d={i * 0.1}>
        <span style={{ position: "absolute", left: 0, top: 11, fontSize: 24, fontWeight: 600 }}>{t}</span>
        <Barra x={180} y={6} w={480} h={42} v={p === 0 ? a / 30 : c / 11} d={0.1} c={p >= 1 ? (i === 2 ? K.a : "#CDB3E8") : i === 0 || i === 2 ? K.a : "#CDB3E8"} />
        <span style={{ position: "absolute", left: 678, top: 11, fontSize: 25, fontWeight: 700 }}>{p === 0 ? a : dec(c)}</span>
      </Caja>
    ))}
    <Caja ver={p === 0} x={20} y={330} w={760} h={110} fondo={K.l} centro tam={27} peso={600} d={0.4}>28 y 27: parecen iguales</Caja>
    {([["El dato", "Isabela: 10,1 por cada 100 inspecciones", K.b, K.t], ["La comparación", "Casi el doble que Santa Cruz, que tiene 5,4", K.b, K.t], ["La decisión", "Reforzar Isabela de agosto a octubre", K.a, K.b]] as const).map(([t, x, f, c], i) => (
      <Caja key={t} ver={i === 2 ? p >= 3 : p >= 1} x={20} y={312 + i * 92} w={760} h={82} d={i * 0.15} fondo={f} color={c} borde={i < 2 ? "#D9CDE9" : undefined} relleno="0 26px" desde="izquierda"><span style={{ fontSize: 19, fontWeight: 700, color: i === 2 ? K.s : K.a }}>{t}</span><span style={{ fontSize: 25, fontWeight: 600 }}>{x}</span></Caja>
    ))}
    <Caja ver={p === 2} x={20} y={496} w={760} h={82} fondo={K.rof} color={K.ro} relleno="0 26px"><span style={{ fontSize: 19, fontWeight: 700 }}>No lo dice la base</span><span style={{ fontSize: 25, fontWeight: 600 }}><Tacha ver d={0.6}>«Es porque falta personal»</Tacha></span></Caja>
  </>
);

const formularioG: Escena = ({ p }) => {
  const Q = [["Código", "Texto"], ["Fecha", "Fecha"], ["Isla", "Desplegable"], ["Tipo de control", "Desplegable"], ["Actividad", "Desplegable"], ["Inspecciones", "Número"], ["Infracciones", "Número"], ["Tipo de infracción", "Desplegable"], ["Estado del trámite", "Desplegable"]];
  const n = [4, 9, 9, 9][p];
  return (
    <>
      <Papel x={p >= 2 ? 10 : 130} y={10} w={p >= 2 ? 340 : 540} h={580} titulo="Registro de operativos" tono={K.a}>
        {Q.map(([t, k], i) => (
          <motion.div key={t} initial={{ opacity: 0, y: 20 }} animate={{ opacity: i < n ? 1 : 0, y: i < n ? 0 : 20 }} transition={{ delay: i < n ? (i % 5) * 0.11 : 0 }} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: K.l, borderRadius: 12, padding: "0 16px", height: 47, fontSize: p >= 2 ? 20 : 22, fontWeight: 600 }}>
            <span>{String.fromCharCode(65 + i)}. {t}</span>{p < 2 && <span style={{ fontSize: 19, color: K.a }}>{k}</span>}
          </motion.div>
        ))}
      </Papel>
      <Flecha ver={p >= 2} de={[358, 140]} a={[420, 140]} />
      <Caja ver={p >= 2} x={430} y={40} w={360} h={200} fondo={K.b} borde="#D9CDE9" r={22} centro d={0.2}><Logo n="sheets" t={56} /><span style={{ fontSize: 23, fontWeight: 600, margin: "8px 0" }}>Base, fila 152</span><span style={{ background: K.okf, color: K.ok, borderRadius: 10, padding: "7px 14px", fontSize: 20, fontWeight: 600 }}>OP-150 · Isabela · 2</span></Caja>
      <Flecha ver={p >= 3} de={[610, 248]} a={[610, 304]} />
      <Caja ver={p >= 3} x={430} y={312} w={360} h={250} fondo={K.o} color={K.b} r={22} centro d={0.3}><span style={{ fontSize: 23, color: K.s }}>Dashboard</span><Fila sep={18}><span style={{ fontSize: 46, fontWeight: 600, opacity: 0.55 }}><Tacha ver={p >= 3} d={0.7}>145</Tacha></span><span style={{ fontSize: 84, fontWeight: 700 }}><Numero v={p >= 3 ? 146 : 145} d={0.8} /></span></Fila><span style={{ fontSize: 24 }}>operativos</span></Caja>
    </>
  );
};

// ================================================================== Día 5

const CADENA = [["Base", "151 registros"], ["Dashboard", "Las cifras"], ["Informe", "Las explica"], ["Memorando", "Lo envía"], ["Presentación", "Pide la decisión"]] as const;
const plan: Escena = ({ p }) => {
  const en = [0, 1, 2, 2, 3];
  const xy = [[300, 20], [300, 160], [300, 300], [60, 440], [540, 440]];
  return (
    <>
      {CADENA.map(([t, x], i) => <Caja key={t} ver={p >= en[i]} x={xy[i][0]} y={xy[i][1]} w={i > 2 ? 210 : 220} h={104} fondo={i === 0 ? K.o : i === 4 ? K.a : K.b} color={i === 0 || i === 4 ? K.b : K.t} borde={i === 0 || i === 4 ? undefined : "#CFC2E0"} r={20} centro relleno="0"><b style={{ fontSize: 26 }}>{t}</b><span style={{ fontSize: 19, color: i === 0 || i === 4 ? K.s : K.g }}>{x}</span></Caja>)}
      <Flecha ver={p >= 1} de={[410, 128]} a={[410, 154]} /><Flecha ver={p >= 2} de={[410, 268]} a={[410, 294]} /><Flecha ver={p >= 2} de={[300, 390]} a={[210, 434]} d={0.2} /><Flecha ver={p >= 3} de={[522, 390]} a={[610, 434]} />
      <Caja ver={p >= 3} x={545} y={30} w={245} h={220} fondo={K.amf} color={K.am} r={20} centro tam={24} peso={600} d={0.5}>Si cambia la base, revisa todo lo que sale de ella</Caja>
    </>
  );
};

const consistencia: Escena = ({ p }) => (
  <>
    {([["Dashboard", "Isabela: 10,5 por cada 100"], ["Informe", "Isabela: 10,5 por cada 100"], ["Memorando", p >= 2 ? "Isabela: 10,5 por cada 100" : "Isabela: 29 por cada 100"]] as const).map(([t, x], i) => (
      <Papel key={t} x={15 + i * 262} y={60} w={246} h={260} titulo={t} tono={K.a} d={i * 0.15}>
        <Renglon /><div style={{ fontSize: 25, fontWeight: 600, margin: "8px 0" }}><Marca ver={p >= 1} tono={i === 2 && p === 1 ? "ro" : "ok"} d={i * 0.15}>{x}</Marca></div><Renglon w="80%" /><Renglon w="55%" />
      </Papel>
    ))}
    {[0, 1, 2].map((i) => <Caja key={i} ver={p >= 1} x={120 + i * 262} y={338} d={0.3 + i * 0.15} desde="centro"><Signo si={i !== 2 || p >= 2} t={42} /></Caja>)}
    <Caja ver={p === 0} x={60} y={440} w={680} h={96} fondo={K.l} centro tam={26} peso={600}>Tres documentos, un mismo dato</Caja>
    <Caja ver={p === 1} x={60} y={440} w={680} h={96} fondo={K.ro} color={K.b} centro tam={26} peso={600} d={0.5}>29 son las infracciones, no la tasa</Caja>
    <Caja ver={p === 2} x={60} y={440} w={680} h={96} fondo={K.ok} color={K.b} centro tam={26} peso={600}>Corregido desde el dashboard</Caja>
    {["Nombres", "Fechas", "Cifras", "Decisión"].map((t, i) => <Caja key={t} ver={p >= 3} x={40 + i * 184} y={440} w={168} h={96} fondo={K.a} color={K.b} centro tam={25} peso={600} d={i * 0.12}>{t}</Caja>)}
  </>
);

const rastreo: Escena = ({ p }) => (
  <>
    {([["Hoja", "sheets", "29 ÷ 277 × 100"], ["Informe", "docs", "10,5 por cada 100"], ["Diapositiva", "slides", "10,5"]] as const).map(([t, l, x], i) => (
      <Caja key={t} ver={p >= i} x={15 + i * 268} y={70} w={234} h={290} fondo={K.b} borde={p === i ? K.a : "#D9CDE9"} r={24} centro><Logo n={l} t={72} /><span style={{ fontSize: 23, fontWeight: 600, color: K.g, margin: "12px 0" }}>{t}</span><span style={{ fontSize: i === 2 ? 44 : 26, fontWeight: 700, color: K.a }}>{x}</span></Caja>
    ))}
    <Flecha ver={p >= 1} de={[251, 215]} a={[279, 215]} /><Flecha ver={p >= 2} de={[519, 215]} a={[547, 215]} />
    <Flecha ver={p >= 3} de={[660, 372]} a={[140, 372]} curva={-0.16} c={K.ok} d={0.2} />
    <Caja ver={p >= 3} x={150} y={484} w={500} h={92} fondo={K.ok} color={K.b} centro tam={26} peso={600} d={0.6}>¿De dónde sale? Se responde en un minuto</Caja>
    <Caja ver={p < 3} x={150} y={484} w={500} h={92} fondo={K.l} centro tam={26} peso={600}>{["La cifra nace en una operación", "El informe la explica", "La diapositiva la muestra", ""][p]}</Caja>
  </>
);

const laminas: Escena = ({ p }) => {
  const S = [["Situación", "Qué pasa"], ["Resultado", "5,7 por cada 100"], ["Hallazgo", "Isabela, 10,5"], ["Propuesta", "Qué, quién y cuándo"], ["Decisión", "Qué pido hoy"]];
  return (
    <>
      {S.map(([t, x], i) => {
        const foco = p === 2 && i === 1;
        const fin = p >= 3;
        const gx = p === 0 ? 220 + i * 22 : foco ? 60 : fin ? 40 + i * 24 : i < 3 ? 20 + i * 258 : 150 + (i - 3) * 258;
        const gy = p === 0 ? 130 + i * 22 : foco ? 60 : fin ? 40 + i * 104 : i < 3 ? 70 : 300;
        return (
          <Caja key={t} ver={p !== 2 || foco} x={gx} y={gy} w={foco ? 680 : fin ? 620 : 244} h={foco ? 400 : fin ? 92 : 190} d={p === 0 ? i * 0.1 : i * 0.06} fondo={i === 0 || i === 4 ? K.o : K.b} color={i === 0 || i === 4 ? K.b : K.t} borde={i === 0 || i === 4 ? K.o : "#CFC2E0"} r={18} relleno="0 24px" z={p === 0 ? 5 - i : 1}>
            {foco ? (
              <><span style={{ alignSelf: "flex-start", fontSize: 26, color: K.g }}><Tacha ver d={0.4}>Resultados por isla</Tacha></span><span style={{ fontSize: 40, fontWeight: 700, color: K.a, marginTop: 14 }}>Isabela casi duplica el promedio</span><div style={{ position: "relative", height: 130, marginTop: 22 }}>{([5.4, 3.5, 10.5, 1.3]).map((v, k) => <Barra key={k} x={0} y={k * 36} w={600} h={28} v={v / 11} c={k === 2 ? K.a : "#CDB3E8"} d={0.5 + k * 0.1} />)}</div></>
            ) : fin ? (
              <div style={{ display: "grid", gridTemplateColumns: "50px 220px 1fr", alignItems: "center", fontSize: 25, fontWeight: 600 }}><span style={{ fontSize: 34, fontWeight: 700, color: i === 0 || i === 4 ? K.s : K.a }}>{i + 1}</span><span>{t}</span><span style={{ fontWeight: 500 }}>{x}</span></div>
            ) : (
              <><span style={{ fontSize: 38, fontWeight: 700, color: i === 0 || i === 4 ? K.s : K.a }}>{i + 1}</span><span style={{ fontSize: 25, fontWeight: 600 }}>{t}</span></>
            )}
          </Caja>
        );
      })}
      <Caja ver={p === 2} x={60} y={486} w={680} h={84} fondo={K.a} color={K.b} centro tam={26} peso={600} d={0.7}>El título ya dice la conclusión</Caja>
    </>
  );
};

const reloj: Escena = ({ p }) => {
  const T = [["Situación", 15, K.o], ["Resultados", 45, K.a], ["Decisión", 30, "#C99BEF"]] as const;
  const L = 2 * Math.PI * 190;
  let ini = 0;
  return (
    <>
      <svg width={460} height={460} style={{ position: "absolute", left: 10, top: 70 }} aria-hidden="true">
        <circle cx={230} cy={230} r={190} fill="none" stroke="#EDE4F7" strokeWidth={46} />
        {T.map(([t, s, c], i) => {
          const de = ini;
          ini += s;
          return <motion.circle key={t} cx={230} cy={230} r={190} fill="none" stroke={c} strokeWidth={46} transform={`rotate(${(de / 90) * 360 - 90} 230 230)`} initial={{ strokeDasharray: `0 ${L}` }} animate={{ strokeDasharray: p > i ? `${(s / 90) * L - 6} ${L}` : `0 ${L}` }} transition={{ duration: 0.9, ease: "easeOut" }} />;
        })}
      </svg>
      <Caja x={130} y={230} w={220} centro desde="centro"><span style={{ fontSize: 92, fontWeight: 700 }}><Numero v={[90, 15, 60, 90][p]} /></span><span style={{ fontSize: 24, color: K.g }}>segundos</span></Caja>
      {T.map(([t, s, c], i) => (
        <Caja key={t} ver={p > i} x={500} y={90 + i * 145} w={285} h={126} fondo={K.b} borde={c} r={20} relleno="0 22px" desde="derecha"><span style={{ fontSize: 26, fontWeight: 700 }}>{t}</span><span style={{ fontSize: 22, color: K.g }}>{s} s · {["Qué pasa y a quién", "Dos cifras, no diez", "Qué, quién y cuándo"][i]}</span></Caja>
      ))}
      <Caja ver={p === 0} x={510} y={230} w={270} tam={28} peso={600} d={0.4}>Noventa segundos son unas 200 palabras</Caja>
    </>
  );
};

const rubrica: Escena = ({ p }) => {
  const C = [["Prompts y veracidad", 20], ["Documentos", 20], ["Acta y audio", 20], ["Datos y presentación", 30], ["Privacidad y proceso", 10]] as const;
  return (
    <>
      {C.map(([t, v], i) => {
        const alto = p === 1 && i === 3;
        return (
          <Caja key={t} ver={p < 3} x={20} y={16 + i * 88} w={760} h={76} d={i * 0.12} fondo={alto ? K.s : K.b} borde={alto ? K.a : "#E3D8F0"} relleno="0 22px">
            <span style={{ fontSize: 23, fontWeight: 600 }}>{t}</span>
            <Barra x={310} y={18} w={340} h={36} v={v / 30} d={0.3 + i * 0.1} /><span style={{ position: "absolute", right: 24, top: 20, fontSize: 26, fontWeight: 700 }}>{v}</span>
          </Caja>
        );
      })}
      <Caja ver={p < 3} x={20} y={476} w={760} h={96} relleno="0" d={0.6}>
        <Barra x={0} y={30} w={760} h={40} v={p >= 2 ? 0.7 : 1} c={p >= 2 ? K.ok : K.a} /><span style={{ position: "absolute", left: 0, top: -4, fontSize: 22, fontWeight: 600 }}>{p >= 2 ? "Se aprueba desde 70, con 80 % de asistencia" : "Total: 100 puntos"}</span>
      </Caja>
      {["Un producto terminado cada día", "30 prompts para reutilizar", "La costumbre de verificar"].map((t, i) => (
        <Caja key={t} ver={p >= 3} x={50} y={60 + i * 168} w={700} h={146} d={i * 0.2} fondo={[K.o, K.a, K.o][i]} color={K.b} r={26} relleno="0 34px" desde="izquierda"><Fila sep={26}><Signo si t={54} /><span style={{ fontSize: 31, fontWeight: 700 }}>{t}</span></Fila></Caja>
      ))}
    </>
  );
};

export const ESCENAS = {
  bienvenida,
  prediccion, asistentes, formula, mejora, hechos, comparar,
  tramite, inventario, informe, oficioMemo, resumen, control, repetir,
  consentimiento, escucha, audioTexto, revision, acta, matriz, triangulo,
  importar, calidad, tablas, tablero, interpretar, formularioG,
  plan, consistencia, rastreo, laminas, reloj, rubrica,
} satisfies Record<string, Escena>;
export type EscenaId = keyof typeof ESCENAS;
