import type { Dia, HerramientaId } from "./dias";
import { RECORRIDOS, type RecorridoId } from "./recorridos-datos";
import { RECURSOS, type RecursoId } from "@/lib/aula/recursos";

/** Un paso de la guía. `id` es el atributo data-guia del elemento que se ilumina. */
export type PasoGuia = {
  id: string;
  tarea?: number;
  t: string;
  x: string;
  boton: string;
  /** Avanza cuando la persona pulsa el elemento iluminado. */
  clic?: boolean;
  /** Abre un recorrido: la guía espera a que se cierre. */
  recorre?: boolean;
  /** Tarea que queda marcada al pasar al siguiente paso. */
  marca?: number;
  /** Texto corto que se copia con el botón. */
  copia?: string;
};

export const HERRAMIENTAS: Record<HerramientaId, { nombre: string; href: string }> = {
  claude: { nombre: "Claude", href: "https://claude.ai" },
  gemini: { nombre: "Gemini", href: "https://gemini.google.com" },
  docs: { nombre: "Google Docs", href: "https://docs.google.com" },
  drive: { nombre: "Google Drive", href: "https://drive.google.com" },
  forms: { nombre: "Google Forms", href: "https://forms.google.com" },
  sheets: { nombre: "Google Sheets", href: "https://sheets.google.com" },
  slides: { nombre: "Google Slides", href: "https://slides.google.com" },
};

/** Pasos de la guía para un tema. Con `hecha` se saltan las tareas ya marcadas. */
export function pasosDe(dia: Dia, tema: number, hecha: (k: number) => boolean): PasoGuia[] {
  const t = dia.temas[tema];
  const n = t.practica.length;
  const pasos: PasoGuia[] = [];
  t.practica.forEach((tarea, k) => {
    if (hecha(k)) return;
    const fila = `tarea-${k}`;
    const auto = tarea.haz.includes("auto");
    const haz = tarea.haz.filter((a) => a !== "auto");
    const nombre = `Tarea ${k + 1} de ${n}`;
    if (!haz.length) {
      pasos.push({ id: fila, tarea: k, t: nombre, x: "Tómate tu tiempo. Cuando termines, pulsa el botón y la tarea quedará marcada.", boton: "Ya lo hice", marca: k });
      return;
    }
    pasos.push({ id: fila, tarea: k, t: nombre, x: "Lee la tarea. Después te llevo a lo que necesitas.", boton: "Vamos" });
    let copiado = false;
    let bajado = false;
    haz.forEach((a, i) => {
      const [tipo, ...resto] = a.split(":");
      const valor = resto.join(":");
      const marca = auto && i === haz.length - 1 ? k : undefined;
      if (tipo === "baja") {
        bajado = true;
        pasos.push({ id: `recurso-${valor}`, tarea: k, t: "Descarga este archivo", x: `Haz clic en «${RECURSOS[valor as RecursoId].nombre}». Se guarda en tu carpeta de descargas.`, boton: "Ya lo tengo", clic: true, marca });
      } else if (tipo === "copia") {
        copiado = true;
        pasos.push({ id: `prompt-${valor}`, tarea: k, t: `Copia el prompt ${valor}`, x: "Haz clic en «Copiar». Donde veas corchetes, escribe tus propios datos.", boton: "Ya lo copié", clic: true, marca });
      } else if (tipo === "texto") {
        copiado = true;
        pasos.push({ id: fila, tarea: k, t: "Copia este mensaje", x: `«${valor}»`, boton: "Copiar mensaje", copia: valor });
      } else if (tipo === "recorre") {
        pasos.push({ id: `recorrido-${valor}`, tarea: k, t: "Practica aquí primero", x: `Haz clic para abrir «${RECORRIDOS[valor as RecorridoId].nombre}». Al terminar, vuelves a la guía.`, boton: "Ya lo hice", recorre: true, marca });
      } else if (tipo === "escucha") {
        pasos.push({ id: "audio", tarea: k, t: "Escucha el audio", x: "Pulsa reproducir. Puedes pausar y retroceder las veces que necesites.", boton: "Ya lo escuché" });
      } else if (tipo === "antes") {
        pasos.push({ id: "antes", tarea: k, t: "Tu preparación", x: "Debajo están la prueba, los asistentes y la carpeta. Si te falta algo, sal de la guía, complétalo y vuelve.", boton: "Entendido" });
      } else if (tipo === "abre") {
        const que = valor ? HERRAMIENTAS[valor as HerramientaId].nombre : "un asistente";
        const luego = copiado && bajado ? "Pega lo que copiaste y adjunta el archivo." : copiado ? "Pega lo que copiaste y envíalo." : bajado ? "Sube ahí el archivo que descargaste." : "";
        pasos.push({ id: valor ? `abre-${valor}` : "abre", tarea: k, t: `Abre ${que}`, x: `Se abre en otra pestaña. ${luego ? luego + " " : ""}Cuando termines, vuelve a esta página.`, boton: "Ya lo tengo abierto", clic: true, marca });
      }
    });
    if (!auto) pasos.push({ id: fila, tarea: k, t: "¿Ya terminaste esta tarea?", x: "Si ya la hiciste, pulsa el botón y quedará marcada.", boton: "Ya lo hice", marca: k });
  });
  if (t.comprueba) pasos.push({ id: "comprueba", t: "Comprueba lo aprendido", x: "Piensa tu respuesta. Después pulsa «Ver respuesta» y compárala.", boton: "Seguir" });
  if (tema < dia.temas.length - 1) pasos.push({ id: "siguiente", t: "Terminaste este tema", x: "Haz clic aquí para pasar al siguiente.", boton: "Quedarme aquí", clic: true });
  else pasos.push({ id: "cierre", t: `Terminaste el Día ${dia.n}`, x: "Revisa que tengas guardado todo lo de esta lista.", boton: "Listo" });
  return pasos;
}
