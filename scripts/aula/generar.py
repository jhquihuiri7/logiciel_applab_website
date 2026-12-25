"""Genera los materiales descargables del aula. Uso: python3 scripts/aula/generar.py (requiere python-docx, openpyxl, python-pptx y LibreOffice)."""
import copy, json, csv, os, subprocess, shutil, sys, re
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import BarChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment
from caso import *
R = "contenido/aula/recursos/"
PROMPTS = json.load(open("contenido/aula/prompts.json"))
MARCAS = json.load(open("contenido/aula/marcas.json"))["marcas"]
MORADO, TINTA = RGBColor(0x7A, 0x04, 0xB3), RGBColor(0x1A, 0x14, 0x26)
AVISO = "Caso ficticio con fines de capacitación. No usa datos de personas ni instituciones reales."

def fondo(celda, hex_):
    s = OxmlElement("w:shd"); s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), hex_); celda._tc.get_or_add_tcPr().append(s)
def campo(p, codigo):
    for t, v in (("begin", None), (None, codigo), ("end", None)):
        r = p.add_run()
        if t: e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), t)
        else: e = OxmlElement("w:instrText"); e.set(qn("xml:space"), "preserve"); e.text = v
        r._r.append(e)
class Doc:
    def __init__(s, titulo, sub="", cab="Taller virtual de IA · LogicielAi", aviso=True):
        d = s.d = Document(); sec = d.sections[0]
        sec.page_width, sec.page_height = Cm(21), Cm(29.7); sec.left_margin = sec.right_margin = Cm(2.3); sec.top_margin = sec.bottom_margin = Cm(2.2)
        d.styles.element.find(qn("w:docDefaults")).find(qn("w:rPrDefault")).find(qn("w:rPr")).append(_lang())
        for n, t, c, a, b in (("Normal", 11, TINTA, 0, 7), ("Title", 22, TINTA, 0, 4), ("Heading 1", 15, MORADO, 16, 6), ("Heading 2", 12.5, TINTA, 11, 4)):
            e = d.styles[n]; e.font.name = "Arial"; e.font.size = Pt(t); e.font.color.rgb = c; e.font.bold = n != "Normal"
            f = e.element.get_or_add_rPr().find(qn("w:rFonts"))
            for k in list(f.attrib):
                if "Theme" in k: del f.attrib[k]
            for k in ("ascii", "hAnsi", "eastAsia", "cs"): f.set(qn("w:" + k), "Arial")
            e.paragraph_format.space_before, e.paragraph_format.space_after = Pt(a), Pt(b)
            if n == "Normal": e.paragraph_format.line_spacing = 1.12
        b = d.styles["Title"].element.find(qn("w:pPr")).find(qn("w:pBdr"))
        if b is not None: b.getparent().remove(b)
        for n in ("List Bullet", "List Number"): d.styles[n].paragraph_format.space_after = Pt(4)
        h = sec.header.paragraphs[0]; r = h.add_run(cab); r.font.size = Pt(9); r.font.color.rgb = RGBColor(0x59, 0x56, 0x5F)
        f = sec.footer.paragraphs[0]; f.alignment = WD_ALIGN_PARAGRAPH.CENTER; campo(f, "PAGE")
        for r in f.runs: r.font.size = Pt(9)
        d.add_paragraph(titulo, "Title")
        if sub: s.p(sub, gris=True)
        if aviso: s.p(aviso if isinstance(aviso, str) else AVISO, gris=True, tam=9.5)
        d.core_properties.title = titulo; d.core_properties.author = "LogicielAi"; d.core_properties.language = "es-EC"
    def p(s, t, gris=False, tam=None, neg=False, estilo=None, centro=False):
        p = s.d.add_paragraph(style=estilo)
        for i, x in enumerate(re.split(r"\*\*", t)):
            if not x: continue
            r = p.add_run(x); r.bold = True if (i % 2 or neg) else None
            if gris: r.font.color.rgb = RGBColor(0x59, 0x56, 0x5F)
            if tam: r.font.size = Pt(tam)
        if centro: p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        return p
    def h(s, t, n=1): return s.d.add_heading(t, n)
    def li(s, xs, num=False):
        if num: 
            for i, x in enumerate(xs, 1):
                p = s.p(f"{i}.\t{x}"); p.paragraph_format.left_indent = Cm(.9); p.paragraph_format.first_line_indent = Cm(-.9); p.paragraph_format.space_after = Pt(4); p.paragraph_format.tab_stops.add_tab_stop(Cm(.9))
        else:
            for x in xs: s.p(x, estilo="List Bullet")
    def tabla(s, cab, filas, anchos, tam=10, alto=None):
        t = s.d.add_table(1, len(cab)); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False
        b = t._tbl.tblPr.find(qn("w:tblBorders"))
        tr = t.rows[0]._tr.get_or_add_trPr(); e = OxmlElement("w:tblHeader"); e.set(qn("w:val"), "true"); tr.append(e)
        for f in filas: t.add_row()
        for i, f in enumerate([cab] + filas):
            q = OxmlElement("w:cantSplit"); t.rows[i]._tr.get_or_add_trPr().append(q)
            if alto and i: t.rows[i].height = Cm(alto)
            for j, v in enumerate(f):
                c = t.cell(i, j); c.width = Cm(anchos[j]); p = c.paragraphs[0]; p.paragraph_format.space_after = Pt(2); p.paragraph_format.space_before = Pt(2)
                r = p.add_run(str(v)); r.font.size = Pt(tam)
                if i == 0: r.bold = True; r.font.color.rgb = RGBColor(255, 255, 255); fondo(c, "3A1160")
        for j, a in enumerate(anchos): t.columns[j].width = Cm(a)
        s.d.add_paragraph().paragraph_format.space_after = Pt(4); return t
    def caja(s, t, hex_="F5F0FC", tam=10.5):
        c = s.d.add_table(1, 1).cell(0, 0); fondo(c, hex_); c.width = Cm(16.4)
        for i, l in enumerate(t.split("\n")):
            p = c.paragraphs[0] if i == 0 else c.add_paragraph(); p.paragraph_format.space_after = Pt(3); p.paragraph_format.space_before = Pt(4 if i == 0 else 0)
            for k, x in enumerate(l.split("**")):
                r = p.add_run(x); r.font.size = Pt(tam); r.bold = bool(k % 2)
        s.d.add_paragraph().paragraph_format.space_after = Pt(2)
    def salto(s): s.d.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    def guardar(s, n, pdf=False):
        s.d.save(R + n + ".docx")
        if pdf: a_pdf.append(n); 
        if pdf == "solo": borrar.append(R + n + ".docx")
def _lang():
    e = OxmlElement("w:lang"); e.set(qn("w:val"), "es-EC"); return e
a_pdf, borrar = [], []
PC = "[POR CONFIRMAR]"

