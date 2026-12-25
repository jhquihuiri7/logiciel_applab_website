/** Materiales descargables. Los archivos están en contenido/aula/recursos y solo se entregan con acceso al aula. */
export type Recurso = { archivo: string; nombre: string; detalle: string; docente?: true };

const r = (archivo: string, nombre: string, detalle: string, docente?: true): Recurso => ({ archivo, nombre, detalle, docente });

export const RECURSOS = {
  cuaderno: r("Cuaderno-del-participante.pdf", "Cuaderno del participante", "Los 30 prompts del curso"),
  cuadernoWord: r("Cuaderno-del-participante.docx", "Cuaderno editable", "Los mismos prompts, para copiar y adaptar"),
  antecedentes: r("D1-antecedentes.docx", "Notas de la reunión sobre El Niño", "Reunión simulada con datos reales"),
  guiaPrompt: r("D1-guia-rocifv.pdf", "Guía R-O-C-I-F-V", "La fórmula en una página"),
  comparacion: r("D1-hoja-comparacion.docx", "Hoja de comparación", "Entregable del día"),
  caso: r("D2-caso-transferencia.docx", "Caso del archivo central", "La situación, las personas y lo que falta"),
  inventario: r("D2-inventario-expedientes.xlsx", "Inventario de expedientes", "40 filas y el conteo de las cajas"),
  formatos: r("D2-formatos-institucionales.docx", "Los tres formatos en un archivo", "Para subirlos juntos a la IA"),
  guiaArchivo: r("D2-guia-archivo-central.pdf", "Guía del archivo central", "4 páginas para resumir"),
  informe: r("D2-formato-informe.docx", "Formato de informe técnico", "8 secciones"),
  memorando: r("D2-formato-memorando.docx", "Formato de memorando", "Con la estructura de Quipux"),
  oficio: r("D2-formato-oficio.docx", "Formato de oficio", "Con la estructura de Quipux"),
  isabela: r("D2-inventario-isabela.xlsx", "Inventario de Isabela", "12 expedientes para repetir el trámite"),
  control: r("D2-lista-control.docx", "Lista de control", "10 revisiones antes de enviar"),
  contexto: r("D3-contexto-isabela.docx", "La costa de Puerto Villamil", "Qué pasa, quién participa y las fuentes"),
  audio: r("D3-audio-reunion-simulada.mp3", "Audio de la reunión", "4 min 52 s, voces sintéticas"),
  transcripcion: r("D3-transcripcion-respaldo.docx", "Transcripción de respaldo", "Con marcas de tiempo"),
  errores: r("D3-transcripcion-con-errores.docx", "Transcripción con errores", "Encuentra los 5 errores"),
  acta: r("D3-plantilla-acta.docx", "Plantilla de acta", "Separa acuerdos de propuestas"),
  matriz: r("D3-matriz-compromisos.xlsx", "Matriz de compromisos", "Con lista de estados"),
  base: r("D4-base-operativos.xlsx", "Base de 150 operativos", "Datos simulados, para Excel o Sheets"),
  baseCsv: r("D4-base-operativos.csv", "Base en CSV", "Para practicar la importación"),
  guiaDashboard: r("D4-guia-dashboard.pdf", "Guía del dashboard", "Google Sheets y Excel, paso a paso"),
  codigoSheets: r("D4-codigo-sheets.txt", "Código para Google Sheets", "De respaldo: crea el dashboard completo"),
  tablero: r("D4-dashboard-terminado.xlsx", "Dashboard terminado", "De respaldo, para Excel o Sheets"),
  formulario: r("D4-formulario-preguntas.docx", "Preguntas del formulario", "9 preguntas y el operativo de prueba"),
  tableroFinal: r("D5-dashboard-actualizado.xlsx", "Dashboard actualizado", "Con el operativo que entró por el formulario"),
  formatosParque: r("D5-formatos-parque.docx", "Formatos de informe y memorando", "En un solo archivo, para subirlo a la IA"),
  expediente: r("D5-lista-expediente.docx", "Lista del expediente", "Integración y consistencia"),
  presentacion: r("D5-plantilla-presentacion.pptx", "Plantilla de presentación", "5 diapositivas con gráfico editable"),
  rubrica: r("D5-rubrica.pdf", "Rúbrica", "100 puntos"),
  prueba: r("D5-prueba.docx", "Prueba de 10 preguntas", "Se aplica al inicio y al final"),
  zip1: r("Dia-1-materiales.zip", "Todo el día 1", "Un solo archivo ZIP"),
  zip2: r("Dia-2-materiales.zip", "Todo el día 2", "Un solo archivo ZIP"),
  zip3: r("Dia-3-materiales.zip", "Todo el día 3", "Un solo archivo ZIP"),
  zip4: r("Dia-4-materiales.zip", "Todo el día 4", "Un solo archivo ZIP"),
  zip5: r("Dia-5-materiales.zip", "Todo el día 5", "Un solo archivo ZIP"),
  solucionario: r("Docente-solucionario.docx", "Solucionario", "Respuestas de los cinco días", true),
  inventarioResuelto: r("Docente-D2-inventario-resuelto.xlsx", "Inventario resuelto", "Resultado y novedad de cada fila", true),
  modelo: r("Docente-D2-documentos-modelo.docx", "Documentos resueltos", "Informe, memorando y oficio del día 2", true),
  modeloFinal: r("Docente-D5-documentos-modelo.docx", "Documentos resueltos", "Informe y memorando del día 5", true),
} satisfies Record<string, Recurso>;

export type RecursoId = keyof typeof RECURSOS;
export const enlace = (id: RecursoId, ver = false) => `/api/aula/archivo/${RECURSOS[id].archivo}${ver ? "?ver=1" : ""}`;
