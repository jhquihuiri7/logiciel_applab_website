/**
 * Reglas de inscripción que comparten el navegador y el servidor.
 * Aquí no va nada secreto. El navegador las usa para ayudar a la persona;
 * el servidor vuelve a comprobarlas todas.
 */

/** Fechas y horario de las clases que se muestran en la página. */
export const CLASES = {
  fechas: "lunes 4 al viernes 8 de enero de 2027",
  fechasCortas: "4 al 8 de enero",
  horario: "de 19:00 a 21:00 (hora de Galápagos; 20:00 a 22:00 en Ecuador continental)",
};

/** Cierre de inscripciones: día de inicio del curso, 4 de enero de 2027, 17:00, hora de Galápagos (UTC-6). */
export const CIERRE_INSCRIPCIONES = "2027-01-04T17:00:00-06:00";
export const CIERRE_TEXTO = "4 de enero de 2027, antes de las 17:00 (hora de Galápagos; 18:00 en Ecuador continental)";

export const PRECIO_TEXTO = "$50";

/** 4 MB: deja margen bajo el límite de 4,5 MB por solicitud de Vercel. */
export const MAX_COMPROBANTE = 4 * 1024 * 1024;
export const TIPOS_COMPROBANTE = "image/jpeg,image/png,application/pdf";

export const inscripcionesAbiertas = (ahora = Date.now()) => ahora < Date.parse(CIERRE_INSCRIPCIONES);

export type Datos = { nombre: string; correo: string; whatsapp: string };
export type Errores = Partial<Record<keyof Datos | "acepta" | "comprobante", string>>;

const limpio = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").trim().replace(/\s+/g, " ") : "");

/** Normaliza y valida. Devuelve los datos limpios o los errores por campo. */
export function validarDatos(entrada: Record<string, unknown>): { datos: Datos; errores: Errores } {
  const nombre = limpio(entrada.nombre);
  const correo = limpio(entrada.correo).toLowerCase();
  const whatsapp = limpio(entrada.whatsapp).replace(/[\s()+.-]/g, "").replace(/^0(9\d{8})$/, "593$1");
  const errores: Errores = {};
  if (nombre.length < 5 || nombre.length > 100 || !/^\p{L}[\p{L}\p{M} .'’-]*$/u.test(nombre) || !nombre.includes(" "))
    errores.nombre = "Escribe tu nombre y apellido, solo con letras.";
  if (correo.length > 120 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(correo) || /^[+%-]/.test(correo))
    errores.correo = "Revisa tu correo electrónico.";
  if (!/^[1-9]\d{8,14}$/.test(whatsapp)) errores.whatsapp = "Escribe un número de WhatsApp válido, por ejemplo 0991234567.";
  if (entrada.acepta !== true && entrada.acepta !== "true") errores.acepta = "Debes aceptar los términos y la política de privacidad.";
  return { datos: { nombre, correo, whatsapp }, errores };
}

export type EstadoPublico =
  | "verificado"
  | "sin_verificar"
  | "pago_en_proceso"
  | "cancelado"
  | "por_revisar";

export type CuentaBancaria = { banco: string; tipo: string; numero: string; titular: string; identificacion: string };
export type Opciones = { abiertas: boolean; tarjeta: boolean; transferencia: CuentaBancaria | null; turnstile: string | null };

export const ESTADO_TEXTO: Record<EstadoPublico, string> = {
  verificado: "Verificado",
  sin_verificar: "Sin verificar",
  pago_en_proceso: "Pago en proceso",
  por_revisar: "Por revisar",
  cancelado: "Cancelado",
};
export const COLOR_ESTADO: Record<EstadoPublico, { fondo: string; letra: string }> = {
  verificado: { fondo: "#FFFFFF", letra: "#1A1426" },
  sin_verificar: { fondo: "#FFE08A", letra: "#5C4300" },
  por_revisar: { fondo: "#F6B8B8", letra: "#7A1016" },
  pago_en_proceso: { fondo: "#E3E3E8", letra: "#4A4A52" },
  cancelado: { fondo: "#F1F1F3", letra: "#5F5F68" },
};

/** 21/12/2026 17:05, hora de Galápagos. */
export const fechaLocal = (f: Date | number) =>
  new Intl.DateTimeFormat("es-EC", { timeZone: "Pacific/Galapagos", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(f)
    .replace(",", "");
