import type { RecursoId } from "@/lib/aula/recursos";
import type { EscenaId } from "./escenas";
import type { RecorridoId } from "./recorridos-datos";

/** Un paso de la diapositiva: `t` y `x` se ven en pantalla; `di` es la nota que solo ve el docente. */
export type Paso = { t: string; x: string; di: string };
/**
 * Lo que la guía muestra para hacer una tarea, en orden:
 * baja un archivo, copia un prompt o un texto, abre un recorrido, el audio, la
 * preparación previa o una herramienta (`abre` son los cinco asistentes).
 * `auto` marca la tarea sola al terminar; sin él, la persona confirma.
 */
export type Accion = "auto" | "antes" | "escucha" | "abre" | `abre:${HerramientaId}` | `baja:${RecursoId}` | `copia:P${number}` | `recorre:${RecorridoId}` | `texto:${string}`;
export type HerramientaId = "claude" | "gemini" | "docs" | "drive" | "forms" | "sheets" | "slides";
export type Tarea = { x: string; haz: Accion[] };
export type Tema = {
  titulo: string;
  minutos: number;
  escena: EscenaId;
  pasos: [Paso, Paso, Paso, Paso];
  practica: Tarea[];
  prompts?: string[];
  recursos?: RecursoId[];
  recorridos?: RecorridoId[];
  /** Pregunta de cierre para comprobar lo aprendido. */
  comprueba?: string;
  /** Se muestra al pulsar «Ver respuesta». */
  respuesta?: string;
};
export type Dia = { slug: string; n: number; dia: string; fecha: string; titulo: string; producto: string; imagen: string; zip: RecursoId; temas: Tema[]; /** Qué guardar al terminar el día. */ cierre?: string[]; /** Muestra en el tema 1 lo que se prepara antes de la clase. */ previa?: true };

