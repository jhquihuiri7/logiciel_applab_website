import type { RecursoId } from "@/lib/aula/recursos";
import type { EscenaId } from "./escenas";
import type { RecorridoId } from "./recorridos-datos";

/** Un paso de la diapositiva: `t` y `x` se ven en pantalla; `di` es la nota que solo ve el docente. */
export type Paso = { t: string; x: string; di: string };
export type Tema = {
  titulo: string;
  minutos: number;
  escena: EscenaId;
  pasos: [Paso, Paso, Paso, Paso];
  practica: string[];
  prompts?: string[];
  recursos?: RecursoId[];
  recorridos?: RecorridoId[];
  /** Pregunta de cierre para comprobar lo aprendido. */
  comprueba?: string;
  /** Se muestra al pulsar «Ver respuesta». */
  respuesta?: string;
  /** Muestra los enlaces oficiales de los cinco asistentes junto a la práctica. */
  accesos?: true;
};
export type Dia = { slug: string; n: number; dia: string; fecha: string; titulo: string; producto: string; imagen: string; zip: RecursoId; temas: Tema[]; /** Qué guardar al terminar el día. */ cierre?: string[]; /** Muestra en el tema 1 lo que se prepara antes de la clase. */ previa?: true };

const p = (t: string, x: string, di: string): Paso => ({ t, x, di });