# ------------------------------------------------------------------ Día 1
NINO = "Reunión inventada para practicar: ninguna de estas instituciones participó y las personas no existen. Los datos con número de fuente son públicos y reales, con la fecha que se indica. No compartas este texto como información oficial."
d = Doc("Notas de la reunión: El Niño en Galápagos", "Día 1 · Notas sueltas tomadas por una persona de la Fundación Logiciel AppLab", aviso=NINO)
d.p("**Reunión simulada:** miércoles 23 de diciembre de 2026, Puerto Baquerizo Moreno.")
d.p("**Convoca:** Fundación Logiciel AppLab. **Lista de invitados:** Secretaría Nacional de Gestión de Riesgos, Consejo de Gobierno, Parque Nacional Galápagos, ECU 911, Fundación Charles Darwin y los municipios de San Cristóbal, Santa Cruz e Isabela.")
d.h("Notas")
d.li(["La Fundación convocó para reunir en un solo registro las afectaciones de El Niño por isla.",
      "En toda la provincia van 24 eventos desde el 29 de agosto. 22 son inundaciones (fuente 1).",
      "Personas impactadas en la provincia: 8442. Viviendas afectadas: 3310 (fuente 1).",
      "Santa Cruz está en emergencia desde el 30 de octubre (fuente 1). El 31 cayeron 189 litros por metro cuadrado en unas 12 horas (fuente 2).",
      "En Santa Cruz hay 3 albergues abiertos (fuente 1).",
      "En San Cristóbal se desbordaron las cañadas Barrio Frío y Divino Niño el 31 de octubre. Hubo calles inundadas (fuente 3).",
      "En Isabela, la marea alta anegó la vía Antonio Gil el 26 de noviembre (fuente 4).",
      "Tomás comentó que en San Cristóbal la gente ya está «mucho más tranquila».",
      "El informe de Riesgos no separa las personas por isla. Hay que pedir ese dato a los tres municipios. No quedó quién lo pide.",
      "Hacen falta equipos para levantar datos en campo. Se habló de dos tabletas.",
      "En otra hoja anoté que en Santa Cruz son 4 los albergues abiertos.",
      "La próxima reunión es la semana que viene, creo que el lunes."])
d.h("Qué vas a hacer")
d.li(["Con el prompt P01, convierte las notas en un párrafo claro.", "Con P02, encuentra qué falta por preguntar.", "Con P03, separa los hechos confirmados de los comentarios.",
      "Marca en amarillo cada dato que la IA no pudo comprobar.", "Repite P03 en otro asistente y compara las dos respuestas con P06."], num=True)
d.h("Fuentes de los datos reales")
d.li(["Secretaría Nacional de Gestión de Riesgos, informe de situación n.º 160, con corte al 22 de diciembre de 2026: gestionderiesgos.gob.ec",
      "Diario El Mercurio, 6 de noviembre de 2026, con datos de la Espol: elmercurio.com.ec",
      "Ecuador Chequea, noviembre de 2026, con datos de Gestión de Riesgos: ecuadorchequea.com",
      "Diario El Universo, 26 de noviembre de 2026, con datos del ECU 911: eluniverso.com"], num=True)
d.p("Las cifras de la emergencia cambian. Para información vigente, consulta los canales oficiales.", gris=True, tam=9.5)
d.guardar("D1-antecedentes")

d = Doc("La fórmula R-O-C-I-F-V", "Guía de una página para escribir buenos prompts", aviso=False)
d.tabla(["Letra", "Pregunta que responde", "Ejemplo"], [
 ["R · Rol", "¿Desde qué función debe responder?", "Actúa como analista administrativo."],
 ["O · Objetivo", "¿Qué necesito obtener?", "Redacta un informe de afectaciones."],
 ["C · Contexto", "¿Para quién es y en qué situación?", "Es para la coordinación de la Fundación Logiciel AppLab, reunión simulada."],
 ["I · Insumos", "¿Qué información puede usar?", "Usa solo el archivo adjunto."],
 ["F · Formato", "¿Cómo debe entregarlo?", "Una página, con antecedentes, resultados y conclusiones."],
 ["V · Verificación", "¿Cómo reviso que esté bien?", "Escribe [POR CONFIRMAR] en lo que falte y lista los datos por revisar."]], [3.2, 5.6, 7.6])
d.h("Antes y después")
d.caja("**Antes:** Hazme un informe de El Niño en Galápagos.\n**Después:** Actúa como analista administrativo. Redacta un informe de afectaciones por isla para la coordinación de la Fundación Logiciel AppLab. Usa solo las notas adjuntas. Una página, con una tabla de datos y su fuente. Escribe [POR CONFIRMAR] en todo dato ausente y termina con una lista de lo que debo revisar.")
d.h("Tres recomendaciones para empezar")
d.li(["**Practica con el caso del taller.** En tu trabajo, pregunta antes qué documentos puedes subir a un asistente.", "**Compara con el original,** sobre todo fechas, cifras y nombres. La IA puede escribir algo falso que suena bien.", "**Lee todo antes de firmar.** El documento sale con tu nombre."])
d.guardar("D1-guia-rocifv", "solo")

d = Doc("Hoja de comparación de respuestas", "Día 1 · Entregable", aviso=False)
d.p("Usa el mismo prompt y las mismas notas en dos asistentes distintos.")
d.tabla(["", "Respuesta A", "Respuesta B"], [["Asistente usado", "", ""], ["¿Respeta los hechos del texto?", "", ""], ["¿Es clara?", "", ""], ["¿Inventó algún dato? Copia la frase", "", ""], ["¿Usó [POR CONFIRMAR]?", "", ""], ["¿Respetó el formato pedido?", "", ""]], [5.4, 5.5, 5.5], alto=1.5)
d.h("Mi decisión"); d.p("Uso como base la respuesta ____ porque: ______________________________________________"); d.p("Corrijo lo siguiente: ____________________________________________________________")
d.h("Mis 5 prompts reutilizables"); d.tabla(["N.º", "Para qué sirve", "Prompt"], [[i, "", ""] for i in range(1, 6)], [1.4, 4.6, 10.4], alto=1.7)
d.guardar("D1-hoja-comparacion")

# ------------------------------------------------------------------ Día 2
r, t, est = resumen()
d = Doc("Caso: Institución Alfa", "Día 2 · Antecedentes para el informe, el oficio, el memorando y el correo")
d.h("La institución")
d.p("La Institución Alfa atiende trámites ciudadanos en tres islas: Norte, Centro y Sur. En 2026 ejecuta un Plan de Modernización de archivo y atención ciudadana. La coordinación está a cargo de Marina Salas.")
d.h("Lo que consta por escrito")
d.li(["La matriz registra 30 actividades: 11 en Isla Norte, 10 en Isla Centro y 9 en Isla Sur, contando un posible registro duplicado.",
      "En Isla Centro se digitalizaron 430 de 450 expedientes. En Isla Norte, 360 de 400. En Isla Sur, 140 de 350.",
      "El gasto registrado suma 17 380 dólares. Todavía no se ha cotejado con las facturas.",
      "Tres registros están incompletos: A-12 no tiene cantidad ejecutada, A-19 tiene la meta en cero y A-23 no tiene responsable.",
      "La señalética se terminó en Isla Norte e Isla Centro. En Isla Sur van 6 de 10 letreros."])
