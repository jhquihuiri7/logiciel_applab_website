/**
 * Recorridos guiados: pantallas simplificadas en las que hay que pulsar el
 * lugar correcto. `foco` es la zona que se ilumina y `ve`, lo que la pantalla
 * muestra en ese paso.
 */
export type PasoRecorrido = { foco: string; t: string; x: string; ve?: Record<string, string | boolean | undefined> };
export type Recorrido = {
  nombre: string;
  resumen: string;
  logo: string;
  sitio: string;
  abrir: string;
  tipo: "chat" | "oficina";
  pasos: PasoRecorrido[];
};

export const RECORRIDOS = {
  "primer-prompt": {
    nombre: "Tu primer prompt", resumen: "Las partes de un asistente, con ChatGPT como ejemplo", logo: "chatgpt", sitio: "chatgpt.com", abrir: "https://chatgpt.com/", tipo: "chat",
    pasos: [
      { foco: "nuevo", t: "Abre un chat nuevo", x: "Cada tema, en su propio chat. Así no se mezclan los datos." },
      { foco: "caja", t: "Pulsa la caja de mensaje", x: "Aquí se escribe o se pega el prompt." },
      { foco: "caja", t: "Lee el prompt completo", x: "Con Mayús + Enter bajas de línea sin enviar. Pulsa la caja para seguir.", ve: { texto: "Actúa como analista administrativo. Explica en dos líneas qué es un memorando." } },
      { foco: "enviar", t: "Envía", x: "Revisa que no haya datos reales antes de pulsar.", ve: { texto: "Actúa como analista administrativo. Explica en dos líneas qué es un memorando." } },
      { foco: "respuesta", t: "Lee la respuesta completa", x: "Es un borrador. Búscale errores antes de usarla.", ve: { pregunta: "Explica en dos líneas qué es un memorando.", respuesta: "Es una comunicación interna y breve. Sirve para informar o pedir una tarea a otra área de la misma institución." } },
      { foco: "copiar", t: "Copia el texto", x: "Este botón copia toda la respuesta para pegarla en tu documento.", ve: { pregunta: "Explica en dos líneas qué es un memorando.", respuesta: "Es una comunicación interna y breve. Sirve para informar o pedir una tarea a otra área de la misma institución." } },
    ],
  },
  "gemini-audio": {
    nombre: "Subir un audio a Gemini", resumen: "De archivo MP3 a transcripción", logo: "gemini", sitio: "gemini.google.com", abrir: "https://gemini.google.com/", tipo: "chat",
    pasos: [
      { foco: "mas", t: "Pulsa el botón +", x: "Está junto a la caja de mensaje. Sirve para agregar archivos." },
      { foco: "subir", t: "Elige «Subir archivos»", x: "Se abrirá la carpeta de tu computadora.", ve: { menu: true } },
      { foco: "adjunto", t: "Comprueba que el audio cargó", x: "Espera a que termine. La cuenta gratuita admite hasta 10 minutos de audio.", ve: { adjunto: "D3-audio-reunion-simulada.mp3" } },
      { foco: "caja", t: "Pega el prompt P14", x: "Pide nombres, minutos y que marque lo inaudible.", ve: { adjunto: "D3-audio-reunion-simulada.mp3", texto: "Transcribe el audio. Identifica a cada persona y agrega el minuto. Si algo no se entiende, escribe [INAUDIBLE]." } },
      { foco: "enviar", t: "Envía", x: "Puede tardar cerca de un minuto.", ve: { adjunto: "D3-audio-reunion-simulada.mp3", texto: "Transcribe el audio. Identifica a cada persona y agrega el minuto. Si algo no se entiende, escribe [INAUDIBLE]." } },
      { foco: "respuesta", t: "Busca nombres, fechas y «no»", x: "Vuelve a escuchar esas partes en el audio original.", ve: { pregunta: "D3-audio-reunion-simulada.mp3 · Transcribe el audio.", respuesta: "[00:16] Andrés Molina: Buenos días. Andrés Molina, de obras públicas…\n[01:37] Andrés Molina: …Lo entrego el viernes ocho de enero." } },
    ],
  },
  "claude-documento": {
    nombre: "Resumir un PDF con Claude", resumen: "Subir, resumir y comprobar la página", logo: "claude", sitio: "claude.ai", abrir: "https://claude.ai/", tipo: "chat",
    pasos: [
      { foco: "mas", t: "Pulsa el botón +", x: "También puedes arrastrar el PDF hasta la caja de mensaje." },
      { foco: "subir", t: "Sube el documento", x: "Usa la guía del archivo central.", ve: { menu: true } },
      { foco: "caja", t: "Pega el prompt P12", x: "Di para quién es el resumen y pide las páginas.", ve: { adjunto: "D2-guia-archivo-central.pdf", texto: "Resume para una autoridad que tiene tres minutos. Cinco puntos con su número de página." } },
      { foco: "enviar", t: "Envía", x: "", ve: { adjunto: "D2-guia-archivo-central.pdf", texto: "Resume para una autoridad que tiene tres minutos. Cinco puntos con su número de página." } },
      { foco: "respuesta", t: "Comprueba una página", x: "Abre el PDF en la página 2 y busca ese punto.", ve: { pregunta: "D2-guia-archivo-central.pdf · Resume.", respuesta: "Sin numerar las hojas no se puede transferir (página 2).\nEl archivo central compara cada expediente con el inventario (página 3)." } },
    ],
  },
  comparar: {
    nombre: "Comparar con otro asistente", resumen: "El mismo prompt en Qwen o DeepSeek", logo: "deepseek", sitio: "chat.deepseek.com", abrir: "https://chat.deepseek.com/", tipo: "chat",
    pasos: [
      { foco: "nuevo", t: "Empieza en un chat nuevo", x: "Si ya hay conversación, la respuesta puede salir influida." },
      { foco: "caja", t: "Pega exactamente el mismo prompt", x: "Si cambias una palabra, la comparación deja de ser justa.", ve: { texto: "Extrae solo los hechos que el texto afirma de forma expresa…" } },
      { foco: "enviar", t: "Envía", x: "Haz lo mismo en Qwen: chat.qwen.ai.", ve: { texto: "Extrae solo los hechos que el texto afirma de forma expresa…" } },
      { foco: "respuesta", t: "Busca primero las cifras", x: "Esta respuesta trae una cifra que no está en las notas.", ve: { pregunta: "Extrae solo los hechos…", respuesta: "1. Van 24 eventos en Galápagos.\n2. En Isabela hay 540 personas afectadas." } },
      { foco: "copiar", t: "Copia y compara con P06", x: "Pega las dos respuestas y el texto original.", ve: { pregunta: "Extrae solo los hechos…", respuesta: "1. Van 24 eventos en Galápagos.\n2. En Isabela hay 540 personas afectadas." } },
    ],
  },
  "docs-formato": {
    nombre: "Dar formato en Google Docs", resumen: "Estilos, número de página y descarga", logo: "docs", sitio: "docs.google.com", abrir: "https://docs.google.com/", tipo: "oficina",
    pasos: [
      { foco: "linea1", t: "Pulsa la primera línea", x: "Basta con dejar el cursor en ella.", ve: { vista: "doc" } },
      { foco: "estilos", t: "Abre la lista de estilos", x: "Muestra «Texto normal». No cambies el tamaño a mano.", ve: { vista: "doc", sel: true } },
      { foco: "op-Título 1", t: "Elige «Título 1»", x: "Haz lo mismo con cada sección del informe.", ve: { vista: "doc", sel: true, lista: "Texto normal|Título|Título 1|Título 2" } },
      { foco: "m-Insertar", t: "Abre «Insertar»", x: "Ahora, los números de página.", ve: { vista: "doc", titulo: true } },
      { foco: "op-Números de página", t: "Elige «Números de página»", x: "Selecciona la posición que prefieras.", ve: { vista: "doc", titulo: true, menu: "Insertar", opciones: "Imagen|Tabla|Gráfico|Números de página" } },
      { foco: "m-Archivo", t: "Abre «Archivo»", x: "Falta descargarlo.", ve: { vista: "doc", titulo: true, numero: true } },
      { foco: "op-Descargar", t: "Elige «Descargar»", x: "Word (.docx) para editar y PDF para enviar.", ve: { vista: "doc", titulo: true, numero: true, menu: "Archivo", opciones: "Nuevo|Abrir|Hacer una copia|Descargar" } },
    ],
  },
  "sheets-importar": {
    nombre: "Importar un CSV a Google Sheets", resumen: "Sin copiar y pegar", logo: "sheets", sitio: "sheets.google.com", abrir: "https://sheets.google.com/", tipo: "oficina",
    pasos: [
      { foco: "m-Archivo", t: "Abre «Archivo»", x: "En una hoja nueva y vacía.", ve: { vista: "hoja" } },
      { foco: "op-Importar", t: "Elige «Importar»", x: "Se abrirá una ventana.", ve: { vista: "hoja", menu: "Archivo", opciones: "Nuevo|Abrir|Importar|Descargar" } },
      { foco: "op-Subir", t: "Entra en «Subir»", x: "Arrastra ahí el archivo D4-base-operativos.csv.", ve: { vista: "hoja", ventana: "Importar archivo", opciones: "Mi unidad|Recientes|Subir" } },
      { foco: "op-Importar datos", t: "Pulsa «Importar datos»", x: "Deja que detecte el separador automáticamente.", ve: { vista: "hoja", ventana: "D4-base-operativos.csv", opciones: "Separador: detectar automáticamente|Importar datos" } },
      { foco: "tabla", t: "Comprueba las columnas", x: "Cada dato en su celda. Baja y confirma que hay 150 operativos.", ve: { vista: "hoja", datos: true } },
    ],
  },
  "sheets-codigo": {
    nombre: "Pegar el código en Google Sheets", resumen: "La IA escribe el código y tu hoja lo ejecuta", logo: "sheets", sitio: "sheets.google.com", abrir: "https://sheets.google.com/", tipo: "oficina",
    pasos: [
      { foco: "m-Extensiones", t: "Abre «Extensiones»", x: "En la hoja donde importaste la base.", ve: { vista: "hoja", datos: true, menus: "Archivo|Editar|Ver|Insertar|Formato|Extensiones" } },
      { foco: "op-Apps Script", t: "Elige «Apps Script»", x: "Se abre otra pestaña, solo para esta hoja.", ve: { vista: "hoja", datos: true, menus: "Archivo|Editar|Ver|Insertar|Formato|Extensiones", menu: "Extensiones", opciones: "Complementos|Macros|Apps Script" } },
      { foco: "codigo", t: "Borra lo que haya y pega el código", x: "Cópialo completo desde la respuesta de la IA.", ve: { vista: "codigo" } },
      { foco: "guardar", t: "Guarda", x: "Sin guardar no se puede ejecutar.", ve: { vista: "codigo", pegado: true } },
      { foco: "ejecutar", t: "Pulsa «Ejecutar»", x: "Comprueba que arriba esté elegida la función que te indicó la IA.", ve: { vista: "codigo", pegado: true, guardado: true } },
      { foco: "permitir", t: "Revisa el permiso", x: "El aviso sale porque el código es nuevo. Acepta solo si lo pediste tú.", ve: { vista: "codigo", pegado: true, guardado: true, permiso: true } },
      { foco: "filtro", t: "Vuelve a la hoja y prueba un filtro", x: "Pulsa la lista de islas.", ve: { vista: "tablero" } },
      { foco: "indicador", t: "Mira cómo cambian los números", x: "Con Isabela deben salir 30 operativos.", ve: { vista: "tablero", isla: "Isabela" } },
    ],
  },
  "excel-dinamica": {
    nombre: "Tabla dinámica en Excel", resumen: "Con botones para filtrar", logo: "excel", sitio: "Excel", abrir: "https://www.microsoft365.com/", tipo: "oficina",
    pasos: [
      { foco: "tabla", t: "Pulsa cualquier dato de la «Base»", x: "Así Excel reconoce la tabla completa.", ve: { vista: "hoja", datos: true, menus: "Archivo|Inicio|Insertar|Fórmulas|Datos|Vista" } },
      { foco: "m-Insertar", t: "Abre «Insertar»", x: "Está en la cinta de arriba.", ve: { vista: "hoja", datos: true, menus: "Archivo|Inicio|Insertar|Fórmulas|Datos|Vista" } },
      { foco: "op-Tabla dinámica", t: "Elige «Tabla dinámica»", x: "Acepta la opción de hoja nueva.", ve: { vista: "hoja", datos: true, menus: "Archivo|Inicio|Insertar|Fórmulas|Datos|Vista", menu: "Insertar", opciones: "Tabla dinámica|Tabla|Gráficos" } },
      { foco: "campo-Isla_limpia", t: "Lleva «Isla_limpia» a Filas", x: "En Excel se arrastra. Aquí, solo púlsala.", ve: { vista: "dinamica" } },
      { foco: "campo-Infracciones", t: "Lleva «Infracciones» a Valores", x: "Excel las suma por isla.", ve: { vista: "dinamica", filas: true } },
      { foco: "campo-Revision", t: "Lleva «Revision» a Filtros", x: "Elige «Correcto». Santa Cruz baja de 46 a 28: ya no cuenta las filas marcadas.", ve: { vista: "dinamica", filas: true, valores: true } },
      { foco: "m-Insertar", t: "Vuelve a «Insertar»", x: "Con la tabla dinámica seleccionada.", ve: { vista: "dinamica", filas: true, valores: true, listo: true } },
      { foco: "op-Segmentación de datos", t: "Elige «Segmentación de datos»", x: "Marca «Mes». Son botones para filtrar.", ve: { vista: "dinamica", filas: true, valores: true, listo: true, menu: "Insertar", opciones: "Tabla dinámica|Gráfico dinámico|Segmentación de datos" } },
      { foco: "boton-Octubre", t: "Pulsa «Octubre»", x: "La tabla muestra solo ese mes.", ve: { vista: "dinamica", filas: true, valores: true, listo: true, botones: true } },
      { foco: "resultado", t: "Mira solo octubre", x: "Isabela tiene 8 infracciones y Santa Cruz, 5.", ve: { vista: "dinamica", filas: true, valores: true, listo: true, botones: true, octubre: true } },
    ],
  },
  "forms-crear": {
    nombre: "Crear el formulario", resumen: "Preguntas en orden, tipos y hoja vinculada", logo: "forms", sitio: "forms.google.com", abrir: "https://forms.google.com/", tipo: "oficina",
    pasos: [
      { foco: "pregunta", t: "Escribe la primera pregunta", x: "Empieza por «Isla», para practicar los desplegables.", ve: { vista: "form" } },
      { foco: "tipoPregunta", t: "Abre el tipo de pregunta", x: "Por defecto dice «Varias opciones».", ve: { vista: "form", preg: true } },
      { foco: "op-Desplegable", t: "Elige «Desplegable»", x: "Escribe las cuatro islas, iguales que en la base.", ve: { vista: "form", preg: true, lista: "Respuesta corta|Párrafo|Varias opciones|Desplegable|Fecha" } },
      { foco: "obligatoria", t: "Actívala como obligatoria", x: "Sin la isla, el operativo no se puede contar.", ve: { vista: "form", preg: true, desp: true } },
      { foco: "agregar", t: "Agrega otra pregunta", x: "Repite hasta completar las nueve, en el orden de la base.", ve: { vista: "form", preg: true, desp: true, obl: true } },
      { foco: "respuestas", t: "Entra en «Respuestas»", x: "Está en la parte superior.", ve: { vista: "form", preg: true, desp: true, obl: true, mas: true } },
      { foco: "vincular", t: "Pulsa «Vincular con Hojas de cálculo»", x: "Elige «Hoja de cálculo existente» y busca la de tu dashboard.", ve: { vista: "respuestas" } },
    ],
  },
  "slides-armar": {
    nombre: "Armar la presentación", resumen: "Abrir la plantilla, insertar el gráfico y exponer", logo: "slides", sitio: "slides.google.com", abrir: "https://slides.google.com/", tipo: "oficina",
    pasos: [
      { foco: "m-Archivo", t: "Abre «Archivo»", x: "En una presentación nueva.", ve: { vista: "slides" } },
      { foco: "op-Importar diapositivas", t: "Elige «Importar diapositivas»", x: "Sube D5-plantilla-presentacion.pptx y selecciónalas todas.", ve: { vista: "slides", menu: "Archivo", opciones: "Nuevo|Abrir|Importar diapositivas|Descargar" } },
      { foco: "lamina2", t: "Ve a la segunda diapositiva", x: "Es la del resultado por isla.", ve: { vista: "slides", cargada: true } },
      { foco: "m-Insertar", t: "Abre «Insertar»", x: "Vas a traer tu gráfico desde la hoja.", ve: { vista: "slides", cargada: true, dos: true } },
      { foco: "op-Gráfico", t: "Elige «Gráfico»", x: "Después, «De Hojas de cálculo». Así queda vinculado con tus datos.", ve: { vista: "slides", cargada: true, dos: true, menu: "Insertar", opciones: "Imagen|Tabla|Gráfico|Diagrama" } },
      { foco: "exponer", t: "Pulsa «Presentación»", x: "Ensaya con el cronómetro: 90 segundos.", ve: { vista: "slides", cargada: true, dos: true, graf: true } },
    ],
  },
} satisfies Record<string, Recorrido>;

export type RecorridoId = keyof typeof RECORRIDOS;