const h = (x: string, ...haz: Accion[]): Tarea => ({ x, haz });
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
        practica: [
          h("Escribe en el chat tu nombre y dónde trabajas."),
          h("Anota una tarea de tu oficina que te gustaría hacer más rápido. La usarás en el tema 3."),
          h("Comprueba que ya tienes la preparación de abajo: prueba, cuentas y carpeta.", "antes"),
        ],
      },
      {
        titulo: "Qué es la IA generativa y cómo usarla con responsabilidad", minutos: 10, escena: "prediccion",
        pasos: [
          p("Completa la frase", "¿Qué día pondrías tú?", "Pide que respondan en el chat. Nadie tiene el dato: solo están adivinando."),
          p("La IA hace lo mismo", "Elige la palabra que suena más probable.", "Si no le das el archivo, adivina: calcula qué palabra suele venir después. Por eso más adelante siempre le adjuntaremos el documento."),
          p("Probable no es verdadero", "Puede escribir algo falso con mucha seguridad.", "Aquí nace el error más común en oficina: copiar una fecha que nadie comprobó."),
          p("Tres recomendaciones para empezar", "Sirven con cualquier asistente.", "¿Recuerdan el informe que se entregó el lunes? Nadie dio ese día: la IA lo inventó y sonaba bien. Por eso recomendamos tres cosas. Uno: aquí practicamos con una reunión inventada, así nadie expone información de su oficina; en su trabajo, pregunten antes qué documentos se pueden subir. Dos: comparen fechas, cifras y nombres con el documento original. Tres: lean todo antes de firmar, porque sale con su nombre."),
        ],
        practica: [
          h("Descarga los materiales del día y guárdalos en tu carpeta «Taller IA».", "auto", "baja:zip1"),
          h("Piensa en el último documento que enviaste. ¿Qué fecha, cifra o nombre comprobarías dos veces?"),
        ],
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
        practica: [
          h("Haz el recorrido guiado «Tu primer prompt».", "auto", "recorre:primer-prompt"),
          h("Entra a dos asistentes con tu cuenta.", "abre"),
          h("En cada uno abre un chat nuevo y escribe: «Explícame en dos líneas qué es un memorando».", "texto:Explícame en dos líneas qué es un memorando.", "abre"),
        ],
        recorridos: ["primer-prompt"], comprueba: "¿Dónde se adjunta un archivo?",
        respuesta: "En el botón «+» o el clip, junto a la caja donde escribes el mensaje.",
      },
      {
        titulo: "La fórmula R-O-C-I-F-V", minutos: 20, escena: "formula",
        pasos: [
          p("Un buen pedido tiene seis partes", "Rol, objetivo, contexto, insumos, formato y verificación.", "Compáralo con encargar un trabajo a alguien que llegó hoy a la oficina."),
          p("Quién responde y qué quieres", "Rol y objetivo.", "El rol ajusta el tono. El objetivo evita que responda otra cosa."),
          p("En qué situación y con qué datos", "Contexto e insumos.", "«Usa solo las notas adjuntas» es la frase que más errores evita."),
          p("Cómo lo entrega y cómo lo reviso", "Formato y verificación.", "[POR CONFIRMAR] será nuestra marca durante toda la semana."),
        ],
        practica: [
          h("Copia el prompt P04 y complétalo para la tarea que anotaste en la bienvenida. Usa nombres, cifras e institución inventados.", "copia:P04"),
          h("¿No se te ocurre una? Usa esta: un memorando de la Fundación Logiciel AppLab que pide al equipo completar el registro de afectaciones por isla."),
          h("Envíalo a un asistente.", "abre"),
          h("Señala en tu prompt cada una de las seis partes.", "baja:guiaPrompt"),
        ],
        prompts: ["P04"], recursos: ["guiaPrompt"], comprueba: "¿Qué parte evita que use información de fuera?",
        respuesta: "Los insumos: «usa únicamente el archivo adjunto». La verificación ayuda, porque marca con [POR CONFIRMAR] lo que falta.",
      },
      {
        titulo: "De una consigna vaga a un prompt estructurado", minutos: 20, escena: "mejora",
        pasos: [
          p("«Hazme un informe»", "Pides poco, recibes algo genérico.", "Presenta el caso: la Fundación Logiciel AppLab, inventada, reúne datos de El Niño en Galápagos. La reunión es simulada y los datos con fuente son reales. Puede haber personas afectadas en la clase: dilo con respeto. Después, en un chat nuevo, envía: «Hazme un informe de El Niño en Galápagos». Lee la respuesta en voz alta y pregunta de dónde salió cada dato y de qué fecha es."),
          p("Agrega rol y contexto", "La respuesta ya habla de tu caso.", "Abre otro chat y envía: «Actúa como analista administrativo. Haz un informe de las afectaciones de El Niño por isla para la coordinación de la Fundación Logiciel AppLab». Suena mejor, pero todavía no usa nuestros datos."),
          p("Agrega insumos y formato", "Aparecen datos y orden.", "Abre otro chat, adjunta las notas y agrega: «Usa solo las notas adjuntas. Una página, con afectaciones por isla y una tabla de datos con su fuente». Ahora los datos son del caso. La mejora no vino de escribir más, sino de escribir lo que faltaba."),
          p("Agrega la verificación", "Ahora te dice qué no sabe.", "En el mismo chat agrega: «Escribe [POR CONFIRMAR] en lo que falte y dime si algo se contradice». Se mejora por pasos: nadie escribe el prompt perfecto a la primera."),
        ],
        practica: [
          h("En un chat nuevo envía solo esto: «Hazme un informe de El Niño en Galápagos». Guarda la respuesta.", "texto:Hazme un informe de El Niño en Galápagos.", "abre"),
          h("Pega esa misma línea en P05 para saber qué le falta.", "copia:P05", "abre"),
          h("Descarga las notas de la reunión. En otro chat, adjúntalas y envía la versión mejorada.", "baja:antecedentes", "abre"),
          h("Compara las dos respuestas."),
        ],
        prompts: ["P05"], recursos: ["antecedentes"], comprueba: "¿Qué cambió más la respuesta: el rol, los insumos o el formato?",
        respuesta: "Casi siempre los insumos, porque la respuesta deja de ser genérica y habla de tus datos. El rol cambia el tono y el formato cambia el orden. Compáralo con lo que viste en la tuya.",
      },
      {
        titulo: "Redacción, vacíos y extracción de hechos", minutos: 30, escena: "hechos",
        pasos: [
          p("Las notas de la reunión", "Mezclan datos, opiniones y dudas.", "Son de la reunión simulada sobre El Niño. Los datos con número de fuente son reales. Pide que lean las notas y digan cuáles usarían en un informe."),
          p("Lo que consta", "Es un hecho concreto y tiene fuente.", "Estos sí pueden ir al documento, con su fuente y su fecha."),
          p("Lo que no se puede afirmar", "Es una opinión o alguien duda.", "«Creo que el lunes» no es una fecha. Se escribe [POR CONFIRMAR]."),
          p("Una tabla de hechos", "Primero se ordena, después se redacta.", "Este orden es el que usaremos en todos los documentos del curso."),
        ],
        practica: [
          h("Abre un chat nuevo y adjunta las mismas notas del tema anterior, o pega el texto.", "baja:antecedentes", "abre"),
          h("Usa P01 para convertir las notas en un párrafo claro.", "copia:P01", "abre"),
          h("Usa P02 para encontrar qué falta.", "copia:P02", "abre"),
          h("Usa P03 para extraer los hechos. Guarda esta respuesta: la necesitas en el tema 6.", "copia:P03", "abre"),
          h("Resalta en amarillo lo que la IA no pudo comprobar."),
          h("Hay una contradicción escondida. Encuéntrala."),
        ],
        prompts: ["P01", "P02", "P03"], recursos: ["antecedentes"], comprueba: "¿Cuál es la contradicción y qué escribirías en el informe?",
        respuesta: "Los albergues abiertos en Santa Cruz: las notas dicen 3 y también 4. El 3 tiene fuente, el informe de Gestión de Riesgos con corte al 22 de diciembre; el 4 no tiene ninguna. Se escribe 3, con su fuente y su fecha, y se corrige la otra hoja.",
      },
      {
        titulo: "Comparación crítica entre asistentes", minutos: 15, escena: "comparar",
        pasos: [
          p("El mismo prompt, dos respuestas", "Las dos se ven bien.", "Pregunta cuál elegirían a primera vista, antes de revisar."),
          p("Compara con cuatro criterios", "Hechos, claridad, datos inventados y formato.", "Sin criterios se elige la que suena más bonita."),
          p("Un dato que nadie dio", "Una sola cifra inventada invalida la respuesta.", "Enséñales a buscar primero las cifras y los nombres."),
          p("Decide y combina", "Elige una base y corrige.", "No se trata de coronar al mejor asistente: depende de la tarea."),
        ],
        practica: [
          h("Envía P03, con las mismas notas, a otro asistente. La respuesta del tema anterior es la A; esta es la B.", "recorre:comparar", "copia:P03", "abre"),
          h("Pega el texto original y las dos respuestas en P06.", "copia:P06", "abre"),
          h("Comprueba tú lo que dice P06 y completa la hoja de comparación.", "baja:comparacion"),
          h("Guarda tus 5 mejores prompts del día en la misma hoja."),
        ],
        prompts: ["P06", "P03"], recursos: ["comparacion"], recorridos: ["comparar"], comprueba: "¿Qué frase demuestra que una respuesta inventó algo?",
        respuesta: "Cualquiera con un nombre, una cifra o una fecha que no está en las notas. Por ejemplo, dar un día exacto para la reunión: la nota solo dice «creo que el lunes». Si no encuentras ninguna, también es un resultado válido.",
      },
    ],
  },
  {
    slug: "dia-2", n: 2, dia: "Martes", fecha: "5 de enero", titulo: "Informe, memorando y oficio con tu formato", imagen: "/images/curso-ia/dia-02.webp", zip: "zip2",
    cierre: ["El inventario revisado.", "El informe, el memorando y el oficio, en Word.", "Tu mensaje para repetir el trámite y el tiempo que ahorraste.", "Todo dentro de tu carpeta «Taller IA» de Drive."],
    producto: "Un inventario revisado y un informe, un memorando y un oficio hechos con el formato de la institución.",
    temas: [
      {
        titulo: "El trámite completo y el tiempo que te toma", minutos: 12, escena: "tramite",
        pasos: [
          p("Un trámite que ya conoces", "Revisar, informar y enviar.", "Pregunta: ¿quién hizo esta semana un informe y el memorando para enviarlo? El caso es simulado, pero el trámite es real."),
          p("Siempre es el mismo formato", "Solo cambian los datos.", "Esta es la idea del día. Si el formato se repite, no hay que volver a redactarlo."),
          p("Le das tus datos y tu formato", "La IA llena el documento.", "Aclara la diferencia con el lunes: hoy no pedimos que invente una estructura, le entregamos la nuestra."),
          p("Tú revisas y envías", "La decisión y la firma siguen siendo tuyas.", "Ahorrar tiempo en la redacción deja más tiempo para revisar."),
        ],
        practica: [
          h("Lee el caso del archivo central.", "auto", "baja:caso"),
          h("Anota cuántos minutos te tomaría hacer a mano la revisión, el informe y el memorando. Al final lo vas a comparar."),
          h("Separa lo confirmado de lo que falta con P08. Adjunta el caso.", "copia:P08", "abre"),
        ],
        prompts: ["P08"], recursos: ["caso", "zip2"], comprueba: "Tomás dice que son 40 expedientes: ¿lo puedes escribir en el informe?",
        respuesta: "Todavía no. El inventario tiene 40 filas, pero falta revisar si alguna se repite. Lo comprobarás en el tema 3.",
      },
      {
        titulo: "La norma en tres minutos con Claude", minutos: 12, escena: "resumen",
        pasos: [
          p("Una guía de cuatro páginas", "Alguien tiene tres minutos para leerla.", "Con una norma de cincuenta páginas se hace igual."),
          p("Di para quién es", "Un resumen sin destinatario sale genérico.", "Resumir para la autoridad no es igual que resumir para quien arma las cajas."),
          p("Pide las páginas", "Cada punto con su número de página.", "Así puedes ir directo a comprobar."),
          p("Comprueba al azar", "Dos páginas bastan para detectar errores.", "Si una cita falla, se revisan todas."),
        ],
        practica: [
          h("Haz el recorrido guiado de Claude.", "auto", "recorre:claude-documento"),
          h("Sube la guía y usa P12.", "baja:guiaArchivo", "copia:P12", "abre:claude"),
          h("Abre la guía en dos de las páginas citadas y compruébalas."),
        ],
        prompts: ["P12"], recursos: ["guiaArchivo"], recorridos: ["claude-documento"], comprueba: "¿Qué pregunta importante no responde la guía?",
        respuesta: "Hay al menos tres: cuántos días tiene la oficina para resolver las diferencias, quién paga las cajas y qué hacer si se pierde un expediente que nunca se prestó.",
      },
      {
        titulo: "Revisar 40 filas de Excel con la IA", minutos: 23, escena: "inventario",
        pasos: [
          p("El inventario y las cajas", "Deberían decir lo mismo.", "Abre las dos hojas del Excel. Las columnas son las que pide la norma nacional de archivo, artículo 39."),
          p("Tú pones las reglas", "Cerrado, con dos años y completo.", "La IA no adivina el criterio: está escrito en el prompt P11."),
          p("La IA encuentra las diferencias", "Fila por fila, con su motivo.", "Pídele el motivo siempre. Sin motivo no se puede comprobar."),
          p("Comprueba tres filas", "Abre el Excel y mira.", "El total debe dar 39 expedientes: 26 listos, 9 por corregir y 4 que todavía no pasan. Si a alguien le da otra cosa, busquen juntos la fila."),
        ],
        practica: [
          h("En el mismo chat del caso, adjunta el inventario y usa P11. La fecha límite es el 5 de enero de 2025.", "baja:inventario", "copia:P11", "abre"),
          h("Busca tres de las novedades en el Excel y confirma que sean ciertas."),
          h("Completa las columnas amarillas y mira la hoja «Resumen»."),
        ],
        prompts: ["P11"], recursos: ["inventario"], comprueba: "¿Cuántos expedientes son y cuántos están listos?",
        respuesta: "Son 39, porque una fila está repetida. Hay 26 listos, 9 por corregir y 4 que se cerraron hace menos de dos años. Además, uno está en la caja 4 y no aparece en el inventario.",
      },
      {
        titulo: "El informe, con tu propio formato", minutos: 22, escena: "informe",
        pasos: [
          p("Tu formato, vacío", "Los mismos ocho títulos de siempre.", "Muestra el formato. Cada corchete es un dato que cambia; lo demás es texto fijo."),
          p("Los resultados salen del inventario", "No de la memoria.", "Señala la hoja «Resumen» y la tabla del informe."),
          p("Cada cifra se puede comprobar", "26 más 9 más 4 son 39.", "Si la suma no da, algo falta."),
          p("El informe queda lleno", "Con [POR CONFIRMAR] donde falta un dato.", "El número lo pone Quipux: la IA no debe inventarlo."),
        ],
        practica: [
          h("En el mismo chat, adjunta los tres formatos y usa P07.", "baja:formatos", "copia:P07", "abre"),
          h("Comprueba que estén los ocho títulos y que las cifras sumen 39."),
          h("Guarda el informe en Word. Si la IA no te dio el archivo, pega el texto en el formato.", "baja:informe"),
          h("Si pegaste el texto, dale estilos con este recorrido.", "recorre:docs-formato"),
        ],
        prompts: ["P07"], recursos: ["formatos", "informe"], recorridos: ["docs-formato"], comprueba: "¿Qué número lleva tu informe?",
        respuesta: "[POR CONFIRMAR]. El caso no trae el número y Quipux lo asigna al crear el documento. Si la IA escribió uno, lo inventó: bórralo.",
      },
      {
        titulo: "El memorando y el oficio, sin redactarlos", minutos: 20, escena: "oficioMemo",
        pasos: [
          p("¿Hacia dónde va el mensaje?", "Dentro o fuera de la institución.", "Con esta sola pregunta se elige el documento."),
          p("Memorando: hacia adentro", "Envía el informe y pide las correcciones.", "Va de Marina Salas a Elena Ruiz. Es el memorando que todos hacen después de un informe."),
          p("Oficio: hacia afuera", "Pide copia de dos expedientes al Parque Nacional.", "Solo lleva lo que la otra institución necesita. Las novedades internas no van."),
          p("Cambia la forma, no los hechos", "Los datos son los mismos en los tres.", "Si una cifra cambia al pasar al memorando, la IA agregó algo."),
        ],
        practica: [
          h("En el mismo chat, pide el memorando para Elena Ruiz con P09.", "copia:P09", "abre"),
          h("Pide el oficio al Parque Nacional Galápagos con P10.", "copia:P10", "abre"),
          h("Guarda los dos en Word. Si hace falta, usa los formatos sueltos.", "baja:memorando", "baja:oficio"),
          h("Pon el informe y el memorando lado a lado: las cifras deben ser iguales."),
        ],
        prompts: ["P09", "P10"], recursos: ["memorando", "oficio"], comprueba: "¿Qué datos del oficio quedan [POR CONFIRMAR]?",
        respuesta: "El número de oficio, el nombre y el cargo de quien dirige el Parque, el nombre de quien firma, el contacto y el plazo de respuesta.",
      },
      {
        titulo: "Revisar en cinco minutos antes de enviar", minutos: 15, escena: "control",
        pasos: [
          p("Un asistente redacta", "Y suele estar conforme con su propio texto.", "Pedirle que se revise a sí mismo ayuda poco."),
          p("Otro revisa", "Con el caso original en la mano.", "Se le da el rol de revisor crítico y el documento fuente."),
          p("Tú decides", "Algunas observaciones también se equivocan.", "No se aceptan todas las correcciones sin leerlas."),
          p("Se corrige desde la fuente", "El caso original manda.", "Después de esto, el documento está listo para subirlo a Quipux."),
        ],
        practica: [
          h("Lleva tu informe y el caso a un asistente distinto y usa P13.", "recorre:comparar", "copia:P13", "abre"),
          h("Marca qué observaciones aceptas y cuáles no."),
          h("Completa la lista de control.", "baja:control"),
        ],
        prompts: ["P13"], recursos: ["control"], recorridos: ["comparar"], comprueba: "¿Qué observación de la IA rechazaste y por qué?",
        respuesta: "No hay una sola respuesta. Se rechaza, por ejemplo, la observación que pide un dato que el caso no trae o que cambia un hecho. Anota el motivo: muestra que revisaste tú.",
      },
      {
        titulo: "Repite el trámite con otra oficina", minutos: 16, escena: "repetir",
        pasos: [
          p("Llega otra oficina", "Isabela entrega 12 expedientes.", "Es lo que pasa en la vida real: el mismo trámite, otra vez."),
          p("Un solo mensaje", "La IA ya conoce tus reglas y tus formatos.", "Se escribe en el mismo chat. No se repite ninguna explicación."),
          p("Salen los mismos documentos", "Con los datos nuevos.", "Isabela: 12 expedientes, 9 listos, 2 por corregir y 1 que todavía no pasa. No hace falta oficio, porque no falta ninguno."),
          p("Compara tu tiempo", "Antes y ahora.", "Que cada persona diga sus dos números. Pregunta: ¿qué trámite de tu oficina se repite así?"),
        ],
        practica: [
          h("Adjunta el inventario de Isabela en el mismo chat y envía el mensaje que te da la guía. Si no te deja subir más archivos, copia y pega sus hojas. Mide el tiempo.", "baja:isabela", "texto:Haz lo mismo con el inventario de Isabela. Aplica las mismas reglas y la misma fecha límite. Entrégame la tabla de novedades, el informe y el memorando con los mismos formatos. No uses datos de la revisión anterior.", "abre"),
          h("Comprueba las cifras y revisa que no queden datos de San Cristóbal ni de Santa Cruz."),
          h("Compara tus minutos con los que anotaste al empezar."),
          h("Escribe qué trámite de tu trabajo harías así y qué formato necesitas. Antes de usar documentos reales, pregunta cuáles puedes subir."),
        ],
        recursos: ["isabela"], comprueba: "¿Cuántos expedientes de Isabela están listos?",
        respuesta: "9 de 12. Dos se deben corregir: uno por las fojas y otro porque debe ser confidencial. Uno todavía no cumple dos años en la oficina.",
      },
    ],
  },
  {
    slug: "dia-3", n: 3, dia: "Miércoles", fecha: "6 de enero", titulo: "De la reunión al acta y los compromisos", imagen: "/images/curso-ia/dia-03.webp", zip: "zip3",
    cierre: ["La transcripción corregida.", "El acta en borrador, la matriz con 4 compromisos y el correo.", "Todo dentro de tu carpeta «Taller IA» de Drive."],
    producto: "Transcripción cotejada, acta en borrador, matriz de 4 compromisos y correo de seguimiento.",
    temas: [
      {
        titulo: "La reunión y las reglas para grabar", minutos: 10, escena: "consentimiento",
        pasos: [
          p("Trabajamos con un audio simulado", "Las voces son sintéticas.", "Cinco participantes hablan sobre la erosión de la playa de Puerto Villamil, en Isabela. Las personas son inventadas y no hablan por sus instituciones. Lo que ocurre en la costa sí es real y tiene fuente."),
          p("Una reunión real es distinta", "Hay personas, cargos y datos.", "Subir una grabación real es entregar información a un servicio externo."),
          p("Tres preguntas antes de grabar", "Consentimiento, finalidad y custodia.", "Invita a revisar la política de su propia institución."),
          p("Si falta una respuesta, no se sube", "Se toma nota a mano.", "La regla es simple para que todos la recuerden."),
        ],
        practica: [
          h("Lee el contexto: qué pasa en Isabela y qué le corresponde a cada participante.", "auto", "baja:contexto"),
          h("Escribe la frase con la que pedirías consentimiento al iniciar una reunión."),
          h("Descarga el audio y la plantilla de acta.", "auto", "baja:audio", "baja:acta"),
        ],
        recursos: ["contexto", "audio", "acta", "zip3"], comprueba: "¿Quién autoriza una obra en la costa: la Junta Ciudadana o el Parque Nacional?",
        respuesta: "El Parque Nacional emite la autorización ambiental. La Junta Ciudadana opina y propone, pero no autoriza. Saberlo te ayuda a distinguir después una propuesta de un acuerdo.",
      },
      {
        titulo: "Escuchar la reunión: propuesta o acuerdo", minutos: 12, escena: "escucha",
        pasos: [
          p("Primero se escucha", "Sin escribir todavía.", "Reproduce el audio completo. Son casi cinco minutos."),
          p("Una propuesta no es un acuerdo", "Aunque nadie se oponga.", "Rosa propuso colocar piedras en la playa y luego se dijo que no."),
          p("Un compromiso tiene nombre", "Alguien dice «yo lo entrego» y da una fecha.", "Hay cuatro en esta reunión. Esteban ofrece ayuda, pero no da una fecha."),
          p("¿Quién lo aceptó?", "Solo cuenta si le corresponde decidir.", "Vuelve a la tabla de roles del contexto. En una reunión con varias instituciones, esta distinción evita conflictos."),
        ],
        practica: [
          h("Escucha el audio completo una vez.", "escucha"),
          h("Escúchalo de nuevo y anota cuatro compromisos.", "escucha"),
          h("Anota también lo que NO se aprobó."),
        ],
        recursos: ["audio"], comprueba: "¿Se aprobó construir el muro?",
        respuesta: "No. Se acordó comparar tres opciones: el muro, la recuperación de la duna y la reposición de arena (minuto 02:41). Lucía lo repite al cierre (minuto 04:38).",
      },
      {
        titulo: "Transcripción con Gemini", minutos: 20, escena: "audioTexto",
        pasos: [
          p("El audio de la reunión", "Un archivo MP3 de unos 2 MB.", "Comprueba que todos lo hayan descargado."),
          p("Se sube a Gemini", "Con el botón de agregar archivos.", "La cuenta gratuita admite hasta 10 minutos de audio en total. Los límites pueden cambiar."),
          p("Pide nombres y minutos", "Así podrás volver a escuchar cada parte.", "Una transcripción sin minutos es difícil de comprobar."),
          p("¿No se puede subir?", "Usa la transcripción de respaldo.", "Nadie se queda atrás: el ejercicio sigue igual."),
        ],
        practica: [
          h("Haz el recorrido guiado de Gemini.", "auto", "recorre:gemini-audio"),
          h("Sube el audio y usa P14.", "baja:audio", "copia:P14", "abre:gemini"),
          h("¿Tu cuenta no lo permite? Descarga la transcripción de respaldo y sigue con ella.", "baja:transcripcion"),
        ],
        prompts: ["P14"], recursos: ["audio", "transcripcion"], recorridos: ["gemini-audio"], comprueba: "¿Tu transcripción tiene los cinco nombres?",
        respuesta: "Deben aparecer Lucía Andrade, Andrés Molina, Paula Rivas, Esteban Lara y Rosa Cedeño. Si falta uno, vuelve a escuchar el primer minuto.",
      },
      {
        titulo: "Revisar nombres, fechas y negaciones", minutos: 20, escena: "revision",
        pasos: [
          p("Tres lugares donde se equivoca", "Nombres, fechas y la palabra «no».", "Son también los tres que más daño hacen en un acta."),
          p("Un apellido", "Medina en lugar de Molina.", "Coteja con la presentación al inicio del audio."),
          p("Una fecha corregida", "«El diez… no, perdón, el ocho».", "Vale la última fecha que se dijo."),
          p("Un «no» que desaparece", "Y las piedras quedan aprobadas.", "Busca siempre los «no» y vuelve a escuchar esa parte."),
        ],
        practica: [
          h("Abre la transcripción con errores.", "auto", "baja:errores"),
          h("Escucha el audio y encuentra los cinco.", "escucha"),
          h("Usa P16 en tu propia transcripción y corrígela.", "copia:P16", "abre"),
        ],
        prompts: ["P16"], recursos: ["errores", "audio"], comprueba: "¿Cuál de los cinco errores tendría la peor consecuencia?",
        respuesta: "Las piedras en la playa: al perderse el «no», el acta aprobaría una obra sin autorización y en plena anidación. Los otros cuatro: es Molina, no Medina; la inundación fue el 26 de noviembre, no el 16; es el viernes 8, no el 10; y es el miércoles 13, no el 3.",
      },
      {
        titulo: "El acta, con tu plantilla", minutos: 23, escena: "acta",
        pasos: [
          p("Empieza por lo seguro", "Fecha, modalidad y asistentes.", "Todo eso se dice en el primer minuto."),
          p("Los acuerdos", "Solo lo que se aceptó de forma expresa.", "Son dos: no informar longitudes ni costos hasta tener el plano, y comparar tres opciones."),
          p("Los compromisos", "Con responsable y fecha.", "Van en una tabla aparte, que verán en el siguiente tema."),
          p("Lo que no se aprobó también consta", "Protege a todos.", "Esteban lo recuerda al final de la reunión: ni el muro ni las piedras se aprobaron."),
        ],
        practica: [
          h("Adjunta la transcripción corregida y la plantilla de acta. Usa P15.", "baja:acta", "copia:P15", "abre"),
          h("Guarda el acta en Word. Si la IA no te dio el archivo, pega el texto en la plantilla."),
          h("Usa P17 para comprobar que ninguna propuesta aparezca como acuerdo.", "copia:P17", "abre"),
        ],
        prompts: ["P15", "P17"], recursos: ["acta"], comprueba: "¿Tu acta dice qué no se aprobó?",
        respuesta: "Debe decir que no se aprobó construir el muro ni colocar piedras en la playa. La caminata con la comunidad quedó solo como una idea.",
      },
      {
        titulo: "Matriz de compromisos", minutos: 15, escena: "matriz",
        pasos: [
          p("Qué", "Una acción que se pueda comprobar.", "«Ayudar con el documento» no sirve. «Entregar el plano con medidas» sí."),
          p("Quién", "Una sola persona por compromiso.", "Si responden todos, no responde nadie."),
          p("Cuándo", "La última fecha que se dijo.", "Recuerda el diez que se volvió ocho."),
          p("Lo que no entra", "Las propuestas y los ofrecimientos sin fecha.", "Deben quedar exactamente cuatro filas."),
        ],
        practica: [
          h("Usa P18 con la transcripción corregida.", "copia:P18", "abre"),
          h("Pasa las cuatro filas a la matriz de Excel.", "baja:matriz"),
          h("Agrega el minuto del audio donde se dijo cada una.", "escucha"),
        ],
        prompts: ["P18"], recursos: ["matriz", "audio"], comprueba: "¿Tienes cuatro filas? Si hay cinco, ¿cuál sobra?",
        respuesta: "Son cuatro: Andrés, el plano, viernes 8; Paula, los requisitos y el mapa, lunes 11; Rosa, la lista de casas y negocios, miércoles 13; y Lucía, el borrador del perfil, viernes 22 de enero. Si hay una quinta, revisa si es la ayuda de Esteban: no dio una fecha.",
      },
      {
        titulo: "Correo de seguimiento y auditoría", minutos: 20, escena: "triangulo",
        pasos: [
          p("Tres documentos, un origen", "Todo sale de la transcripción.", "Muestra que el orden importa: primero la fuente."),
          p("El correo copia la matriz", "No la vuelve a redactar.", "Cada vez que se reescribe una fecha se puede cambiar."),
          p("Aparece una diferencia", "¿Quién tiene razón?", "Pide que digan dónde buscar. La respuesta: el minuto 01:37 del audio."),
          p("Los cuatro coinciden", "Ahora sí se envía.", "Aclara que el acta sigue siendo un borrador hasta la firma."),
        ],
        practica: [
          h("Redacta el correo con P19.", "copia:P19", "abre"),
          h("Compara los cuatro documentos con P20.", "copia:P20", "abre"),
          h("Corrige las diferencias y guarda todo en la carpeta del día 3.", "abre:drive"),
        ],
        prompts: ["P19", "P20"], comprueba: "¿Tu correo dice que el acta es un borrador?",
        respuesta: "Debe decirlo y pedir que cada persona confirme o corrija. El acta es un borrador hasta que se firme.",
      },
    ],
  },
  {
    slug: "dia-4", n: 4, dia: "Jueves", fecha: "7 de enero", titulo: "Un dashboard que se actualiza solo", imagen: "/images/curso-ia/dia-04.webp", zip: "zip4",
    cierre: ["La base revisada, con sus tres columnas nuevas.", "Las tablas de cruces, la tabla dinámica y el dashboard con filtros.", "El formulario conectado y tus tres hallazgos.", "Todo dentro de tu carpeta «Taller IA» de Drive."],
    producto: "Una base revisada, tablas con formato, un dashboard con filtros y un formulario conectado, en Google Sheets o en Excel.",
    temas: [
      {
        titulo: "Los operativos del Parque y su base", minutos: 12, escena: "importar",
        pasos: [
          p("Control y vigilancia", "Un año de operativos en cuatro islas.", "El caso es simulado: trabajamos como el equipo de control del Parque Nacional Galápagos. No hay embarcaciones ni personas reales."),
          p("Un archivo CSV", "Datos separados por comas.", "Muchos sistemas exportan así. Abrirlo con doble clic puede desordenarlo."),
          p("Una fila, un operativo", "Una columna, un tipo de dato.", "Esta regla permite usar fórmulas, tablas dinámicas y filtros."),
          p("Comprueba antes de seguir", "150 filas y números que sean números.", "La base tiene errores a propósito. No los corrijan todavía."),
        ],
        practica: [
          h("Haz el recorrido guiado de importación.", "auto", "recorre:sheets-importar"),
          h("¿Usas Google Sheets? Importa la base en CSV a una hoja nueva.", "baja:baseCsv", "abre:sheets"),
          h("¿Usas Excel? Descarga el libro y ábrelo.", "baja:base"),
          h("Cuenta las filas: deben ser 150, más el encabezado."),
        ],
        recursos: ["baseCsv", "base", "zip4"], recorridos: ["sheets-importar"], comprueba: "¿Cuál es el primer código y cuál el último?",
        respuesta: "OP-001 y OP-149. Son 150 filas porque un código está repetido: lo encontrarás en el siguiente tema.",
      },
      {
        titulo: "Encontrar los errores sin borrar nada", minutos: 18, escena: "calidad",
        pasos: [
          p("Parece una tabla correcta", "Mírala diez segundos.", "Pregunta qué ven raro antes de avanzar."),
          p("Una isla con dos nombres", "«Sta. Cruz» no es igual que «Santa Cruz».", "Para la hoja son dos islas diferentes y el conteo sale mal."),
          p("Un dato imposible y una copia", "Más infracciones que inspecciones.", "Puede ser un error al escribir. Hay que preguntar al equipo, no adivinar."),
          p("Se marca, no se borra", "Una columna nueva: Revision.", "Si borras, nadie podrá saber qué había antes."),
        ],
        practica: [
          h("Adjunta la base y usa P21.", "baja:base", "copia:P21", "abre"),
          h("Comprueba en la hoja tres de los problemas que encontró la IA.", "abre:sheets"),
          h("Cuenta los registros con problemas: deben ser ocho."),
        ],
        prompts: ["P21"], recursos: ["base"], comprueba: "¿Cuáles son los ocho registros?",
        respuesta: "OP-014, OP-022 y OP-056: la isla está escrita de otra forma. OP-033: la fecha es un texto. OP-061: faltan las inspecciones. OP-076: falta la isla. OP-091: hay más infracciones que inspecciones. OP-129: está repetido.",
      },
      {
        titulo: "Tablas y cruces que se calculan solos", minutos: 25, escena: "tablas",
        pasos: [
          p("Elige tu programa", "Google Sheets o Excel.", "Es el mismo prompt: solo cambia lo que está entre corchetes. Cada persona sigue un camino."),
          p("Pide fórmulas, no resultados", "Un número escrito se queda viejo.", "Muestra la diferencia: si cambias un dato, la fórmula se actualiza y el número escrito no."),
          p("Cruza dos datos", "Isla por tipo de control.", "El color más fuerte señala dónde mirar. La tabla dinámica hace lo mismo y permite mover columnas."),
          p("Solo cuentan los correctos", "145 de 150.", "Los otros cinco no desaparecen: quedan marcados para consultarlos."),
        ],
        practica: [
          h("En el mismo chat, usa P22. Escribe tu programa donde dice [GOOGLE SHEETS o EXCEL].", "copia:P22", "abre"),
          h("¿Google Sheets? Aprende a pegar el código con este recorrido y hazlo en tu hoja.", "recorre:sheets-codigo", "abre:sheets"),
          h("¿Excel? Abre el archivo que te dio la IA. Agrega la tabla dinámica con este recorrido.", "recorre:excel-dinamica"),
          h("Comprueba los totales de «Cruces»: 145 operativos y 69 infracciones."),
        ],
        prompts: ["P22"], recursos: ["guiaDashboard"], recorridos: ["sheets-codigo", "excel-dinamica"], comprueba: "¿Tus totales son 145 y 69? Si no, ¿qué registros contaste de más?",
        respuesta: "Si te da 150 operativos, contaste el repetido y los cuatro por confirmar. Si las infracciones pasan de 80, incluiste OP-091, que tiene más infracciones que inspecciones.",
      },
      {
        titulo: "El dashboard con filtros", minutos: 30, escena: "tablero",
        pasos: [
          p("Todo en una pantalla", "Filtros, indicadores y gráficos.", "Es lo que se le muestra a una autoridad: no la tabla de 150 filas."),
          p("Elige una isla", "Y todo cambia.", "Hazlo en vivo: elige Isabela en el filtro."),
          p("Combina filtros", "Isla y mes a la vez.", "Isabela y octubre: 5 operativos y 8 infracciones. Pide que lo comprueben."),
          p("Detrás hay fórmulas", "Pulsa un indicador y míralas.", "Si aparece un número en lugar de una fórmula, hay que volver a pedirlo a la IA."),
        ],
        practica: [
          h("En el mismo chat, usa P23 con el nombre de tu programa.", "copia:P23", "abre"),
          h("Pega el código nuevo en Google Sheets o abre el archivo nuevo en Excel.", "abre:sheets"),
          h("Elige «Isabela» en el filtro de isla: deben salir 30 operativos y 27 infracciones."),
          h("Pulsa un indicador y comprueba que haya una fórmula, no un número escrito."),
          h("¿No te salió? Usa el código del curso en Google Sheets o el libro terminado en Excel.", "baja:codigoSheets", "baja:tablero"),
        ],
        prompts: ["P23"], recursos: ["guiaDashboard", "codigoSheets", "tablero"], comprueba: "Elige Isabela y octubre. ¿Cuántas infracciones aparecen?",
        respuesta: "Aparecen 5 operativos y 8 infracciones. Si no cambia nada al elegir el filtro, los resultados están escritos a mano: pídele a la IA que los reemplace por fórmulas.",
      },
      {
        titulo: "Qué dicen los datos y qué se decide", minutos: 12, escena: "interpretar",
        pasos: [
          p("Casi las mismas infracciones", "Santa Cruz 28, Isabela 27.", "Pregunta dónde reforzarían el control solo con este dato."),
          p("Pero no los mismos controles", "515 inspecciones frente a 267.", "Quien revisa más, encuentra más. Por eso se compara por cada 100 inspecciones."),
          p("No inventes la causa", "La base no dice por qué.", "La IA suele agregar causas que suenan lógicas. Se piden como hipótesis, aparte."),
          p("Termina en una decisión", "¿Dónde y cuándo reforzamos?", "De las 27 infracciones de Isabela, 15 ocurrieron entre agosto y octubre."),
        ],
        practica: [
          h("Adjunta una captura de tu dashboard y usa P24.", "copia:P24", "abre"),
          h("Tacha toda causa que no esté en la base."),
          h("Escribe tus tres hallazgos: dato, comparación y decisión."),
        ],
        prompts: ["P24"], comprueba: "¿Dónde conviene reforzar el control?",
        respuesta: "En Isabela, de agosto a octubre. Tiene 10,1 infracciones por cada 100 inspecciones y Santa Cruz, 5,4. La base no explica la causa: eso hay que preguntarlo al equipo.",
      },
      {
        titulo: "Un formulario que alimenta el dashboard", minutos: 23, escena: "formularioG",
        pasos: [
          p("Preguntas que llenan columnas", "En el mismo orden de la base.", "Si el orden cambia, los datos caen en la columna equivocada."),
          p("Nueve preguntas", "Desplegables donde se pueda.", "Con desplegables nadie volverá a escribir «Sta. Cruz»."),
          p("La respuesta llega a la hoja", "Y una fórmula la lleva a la base.", "Explica la fórmula de la celda A152: trae las respuestas sin copiar y pegar."),
          p("El dashboard cambia solo", "De 145 a 146 operativos.", "Este es el momento más importante del día. Pregunta: ¿qué registro de tu trabajo podrías llenar así?"),
        ],
        practica: [
          h("Haz el recorrido guiado de Forms.", "auto", "recorre:forms-crear"),
          h("Crea el formulario con las 9 preguntas de la guía. Si quieres adaptarlas, usa P25.", "baja:formulario", "copia:P25", "abre:forms"),
          h("Vincúlalo a tu hoja del dashboard. Pega la fórmula que te da la guía en la celda A152 de la Base.", "texto:=ARRAYFORMULA('Respuestas de formulario 1'!B2:J50)", "abre:sheets"),
          h("Envía el operativo de prueba que está en la guía y mira el dashboard: 146 operativos y 71 infracciones."),
          h("¿Usas Excel? Escribe el mismo operativo en la fila 152 de la Base."),
        ],
        prompts: ["P25"], recursos: ["formulario", "guiaDashboard"], recorridos: ["forms-crear"], comprueba: "¿Tu dashboard pasó de 145 a 146 operativos?",
        respuesta: "Si no cambió, revisa tres cosas: que la pestaña se llame «Respuestas de formulario 1», que las preguntas estén en el orden de la base y que la fórmula esté en A152.",
      },
    ],
  },
  {
    slug: "dia-5", n: 5, dia: "Viernes", fecha: "8 de enero", titulo: "Del dashboard a la decisión", imagen: "/images/curso-ia/dia-05.webp", zip: "zip5",
    cierre: ["El expediente: base, dashboard, informe, memorando y presentación.", "Las dos pruebas: la del lunes y la de hoy.", "Tu cuaderno con los 30 prompts."],
    producto: "Un informe, un memorando y una presentación de 5 diapositivas con los resultados del dashboard.",
    temas: [
      {
        titulo: "Plan del proyecto final", minutos: 10, escena: "plan",
        pasos: [
          p("Un solo origen", "La base de operativos.", "Hoy presentamos los resultados de ayer a la dirección del Parque Nacional."),
          p("De la base sale el dashboard", "Ahí nacen las cifras.", "Ninguna cifra se escribe de memoria."),
          p("Del dashboard sale el informe", "Y del informe, el memorando.", "En ese orden, igual que el martes."),
          p("Todo llega a la presentación", "Si cambia la base, se revisa lo demás.", "Pide que revisen qué documento les falta."),
        ],
        practica: [
          h("Abre tu dashboard: debe decir 146 operativos y 71 infracciones. ¿No lo tienes? Usa el del curso.", "abre:sheets", "baja:tableroFinal"),
          h("Marca en la lista del expediente lo que ya tienes.", "baja:expediente"),
          h("Usa P26 si necesitas ordenar lo que falta.", "copia:P26", "abre"),
        ],
        prompts: ["P26"], recursos: ["tableroFinal", "expediente", "zip5"], comprueba: "¿Qué documento te falta y de cuál depende?",
        respuesta: "El informe depende del dashboard. El memorando y la presentación dependen del informe. Empieza por el que está más cerca de la base.",
      },
      {
        titulo: "El informe y el memorando", minutos: 25, escena: "consistencia",
        pasos: [
          p("El mismo dato, tres documentos", "Deberían decir lo mismo.", "Ya conocen el método del martes: datos y formato, y la IA llena el documento."),
          p("Uno se contradice", "El memorando dice 29 por cada 100.", "Confundió la cantidad de infracciones con la tasa. Es un error muy común."),
          p("Se corrige desde la fuente", "El dashboard, con el filtro Isabela.", "No desde el documento más nuevo."),
          p("Cuatro cosas que revisar", "Nombres, fechas, cifras y decisión.", "Con esa lista se encuentra casi todo."),
        ],
        practica: [
          h("Adjunta tu dashboard y los formatos del Parque. Pide el informe con P07.", "baja:formatosParque", "copia:P07", "abre"),
          h("En el mismo chat, pide el memorando para la dirección del Parque con P09.", "copia:P09", "abre"),
          h("Adjunta los dos documentos y usa P27.", "copia:P27", "abre"),
          h("Completa la tabla de consistencia y corrige cada diferencia.", "baja:expediente"),
        ],
        prompts: ["P07", "P09", "P27"], recursos: ["formatosParque", "tableroFinal", "expediente"], comprueba: "¿Cuántas infracciones por cada 100 inspecciones tiene Isabela en tus dos documentos?",
        respuesta: "10,5 en los dos. Sale de 29 infracciones entre 277 inspecciones. El promedio general es 5,7.",
      },
      {
        titulo: "Cifras que se pueden rastrear", minutos: 15, escena: "rastreo",
        pasos: [
          p("La cifra nace en una operación", "29 entre 277, por 100.", "Está en el dashboard, con el filtro Isabela."),
          p("El informe la explica", "10,5 por cada 100 inspecciones.", "Con la operación o una nota al pie."),
          p("La diapositiva la muestra", "Grande y sola.", "Con el mismo redondeo que en el informe."),
          p("Se puede volver al origen", "En menos de un minuto.", "Haz la prueba con una persona voluntaria: ¿de dónde sale ese número?"),
        ],
        practica: [
          h("Usa P28 con tu informe y tu dashboard.", "copia:P28", "abre"),
          h("Elimina o explica toda cifra que no se pueda rastrear."),
          h("Elige las dos cifras que irán en la presentación."),
        ],
        prompts: ["P28"], recursos: ["tableroFinal"], comprueba: "Muestra el camino de una cifra: hoja, informe y diapositiva.",
        respuesta: "Un ejemplo: 29 entre 277 en la hoja, 10,5 por cada 100 en el informe y el mismo 10,5 en la diapositiva.",
      },
      {
        titulo: "Presentación ejecutiva de 5 diapositivas", minutos: 30, escena: "laminas",
        pasos: [
          p("Cinco, no quince", "Una idea por diapositiva.", "El límite obliga a elegir."),
          p("Un orden que lleva a decidir", "Situación, resultado, hallazgo, propuesta y decisión.", "La última es la más importante y la que más se olvida."),
          p("El título es la conclusión", "No el nombre del tema.", "«Resultados por isla» no dice nada. «Isabela casi duplica el promedio» sí."),
          p("Tu plantilla", "Reemplaza lo que está entre corchetes.", "El gráfico de la plantilla se edita con tus datos."),
        ],
        practica: [
          h("Prepara el contenido con P29.", "copia:P29", "abre"),
          h("Aprende a armarla con el recorrido. Después descarga la plantilla y ábrela en Google Slides o en PowerPoint.", "recorre:slides-armar", "baja:presentacion", "abre:slides"),
          h("Reemplaza los ceros del gráfico con tus cifras."),
          h("Lee solo los títulos: deben contar la historia completa."),
        ],
        prompts: ["P29"], recursos: ["presentacion"], recorridos: ["slides-armar"], comprueba: "¿Se entiende tu presentación leyendo solo los cinco títulos?",
        respuesta: "Deben contar la situación, el resultado, el hallazgo, la propuesta y la decisión. Si un título es solo un tema, como «Resultados por isla», cámbialo por la conclusión.",
      },
      {
        titulo: "Exposiciones de 90 segundos", minutos: 25, escena: "reloj",
        pasos: [
          p("Noventa segundos", "Unas 200 palabras.", "Explica el orden de participación y quién lleva el tiempo."),
          p("Quince para la situación", "Qué pasa y a quién afecta.", "Sin saludos largos ni índice."),
          p("Cuarenta y cinco para los resultados", "Dos cifras bien explicadas.", "Si dicen diez cifras, nadie recordará ninguna."),
          p("Treinta para pedir una decisión", "Qué, quién y cuándo.", "Cada persona recibe un comentario positivo y uno por mejorar."),
        ],
        practica: [
          h("Prepara tu guion con P30.", "copia:P30", "abre"),
          h("Ensáyalo una vez con el cronómetro."),
          h("Expón y anota la observación que recibas."),
        ],
        prompts: ["P30"], recursos: ["expediente"], comprueba: "¿Qué decisión pediste?",
        respuesta: "Debe decir qué, quién y cuándo. Por ejemplo: «Pido que la dirección autorice reforzar el control en Isabela de agosto a octubre».",
      },
      {
        titulo: "Evaluación y cierre", minutos: 15, escena: "rubrica",
        pasos: [
          p("Cien puntos", "Cinco criterios.", "Muestra la rúbrica antes de la prueba."),
          p("Los datos pesan más", "30 puntos por el dashboard y la presentación.", "Es donde más errores se cometen."),
          p("Desde 70 se aprueba", "Con 80 % de asistencia.", "Es la aprobación sugerida del taller."),
          p("Lo que te llevas", "Sirve desde el lunes.", "Cierra con la tarea que cada persona escribió el primer día: ¿ya la puede hacer más rápido?"),
        ],
        practica: [
          h("Resuelve otra vez la prueba de 10 preguntas y compárala con la del lunes.", "baja:prueba"),
          h("Revisa tu expediente con la rúbrica.", "baja:rubrica"),
          h("Guarda tu cuaderno de prompts donde lo encuentres.", "auto", "baja:cuadernoWord"),
        ],
        recursos: ["prueba", "rubrica", "cuadernoWord"], comprueba: "¿Cuántas respuestas mejoraste desde el lunes?",
        respuesta: "El equipo docente revisa las respuestas al final. Cuenta las que cambiaron y anota el tema que te conviene repasar.",
      },
    ],
  },
];