d.h("Lo que se dijo, sin respaldo")
d.li(["Un técnico cree que el retraso en Isla Sur se debe a que solo hay un escáner.", "Se comenta que las quejas bajaron «como a la mitad».", "La Institución Beta tendría libre su sala de capacitación en diciembre."])
d.h("Lo que hay que pedir")
d.p("Se necesita que la Institución Beta preste su sala de capacitación por un día. No se sabe todavía cuántas personas asistirán ni la fecha exacta. El oficio lo firma la coordinación y debe pedir respuesta. A nivel interno, el área técnica debe completar los tres registros incompletos.")
d.h("Tu entrega")
d.li(["Un informe de seguimiento de una o dos páginas (prompt P07).", "Un oficio a la Institución Beta (P09) o un memorando al área técnica (P10).", "Un correo de máximo 120 palabras (P11).", "La revisión cruzada de los tres documentos (P13)."], num=True)
d.caja("**Recuerda:** no inventes números de documento, normas, firmas ni fechas. Lo que falte se escribe [POR CONFIRMAR].")
d.guardar("D2-caso-institucion-alfa")

d = Doc("Plan de Modernización de archivo y atención ciudadana 2026", "Institución Alfa · Documento base para el ejercicio de resumen (Día 2)")
SEC = [
("1. Presentación", ["Este documento reúne los fundamentos, el alcance y la organización del Plan de Modernización de la Institución Alfa para 2026. Está dirigido a la coordinación, a las áreas responsables y a quienes deben autorizar los recursos.",
 "La institución recibe trámites en tres islas. Durante años cada oficina organizó su archivo con criterios propios. Como resultado, un mismo expediente puede tener nombres distintos según la isla y encontrarlo toma más tiempo del necesario.",
 "El plan no busca cambiar los requisitos de los trámites. Busca que la información esté completa, que se encuentre rápido y que la ciudadanía reciba la misma orientación en cualquier oficina."]),
("2. Diagnóstico", ["El diagnóstico se hizo entre enero y febrero de 2026 mediante visitas a las tres oficinas y conversaciones con el personal de ventanilla. No se realizó una encuesta a usuarios en esa etapa, por lo que la percepción ciudadana no forma parte de la línea base.",
 "Se encontraron cuatro problemas. Primero, la mayor parte de los expedientes activos existe solo en papel. Segundo, los inventarios no coinciden con lo que hay en los estantes. Tercero, los formularios impresos piden datos que la institución ya tiene. Cuarto, la señalética de las oficinas no indica con claridad dónde se inicia cada trámite.",
 "La situación no es igual en las tres islas. Isla Centro cuenta con más personal y con dos equipos de digitalización. Isla Norte tiene un equipo y un archivo mejor ordenado. Isla Sur dispone de un equipo compartido con otras tareas."]),
("3. Objetivos", ["El objetivo general es mejorar la organización del archivo y la atención en ventanilla en las tres islas durante 2026.",
 "Los objetivos específicos son digitalizar los expedientes activos, actualizar los inventarios, capacitar al personal de atención, simplificar los formularios e instalar una señalética común.",
 "No es objetivo de este plan digitalizar el archivo histórico. Ese trabajo requiere un proyecto propio, con criterios de conservación y un presupuesto que hoy no existe."]),
("4. Actividades y metas", ["El plan tiene 30 actividades registradas en una matriz única. Cada registro contiene la isla, la actividad, la persona responsable, la meta, lo ejecutado, el gasto y el estado. La matriz es la única fuente válida para reportar avances.",
 "Las metas se expresan en unidades distintas: expedientes, personas, letreros, talleres o equipos. Por eso el avance global se calcula dividiendo la suma de lo ejecutado para la suma de las metas, y se acompaña siempre del avance por isla. Las actividades con metas muy grandes, como la digitalización, pesan más en ese resultado."]),
("5. Organización y responsabilidades", ["La coordinación aprueba los informes, convoca las reuniones y firma las comunicaciones externas. El área técnica mantiene la matriz y supervisa la digitalización. El área administrativa registra el gasto y lo coteja con las facturas. El área de comunicación prepara los materiales para la ciudadanía.",
 "Cada registro de la matriz debe tener una persona responsable. Cuando un registro no la tenga, la coordinación la designará en la siguiente reunión de seguimiento. El documento no fija un plazo máximo para esa designación."]),
("6. Presupuesto", ["El gasto se registra por actividad en la matriz. Antes de incluirlo en un informe, el área administrativa lo coteja con las facturas y lo entrega como consolidado.",
 "Las compras no previstas necesitan al menos una cotización y la confirmación de que hay presupuesto. Una propuesta comentada en una reunión no autoriza ningún gasto."]),
("7. Riesgos", ["El primer riesgo es que la información llegue incompleta y se reporten porcentajes equivocados. Para evitarlo, ningún porcentaje se publica mientras existan registros incompletos sin explicar.",
 "El segundo riesgo es la dependencia de un solo equipo de digitalización en Isla Sur. Si el equipo falla, la actividad se detiene. El plan no define un equipo de reemplazo.",
 "El tercer riesgo es la confusión entre propuestas y acuerdos. Las actas deben separar con claridad lo que se conversó de lo que se aprobó."]),
("8. Protección de la información", ["Los expedientes contienen datos personales. No deben copiarse en cuentas personales ni cargarse en servicios externos sin autorización. Para capacitaciones y pruebas se usan solo datos ficticios.",
 "Las reuniones se graban únicamente con el consentimiento de quienes participan. La grabación sirve para elaborar el acta y se conserva según la política interna."]),
("9. Seguimiento", ["La coordinación convoca una reunión de seguimiento cada mes. De cada reunión salen un acta, una matriz de compromisos y un correo de confirmación. Los tres documentos deben contener los mismos responsables y las mismas fechas.",
 "Al cierre del año se presentará un informe final con los resultados, las dificultades y las actividades que continúan."]),
("10. Decisiones que se solicitan", ["Se pide a la autoridad: aprobar la matriz como única fuente de información; autorizar que las compras no previstas se traten solo con cotización; y definir la fecha del informe final, que este documento deja abierta."])]
for i, (h, ps) in enumerate(SEC):
    d.h(h)
    for p in ps: d.p(p)
    if h.startswith("4."): d.tabla(["Isla", "Actividades", "Suma de metas", "Mayor meta"], [[N, 11, r[N]["meta"], "Depurar 500 documentos"], [C, 10, r[C]["meta"], "Depurar 480 documentos"], [S, 9, r[S]["meta"], "Digitalizar 350 expedientes"]], [3.6, 3, 3.6, 6])
    if i in (2, 4, 7): d.salto()
d.guardar("D2-documento-extenso", "solo")

d = Doc("Informe de seguimiento", "Plantilla · Borra las indicaciones en cursiva cuando termines", cab="Institución Alfa · BORRADOR")
d.tabla(["Campo", "Contenido"], [["Número", PC], ["Fecha", ""], ["Para", ""], ["De", ""], ["Asunto", ""]], [4, 12.4])
for h, x in (("1. Antecedentes", "Qué plan es, desde cuándo y por qué se informa."), ("2. Objetivo", "Qué se quiere mostrar con este informe."), ("3. Metodología", "De dónde salen los datos y cómo se calcularon."), ("4. Actividades", "Qué se hizo, por isla."), ("5. Resultados", "Cada cifra con su operación: ejecutado, meta y porcentaje."), ("6. Conclusiones", "Qué significan los resultados, sin datos nuevos."), ("7. Recomendaciones", "Qué se propone, quién lo haría y para cuándo."), ("8. Anexos", "Matriz, actas u otros respaldos.")):
    d.h(h); q = d.p(x, gris=True); q.runs[0].italic = True; d.p("")