export const DIAS: Dia[] = [
  {
    slug: "dia-1", n: 1, dia: "Lunes", fecha: "4 de enero", titulo: "Primeros pasos y prompts", imagen: "/images/curso-ia/dia-01.webp", zip: "zip1", previa: true,
    cierre: ["La hoja de comparación completa, con tus 5 prompts.", "La prueba inicial: la repetirás el viernes.", "Todo dentro de tu carpeta «Taller IA» de Drive."],
    producto: "5 prompts reutilizables y una comparación entre dos respuestas.",
    temas: [
      {
        titulo: "Bienvenida", minutos: 5, escena: "bienvenida",
        pasos: [
          p("Bienvenidos al taller", "Las dos personas que te acompañan.", "Buenas noches y gracias por estar aquí. Preséntense en una frase cada uno: nombre, a qué se dedican y qué parte del taller guían. Después pidan que cada persona escriba en el chat su nombre y dónde trabaja."),
          p("Cinco días, un producto por día", "Cada clase termina con algo hecho.", "No es un curso de teoría. Cada noche terminan con un documento que pueden usar como modelo en su trabajo. El viernes juntamos todo en un solo expediente."),
          p("Hoy terminas con esto", "Dos cosas para guardar.", "Al final de esta clase tendrán cinco prompts que podrán usar muchas veces, y habrán comparado dos respuestas para saber en cuál confiar."),
          p("Cómo vamos a trabajar", "La mayor parte es práctica.", "Tengan un asistente abierto al lado de esta reunión. No hace falta saber de tecnología. Si algo no les sale, escriban en el chat: uno explica y el otro ayuda."),
        ],
        practica: ["Escribe en el chat tu nombre y dónde trabajas.", "Anota una tarea de tu oficina que te gustaría hacer más rápido. La usarás en el tema 3.", "Comprueba que ya tienes la preparación de abajo: prueba, cuentas y carpeta."],
      },
      {
        titulo: "Qué es la IA generativa y cómo usarla con responsabilidad", minutos: 10, escena: "prediccion",
        pasos: [
          p("Completa la frase", "¿Qué día pondrías tú?", "Pide que respondan en el chat. Nadie tiene el dato: solo están adivinando."),
          p("La IA hace lo mismo", "Elige la palabra que suena más probable.", "Si no le das el archivo, adivina: calcula qué palabra suele venir después. Por eso más adelante siempre le adjuntaremos el documento."),
          p("Probable no es verdadero", "Puede escribir algo falso con mucha seguridad.", "Aquí nace el error más común en oficina: copiar una fecha que nadie comprobó."),
          p("Tres recomendaciones para empezar", "Sirven con cualquier asistente.", "¿Recuerdan el informe que se entregó el lunes? Nadie dio ese día: la IA lo inventó y sonaba bien. Por eso recomendamos tres cosas. Uno: aquí practicamos con una institución inventada, así nadie expone información de su oficina; en su trabajo, pregunten antes qué documentos se pueden subir. Dos: comparen fechas, cifras y nombres con el documento original. Tres: lean todo antes de firmar, porque sale con su nombre."),
        ],
        practica: ["Descarga los materiales del día y guárdalos en tu carpeta «Taller IA».", "Piensa en el último documento que enviaste. ¿Qué fecha, cifra o nombre comprobarías dos veces?"],
        recursos: ["zip1", "cuaderno"], comprueba: "¿Por qué la IA puede inventar una fecha?",
        respuesta: "Porque, si no le das el archivo con la fecha, adivina: elige la palabra que suena más probable. Parece correcta y puede ser falsa.",
      },
      {
        titulo: "Ingreso a ChatGPT, Gemini, Claude, Qwen y DeepSeek", minutos: 15, escena: "asistentes",
        pasos: [
          p("Cinco asistentes", "Se parecen más de lo que crees.", "No hay que aprender cinco programas. Se aprende una forma de pedir y se usa en todos."),
          p("Entra por la dirección oficial", "Escríbela tú en el navegador.", "Avisa sobre las páginas que imitan a estos servicios y piden pagos o contraseñas."),
          p("La pantalla es casi igual", "Todos tienen las mismas cuatro partes.", "Los nombres y colores cambian con frecuencia; las partes se mantienen."),
          p("Cuatro botones que usarás siempre", "Nuevo chat, adjuntar, escribir y enviar.", "Haz el recorrido guiado con ellos antes de abrir la herramienta real."),
        ],
        practica: ["Haz el recorrido guiado «Tu primer prompt».", "Entra a dos asistentes con tu cuenta.", "En cada uno abre un chat nuevo y escribe: «Explícame en dos líneas qué es un memorando»."],
        accesos: true, recorridos: ["primer-prompt"], comprueba: "¿Dónde se adjunta un archivo?",
        respuesta: "En el botón «+» o el clip, junto a la caja donde escribes el mensaje.",
      },
      {
        titulo: "La fórmula R-O-C-I-F-V", minutos: 20, escena: "formula",
        pasos: [
          p("Un buen pedido tiene seis partes", "Rol, objetivo, contexto, insumos, formato y verificación.", "Compáralo con encargar un trabajo a alguien que llegó hoy a la oficina."),
          p("Quién responde y qué quieres", "Rol y objetivo.", "El rol ajusta el tono. El objetivo evita que responda otra cosa."),
          p("En qué situación y con qué datos", "Contexto e insumos.", "«Usa solo los antecedentes adjuntos» es la frase que más errores evita."),
          p("Cómo lo entrega y cómo lo reviso", "Formato y verificación.", "[POR CONFIRMAR] será nuestra marca durante toda la semana."),
        ],
        practica: ["Copia el prompt P04 y complétalo para la tarea que anotaste en la bienvenida. Usa nombres, cifras e institución inventados.", "¿No se te ocurre una? Usa esta: un memorando de la Institución Alfa que recuerda al equipo completar la matriz de actividades.", "Envíalo a un asistente.", "Señala en tu prompt cada una de las seis partes."],
        prompts: ["P04"], recursos: ["guiaPrompt"], comprueba: "¿Qué parte evita que use información de fuera?",
        respuesta: "Los insumos: «usa únicamente el archivo adjunto». La verificación ayuda, porque marca con [POR CONFIRMAR] lo que falta.",
      },
      {
        titulo: "De una consigna vaga a un prompt estructurado", minutos: 20, escena: "mejora",
        pasos: [
          p("«Hazme un informe»", "Pides poco, recibes algo genérico.", "Hazlo en vivo, en un chat nuevo. Envía: «Hazme un informe de la Institución Alfa». Lee la respuesta en voz alta y pregunta de dónde salió cada dato: no le dimos ninguno."),
          p("Agrega rol y contexto", "La respuesta ya habla de tu caso.", "Abre otro chat y envía: «Actúa como analista administrativo. Haz un informe de seguimiento de la Institución Alfa para la coordinación». Suena mejor, pero todavía adivina los datos."),
          p("Agrega insumos y formato", "Aparecen datos y orden.", "Abre otro chat, adjunta los antecedentes y agrega: «Usa solo los antecedentes adjuntos. Una página, con avances por isla y una tabla de datos». Ahora los datos son del caso. La mejora no vino de escribir más, sino de escribir lo que faltaba."),
          p("Agrega la verificación", "Ahora te dice qué no sabe.", "En el mismo chat agrega: «Escribe [POR CONFIRMAR] en lo que falte y dime si algo se contradice». Se mejora por pasos: nadie escribe el prompt perfecto a la primera."),
        ],
        practica: ["En un chat nuevo envía solo esto: «Hazme un informe de la Institución Alfa». Guarda la respuesta.", "Pega esa misma línea en P05 para saber qué le falta.", "Descarga los antecedentes. En otro chat, adjúntalos y envía la versión mejorada.", "Compara las dos respuestas."],
        prompts: ["P05"], recursos: ["antecedentes"], comprueba: "¿Qué cambió más la respuesta: el rol, los insumos o el formato?",
        respuesta: "Casi siempre los insumos, porque la respuesta deja de ser genérica y habla de tus datos. El rol cambia el tono y el formato cambia el orden. Compáralo con lo que viste en la tuya.",
      },
      {
        titulo: "Redacción, vacíos y extracción de hechos", minutos: 30, escena: "hechos",
        pasos: [
          p("Unas notas de oficina", "Mezclan datos, opiniones y dudas.", "Pide que lean las notas y digan cuáles usarían en un informe."),
          p("Lo que consta", "Tiene una cantidad o un hecho concreto.", "Estos sí pueden ir al documento."),
          p("Lo que no se puede afirmar", "Es una opinión o alguien duda.", "«Creo que el lunes» no es una fecha. Se escribe [POR CONFIRMAR]."),
          p("Una tabla de hechos", "Primero se ordena, después se redacta.", "Este orden es el que usaremos en todos los documentos del curso."),
        ],
        practica: ["Abre un chat nuevo y adjunta los mismos antecedentes del tema anterior, o pega el texto.", "Usa P01 para redactar, P02 para encontrar vacíos y P03 para extraer hechos.", "Resalta en amarillo lo que la IA no pudo comprobar.", "Hay una contradicción escondida. Encuéntrala."],
        prompts: ["P01", "P02", "P03"], recursos: ["antecedentes"], comprueba: "¿Cuál es la contradicción y qué escribirías en el informe?",
        respuesta: "Los talleres de Isla Sur: las notas dicen 3 de 6 y también que ya se hicieron 4. Solo con las notas no se puede saber cuál vale. Se escribe [POR CONFIRMAR] y se revisa la matriz de actividades.",
      },
      {
        titulo: "Comparación crítica entre asistentes", minutos: 15, escena: "comparar",
        pasos: [
          p("El mismo prompt, dos respuestas", "Las dos se ven bien.", "Pregunta cuál elegirían a primera vista, antes de revisar."),
          p("Compara con cuatro criterios", "Hechos, claridad, datos inventados y formato.", "Sin criterios se elige la que suena más bonita."),
          p("Un dato que nadie dio", "Una sola cifra inventada invalida la respuesta.", "Enséñales a buscar primero las cifras y los nombres."),
          p("Decide y combina", "Elige una base y corrige.", "No se trata de coronar al mejor asistente: depende de la tarea."),
        ],
        practica: ["Envía P03, con los mismos antecedentes, a otro asistente. La respuesta del tema anterior es la A; esta es la B.", "Pega el texto original y las dos respuestas en P06.", "Comprueba tú lo que dice P06 y completa la hoja de comparación.", "Guarda tus 5 mejores prompts del día en la misma hoja."],
        prompts: ["P06"], recursos: ["comparacion"], recorridos: ["comparar"], comprueba: "¿Qué frase demuestra que una respuesta inventó algo?",
        respuesta: "Cualquiera con un nombre, una cifra o una fecha que no está en los antecedentes. Por ejemplo, dar un día exacto para la reunión: la nota solo dice «creo que el lunes». Si no encuentras ninguna, también es un resultado válido.",
      },
    ],
  },
  {
    slug: "dia-2", n: 2, dia: "Martes", fecha: "5 de enero", titulo: "Informes, memorandos, oficios y correos", imagen: "/images/curso-ia/dia-02.webp", zip: "zip2",
    producto: "Un informe, un oficio o memorando y un correo, ya revisados.",
    temas: [
      {
        titulo: "Lectura crítica: confirmado o [POR CONFIRMAR]", minutos: 12, escena: "semaforo",
        pasos: [
          p("Datos del caso", "Antes de escribir, clasifica.", "Presenta a la Institución Alfa: es la misma durante toda la semana."),
          p("Lo que consta", "Está escrito o se puede calcular.", "Se usa tal como está, con su cifra."),
          p("Lo que alguien dijo", "Puede ser cierto, pero no hay respaldo.", "No se borra: se atribuye o se pregunta."),
          p("Lo que no aparece", "Se escribe [POR CONFIRMAR].", "Un hueco visible es mejor que un dato inventado."),
        ],
        practica: ["Lee el caso de la Institución Alfa.", "Clasifica los datos con P08.", "Corrige la tabla: la IA suele tomar opiniones como hechos."],
        prompts: ["P08"], recursos: ["caso", "zip2"], comprueba: "«Las quejas bajaron a la mitad»: ¿dónde va?",
      },
      {
        titulo: "Informe de seguimiento", minutos: 25, escena: "informe",
        pasos: [
          p("Ocho secciones", "Siempre en el mismo orden.", "Muestra la plantilla. Cada sección tiene una pregunta que responder."),
          p("Los resultados salen de la matriz", "No de la memoria.", "Abre la fila A-21 de la base y muéstrala junto al informe."),
          p("Cada cifra se puede repetir", "140 entre 350 es 40 %.", "Si no puedes repetir la cuenta, la cifra no va."),
          p("Conclusiones sin datos nuevos", "Lo que falta se marca.", "El error típico: que la IA agregue en conclusiones algo que no estaba en resultados."),
        ],
        practica: ["Adjunta el caso y la base de actividades en un chat nuevo.", "Usa P07.", "Pasa el resultado a la plantilla de informe.", "Repite a mano dos cuentas del informe."],
        prompts: ["P07"], recursos: ["informe", "base"], comprueba: "Elige una cifra de tu informe: ¿de qué fila sale?",
      },
      {
        titulo: "Oficio y memorando", minutos: 20, escena: "oficioMemo",
        pasos: [
          p("¿Hacia dónde va el mensaje?", "Dentro o fuera de la institución.", "Con esta sola pregunta se elige el documento."),
          p("Memorando: hacia adentro", "Directo, con una tarea y una fecha.", "Ejemplo: el área técnica completa tres registros."),
          p("Oficio: hacia afuera", "Formal, firmado y con una solicitud.", "Ejemplo: pedir la sala a la Institución Beta."),
          p("Cambia la forma, no los hechos", "Los datos son los mismos en los dos.", "Si el caso cambia al convertirlo, la IA agregó algo."),
        ],
        practica: ["Redacta el oficio a la Institución Beta con P09.", "Conviértelo en memorando con P10.", "Pon los dos lado a lado y comprueba que los hechos no cambiaron."],
        prompts: ["P09", "P10"], recursos: ["oficio", "memorando"], comprueba: "¿Qué datos del oficio quedan [POR CONFIRMAR]?",
      },
      {
        titulo: "Correo institucional breve", minutos: 12, escena: "correo",
        pasos: [
          p("Un correo que no dice nada", "Cinco líneas y ningún pedido.", "Pregunta: ¿qué harías si recibes esto?"),
          p("El asunto ya informa", "Y la primera línea dice qué se necesita.", "Muchas personas leen solo el asunto y la primera línea."),
          p("Una fecha y un responsable", "Nada de «lo antes posible».", "Las fechas vagas generan correos de aclaración."),
          p("Qué, quién y cuándo", "Si están los tres, se puede enviar.", "Es la revisión de cinco segundos antes de pulsar Enviar."),
        ],
        practica: ["Escribe el correo a Tomás con P11.", "Cuenta las palabras: máximo 120.", "Pide a otra persona que diga qué debe hacer después de leerlo una vez."],
        prompts: ["P11"], comprueba: "¿Se entiende el pedido leyendo solo el asunto y la primera línea?",
      },
      {
        titulo: "Resumen de documentos extensos con Claude", minutos: 18, escena: "resumen",
        pasos: [
          p("Un documento largo", "Alguien tiene tres minutos para decidir.", "Presenta el documento extenso: son cuatro páginas, pero sirve igual para cuarenta."),
          p("Di para quién es", "Un resumen sin destinatario sale genérico.", "Resumir para la autoridad no es igual que resumir para el equipo técnico."),
          p("Pide las páginas", "Cada punto con su número de página.", "Así puedes ir directo a comprobar."),
          p("Comprueba al azar", "Dos páginas bastan para detectar errores.", "Si una cita falla, se revisan todas."),
        ],
        practica: ["Haz el recorrido guiado de Claude.", "Sube el documento extenso y usa P12.", "Abre el PDF en dos de las páginas citadas y compruébalas."],
        prompts: ["P12"], recursos: ["extenso"], recorridos: ["claude-documento"], comprueba: "¿Qué pregunta no responde el documento?",
      },
      {
        titulo: "Edición y formato en Docs o Word", minutos: 15, escena: "formato",
        pasos: [
          p("Texto pegado", "Todo tiene el mismo tamaño.", "Así llega el texto desde cualquier asistente."),
          p("Usa estilos", "Título, Título 1 y texto normal.", "Con estilos se puede crear un índice y cambiar todo de una vez."),
          p("Tablas legibles", "Encabezado claro y números alineados.", "Pega la tabla desde la hoja de cálculo, no desde el chat."),
          p("Los últimos detalles", "Número de página y nombre del archivo.", "Ejemplo: 2027-01-05_Informe-Alfa_v2."),
        ],
        practica: ["Haz el recorrido guiado de Google Docs.", "Da formato a tu informe con estilos.", "Descárgalo como Word y como PDF."],
        recorridos: ["docs-formato"], comprueba: "¿Puedes ver el esquema de títulos a la izquierda?",
      },
      {
        titulo: "Control de calidad cruzado", minutos: 18, escena: "control",
        pasos: [
          p("Un asistente redacta", "Y suele estar conforme con su propio texto.", "Pedirle que se revise a sí mismo ayuda poco."),
          p("Otro revisa", "Con el caso original en la mano.", "Se le da el rol de revisor crítico y el documento fuente."),
          p("Tú decides", "Algunas observaciones también se equivocan.", "No se aceptan todas las correcciones sin leerlas."),
          p("Se corrige desde la fuente", "El caso original manda.", "Este ciclo toma cinco minutos y evita la mayoría de los errores."),
        ],
        practica: ["Lleva tu informe y el caso a un asistente distinto y usa P13.", "Marca qué observaciones aceptas y cuáles no.", "Completa la lista de control y guarda la versión final."],
        prompts: ["P13"], recursos: ["control"], recorridos: ["comparar"], comprueba: "¿Qué observación de la IA rechazaste y por qué?",
      },
    ],
  },
  {
    slug: "dia-3", n: 3, dia: "Miércoles", fecha: "6 de enero", titulo: "De audio a acta y compromisos", imagen: "/images/curso-ia/dia-03.webp", zip: "zip3",
    producto: "Transcripción cotejada, acta en borrador, matriz de 4 compromisos y correo de seguimiento.",
    temas: [
      {
        titulo: "Consentimiento y reglas para grabar", minutos: 8, escena: "consentimiento",
        pasos: [
          p("Trabajamos con un audio simulado", "Las voces son sintéticas.", "Aclara que ninguna de las cuatro personas existe."),
          p("Una reunión real es distinta", "Hay personas, cargos y datos.", "Subir una grabación real es entregar información a un servicio externo."),
          p("Tres preguntas antes de grabar", "Consentimiento, finalidad y custodia.", "Invita a revisar la política de su propia institución."),
          p("Si falta una respuesta, no se sube", "Se toma nota a mano.", "La regla es simple para que todos la recuerden."),
        ],
        practica: ["Escribe la frase con la que pedirías consentimiento al iniciar una reunión.", "Descarga el audio y la plantilla de acta."],
        recursos: ["audio", "acta", "zip3"], comprueba: "¿Qué dice Marina sobre la grabación al inicio del audio?",
      },
      {
        titulo: "Escuchar la reunión: propuesta o acuerdo", minutos: 12, escena: "escucha",
        pasos: [
          p("Primero se escucha", "Sin escribir todavía.", "Reproduce el audio completo. Son poco más de cuatro minutos."),
          p("Una propuesta no es un acuerdo", "Aunque nadie se oponga.", "Los escáneres se propusieron y luego se dijo que no."),
          p("Un compromiso tiene nombre", "Alguien dice «yo lo entrego».", "Hay cuatro en esta reunión."),
          p("¿Quién lo aceptó?", "Solo cuenta si tenía autoridad.", "Esta distinción evita gastos y reclamos."),
        ],
        practica: ["Escucha el audio completo una vez.", "Escúchalo de nuevo y anota cuatro compromisos.", "Anota también lo que NO se aprobó."],
        recursos: ["audio"], comprueba: "¿Se aprobó ampliar el horario en diciembre?",
      },
      {
        titulo: "Transcripción con Gemini", minutos: 20, escena: "audioTexto",
        pasos: [
          p("El audio de la reunión", "Un archivo MP3 de 2 MB.", "Comprueba que todos lo hayan descargado."),
          p("Se sube a Gemini", "Con el botón de agregar archivos.", "La cuenta gratuita admite hasta 10 minutos de audio en total. Los límites pueden cambiar."),
          p("Pide nombres y minutos", "Así podrás volver a escuchar cada parte.", "Una transcripción sin minutos es difícil de comprobar."),
          p("¿No se puede subir?", "Usa la transcripción de respaldo.", "Nadie se queda atrás: el ejercicio sigue igual."),
        ],
        practica: ["Haz el recorrido guiado de Gemini.", "Sube el audio y usa P14.", "Si tu cuenta no lo permite, descarga la transcripción de respaldo."],
        prompts: ["P14"], recursos: ["audio", "transcripcion"], recorridos: ["gemini-audio"], comprueba: "¿Tu transcripción tiene los cuatro nombres?",
      },
      {
        titulo: "Revisar nombres, fechas y negaciones", minutos: 20, escena: "revision",
        pasos: [
          p("Tres lugares donde se equivoca", "Nombres, fechas y la palabra «no».", "Son también los tres que más daño hacen en un acta."),
          p("Un apellido", "Rivera en lugar de Vera.", "Coteja con la presentación al inicio del audio."),
          p("Una fecha corregida", "«El quince… no, perdón, el trece».", "Vale la última fecha que se dijo."),
          p("Un «no» que desaparece", "Y la compra queda aprobada.", "Busca siempre los «no» y vuelve a escuchar esa parte."),
        ],
        practica: ["Abre la transcripción con errores.", "Escucha el audio y encuentra los cinco.", "Usa P16 en tu propia transcripción y corrígela."],
        prompts: ["P16"], recursos: ["errores", "audio"], comprueba: "¿Cuál de los cinco errores tendría la peor consecuencia?",
      },
      {
        titulo: "Borrador de acta", minutos: 25, escena: "acta",
        pasos: [
          p("Empieza por lo seguro", "Fecha, modalidad y asistentes.", "Todo eso se dice en el primer minuto."),
          p("Los acuerdos", "Solo lo que se aceptó de forma expresa.", "Son dos: no informar porcentajes y publicar el comunicado sin cifras."),
          p("Los compromisos", "Con responsable y fecha.", "Van en una tabla aparte, que verán en el siguiente tema."),
          p("Lo que no se aprobó también consta", "Protege a todos.", "Elena lo pide al final de la reunión: que conste en el acta."),
        ],
        practica: ["Adjunta la transcripción corregida y usa P15.", "Pasa el texto a la plantilla de acta.", "Usa P17 para comprobar que ninguna propuesta aparezca como acuerdo."],
        prompts: ["P15", "P17"], recursos: ["acta"], comprueba: "¿Tu acta dice qué no se aprobó?",
      },
      {
        titulo: "Matriz de compromisos", minutos: 15, escena: "matriz",
        pasos: [
          p("Qué", "Una acción que se pueda comprobar.", "«Apoyar con la matriz» no sirve. «Entregar la matriz completa» sí."),
          p("Quién", "Una sola persona por compromiso.", "Si responden todos, no responde nadie."),
          p("Cuándo", "La última fecha que se dijo.", "Recuerda el quince que se volvió trece."),
          p("Lo que no entra", "Las propuestas se quedan fuera.", "Deben quedar exactamente cuatro filas."),
        ],
        practica: ["Usa P18 con la transcripción corregida.", "Pasa las cuatro filas a la matriz de Excel.", "Agrega el minuto del audio donde se dijo cada una."],
        prompts: ["P18"], recursos: ["matriz"], comprueba: "¿Tienes cuatro filas? Si hay cinco, ¿cuál sobra?",
      },
      {
        titulo: "Correo de seguimiento y auditoría", minutos: 20, escena: "triangulo",
        pasos: [
          p("Tres documentos, un origen", "Todo sale de la transcripción.", "Muestra que el orden importa: primero la fuente."),
          p("El correo copia la matriz", "No la vuelve a redactar.", "Cada vez que se reescribe una fecha se puede cambiar."),
          p("Aparece una diferencia", "¿Quién tiene razón?", "Pide que digan dónde buscar. La respuesta: el minuto 01:33 del audio."),
          p("Los cuatro coinciden", "Ahora sí se envía.", "Aclara que el acta sigue siendo un borrador hasta la firma."),
        ],
        practica: ["Redacta el correo con P19.", "Compara los cuatro documentos con P20.", "Corrige las diferencias y guarda todo en la carpeta del día 3."],
        prompts: ["P19", "P20"], comprueba: "¿Tu correo dice que el acta es un borrador?",
      },
    ],
  },
  {
    slug: "dia-4", n: 4, dia: "Jueves", fecha: "7 de enero", titulo: "Datos, indicadores, gráficos y formularios", imagen: "/images/curso-ia/dia-04.webp", zip: "zip4",
    producto: "Una hoja con indicadores, un gráfico por isla y un formulario de seguimiento.",
    temas: [
      {
        titulo: "Importar la base a Google Sheets", minutos: 15, escena: "importar",
        pasos: [
          p("Un archivo CSV", "Datos separados por comas.", "Muchos sistemas exportan así. Abrirlo con doble clic puede desordenarlo."),
          p("Se importa, no se pega", "Archivo, Importar, Subir.", "Al importar, Sheets reconoce las columnas."),
          p("Una fila, una actividad", "Una columna, un tipo de dato.", "Esta regla permite usar fórmulas y gráficos."),
          p("Comprueba antes de seguir", "30 filas y números que sean números.", "Los números se alinean a la derecha. Si están a la izquierda, son texto."),
        ],
        practica: ["Haz el recorrido guiado de importación.", "Importa la base en CSV a una hoja nueva.", "Cuenta las filas: deben ser 30, más el encabezado."],
        recursos: ["baseCsv", "base", "zip4"], recorridos: ["sheets-importar"], comprueba: "¿Cuál es la primera y la última actividad de tu hoja?",
      },
      {
        titulo: "Revisar la calidad sin borrar registros", minutos: 20, escena: "calidad",
        pasos: [
          p("Parece una tabla correcta", "Mírala diez segundos.", "Pregunta qué ven raro antes de avanzar."),
          p("Un nombre distinto y un vacío", "«norte» no es igual que «Isla Norte».", "Para la hoja son dos islas diferentes y el conteo sale mal."),
          p("Una meta en cero y una copia", "La A-27 es igual a la A-08.", "Puede ser un duplicado o dos talleres reales. Hay que preguntar."),
          p("Se anota, no se borra", "Una columna nueva: Observación.", "Si borras, nadie podrá saber qué había antes."),
        ],
        practica: ["Usa P21 con la base.", "Encuentra los seis registros con problemas.", "Crea las columnas «Isla_limpia» y «Observacion». No borres nada."],
        prompts: ["P21"], recursos: ["base"], comprueba: "¿Cuáles son los seis registros?",
      },
      {
        titulo: "Fórmulas protegidas contra división por cero", minutos: 20, escena: "formulaHoja",
        pasos: [
          p("Una fórmula simple falla", "Con una meta en cero aparece un error.", "Ese error arruina también las sumas y los gráficos."),
          p("Primero pregunta", "Si la meta es cero, escribe «Sin meta».", "SI tiene tres partes: condición, qué hacer si se cumple y qué hacer si no."),
          p("Después divide", "Solo cuando hay meta.", "Muestra las dos primeras filas."),
          p("Aplícala a toda la columna", "Arrastra desde la esquina de la celda.", "La guía trae la versión completa, que también avisa si falta lo ejecutado."),
        ],
        practica: ["Haz el recorrido guiado de fórmulas.", "Pide la fórmula con P23 y compárala con la guía.", "Aplícala a las 30 filas y revisa A-12 y A-19."],
        prompts: ["P23"], recursos: ["indicadores"], recorridos: ["sheets-formula"], comprueba: "¿Qué muestra tu hoja en A-19?",
      },
      {
        titulo: "Indicadores, tabla resumen y gráfico por isla", minutos: 30, escena: "indicadores",
        pasos: [
          p("Promediar porcentajes engaña", "Dos talleres pesan igual que cien expedientes.", "Pide que calculen el promedio: 70 %."),
          p("El avance global suma primero", "91 de 102 es 89 %.", "Se suma todo lo ejecutado y se divide para todas las metas."),
          p("En nuestra base: 66,0 %", "2504 entre 3796.", "El promedio de porcentajes daría 72,6 %. La diferencia cambia una decisión."),
          p("El gráfico señala una isla", "Un solo color destacado.", "Un gráfico con todo resaltado no resalta nada."),
        ],
        practica: ["Calcula el avance global y por isla con la guía.", "Compara tus resultados con los de P22.", "Haz el recorrido del gráfico y crea el tuyo.", "Escribe debajo cuántos registros están incompletos."],
        prompts: ["P22"], recursos: ["indicadores"], recorridos: ["sheets-grafico"], comprueba: "¿Te da 66,0 %? Si no, ¿qué registros dejaste fuera?",
      },
      {
        titulo: "Interpretación ejecutiva", minutos: 15, escena: "interpretar",
        pasos: [
          p("Empieza por el dato", "Una cifra, dicha de forma simple.", "Isla Sur: 335 de 796."),
          p("Compárala", "Sola no dice si es poco o mucho.", "Con el avance global, con otra isla o con el mes anterior."),
          p("No inventes la causa", "La base no dice por qué.", "La IA suele agregar causas que suenan lógicas. Se piden como hipótesis, aparte."),
          p("Termina en una decisión", "¿Qué hacemos con esto?", "Si el dato no ayuda a decidir algo, quizá no va en el informe."),
        ],
        practica: ["Usa P24 con tu tabla resumen.", "Tacha toda causa que no esté en la base.", "Escribe tus tres hallazgos: dato, comparación y decisión."],
        prompts: ["P24"], comprueba: "¿Alguno de tus hallazgos dice «debido a»? ¿Tienes cómo probarlo?",
      },
      {
        titulo: "Formulario de seguimiento en Google Forms", minutos: 20, escena: "formularioG",
        pasos: [
          p("Preguntas que llenan columnas", "Cada una corresponde a un dato de la base.", "Empieza por el ID: sin él no se puede unir la respuesta con la actividad."),
          p("Ocho preguntas", "Desplegables donde se pueda.", "Con desplegables nadie escribirá «norte» de cinco formas."),
          p("Marca las obligatorias", "Así no quedarán vacíos.", "La dificultad y el respaldo son opcionales."),
          p("Las respuestas llegan a una hoja", "Listas para calcular.", "Todos deben enviar una respuesta de prueba."),
        ],
        practica: ["Haz el recorrido guiado de Forms.", "Crea el formulario con las 8 preguntas.", "Vincúlalo a una hoja y envía una respuesta de prueba.", "No pidas cédula, teléfono ni dirección."],
        prompts: ["P25"], recursos: ["formulario"], recorridos: ["forms-crear"], comprueba: "¿Llegó tu respuesta de prueba a la hoja?",
      },
    ],
  },
  {
    slug: "dia-5", n: 5, dia: "Viernes", fecha: "8 de enero", titulo: "Presentación y expediente integrador", imagen: "/images/curso-ia/dia-05.webp", zip: "zip5",
    producto: "Un expediente completo y una presentación ejecutiva de 5 diapositivas.",
    temas: [
      {
        titulo: "Plan del proyecto final", minutos: 10, escena: "plan",
        pasos: [
          p("Dos orígenes", "El audio de la reunión y la base de datos.", "Todo lo que hicieron en la semana sale de estos dos archivos."),
          p("De la reunión salen tres documentos", "Acta, matriz y correo.", "En ese orden."),
          p("De la base salen dos", "Indicadores e informe.", "El informe no puede ir antes que los cálculos."),
          p("Todo llega a la presentación", "Si cambia el origen, se revisa lo demás.", "Pide que revisen qué documento les falta."),
        ],
        practica: ["Marca en la lista del expediente lo que ya tienes.", "Usa P26 si necesitas ordenar lo que falta.", "Reúne todo en una sola carpeta."],
        prompts: ["P26"], recursos: ["expediente", "zip5"], comprueba: "¿Qué documento te falta y de cuál depende?",
      },
      {
        titulo: "Documentos consistentes entre sí", minutos: 20, escena: "consistencia",
        pasos: [
          p("El mismo hecho, tres documentos", "Deberían decir lo mismo.", "Recuerda la compra de escáneres."),
          p("Uno se contradice", "El informe dice que se comprarán.", "Quien reciba el expediente no sabrá cuál creer."),
          p("Se corrige desde la fuente", "No desde el documento más nuevo.", "La fuente es el audio, minuto 02:26."),
          p("Cuatro cosas que revisar", "Nombres, fechas, cifras y acuerdos.", "Con esa lista se encuentra casi todo."),
        ],
        practica: ["Adjunta tus documentos y usa P27.", "Completa la tabla de consistencia de la lista.", "Corrige cada diferencia desde su fuente."],
        prompts: ["P27"], recursos: ["expediente"], comprueba: "¿Cuántas diferencias encontraste?",
      },
      {
        titulo: "Indicadores rastreables", minutos: 20, escena: "rastreo",
        pasos: [
          p("La cifra nace en una operación", "335 entre 796.", "Está en la hoja del día 4."),
          p("El informe la explica", "42,1 % en Isla Sur.", "Con la operación o una nota al pie."),
          p("La diapositiva la muestra", "Grande y sola.", "Con el mismo redondeo que en el informe."),
          p("Se puede volver al origen", "En menos de un minuto.", "Haz la prueba con una persona voluntaria: ¿de dónde sale ese número?"),
        ],
        practica: ["Usa P28 con tu informe y la base.", "Elimina o explica toda cifra que no se pueda rastrear.", "Elige las dos cifras que irán en la presentación."],
        prompts: ["P28"], recursos: ["base"], comprueba: "Muestra el camino de una cifra: hoja, informe y diapositiva.",
      },
      {
        titulo: "Presentación ejecutiva de 5 diapositivas", minutos: 30, escena: "laminas",
        pasos: [
          p("Cinco, no quince", "Una idea por diapositiva.", "El límite obliga a elegir."),
          p("Un orden que lleva a decidir", "Situación, avance, hallazgos, compromisos y decisión.", "La última es la más importante y la que más se olvida."),
          p("El título es la conclusión", "No el nombre del tema.", "«Avance del plan» no dice nada. «Isla Sur necesita apoyo» sí."),
          p("Tu plantilla", "Reemplaza lo que está entre corchetes.", "El gráfico de la plantilla se edita con tus datos."),
        ],
        practica: ["Prepara el contenido con P29.", "Descarga la plantilla o ábrela en Google Slides.", "Reemplaza los ceros del gráfico con tus cifras.", "Lee solo los títulos: deben contar la historia completa."],
        prompts: ["P29"], recursos: ["presentacion"], recorridos: ["slides-armar"], comprueba: "¿Se entiende tu presentación leyendo solo los cinco títulos?",
      },
      {
        titulo: "Exposiciones de 90 segundos", minutos: 25, escena: "reloj",
        pasos: [
          p("Noventa segundos", "Unas 200 palabras.", "Explica el orden de participación y quién lleva el tiempo."),
          p("Quince para la situación", "Qué pasa y a quién afecta.", "Sin saludos largos ni índice."),
          p("Cuarenta y cinco para los resultados", "Dos cifras bien explicadas.", "Si dicen diez cifras, nadie recordará ninguna."),
          p("Treinta para pedir una decisión", "Qué, quién y cuándo.", "Cada persona recibe un comentario positivo y uno por mejorar."),
        ],
        practica: ["Prepara tu guion con P30.", "Ensáyalo una vez con el cronómetro.", "Expón y anota la observación que recibas."],
        prompts: ["P30"], recursos: ["expediente"], comprueba: "¿Qué decisión pediste?",
      },
      {
        titulo: "Evaluación y cierre", minutos: 15, escena: "rubrica",
        pasos: [
          p("Cien puntos", "Cinco criterios.", "Muestra la rúbrica antes de la prueba."),
          p("Los datos pesan más", "30 puntos por la hoja y la presentación.", "Es donde más errores se cometen."),
          p("Desde 70 se aprueba", "Con 80 % de asistencia.", "Es la aprobación sugerida del taller."),
          p("Lo que te llevas", "Sirve desde el lunes.", "Cierra con la tarea que cada persona escribió el primer día: ¿ya la puede hacer más rápido?"),
        ],
        practica: ["Resuelve otra vez la prueba de 10 preguntas y compárala con la del lunes.", "Revisa tu expediente con la rúbrica.", "Guarda tu cuaderno de prompts donde lo encuentres."],
        recursos: ["prueba", "rubrica", "cuadernoWord"], comprueba: "¿Cuántas respuestas mejoraste desde el lunes?",
      },
    ],
  },
];