d.h("Datos por confirmar"); d.tabla(["Dato", "A quién preguntar", "Resuelto"], [["", "", ""]] * 3, [7, 6, 3.4], alto=.9)
d.guardar("D2-plantilla-informe")

d = Doc("Oficio", "", cab="Institución Alfa · BORRADOR")
d.p(f"**Oficio N.º** {PC}"); d.p("[Ciudad], [día] de [mes] de [año]"); d.p("Señor(a)\n[Nombre]\n[Cargo]\n[Institución]\nPresente"); d.p("**Asunto:** [En una línea, qué se solicita]"); d.p("De mi consideración:")
d.p("[Antecedente: un párrafo con el motivo.]"); d.p("[Solicitud: qué se pide, para cuándo y qué respuesta se espera.]"); d.p("[Contacto para coordinar.]"); d.p("Atentamente,"); d.p(""); d.p("_______________________________\n[Nombre]\n[Cargo]")
d.guardar("D2-plantilla-oficio")
d = Doc("Memorando", "", cab="Institución Alfa · BORRADOR · Uso interno")
d.tabla(["Campo", "Contenido"], [["Número", PC], ["Para", ""], ["De", ""], ["Fecha", ""], ["Asunto", ""]], [4, 12.4])
for x in ("[Qué se necesita, en la primera línea.]", "[Quién lo hace y para cuándo.]", "[Qué respaldo debe entregar.]"): d.p(x)
d.p(""); d.p("_______________________________\n[Nombre y cargo]"); d.guardar("D2-plantilla-memorando")

d = Doc("Lista de control antes de enviar", "Día 2 · Sirve para cualquier documento hecho con apoyo de IA", aviso=False)
d.tabla(["Reviso que…", "Sí", "No", "Qué corrijo"], [[x, "", "", ""] for x in ("Cada cifra aparece en el caso o se puede calcular desde la matriz", "Los nombres y cargos están escritos igual que en el original", "Las fechas existen y el día de la semana coincide", "No hay normas ni números de documento inventados", "Todo lo que falta dice [POR CONFIRMAR]", "Las opiniones no aparecen como hechos", "Queda claro qué se pide, a quién y para cuándo", "El informe, el oficio y el correo dicen lo mismo", "No hay datos personales innecesarios", "Lo leí completo antes de enviarlo")], [9.2, 1.3, 1.3, 4.6], alto=1)
d.guardar("D2-lista-control")

# ------------------------------------------------------------------ Día 3
mm = lambda s: f"{int(s)//60:02d}:{int(s)%60:02d}"
d = Doc("Transcripción de respaldo", "Día 3 · Reunión simulada del 9 de noviembre de 2026")
d.p("Úsala si tu cuenta no permite subir el audio, o para cotejar la transcripción que obtengas.")
for (p, x), s in zip(REUNION, MARCAS): d.p(f"**[{mm(s)}] {p}:** {x}")
d.guardar("D3-transcripcion-respaldo")
ERR = [("Tomás Vera, técnico de campo", "Tomás Rivera, técnico de campo", "Apellido cambiado: es Vera, no Rivera."), ("falta la cantidad ejecutada, en otro la meta está en cero", "falta la cantidad ejecutada, en otro la meta está en cien", "La meta está en cero, no en cien."), ("La entrego el viernes trece de noviembre", "La entrego el viernes quince de noviembre", "La fecha válida es el viernes 13; el 15 es domingo."), ("La compra de los escáneres no queda aprobada", "La compra de los escáneres queda aprobada", "Se perdió el «no»: la compra NO se aprobó."), ("el miércoles dieciocho de noviembre", "el miércoles ocho de noviembre", "Es el miércoles 18.")]
d = Doc("Transcripción automática con errores", "Día 3 · Encuentra los 5 errores escuchando el audio")
d.p("Este texto imita lo que puede entregar una transcripción automática. Contiene **cinco errores** en nombres, fechas, cifras y negaciones.")
usados = 0
for (p, x), s in zip(REUNION, MARCAS):
    for a, b, _ in ERR:
        if a in x and b not in x: x = x.replace(a, b); usados += 1
    d.p(f"**[{mm(s)}] {p}:** {x}")
assert usados == 5, usados
d.h("Errores que encontré"); d.tabla(["Minuto", "Dice", "Debe decir"], [["", "", ""]] * 5, [2.4, 7, 7], alto=.9); d.guardar("D3-transcripcion-con-errores")

d = Doc("Acta de reunión", "Plantilla", cab="Institución Alfa · BORRADOR")
d.tabla(["Campo", "Contenido"], [["Acta N.º", PC], ["Fecha", ""], ["Hora de inicio y cierre", ""], ["Modalidad", ""], ["Preside", ""]], [5, 11.4])
d.h("Asistentes"); d.tabla(["Nombre", "Área"], [["", ""]] * 4, [8.2, 8.2], alto=.8)
for h in ("Orden del día", "Desarrollo resumido", "Acuerdos aprobados", "Temas tratados que NO se aprobaron"): d.h(h); d.p("")
d.h("Compromisos"); d.tabla(["N.º", "Compromiso", "Responsable", "Fecha límite"], [[i, "", "", ""] for i in range(1, 5)], [1.3, 7.7, 3.7, 3.7], alto=1)
d.h("Observaciones y cierre"); d.p(""); d.h("Firmas"); d.tabla(["Nombre", "Firma"], [["", ""]] * 4, [8.2, 8.2], alto=1.1); d.guardar("D3-plantilla-acta")

F, BL = Font(name="Arial", size=10), Side(style="thin", color="D9D3E3")
def hoja(ws, cab, anchos, fila=1):
    for j, c in enumerate(cab, 1):
        x = ws.cell(fila, j, c); x.font = Font(name="Arial", size=10, bold=True, color="FFFFFF"); x.fill = PatternFill("solid", fgColor="3A1160"); x.alignment = Alignment(wrap_text=True, vertical="center")
        ws.column_dimensions[x.column_letter].width = anchos[j-1]
    ws.row_dimensions[fila].height = 30; ws.freeze_panes = f"A{fila+1}"
def cuerpo(ws, f1, f2, c2):
    for f in ws.iter_rows(f1, f2, 1, c2):
        for c in f: c.font = copy.copy(F); c.border = Border(BL, BL, BL, BL); c.alignment = Alignment(vertical="center", wrap_text=True)
def lista(ws, rango, xs):
    v = DataValidation(type="list", formula1='"' + ",".join(xs) + '"', allow_blank=True); ws.add_data_validation(v); v.add(rango)
wb = Workbook(); ws = wb.active; ws.title = "Compromisos"
hoja(ws, ["N.º", "Compromiso", "Responsable", "Fecha límite", "Evidencia de cumplimiento", "Minuto del audio", "Estado"], [6, 46, 20, 18, 36, 12, 16])
ws.append(["Ej.", "Convocar a la reunión (ejemplo, bórralo)", "Marina Salas", "2026-11-06", "Correo enviado", "-", "Cumplido"])
for i in range(1, 5): ws.append([i])
cuerpo(ws, 2, 6, 7); lista(ws, "G2:G30", ["Pendiente", "En proceso", "Cumplido", "Vencido"])
for c in ws[2]: c.font = Font(name="Arial", size=10, italic=True, color="59565F")
for i in range(3, 7): ws.row_dimensions[i].height = 34
wb.save(R + "D3-matriz-compromisos.xlsx")

# ------------------------------------------------------------------ Día 4
CAB = ["ID", "Isla", "Actividad", "Responsable", "Meta", "Ejecutado", "Gasto_USD", "Estado", "Fecha_corte"]; ANCH = [8, 15, 40, 18, 10, 12, 12, 16, 14]
import datetime
corte = datetime.date(2026, 10, 30)
def base(ws):
    hoja(ws, CAB, ANCH)
    for b in BASE: ws.append(list(b[:3]) + [b[3] or None] + list(b[4:]) + [corte])
    cuerpo(ws, 2, 31, 9)
    for f in ws.iter_rows(2, 31): f[8].number_format = "yyyy-mm-dd"; f[6].number_format = '#,##0'
wb = Workbook(); base(wb.active); wb.active.title = "Base"
ws = wb.create_sheet("Leeme"); ws.column_dimensions["A"].width = 100
for l in ("Base ficticia de 30 actividades. Úsala solo para practicar.", "Trabaja sobre una copia y no borres registros: anota los problemas en una columna nueva llamada Observacion.", "Meta y Ejecutado usan unidades distintas según la actividad (expedientes, personas, letreros, talleres o equipos).", "Avance global = suma de Ejecutado / suma de Meta. No es el promedio de los porcentajes de cada fila.", "Hay 6 registros con algún problema. Encuéntralos antes de calcular."): ws.append([l])
for f in ws.iter_rows(): f[0].font = F; f[0].alignment = Alignment(wrap_text=True)
wb.save(R + "D4-base-actividades.xlsx")
with open(R + "D4-base-actividades.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f); w.writerow(CAB); [w.writerow(["" if v is None else v for v in b] + [corte]) for b in BASE]

def resuelta():
    wb = Workbook(); ws = wb.active; ws.title = "Base"; base(ws)
    for j, (c, a) in enumerate((("Isla_limpia", 15), ("Avance", 12), ("Observacion", 44)), 10):
        x = ws.cell(1, j, c); x.font = Font(name="Arial", size=10, bold=True, color="FFFFFF"); x.fill = PatternFill("solid", fgColor="7A04B3"); ws.column_dimensions[x.column_letter].width = a
    ob = {p[0]: p[2] for p in PROBLEMAS}
    for i in range(2, 32):
        ws[f"J{i}"] = f'=IF(ISNUMBER(SEARCH("norte",B{i})),"Isla Norte",IF(ISNUMBER(SEARCH("centro",B{i})),"Isla Centro","Isla Sur"))'
        ws[f"K{i}"] = f'=IF(E{i}=0,"Sin meta",IF(F{i}="","Sin dato",F{i}/E{i}))'; ws[f"K{i}"].number_format = "0.0%"
        ws[f"L{i}"] = ob.get(ws[f"A{i}"].value)
        if ws[f"L{i}"].value:
            for c in ws[i]: c.fill = PatternFill("solid", fgColor="FFEFC9")
    cuerpo(ws, 2, 31, 12)
    z = wb.create_sheet("Resumen"); hoja(z, ["Isla", "Actividades", "Suma de Meta", "Suma de Ejecutado", "Avance", "Gasto USD"], [22, 14, 16, 18, 12, 14])
    for i, n in enumerate((N, C, S), 2):
        z.append([n, f"=COUNTIF(Base!J$2:J$31,A{i})", f"=SUMIFS(Base!E$2:E$31,Base!J$2:J$31,A{i})", f"=SUMIFS(Base!F$2:F$31,Base!J$2:J$31,A{i})", f'=IF(C{i}=0,"Sin meta",D{i}/C{i})', f"=SUMIFS(Base!G$2:G$31,Base!J$2:J$31,A{i})"])
    z.append(["Total", "=SUM(B2:B4)", "=SUM(C2:C4)", "=SUM(D2:D4)", '=IF(C5=0,"Sin meta",D5/C5)', "=SUM(F2:F4)"]); cuerpo(z, 2, 5, 6)
    for i in range(2, 6): z[f"E{i}"].number_format = "0.0%"; z[f"F{i}"].number_format = "#,##0"
    for c in z[5]: c.font = Font(name="Arial", size=10, bold=True)
    hoja_est = [("Estado", "Actividades")] + [(e, f'=COUNTIF(Base!H$2:H$31,A{9+k})') for k, e in enumerate(("Finalizada", "En ejecución", "Retrasada", "No iniciada"))]
    for k, f in enumerate(hoja_est): z.cell(8+k, 1, f[0]); z.cell(8+k, 2, f[1])
    cuerpo(z, 8, 12, 2); pass
    z["A14"] = "Cómo leerlo"; z["A14"].font = Font(name="Arial", size=10, bold=True)
    for k, l in enumerate(("Incluye los 30 registros, también el posible duplicado A-27 y A-12, que tiene meta pero no ejecutado.", "Promedio simple de porcentajes por fila (referencia, no es el indicador pedido):", "Avance global si se excluye A-12 por falta de dato:", "Avance global si además se excluye A-27 por duplicado:")): z.cell(15+k, 1, l).font = F
    z["H16"] = "=AVERAGE(Base!K2:K31)"; z["H17"] = "=D5/(C5-Base!E13)"; z["H18"] = "=(D5-Base!F28)/(C5-Base!E13-Base!E28)"
    for k in (16, 17, 18): z[f"H{k}"].number_format = "0.0%"; z[f"H{k}"].font = Font(name="Arial", size=10, bold=True)
    g = BarChart(); g.type = "col"; g.title = "Avance por isla"; g.add_data(Reference(z, min_col=5, min_row=2, max_row=4)); g.set_categories(Reference(z, min_col=1, min_row=2, max_row=4))
    g.legend = None; g.title.overlay = False; g.roundedCorners = False; g.x_axis.delete = g.y_axis.delete = False; g.y_axis.scaling.min = 0; g.y_axis.scaling.max = 1; g.y_axis.number_format = "0%"; g.y_axis.majorGridlines = None
    g.dataLabels = DataLabelList(); g.dataLabels.showVal = True; g.dataLabels.showSerName = g.dataLabels.showCatName = g.dataLabels.showLegendKey = False; g.series[0].graphicalProperties.solidFill = "9E06E4"; g.gapWidth = 70; g.width, g.height = 15, 8.5
    z.add_chart(g, "H1" if False else "A21"); wb.save(R + "Docente-D4-base-resuelta.xlsx")
resuelta()

d = Doc("Guía de indicadores", "Día 4 · Fórmulas para Google Sheets y Excel", aviso=False)
d.p("Las fórmulas usan punto y coma como separador. Si tu hoja muestra un error, prueba con coma: depende de la configuración regional.")
d.tabla(["Qué calculo", "Fórmula"], [["Avance de una fila", '=SI(E2=0;"Sin meta";SI(F2="";"Sin dato";F2/E2))'], ["Suma de metas", "=SUMA(E2:E31)"], ["Suma de ejecutado", "=SUMA(F2:F31)"], ["Avance global", "=SUMA(F2:F31)/SUMA(E2:E31)"], ["Actividades de una isla", '=CONTAR.SI(J2:J31;"Isla Sur")'], ["Meta de una isla", '=SUMAR.SI(J2:J31;"Isla Sur";E2:E31)'], ["Actividades por estado", '=CONTAR.SI(H2:H31;"Retrasada")'], ["Gasto total", "=SUMA(G2:G31)"]], [6, 10.4])
d.p("La columna J es «Isla_limpia»: créala para corregir los nombres escritos de otra forma sin tocar la columna original.")
d.h("Por qué no se promedian los porcentajes")
d.tabla(["Actividad", "Meta", "Ejecutado", "Avance"], [["Talleres", 2, 1, "50 %"], ["Expedientes", 100, 90, "90 %"], ["Promedio de porcentajes", "", "", "70 %"], ["Avance global: 91 / 102", 102, 91, "89 %"]], [7.4, 3, 3, 3])
d.p("El promedio trata igual a 2 talleres y a 100 expedientes. El avance global respeta el tamaño de cada meta.")
d.h("Antes de publicar una cifra"); d.li(["¿Qué suma está arriba y cuál abajo?", "¿Cuántos registros entraron y cuáles quedaron fuera?", "¿Qué dato falta y cómo lo expliqué?"])
d.guardar("D4-guia-indicadores", "solo")

d = Doc("Formulario de seguimiento", "Día 4 · Las 8 preguntas para Google Forms")
Q8 = [("ID de la actividad", "Desplegable (A-01 a A-30)", "Sí", "ID"), ("Isla", "Varias opciones", "Sí", "Isla"), ("Fecha del reporte", "Fecha", "Sí", "Fecha_corte"), ("Cantidad ejecutada hasta hoy", "Respuesta corta, validada como número mayor o igual a 0", "Sí", "Ejecutado"), ("Estado de la actividad", "Desplegable con los 4 estados", "Sí", "Estado"), ("Gasto acumulado en dólares", "Respuesta corta, validada como número", "Sí", "Gasto_USD"), ("Dificultad principal, si existe", "Párrafo", "No", "Observacion"), ("Documento de respaldo (nombre o código)", "Respuesta corta", "No", "Respaldo")]
d.tabla(["N.º", "Pregunta", "Tipo", "Obligatoria", "Columna"], [[i, *q] for i, q in enumerate(Q8, 1)], [1.2, 5.4, 5, 2.4, 2.4])
d.p("No pidas cédula, teléfono ni dirección: no hacen falta para el seguimiento."); d.p("Al terminar, envía tú una respuesta de prueba y revisa que llegue a la hoja vinculada."); d.guardar("D4-formulario-preguntas")

# ------------------------------------------------------------------ Día 5
d = Doc("Lista del expediente integrado", "Día 5 · Proyecto final")
d.tabla(["Documento", "Sale de", "Revisado", "Falta"], [["Acta (borrador)", "Audio y transcripción", "", ""], ["Matriz de 4 compromisos", "Acta", "", ""], ["Hoja con indicadores y gráfico", "Base de 30 registros", "", ""], ["Informe de seguimiento", "Hoja con indicadores", "", ""], ["Oficio, memorando o correo", "Acta y matriz", "", ""], ["Presentación de 5 diapositivas", "Informe y matriz", "", ""]], [5.6, 5, 2.6, 3.2], alto=1)
d.h("Prueba de consistencia"); d.p("Escribe el mismo dato como aparece en cada documento. Si no es idéntico, corrige desde la fuente.")
d.tabla(["Dato", "Acta o matriz", "Informe", "Presentación"], [[x, "", "", ""] for x in ("Entrega de la matriz completa", "Entrega del consolidado de gasto", "¿Se aprobó la compra de escáneres?", "Avance global", "Avance de Isla Sur", "Gasto total")], [5.4, 3.7, 3.7, 3.7], alto=1)
d.h("Mi exposición de 90 segundos"); d.tabla(["Tiempo", "Qué digo"], [["0 a 15 s · Situación", ""], ["15 a 60 s · Resultados", ""], ["60 a 90 s · Decisión que pido", ""]], [5, 11.4], alto=1.8); d.guardar("D5-lista-expediente")

d = Doc("Rúbrica de evaluación", "100 puntos · Aprobación sugerida: 70/100 y 80 % de asistencia", aviso=False)
d.tabla(["Criterio", "Puntos", "Logrado", "Por mejorar"], [["Prompts y veracidad", 20, "Usa los seis elementos y marca lo que falta", "Prompts vagos o datos inventados"], ["Documentos", 20, "Informe, oficio y correo claros y coherentes", "Faltan secciones o no se sabe qué se pide"], ["Acta y audio", 20, "Distingue propuesta de acuerdo; 4 compromisos exactos", "Registra como aprobado lo que solo se propuso"], ["Datos y presentación", 30, "Avance global bien calculado, gráfico legible y 5 diapositivas", "Promedia porcentajes o las cifras no se pueden rastrear"], ["Privacidad y proceso", 10, "Usa solo datos ficticios y guarda versiones", "Sube información real o no deja rastro"]], [4, 1.8, 5.6, 5]); d.guardar("D5-rubrica", "solo")

PRUEBA = [
("¿Qué hace una IA generativa cuando no tiene un dato?", ["Siempre avisa que no lo sabe", "Puede escribir algo que suena bien pero es falso", "Se detiene hasta tenerlo"], 1),
("¿Qué significa la «I» de R-O-C-I-F-V?", ["Idioma", "Insumos", "Intención"], 1),
("Falta la fecha en un oficio. ¿Qué escribes?", ["La fecha de hoy", "La que sugiera la IA", "[POR CONFIRMAR]"], 2),
("¿Qué puedes subir a un asistente en este taller?", ["Expedientes reales, si borro los nombres", "Solo el material ficticio", "Cualquier archivo interno"], 1),
("Alguien dice: «Propongo comprar dos escáneres». Nadie responde. ¿Qué registras?", ["Un acuerdo", "Una propuesta, no un acuerdo", "Un compromiso"], 1),
("En una reunión se dice «el quince… no, perdón, el trece». ¿Qué fecha vale?", ["El 15", "El 13", "Las dos"], 1),
("¿Cómo se calcula el avance global?", ["Promedio de los porcentajes", "Suma de ejecutado entre suma de metas", "Ejecutado de la isla más grande"], 1),
("Una actividad tiene la meta en cero. ¿Qué haces?", ["Borro la fila", "Pongo 100 %", "Muestro «Sin meta» y lo explico"], 2),
("¿Cuál es la mejor forma de revisar un borrador de la IA?", ["Leerlo rápido", "Compararlo con el documento original", "Pedirle a la misma IA que diga si está bien"], 1),
("El informe y la presentación muestran cifras distintas. ¿Qué haces?", ["Dejo la más alta", "Vuelvo a la fuente y corrijo las dos", "Quito la presentación"], 1)]
# La respuesta correcta no cae siempre en la misma letra.
for i, donde in enumerate((1, 2, 0, 0, 1, 2, 2, 0, 1, 0)):
    q, o, k = PRUEBA[i]; o = o[:]; c = o.pop(k); o.insert(donde, c); PRUEBA[i] = (q, o, donde)
d = Doc("Prueba de 10 preguntas", "Se aplica al inicio y al final del taller", aviso=False); d.p("Nombre: ______________________________     Fecha: ______________")
for i, (q, o, _) in enumerate(PRUEBA, 1):
    p = d.p(f"**{i}. {q}**"); p.paragraph_format.keep_with_next = True; p.paragraph_format.space_before = Pt(8)
    for k, x in enumerate(o): q2 = d.p(f"{'abc'[k]})  {x}"); q2.paragraph_format.left_indent = Cm(.8); q2.paragraph_format.space_after = Pt(2); q2.paragraph_format.keep_with_next = k < 2
d.guardar("D5-prueba")

from pptx import Presentation
from pptx.util import Inches, Pt as PPt
from pptx.dml.color import RGBColor as PR
pr = Presentation(); pr.slide_width, pr.slide_height = Inches(13.333), Inches(7.5)

from lxml import etree
tema = pr.slide_masters[0].part.part_related_by("http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme")
x = tema.blob.decode()
for k, v in (("dk1", "1A1426"), ("lt1", "FFFFFF"), ("dk2", "3A1160"), ("lt2", "F5F0FC"), ("accent1", "9E06E4"), ("accent2", "3A1160"), ("accent3", "C99BEF")): x = re.sub(rf"(<a:{k}>).*?(</a:{k}>)", rf'\1<a:srgbClr val="{v}"/>\2', x, flags=re.S)
x = re.sub(r'(<a:(?:major|minor)Font>\s*<a:latin typeface=")[^"]*', r"\1Calibri", x); tema._blob = x.encode()
lay = pr.slide_layouts[5]; ph = lay.placeholders[0]; ph.left, ph.top, ph.width, ph.height = Inches(.7), Inches(.5), Inches(11.9), Inches(1.2)
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
def caja(s, t, x, y, w, h, tam=18, neg=False, color=PR(0x1A, 0x14, 0x26), relleno=None):
    from pptx.enum.shapes import MSO_SHAPE
    b = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)) if relleno else s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if relleno: b.fill.solid(); b.fill.fore_color.rgb = relleno; b.line.fill.background(); b.shadow.inherit = False; b.adjustments[0] = .06
    f = b.text_frame; f.word_wrap = True; f.vertical_anchor = MSO_ANCHOR.TOP if not relleno else MSO_ANCHOR.MIDDLE
    for i, l in enumerate(t.split("\n")):
        p = f.paragraphs[0] if i == 0 else f.add_paragraph(); r_ = p.add_run(); r_.text = l; r_.font.size = PPt(tam); r_.font.bold = neg; r_.font.color.rgb = color; p.alignment = PP_ALIGN.LEFT
    return b
LILA, BLANCO, GRIS = PR(0xF5, 0xF0, 0xFC), PR(255, 255, 255), PR(0x59, 0x56, 0x5F)
def lam(tit, nota):
    s = pr.slides.add_slide(lay); s.shapes.title.text = tit; p = s.shapes.title.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.LEFT; p.runs[0].font.size = PPt(36); p.runs[0].font.bold = True; s.shapes.title.text_frame.vertical_anchor = MSO_ANCHOR.TOP; s.notes_slide.notes_text_frame.text = nota; return s
s = lam("[Situación: qué pasa y por qué importa]", "15 segundos. Una frase con el problema y a quién afecta.")
s.background.fill.solid(); s.background.fill.fore_color.rgb = PR(0x3A, 0x11, 0x60); s.shapes.title.text_frame.paragraphs[0].runs[0].font.color.rgb = BLANCO
caja(s, "Institución Alfa · Plan de Modernización 2026", .7, 4.9, 11, .6, 20, color=PR(0xE3, 0xD0, 0xF7)); caja(s, "[Tu nombre] · [Fecha]", .7, 5.6, 11, .5, 16, color=PR(0xE3, 0xD0, 0xF7))
s = lam("[Avance global y qué isla necesita apoyo]", "Reemplaza los ceros con tus cifras: clic derecho en el gráfico, Editar datos.")
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
cd = CategoryChartData(number_format="0%"); cd.categories = [N, C, S]; cd.add_series("Avance", (0, 0, 0)); g = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(5.2), Inches(1.9), Inches(7.4), Inches(4.8), cd).chart
g.has_legend = False; g.has_title = False; g.value_axis.maximum_scale = 1; g.value_axis.minimum_scale = 0; g.value_axis.has_major_gridlines = False; g.value_axis.tick_labels.font.size = g.category_axis.tick_labels.font.size = PPt(14); pl = g.plots[0]; pl.gap_width = 70; pl.has_data_labels = True; pl.data_labels.font.size = PPt(16); pl.data_labels.number_format = "0%"; pl.data_labels.number_format_is_linked = False; pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END; pl.series[0].format.fill.solid(); pl.series[0].format.fill.fore_color.rgb = PR(0x9E, 6, 0xE4)
caja(s, "[00 %]", .7, 2.1, 4, 1.3, 66, True, PR(0x7A, 4, 0xB3)); caja(s, "Avance global\n[ejecutado] de [meta]", .7, 3.6, 4, 1, 18); caja(s, "Corte: 30 de octubre de 2026. [Explica los registros incompletos.]", .7, 5.6, 4, 1, 14, color=GRIS)
s = lam("[El hallazgo más importante, en una frase]", "Tres hallazgos: el dato y con qué se compara.")
for i in range(3): caja(s, f"[Dato {i+1}]", .7 + i*4.05, 2.1, 3.8, 1.5, 28, True, BLANCO, PR(0x7A, 4, 0xB3)); caja(s, "[Con qué se compara y qué significa]", .7 + i*4.05, 3.9, 3.8, 2, 18, relleno=LILA)
s = lam("[Cuatro compromisos con responsable y fecha]", "Copia la matriz sin cambiar nombres ni fechas.")
tb = s.shapes.add_table(5, 3, Inches(.7), Inches(2), Inches(11.9), Inches(4.2)).table
for j, a in enumerate((6.4, 2.7, 2.8)): tb.columns[j].width = Inches(a)
for i in range(5):
    for j in range(3):
        c = tb.cell(i, j); c.text = ("Compromiso", "Responsable", "Fecha")[j] if i == 0 else "[ ]"; c.vertical_anchor = MSO_ANCHOR.MIDDLE; q = c.text_frame.paragraphs[0].runs[0]; q.font.size = PPt(18); q.font.bold = i == 0; q.font.color.rgb = BLANCO if i == 0 else PR(0x1A, 0x14, 0x26); c.fill.solid(); c.fill.fore_color.rgb = PR(0x3A, 0x11, 0x60) if i == 0 else (LILA if i % 2 else BLANCO)
s = lam("[La decisión que pido hoy]", "30 segundos. Di qué necesitas, de quién y para cuándo.")
caja(s, "[Qué se decide]", .7, 2.1, 11.9, 1.9, 30, True, BLANCO, PR(0x7A, 4, 0xB3)); caja(s, "Quién decide\n[Cargo]", .7, 4.3, 5.8, 1.7, 20, relleno=LILA); caja(s, "Para cuándo\n[Fecha]", 6.8, 4.3, 5.8, 1.7, 20, relleno=LILA)
pr.core_properties.title = "Plantilla de presentación ejecutiva"; pr.save(R + "D5-plantilla-presentacion.pptx")

# ------------------------------------------------------------------ Cuaderno y solucionario
d = Doc("Cuaderno del participante", "Taller virtual de IA aplicada a la gestión administrativa y la ofimática")
d.h("Cómo usar este cuaderno"); d.li(["Copia el prompt, reemplaza lo que está entre corchetes y adjunta el archivo que corresponda.", "Trabaja solo con el material ficticio del curso.", "Revisa cada respuesta con el documento original antes de usarla."])
d.tabla(["Día", "Tema", "Prompts"], [["1", "Primeros pasos y prompts", "P01 a P06"], ["2", "Informes, oficios, memorandos y correos", "P07 a P13"], ["3", "De audio a acta y compromisos", "P14 a P20"], ["4", "Datos, indicadores y formularios", "P21 a P25"], ["5", "Presentación y expediente", "P26 a P30"]], [1.6, 10.4, 4.4])
T5 = {1: "Primeros pasos y prompts", 2: "Informes, oficios, memorandos y correos", 3: "De audio a acta y compromisos", 4: "Datos, indicadores y formularios", 5: "Presentación y expediente"}
for dia in range(1, 6):
    h = d.h(f"Día {dia}. {T5[dia]}"); h.paragraph_format.page_break_before = True
    for p in (p for p in PROMPTS if p["dia"] == dia): d.h(f"{p['id']} · {p['titulo']}", 2); d.caja(p["texto"], tam=10)
h = d.h("Voces del audio"); d.p("La reunión simulada usa voces sintéticas de Piper: es_AR-daniela (datos OpenSLR 61, CC BY-SA 4.0), es_ES-sharvard (Universidad de Edimburgo, CC BY 3.0), es_ES-davefx (CC0) y es_MX-ald (Unlicense).", tam=9.5)
d.guardar("Cuaderno-del-participante", True)

pc = lambda a, b: f"{100*a/b:.1f} %".replace(".", ",")
d = Doc("Solucionario del docente", "No compartir con participantes", cab="LogicielAi · SOLO DOCENTES", aviso=False)
d.h("Día 1. Antecedentes"); d.li(["**Contradicción:** los albergues abiertos en Santa Cruz aparecen como 3 y como 4. El informe n.º 160 de Gestión de Riesgos registra 3; un cuarto, en el Colegio Nacional Galápagos, cerró el 4 de noviembre.", "**Opinión, no hecho:** en San Cristóbal la gente está «mucho más tranquila».", "**Sin confirmar:** el día de la próxima reunión, la compra de dos tabletas y quién pide a los municipios las cifras por isla.", "**Con fuente:** 24 eventos, 8442 personas impactadas, 3310 viviendas afectadas, la emergencia en Santa Cruz, los 189 litros por metro cuadrado, las cañadas de San Cristóbal y la vía Antonio Gil en Isabela."])
d.h("Día 2. Caso"); d.li(["**Debe decir [POR CONFIRMAR]:** número de oficio, número de participantes, fecha de uso de la sala y nombre del destinatario en la Institución Beta.", "**No se puede afirmar:** que el retraso se deba al escáner ni que las quejas bajaran a la mitad.", "**El resumen del documento extenso** debe recoger las tres decisiones de la sección 10. Preguntas sin respuesta: plazo para designar responsables, equipo de reemplazo en Isla Sur y fecha del informe final."])
d.h("Día 3. Errores de la transcripción"); d.tabla(["Dice", "Debe decir"], [[b, f"{a}. {n}"] for a, b, n in ERR], [7.4, 9])
d.h("Compromisos correctos", 2); d.tabla(["N.º", "Compromiso", "Responsable", "Fecha"], [[i, a, b, c] for i, (a, b, c, _) in enumerate(COMPROMISOS, 1)], [1.2, 7.4, 3.3, 4.5])
d.p("**No se aprobó:** la compra de dos escáneres. **Solo fue una idea:** ampliar el horario en diciembre. **Acuerdos:** no informar porcentajes hasta completar la matriz y publicar el comunicado sin cifras.")
d.h("Día 4. Indicadores"); d.tabla(["ID", "Columna", "Problema"], [list(p) for p in PROBLEMAS], [2, 3.6, 10.8])
d.tabla(["Isla", "Actividades", "Meta", "Ejecutado", "Avance", "Gasto USD"], [[k, v["n"], v["meta"], v["ejec"], pc(v["ejec"], v["meta"]), v["gasto"]] for k, v in r.items()] + [["Total", t["n"], t["meta"], t["ejec"], pc(t["ejec"], t["meta"]), t["gasto"]]], [3.4, 2.6, 2.4, 2.6, 2.6, 2.8])
val = [b[5]/b[4] for b in BASE if b[4] and b[5] is not None]
d.p(f"**Estados:** " + ", ".join(f"{k} {v}" for k, v in est.items()) + ".")
d.p(f"El avance global con los 30 registros es **{pc(t['ejec'], t['meta'])}**. El promedio simple de porcentajes da {pc(sum(val), len(val))}: es el error más común. Si se excluye A-12 por falta de dato, el avance es {pc(t['ejec'], t['meta']-180)}. Las dos cifras son válidas si se explica qué se incluyó.")
d.h("Día 5. Prueba"); d.tabla(["Pregunta", "Respuesta"], [[i, f"{'abc'[k]}) {o[k]}"] for i, (_, o, k) in enumerate(PRUEBA, 1)], [2.6, 13.8])
d.p("En la reunión se acordó no informar porcentajes hasta completar la matriz. En el expediente final, el porcentaje debe ir acompañado de los registros incompletos y de cómo se trataron."); d.guardar("Docente-solucionario")

for n in a_pdf: subprocess.run([sys.executable, os.environ["SOFFICE"], "--headless", "--convert-to", "pdf", "--outdir", R, R + n + ".docx"], check=True, capture_output=True)
for b in borrar: os.remove(b)
import zipfile
for dia in range(1, 6):
    with zipfile.ZipFile(R + f"Dia-{dia}-materiales.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(R)):
            if f.startswith(f"D{dia}-"): z.write(R + f, f)
json.dump(dict(islas=[dict(nombre=k, **v) for k, v in r.items()], total=t, estados=est, prueba=PRUEBA), open("contenido/aula/cifras.json", "w"), ensure_ascii=False, indent=1)
