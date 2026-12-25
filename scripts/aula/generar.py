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
import caso2 as K2
SIM = "EJERCICIO DE CAPACITACIÓN · SIN VALIDEZ OFICIAL"
AV2 = "Ejercicio de capacitación, sin validez oficial. El Consejo de Gobierno no participó en su elaboración. Los expedientes, las cifras y las personas son inventados. Las siglas y la norma de archivo son reales y públicas."
F2, C2 = K2.principal(); T2 = K2.totales(F2, C2); R2, X2 = K2.revisar(F2, C2)
F3, C3 = K2.isabela(); T3 = K2.totales(F3, C3)
FALTAN = [f for f, e in zip(F2, R2) if e[1] == "No está en la caja"]
NORMA = "Regla Técnica Nacional para la Organización y Mantenimiento de los Archivos Públicos (Acuerdo SGPR-2019-0107)"

d = Doc("Caso: expedientes para el archivo central", "Día 2 · Consejo de Gobierno del Régimen Especial de Galápagos (simulación)", aviso=AV2)
d.h("La situación")
d.p("Dos oficinas del Consejo de Gobierno quieren pasar expedientes cerrados al archivo central: Gestión de Territorio, Ambiente y Riesgos, en San Cristóbal, y la Gestión Distrital, en Santa Cruz. Gestión Documental, que pertenece a la Dirección Administrativa Financiera (DAF), recibió el inventario y contó las cajas una por una.")
d.p("Ahora hay que comparar el inventario con las cajas, informar el resultado y pedir las correcciones. **Es un trámite que se repite con cada oficina, siempre con los mismos formatos.**")
d.h("Las personas del caso")
d.tabla(["Persona ficticia", "Función"], [["Marina Salas", "Responsable de Gestión Documental. Firma el informe y el memorando"], ["Elena Ruiz", "Directora Administrativa Financiera. Recibe el informe y el memorando"], ["Tomás Vera", "Responsable del archivo de la oficina de San Cristóbal"], ["Diego Paredes", "Responsable del archivo de la oficina de Santa Cruz"]], [4.4, 12])
d.h("Lo que consta por escrito")
d.li(["El conteo físico se hizo el lunes 4 de enero de 2027. La fecha de corte para calcular los plazos es el martes 5 de enero de 2027.",
      "El inventario tiene 40 filas y las cajas son 5.",
      "Un expediente puede pasar al archivo central cuando está cerrado y cumplió dos años en la oficina. Con esta fecha de corte, debe haberse cerrado hasta el 5 de enero de 2025.",
      "Los trámites de residencia son de acceso confidencial.",
      "Las oficinas deben entregar las correcciones hasta el viernes 15 de enero de 2027.",
      f"Los expedientes {FALTAN[0]['num']} y {FALTAN[1]['num']} indican que se envió una copia al Parque Nacional Galápagos."])
d.h("Lo que alguien comentó, sin respaldo")
d.li(["Tomás dice que son 40 expedientes.", "Diego cree que los expedientes que faltan «se quedaron en Santa Cruz».", "Alguien comentó que en el archivo central «ya casi no hay espacio»."])
d.h("Los documentos que se necesitan")
d.li(["**Informe técnico** de Marina Salas para Elena Ruiz, con el resultado de la revisión.",
      "**Memorando** de Marina Salas para Elena Ruiz. Envía el informe y pide que disponga las correcciones.",
      "**Oficio** de la Secretaría Técnica a la Dirección del Parque Nacional Galápagos. Pide copia certificada de los dos expedientes que no aparecen. El caso no dice quién dirige el Parque ni en qué plazo debe responder."], num=True)
d.caja("**Recuerda:** Quipux pone el número de cada documento. Escribe [POR CONFIRMAR] en los números, nombres, cargos y plazos que no estén en este caso.")
d.guardar("D2-caso-transferencia")

d = Doc("Guía para pasar expedientes al archivo central", "Día 2 · Documento largo para resumir con Claude", aviso="Guía escrita para el curso a partir de la " + NORMA + ". Los números de artículo son reales. Para un trámite real, consulta el texto oficial y comprueba si tiene reformas.")
GUIA = [
("1. Para qué sirve esta guía", ["Las oficinas públicas producen expedientes todos los días. Mientras un trámite está activo, el expediente permanece cerca de quien lo usa. Cuando termina, ocupa espacio y casi nadie lo consulta, pero sigue siendo una prueba de lo que hizo la institución.",
 "Esta guía explica cómo pasar esos expedientes desde la oficina hasta el archivo central. La norma llama a este paso «transferencia primaria».",
 "Está dirigida a quienes manejan el archivo de cada oficina, a las jefaturas que aprueban el inventario y a quienes reciben las cajas en el archivo central."]),
("2. Los cuatro archivos", ["La norma distingue cuatro archivos, según la edad y el uso del expediente (artículo 11).",
 "El archivo de gestión está en la oficina y guarda lo que se usa a diario. El archivo central recibe lo que ya cumplió dos años en la oficina. Hay excepciones para los expedientes que la oficina todavía necesita.",
 "El archivo intermedio recibe expedientes que pasaron al menos 15 años en el archivo central. El archivo histórico conserva de forma permanente lo que tiene valor para la memoria del país."]),
("3. Preparar el expediente", ["Se abre un expediente por cada asunto o trámite, y los documentos se agregan a medida que se producen o se reciben. No se debe desarmar ni empastar (artículo 31).",
 "Los documentos van en orden de fecha. Si el expediente ocupa varios volúmenes, se numeran 1/3, 2/3 y 3/3 (artículo 32).",
 "Cuando el trámite se cierra, se retiran borradores, copias repetidas, notas, grapas y clips (artículo 34).",
 "Después se numeran las hojas útiles en la esquina superior derecha del anverso. No se repiten números ni se añaden letras. Sin esta numeración, el expediente no puede transferirse (artículo 35)."]),
("4. Armar las cajas", ["Cada oficina numera sus cajas desde el 1. La etiqueta indica la institución, la sección, la serie, la cantidad de expedientes y las fechas de inicio y fin (artículo 38).",
 "Un expediente no se reparte entre dos cajas, salvo que sea inevitable. En ese caso se deja una señal que indique dónde continúa (artículo 48)."]),
("5. Llenar el inventario", ["El inventario es la lista de lo que hay en las cajas. Contiene la sección, la serie, el número de expediente, la descripción, las fechas de apertura y cierre, el valor documental, el tipo de acceso, el plazo de conservación, el destino final, las hojas, el tomo y la ubicación (artículo 39).",
 "El acceso puede ser público, reservado o confidencial. Los expedientes con datos personales necesitan especial cuidado: una marca equivocada puede exponer información de una persona.",
 "Los plazos y el destino final se toman de la tabla de plazos aprobada por cada institución. No se deciden caso por caso."]),
("6. Entregar y recibir", ["La persona que maneja el archivo de la oficina firma el inventario y lo presenta a su jefatura para que lo apruebe. Luego se envía un memorando a Gestión Documental con el inventario adjunto (artículo 48).",
 "El archivo central compara cada expediente con el inventario. Si encuentra diferencias, la oficina las resuelve en presencia de la persona que recibe.",
 "Cuando todo coincide, las cajas ingresan, el archivo central firma el recibido y entrega una copia a la oficina. Al final registra la ubicación de cada caja en el inventario general.",
 "Los expedientes siguen perteneciendo a la oficina que los produjo hasta que se eliminan o pasan al archivo histórico."]),
("7. Prestar un expediente", ["Todo préstamo se registra en una ficha con el plazo y las firmas de quien entrega y de quien recibe. El expediente se presta completo (artículo 60).",
 "Si no se devuelve a tiempo, se pide por escrito. Si se pierde o se daña, la persona que lo recibió debe presentar un informe."]),
("8. Decisiones que se solicitan (simuladas)", ["Para el ejercicio, Gestión Documental pide tres decisiones a la autoridad: aprobar un calendario anual de transferencias; exigir que el inventario se entregue en Excel; y nombrar una persona responsable del archivo en cada oficina."])]
for i, (h, ps) in enumerate(GUIA):
    d.h(h)
    for p in ps: d.p(p)
    if h.startswith("2."): d.tabla(["Archivo", "Dónde está", "Qué recibe"], [["De gestión", "En la oficina", "Expedientes en uso"], ["Central", "En la institución", "Expedientes con dos años en la oficina"], ["Intermedio", "Entidad nacional de archivo", "Expedientes con 15 años en el central"], ["Histórico", "Archivo Nacional", "Expedientes de conservación permanente"]], [3.6, 5.2, 7.6])
    if i in (1, 3, 5): d.salto()
d.guardar("D2-guia-archivo-central", "solo")

# Formatos con la estructura de los documentos de Quipux. {clave} se reemplaza en el modelo del docente.
SERIF = "Times New Roman"
def lienzo(d, primera):
    if primera:
        for x in list(d.d.element.body):
            if x.tag != qn("w:sectPr"): d.d.element.body.remove(x)
    else: d.salto()
def lin(d, t, der=False, just=False, esp=6, tam=11.5):
    q = d.d.add_paragraph(); q.paragraph_format.space_after = Pt(esp); q.paragraph_format.line_spacing = 1.08
    if der: q.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if just: q.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    for i, l in enumerate(t.split("\n")):
        if i: q.add_run().add_break()
        for k, x in enumerate(re.split(r"\*\*", l)):
            if x: u = q.add_run(x); u.bold = bool(k % 2); u.font.name = SERIF; u.font.size = Pt(tam); u.font.color.rgb = RGBColor(0, 0, 0)
    return q
INST, CIUDAD = "Consejo de Gobierno del Régimen Especial de Galápagos", "Puerto Baquerizo Moreno"
def cabeza(d, num, asunto=None):
    q = lin(d, f"**{INST}**", tam=12.5, esp=2); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q = lin(d, SIM, tam=9, esp=16); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    lin(d, f"**{num}**\n**{CIUDAD}, {asunto or '[día] de [mes] de [año]'}**", der=True, esp=14)
def firma(d, v, k):
    lin(d, "Con sentimientos de distinguida consideración.", esp=10); lin(d, "Atentamente,", esp=14); lin(d, "[Firma electrónica en Quipux]", esp=6)
    lin(d, v.get(k, "[Nombre de quien firma]\n**[CARGO DE QUIEN FIRMA]**"), esp=14)
def memo(d, v={}, primera=True):
    lienzo(d, primera); cabeza(d, v.get("mnum", "Memorando Nro. CGREG-[SIGLAS]-[AÑO]-[POR CONFIRMAR]-M"), v.get("fecha"))
    lin(d, "**PARA:**\t" + v.get("mpara", "[Nombre de quien recibe]\n\t**[Cargo de quien recibe]**"), esp=10).paragraph_format.tab_stops.add_tab_stop(Cm(2.8))
    q = lin(d, "**ASUNTO:**\t" + v.get("masunto", "[Envío de + nombre del informe]"), esp=14); q.paragraph_format.tab_stops.add_tab_stop(Cm(2.8)); q.paragraph_format.left_indent = Cm(2.8); q.paragraph_format.first_line_indent = Cm(-2.8)
    lin(d, "De mi consideración:", esp=10)
    for x in v.get("mcuerpo", ["Para su conocimiento y fines pertinentes, remito el [nombre y número del informe], correspondiente a [asunto en una línea].", "Como resultado de la revisión, [dos o tres cifras principales].", "Por lo expuesto, solicito se disponga [qué se pide y a quién] hasta el [fecha].", "Particular que comunico para los fines pertinentes."]): lin(d, x, just=True, esp=9)
    firma(d, v, "mfirma"); lin(d, "Anexos:\n" + v.get("manexos", "- [Nombre de cada archivo adjunto]"), tam=10); lin(d, "Copia:\n" + v.get("mcopia", "[Nombre y cargo]"), tam=10); lin(d, v.get("ini", "[iniciales]"), tam=10)
def oficio(d, v={}, primera=True):
    lienzo(d, primera); cabeza(d, v.get("onum", "Oficio Nro. CGREG-[SIGLAS]-[AÑO]-[POR CONFIRMAR]-OF"), v.get("fecha"))
    lin(d, "**Asunto:** " + v.get("oasunto", "[Solicitud de + qué se pide]"), esp=14)
    lin(d, v.get("opara", "[Título y nombre de quien recibe]\n**[Cargo]**\n**[INSTITUCIÓN]**") + "\nEn su Despacho", esp=14); lin(d, "De mi consideración:", esp=10)
    for x in v.get("ocuerpo", ["Reciba un cordial saludo de parte del Consejo de Gobierno del Régimen Especial de Galápagos.", "En el marco de [proceso o actividad], [antecedente en una o dos oraciones].", "Con este antecedente, solicito [qué se pide, con sus datos exactos] hasta el [fecha].", "Para coordinar la entrega, agradeceré comunicarse con [nombre, cargo y contacto]."]): lin(d, x, just=True, esp=9)
    firma(d, v, "ofirma"); lin(d, "Anexos:\n" + v.get("oanexos", "- [Nombre de cada archivo adjunto]"), tam=10); lin(d, "Copia:\n" + v.get("ocopia", "[Nombre y cargo]"), tam=10); lin(d, v.get("ini", "[iniciales]"), tam=10)
def tablaS(d, cab, filas, anchos):
    tb = d.tabla(cab, filas, anchos, tam=10)
    for i, f in enumerate(tb.rows):
        for c in f.cells:
            for p in c.paragraphs:
                for u in p.runs: u.font.name = SERIF; u.font.color.rgb = RGBColor(0, 0, 0)
            if i == 0: c._tc.tcPr.remove(c._tc.tcPr.find(qn("w:shd"))); fondo(c, "D9D9D9")
SECI = [("1. Antecedentes", ["[Qué oficina pidió la revisión, qué documentos entregó y en qué fecha se hizo el conteo.]"]), ("2. Base normativa", ["La revisión se realizó conforme a la " + NORMA + "."]), ("3. Objetivo", ["Verificar que los expedientes entregados por [oficinas] coincidan con su inventario, previo a su ingreso al archivo central."]),
        ("4. Análisis", ["Se comparó el inventario con el conteo físico de las cajas. [Qué se revisó y con qué fecha de corte.]"]), ("5. Resultados", ["TABLA", "NOVEDADES"]), ("6. Conclusiones", ["[Qué significan los resultados. Sin datos nuevos.]"]), ("7. Recomendaciones", ["[Qué debe hacer cada oficina y hasta qué fecha.]"]), ("8. Anexos", ["- [Inventario revisado]"])]
def informe2(d, v={}, primera=True):
    lienzo(d, primera); q = lin(d, f"**{INST}**", tam=12.5, esp=2); q.alignment = WD_ALIGN_PARAGRAPH.CENTER; q = lin(d, SIM, tam=9, esp=12); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    q = lin(d, f"**{v.get('inum', 'INFORME TÉCNICO Nro. [SIGLAS]-[POR CONFIRMAR]-[AÑO]')}**", tam=13, esp=10); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
    tablaS(d, ["Dato", "Detalle"], v.get("idatos", [["Para", "[Nombre y cargo]"], ["De", "[Nombre y cargo]"], ["Asunto", "[Tema en una línea]"], ["Fecha", "[Día, mes y año]"]]), [3, 13.4])
    for t_, ps in v.get("secs", SECI):
        h = d.h(t_, 2)
        for u in h.runs: u.font.name = SERIF; u._r.rPr.rFonts.set(qn("w:ascii"), SERIF); u._r.rPr.rFonts.set(qn("w:hAnsi"), SERIF); u.font.color.rgb = RGBColor(0, 0, 0); u.font.size = Pt(12)
        for x in v.get(t_[0], ps):
            if x == "TABLA": tablaS(d, v.get("icab", ["Resultado", "Expedientes"]), v.get("itabla", [["Listos para ingresar", "[n]"], ["Por corregir", "[n]"], ["Todavía no se transfieren", "[n]"], ["Total de expedientes", "[n]"]]), v.get("ianch", [11.4, 5]))
            elif x == "NOVEDADES": tablaS(d, ["N.º de expediente", "Novedad", "Quién corrige"], v.get("inov", [["[número]", "[qué pasa]", "[oficina]"]]), [4, 8, 4.4])
            else: lin(d, x, just=True)
    d.d.paragraphs[-1].paragraph_format.space_after = Pt(6)
    tablaS(d, ["Elaborado por", "Revisado por"], v.get("ifirmas", [["[Nombre]\n[Cargo]\n[Firma]", "[Nombre]\n[Cargo]\n[Firma]"]]), [8.2, 8.2])
def nuevo(titulo):
    d = Doc(titulo, cab=SIM, aviso=False); d.d.sections[0].top_margin, d.d.sections[0].bottom_margin, d.d.sections[0].header_distance = Cm(1.9), Cm(1.6), Cm(.9); return d
d = nuevo("Formato de informe técnico"); informe2(d); d.guardar("D2-formato-informe")
d = nuevo("Formato de memorando"); memo(d); d.guardar("D2-formato-memorando")
d = nuevo("Formato de oficio"); oficio(d); d.guardar("D2-formato-oficio")
d = nuevo("Formatos institucionales"); informe2(d); memo(d, primera=False); oficio(d, primera=False); d.guardar("D2-formatos-institucionales")

# Inventarios en Excel
MOR, LIN = PatternFill("solid", fgColor="3A1160"), Side(style="thin", color="D9CDE9")
def libro(nombre, F, C, lugar, resuelto=False):
    w = Workbook(); a = w.active; a.title = "Léeme"
    for i, (x, b) in enumerate([("Inventario para el archivo central: " + lugar, True), (AV2, False), ("", False), ("Hoja «Inventario»: lo que la oficina dice que entregó.", False), ("Hoja «Conteo de cajas»: lo que se encontró al abrir las cajas el 4 de enero de 2027.", False), ("Hoja «Plazos»: el acceso y los años que corresponden a cada serie. Los plazos son inventados: cada institución aprueba los suyos.", False),
                                ("Hoja «Resumen»: cuenta sola los resultados cuando completes la columna «Resultado» del inventario.", False), ("Completa solo las dos columnas amarillas del inventario. Ejemplo: Resultado = CORREGIR; Novedad = No tiene fecha de cierre.", False), ("Fecha de corte: 5 de enero de 2027. Pueden pasar los expedientes cerrados hasta el 5 de enero de 2025.", True)], 1):
        c = a.cell(i, 1, x); c.font = Font(name="Arial", size=15 if i == 1 else 11, bold=b); c.alignment = Alignment(wrap_text=True, vertical="top")
    a.column_dimensions["A"].width = 100
    def cab(h, cols, anchos):
        for j, (x, an) in enumerate(zip(cols, anchos), 1):
            c = h.cell(1, j, x); c.font = Font(name="Arial", size=10, bold=True, color="FFFFFF"); c.fill = MOR; c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center"); h.column_dimensions[c.column_letter].width = an
        h.row_dimensions[1].height = 34; h.freeze_panes = "A2"
    def pinta(h, izq=()):
        for f in h.iter_rows(min_row=2):
            for c in f: c.font = Font(name="Arial", size=10); c.border = Border(bottom=LIN); c.alignment = Alignment(vertical="center", horizontal="left" if c.column in izq else "center")
            for c in f:
                if hasattr(c.value, "year"): c.number_format = "dd/mm/yyyy"
    a = w.create_sheet("Inventario"); cab(a, K2.COLS + ["Resultado", "Novedad"], [6, 40, 18, 36, 18, 76, 13, 13, 15, 14, 10, 10, 15, 9, 8, 7, 10, 18, 18, 48])
    R_, X_ = K2.revisar(F, C)
    for i, (f, e) in enumerate(zip(F, R_), 1): a.append([i, f["secc"], f["sub"], f["serie"], f["num"], f["desc"], f["ap"], f["ci"], f["val"], f["acc"], f["g"], f["c"], f["des"], f["fojas"], f["tomo"], f["caja"], f["sop"], f["ubi"]] + (list(e) if resuelto else [None, None]))
    pinta(a, (2, 4, 6, 20)); n = len(F) + 1; a.freeze_panes = "F2"; a.auto_filter.ref = f"A1:T{n}"
    for f in range(2, n + 1):
        for c in "ST": a[f"{c}{f}"].fill = PatternFill("solid", fgColor="FFF3C4")
    dv = DataValidation(type="list", formula1='"LISTO,CORREGIR,NO TRANSFERIR,REPETIDO"', allow_blank=True); a.add_data_validation(dv); dv.add(f"S2:S{n}")
    a = w.create_sheet("Conteo de cajas"); cab(a, ["N.º de expediente", "Caja", "Fojas contadas", "Observación"], [20, 8, 12, 46])
    for c in C: a.append(c)
    pinta(a, (4,))
    a = w.create_sheet("Plazos"); cab(a, ["Serie documental", "Código", "Acceso", "Años en gestión", "Años en central", "Destino final"], [42, 10, 16, 12, 12, 18])
    for k, x in K2.SERIES.items(): a.append([k] + list(x[:5]))
    pinta(a, (1,))
    a = w.create_sheet("Resumen"); cab(a, ["Resultado", "Expedientes"], [36, 16])
    for x, q in (("Listos para ingresar", "LISTO"), ("Por corregir", "CORREGIR"), ("Todavía no se transfieren", "NO TRANSFERIR")): a.append([x, f'=COUNTIF(Inventario!$S$2:$S${n},"{q}")'])
    a.append(["Total de expedientes", "=SUM(B2:B4)"]); a.append(["Filas repetidas", f'=COUNTIF(Inventario!$S$2:$S${n},"REPETIDO")']); a.append(["Filas sin revisar", f"=COUNTBLANK(Inventario!$S$2:$S${n})"]); pinta(a, (1,)); a["A5"].font = a["B5"].font = Font(name="Arial", size=10, bold=True)
    for h in w: h.sheet_view.showGridLines = False; h.page_setup.orientation = "landscape"; h.page_setup.fitToWidth = 1; h.page_setup.fitToHeight = 0; h.sheet_properties.pageSetUpPr.fitToPage = True
    w.active = 0 if not resuelto else 1; w.save(R + nombre)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.environ["SOFFICE"]), "..", "recalc.py"), R + nombre], check=True, capture_output=True)
libro("D2-inventario-expedientes.xlsx", F2, C2, "San Cristóbal y Santa Cruz"); libro("D2-inventario-isabela.xlsx", F3, C3, "Isabela"); libro("Docente-D2-inventario-resuelto.xlsx", F2, C2, "San Cristóbal y Santa Cruz (resuelto)", True)

d = Doc("Lista de control antes de enviar", "Día 2 · Cinco minutos de revisión para cualquier documento hecho con IA", aviso=False)
d.tabla(["Reviso que…", "Sí", "No", "Qué corrijo"], [[x, "", "", ""] for x in ("Cada cifra coincide con el inventario revisado", "Los nombres y cargos están escritos igual que en el original", "Las fechas existen y el día de la semana coincide", "No hay normas ni números de documento inventados", "Todo lo que falta dice [POR CONFIRMAR]", "Las opiniones no aparecen como hechos", "Queda claro qué se pide, a quién y para cuándo", "El informe, el memorando y el oficio dicen lo mismo", "Se conservaron los títulos y el orden de mi formato", "Lo leí completo antes de enviarlo")], [9.2, 1.3, 1.3, 4.6], alto=1)
d.guardar("D2-lista-control")

# Modelo resuelto para el docente
OF = lambda f: "San Cristóbal" if f["secc"] == K2.TER else "Santa Cruz"
nov = [[f["num"], e[1], OF(f)] for f, e in zip(F2, R2) if e[0] == "CORREGIR"]
MS, ER = "Marina Salas\n**RESPONSABLE DE GESTIÓN DOCUMENTAL**", "Elena Ruiz\n\t**Directora Administrativa Financiera**"
ff = " y ".join(f["num"] for f in FALTAN)
V = dict(fecha="05 de enero de 2027", inum="INFORME TÉCNICO Nro. DAF-[POR CONFIRMAR]-2027", idatos=[["Para", "Elena Ruiz, Directora Administrativa Financiera"], ["De", "Marina Salas, Responsable de Gestión Documental"], ["Asunto", "Revisión de expedientes para el archivo central"], ["Fecha", "5 de enero de 2027"]],
 itabla=[["Listos para ingresar", T2["listos"]], ["Por corregir", T2["corregir"]], ["Todavía no se transfieren", T2["espera"]], ["Total de expedientes", T2["exp"]]], inov=nov, ifirmas=[["Marina Salas\nResponsable de Gestión Documental\n\n[Firma]", "Elena Ruiz\nDirectora Administrativa Financiera\n\n[Firma]"]],
 mnum="Memorando Nro. CGREG-DAF-2027-[POR CONFIRMAR]-M", mpara=ER, masunto="Envío del informe de revisión de expedientes para el archivo central", mfirma=MS, manexos="- Informe técnico\n- Inventario revisado", mcopia="[POR CONFIRMAR]", ini="ms",
 mcuerpo=["Para su conocimiento y fines pertinentes, remito el Informe Técnico Nro. DAF-[POR CONFIRMAR]-2027, correspondiente a la revisión de los expedientes de San Cristóbal y Santa Cruz.", f"Como resultado de la revisión, {T2['listos']} de {T2['exp']} expedientes están listos para ingresar al archivo central, {T2['corregir']} necesitan correcciones y {T2['espera']} todavía no cumplen dos años en la oficina.", "Por lo expuesto, solicito se disponga a las dos oficinas entregar las correcciones hasta el viernes 15 de enero de 2027.", "Particular que comunico para los fines pertinentes."],
 onum="Oficio Nro. CGREG-ST-2027-[POR CONFIRMAR]-OF", oasunto="Solicitud de copia certificada de dos expedientes", opara="[POR CONFIRMAR]\n**[POR CONFIRMAR]**\n**DIRECCIÓN DEL PARQUE NACIONAL GALÁPAGOS**", ofirma="[POR CONFIRMAR]\n**SECRETARÍA TÉCNICA**", oanexos="- Ninguno.", ocopia="[POR CONFIRMAR]",
 ocuerpo=["Reciba un cordial saludo de parte del Consejo de Gobierno del Régimen Especial de Galápagos.", f"En el marco de la transferencia de expedientes al archivo central, se verificó que los expedientes {ff} no se encuentran en las cajas revisadas. El inventario indica que se envió una copia de cada uno a su institución.", f"Con este antecedente, solicito copia certificada de los expedientes {ff} hasta el [POR CONFIRMAR].", "Para coordinar la entrega, agradeceré comunicarse con Marina Salas, Responsable de Gestión Documental, al [POR CONFIRMAR]."])
V["1"] = ["Las oficinas de San Cristóbal y Santa Cruz entregaron 5 cajas y un inventario de 40 filas para su ingreso al archivo central. El conteo físico se realizó el 4 de enero de 2027."]
V["3"] = [SECI[2][1][0].replace("[oficinas]", "las oficinas de San Cristóbal y Santa Cruz")]
V["4"] = ["Se comparó el inventario con el conteo físico de las cajas. Se revisaron las fechas, el número de fojas, el tipo de acceso y el tiempo de permanencia en la oficina, con corte al 5 de enero de 2027. Una fila está repetida; por eso los expedientes son 39 y no 40."]
V["5"] = ["TABLA", "Expedientes por corregir:", "NOVEDADES", "Además, el expediente AIV-2023-009 está en la caja 4 y no consta en el inventario."]
V["6"] = [f"{T2['listos']} expedientes pueden ingresar al archivo central. Los {T2['corregir']} con novedades deben corregirse antes. Los {T2['espera']} cerrados hace menos de dos años deben permanecer en la oficina."]
V["7"] = ["Disponer que las oficinas entreguen las correcciones hasta el viernes 15 de enero de 2027.", f"Solicitar al Parque Nacional Galápagos copia de los expedientes {ff}.", "Eliminar la fila repetida y registrar el expediente AIV-2023-009."]
V["8"] = ["- Inventario revisado"]
d = nuevo("Modelo resuelto del Día 2"); informe2(d, V); memo(d, V, False); oficio(d, V, False); d.guardar("Docente-D2-documentos-modelo")

# ------------------------------------------------------------------ Día 3
mm = lambda s: f"{int(s)//60:02d}:{int(s)%60:02d}"
import caso3 as K3
REUNION, COMPROMISOS, ERR = K3.REUNION, K3.COMPROMISOS, K3.ERRORES
AV3 = "Reunión simulada para el curso. Las personas y lo que dicen son inventados y no representan la posición de ninguna institución. Los hechos con número de fuente son reales."
d = Doc("Contexto: la costa de Puerto Villamil, en Isabela", "Día 3 · Lee esto antes de escuchar la reunión", aviso=AV3)
d.h("Qué está pasando")
d.li(["El 26 de noviembre de 2026 la marea alta inundó la vía Antonio Gil y el sector de Concha de Perla. El agua llegó al pie de las edificaciones (fuente 1).",
      "Para el 21 de diciembre, el Inocar advirtió oleaje fuerte en la Costa y en Galápagos, con riesgo de erosión e inundaciones en playas y zonas bajas (fuente 2).",
      "En el sur de Isabela, las tortugas marinas anidan de diciembre a mayo. En Puerto Villamil, la comunidad ayuda a vigilar los nidos (fuente 3).",
      "Las iguanas marinas también ponen sus huevos en la playa del pueblo. El Parque Nacional ya cercó 400 metros cuadrados junto al malecón para protegerlas (fuente 4)."])
d.h("Qué se quiere resolver")
d.p("En la reunión simulada se habla de preparar un proyecto para construir un muro de contención a lo largo de la costa. **Un muro puede proteger la calle, pero también puede aumentar la pérdida de arena delante o a los costados.** Por eso se comparan otras opciones.")
d.h("Quién participa y qué le corresponde")
d.tabla(["Participante", "Persona ficticia", "Qué le corresponde"], [
 ["Municipio de Isabela", K3.A, "Regula el uso de las playas del cantón y construye la infraestructura de los espacios públicos (fuente 5)"],
 ["Parque Nacional Galápagos", K3.P, "Administra el Parque y la Reserva Marina. Emite las autorizaciones ambientales de las obras (fuente 6)"],
 ["Consejo de Gobierno", K3.L, "Planifica la provincia, dicta políticas de uso del suelo y coordina a las instituciones (fuente 7)"],
 ["Grupo local de conservación", K3.S, "Aporta información y observaciones. No autoriza obras"],
 ["Junta Ciudadana de Isabela", K3.R, "Lleva la voz de los vecinos. Opina y propone. No autoriza obras"]], [4.3, 3.3, 8.8])
d.h("Qué no se sabe todavía")
d.li(["Cuántos metros de playa se perdieron: no encontramos una medición publicada.", "Si existe un proyecto oficial de muro: no encontramos ninguno publicado.", "Cuánto mediría, cuánto costaría y quién lo pagaría.", "Si cada tramo está dentro del Parque o en la zona urbana. De eso depende parte del trámite."])
d.h("Fuentes")
d.li(["Diario El Universo, 26 de noviembre de 2026, con datos del ECU 911: eluniverso.com", "Ecuavisa, 18 de diciembre de 2026, con datos del Inocar: ecuavisa.com", "Parque Nacional Galápagos, seguimiento de la anidación de tortugas marinas: galapagos.gob.ec", "Parque Nacional Galápagos, protección de las áreas de anidación de iguanas marinas en Isabela: galapagos.gob.ec",
      "Código de Organización Territorial (COOTAD), artículo 55, literales g) y j).", "Ley de Régimen Especial de Galápagos, artículos 20 y 21, y delegación del Ministerio del Ambiente citada en el Registro Oficial de 2026.", "Ley de Régimen Especial de Galápagos, artículo 5."], num=True)
d.guardar("D3-contexto-isabela")

d = Doc("Transcripción de respaldo", f"Día 3 · Reunión simulada del {K3.FECHA}", aviso=AV3.split(" Los hechos")[0])
d.p("Úsala si tu cuenta no permite subir el audio, o para cotejar la transcripción que obtengas.")
for (p, x), s_ in zip(REUNION, MARCAS): d.p(f"**[{mm(s_)}] {p}:** {x}")
d.guardar("D3-transcripcion-respaldo")
d = Doc("Transcripción automática con errores", "Día 3 · Encuentra los 5 errores escuchando el audio", aviso=AV3.split(" Los hechos")[0])
d.p("Este texto imita lo que puede entregar una transcripción automática. Contiene **cinco errores** en nombres, fechas y negaciones.")
usados = 0
for (p, x), s_ in zip(REUNION, MARCAS):
    for a, b, _ in ERR:
        if a in x: x = x.replace(a, b); usados += 1
    d.p(f"**[{mm(s_)}] {p}:** {x}")
assert usados == 5, usados
d.h("Errores que encontré").paragraph_format.page_break_before = True; d.tabla(["Minuto", "Dice", "Debe decir"], [["", "", ""]] * 5, [2.4, 7, 7], alto=.9); d.guardar("D3-transcripcion-con-errores")

d = Doc("Acta de reunión interinstitucional", "BORRADOR · Plantilla", cab=SIM, aviso=False)
d.tabla(["Campo", "Contenido"], [["Acta N.º", PC], ["Tema", ""], ["Fecha", ""], ["Hora de inicio y cierre", ""], ["Modalidad", ""], ["Dirige la reunión", ""]], [5, 11.4])
d.h("Asistentes"); d.tabla(["Nombre", "Institución u organización"], [["", ""]] * 5, [7.2, 9.2], alto=.8)
for h, x in (("Orden del día", "[Los puntos que se anunciaron al empezar]"), ("Desarrollo resumido", "[Un párrafo por punto. Di quién aportó cada dato.]"), ("Acuerdos aprobados", "[Solo lo que se aceptó de forma expresa]"), ("Temas tratados que NO se aprobaron", "[Cada propuesta y por qué no se aprobó]")): d.h(h); d.p(x)
d.h("Compromisos").paragraph_format.page_break_before = True; d.tabla(["N.º", "Compromiso", "Responsable", "Fecha límite"], [[i, "", "", ""] for i in range(1, 5)], [1.3, 7.7, 3.7, 3.7], alto=1)
d.h("Pendientes y cierre"); d.p("[Lo que quedó por confirmar y la próxima reunión]"); d.h("Firmas"); d.tabla(["Nombre", "Firma"], [["", ""]] * 5, [8.2, 8.2], alto=1); d.guardar("D3-plantilla-acta")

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
ws.append(["Ej.", "Convocar a la reunión (ejemplo, bórralo)", "Lucía Andrade", "2026-12-18", "Correo enviado", "-", "Cumplido"])
for i in range(1, 5): ws.append([i])
cuerpo(ws, 2, 6, 7); lista(ws, "G2:G30", ["Pendiente", "En proceso", "Cumplido", "Vencido"])
for c in ws[2]: c.font = Font(name="Arial", size=10, italic=True, color="59565F")
for i in range(3, 7): ws.row_dimensions[i].height = 34
wb.save(R + "D3-matriz-compromisos.xlsx")

# ------------------------------------------------------------------ Día 4
import caso4 as K4, tablero as TB
AV4 = "Los operativos son simulados y no corresponden a embarcaciones ni personas reales. El Parque Nacional Galápagos no participó en su elaboración."
F4, E4 = K4.base()
wb = Workbook(); TB.hoja_base(wb.active, F4, False); wb.active.title = "Base"
ws = wb.create_sheet("Leeme"); ws.column_dimensions["A"].width = 105
for i, l in enumerate(["Base de operativos de control y vigilancia, 2026", AV4, "Trabaja sobre una copia. No borres registros: los problemas se marcan en una columna nueva.", "Hay 8 registros con algún problema. Encuéntralos antes de calcular.", "Para comparar: cifras reales de 2025, del informe de rendición de cuentas del Parque Nacional Galápagos"] + [f"{n}: {v:,}".replace(",", ".") for n, v in K4.REALES], 1):
    x = ws.cell(i, 1, l); x.font = Font(name="Arial", size=14 if i == 1 else 11, bold=i in (1, 5)); x.alignment = Alignment(wrap_text=True, vertical="top")
wb.save(R + "D4-base-operativos.xlsx")
with open(R + "D4-base-operativos.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f); w.writerow(K4.COLS); [w.writerow(["" if v is None else v for v in b]) for b in F4]
def recalcula(n): subprocess.run([sys.executable, os.path.join(os.path.dirname(os.environ["SOFFICE"]), "..", "recalc.py"), R + n, "90"], check=True, capture_output=True)
TB.excel(R + "D4-dashboard-terminado.xlsx"); recalcula("D4-dashboard-terminado.xlsx")
F5 = F4 + [K4.NUEVO + [None, None]]
TB.excel(R + "D5-dashboard-actualizado.xlsx", F5); recalcula("D5-dashboard-actualizado.xlsx")
open(R + "D4-codigo-sheets.txt", "w", encoding="utf-8").write(TB.sheets())

d = Doc("Guía del dashboard", "Día 4 · Google Sheets y Excel, paso a paso", aviso=AV4)
d.h("Las hojas del libro")
d.tabla(["Hoja", "Qué contiene"], [["Base", "Un operativo por fila. Las columnas L, M y N son fórmulas"], ["Calculos", "Los resultados que alimentan los gráficos. No se escribe aquí"], ["Cruces", "Operativos por isla y tipo de control. Infracciones por mes e isla"], ["Dashboard", "Los filtros, los indicadores y los gráficos"]], [3.6, 12.8])
d.h("Las fórmulas que lo hacen automático")
d.tabla(["Qué hace", "Fórmula"], [["Marca si un registro sirve", '=SI(CONTAR.SI(A$2:A2;A2)>1;"Repetido";SI(O(L2="";M2="";F2="";G2>F2);"Por confirmar";"Correcto"))'], ["Lee el filtro de isla", '=SI(Dashboard!B5="Todos";"*";Dashboard!B5)'], ["Cuenta operativos correctos de una isla", '=CONTAR.SI.CONJUNTO(Base!N2:N500;"Correcto";Base!L2:L500;"Isabela")'], ["Suma sus infracciones", '=SUMAR.SI.CONJUNTO(Base!G2:G500;Base!N2:N500;"Correcto";Base!L2:L500;"Isabela")'], ["Infracciones por cada 100 inspecciones", "=Infracciones/Inspecciones*100"]], [5.4, 11])
d.p("El asterisco significa «cualquier valor». Por eso el filtro «Todos» incluye todas las islas. Si una fórmula da error, prueba con coma en lugar de punto y coma.")
d.h("En Google Sheets: pegar el código")
d.li(["Importa la base en una hoja nueva. «Codigo» debe quedar en la celda A1.", "Abre Extensiones y luego Apps Script.", "Borra lo que haya, pega el código completo y guarda.", "Pulsa Ejecutar. La primera vez, Google pide permiso.", "Si aparece «Google no ha verificado esta aplicación», abre «Configuración avanzada» y continúa. Hazlo solo con un código que pediste tú y que trabaje únicamente en tu hoja.", "Vuelve a la hoja: verás las pestañas nuevas."], num=True)
d.h("En Excel: tabla dinámica con botones de filtro")
d.li(["Abre el archivo que te dio la IA y entra en la hoja «Base».", "Pulsa cualquier dato. Abre Insertar y luego Tabla dinámica. Acepta la hoja nueva.", "Lleva «Isla_limpia» a Filas, «Tipo_infraccion» a Columnas e «Infracciones» a Valores.", "Lleva «Revision» a Filtros y elige «Correcto».", "Con la tabla seleccionada, abre Insertar y luego Segmentación de datos. Marca «Mes» y «Tipo_control».", "Cuando agregues registros, pulsa Datos y luego Actualizar todo. Las tablas dinámicas de Excel no se actualizan solas; las fórmulas del dashboard, sí."], num=True)
d.h("Conectar el formulario")
d.p("Vincula el formulario a tu misma hoja. Después escribe esta fórmula en la celda **A152** de la Base:")
d.caja("=ARRAYFORMULA('Respuestas de formulario 1'!B2:J50)")
d.p("Si tu pestaña de respuestas tiene otro nombre, cámbialo en la fórmula. Las nueve preguntas deben estar en el mismo orden que las columnas A a I. **En Excel**, escribe el operativo nuevo directamente en la fila 152.")
d.h("Antes de usar una cifra"); d.li(["¿Qué filtros están activos?", "¿Cuántos registros quedaron fuera y por qué?", "¿Comparas cantidades o cantidades por cada 100 inspecciones?"])
d.guardar("D4-guia-dashboard", "solo")

d = Doc("Formulario de operativos", "Día 4 · Las 9 preguntas para Google Forms", aviso=AV4)
Q8 = [("Código del operativo", "Respuesta corta", "Codigo"), ("Fecha", "Fecha", "Fecha"), ("Isla", "Desplegable: " + ", ".join(K4.ISLAS), "Isla"), ("Tipo de control", "Desplegable: " + ", ".join(K4.CONTROLES), "Tipo_control"), ("Actividad revisada", "Desplegable: Pesca, Turismo, Carga", "Actividad"), ("Inspecciones realizadas", "Respuesta corta, validada como número", "Inspecciones"), ("Infracciones encontradas", "Respuesta corta, validada como número", "Infracciones"), ("Tipo de infracción", "Desplegable: Ninguna, " + ", ".join(K4.TIPOS), "Tipo_infraccion"), ("Estado del trámite", "Desplegable: " + ", ".join(K4.ESTADOS), "Estado_tramite")]
d.p("**No cambies el orden:** es el mismo de las columnas A a I de la base. Todas son obligatorias.")
d.tabla(["N.º", "Pregunta", "Tipo y opciones", "Columna"], [[i, *q] for i, q in enumerate(Q8, 1)], [1.2, 4.6, 7.4, 3.2])
d.p("No pidas el nombre ni la matrícula de la embarcación, ni datos de personas: no hacen falta para este seguimiento.")
d.h("El operativo que vas a enviar de prueba"); d.tabla(["Pregunta", "Respuesta"], [[q[0], v.strftime("%d/%m/%Y") if hasattr(v, "year") else v] for q, v in zip(Q8, K4.NUEVO)], [7, 9.4])
d.p("Después de enviarlo, el dashboard debe pasar de 145 a **146 operativos** y de 69 a **71 infracciones**."); d.guardar("D4-formulario-preguntas")

# ------------------------------------------------------------------ Día 5
R4, R5 = K4.resumen(F4), K4.resumen(F5); IS5 = K4.resumen(F5, isla="Isabela"); co = lambda v: str(v).replace(".", ",")
TRI = [sum(IS5["meses"][m][k] for m in ("Agosto", "Septiembre", "Octubre")) for k in ("insp", "inf")]
d = Doc("Lista del expediente integrado", "Día 5 · Proyecto final", aviso=AV4)
d.tabla(["Documento", "Sale de", "Revisado", "Falta"], [["Base revisada", "Registro de operativos", "", ""], ["Dashboard", "Base revisada", "", ""], ["Informe de resultados", "Dashboard", "", ""], ["Memorando de envío", "Informe", "", ""], ["Presentación de 5 diapositivas", "Informe", "", ""]], [5.6, 5, 2.6, 3.2], alto=1)
d.h("Prueba de consistencia"); d.p("Escribe el mismo dato como aparece en cada documento. Si no es idéntico, corrige desde el dashboard.")
d.tabla(["Dato", "Dashboard", "Informe o memorando", "Presentación"], [[x, "", "", ""] for x in ("Operativos contados", "Infracciones", "Infracciones por cada 100 inspecciones", "Isabela, por cada 100 inspecciones", "Trámites pendientes", "Decisión que se pide")], [5.8, 3.2, 4.1, 3.4], alto=1)
d.h("Mi exposición de 90 segundos"); d.tabla(["Tiempo", "Qué digo"], [["0 a 15 s · Situación", ""], ["15 a 60 s · Resultados", ""], ["60 a 90 s · Decisión que pido", ""]], [5, 11.4], alto=1.1); d.guardar("D5-lista-expediente")

INST, CIUDAD = "Dirección del Parque Nacional Galápagos", "Puerto Ayora"
SEC5 = [("1. Antecedentes", ["[Qué periodo se revisó y de dónde salen los datos.]"]), ("2. Objetivo", ["Informar los resultados de los operativos de control y vigilancia de [periodo] y proponer dónde reforzar el control."]),
        ("3. Metodología", ["Se revisó la base de operativos sin eliminar registros. Los registros repetidos o con datos por confirmar quedaron fuera del cálculo. [Cuántos registros se contaron y cuántos quedaron fuera.]", "Para comparar islas se usaron las infracciones por cada 100 inspecciones."]),
        ("4. Resultados", ["TABLA", "[Trámites pendientes y tipo de infracción más frecuente.]"]), ("5. Análisis", ["[Qué isla y qué meses destacan, con su comparación. Sin causas que la base no demuestre.]"]), ("6. Conclusiones", ["[Dos o tres conclusiones. Sin datos nuevos.]"]), ("7. Recomendaciones", ["[Qué hacer, quién y hasta qué fecha.]"]), ("8. Anexos", ["- [Dashboard de operativos]"])]
CB = dict(icab=["Isla", "Operativos", "Inspecciones", "Infracciones", "Por cada 100"], ianch=[4.8, 2.9, 2.9, 2.9, 2.9])
W0 = dict(CB, secs=SEC5, itabla=[[i] + ["[n]"] * 4 for i in K4.ISLAS + ["Total"]], mnum="Memorando Nro. [SIGLAS]-[AÑO]-[POR CONFIRMAR]-M")
d = nuevo("Formatos del Parque Nacional"); informe2(d, W0); memo(d, W0, False); d.guardar("D5-formatos-parque")
fila5 = lambda n, x: [n, x["op"], x["insp"], x["inf"], co(x["tasa"])]
W1 = dict(W0, fecha="08 de enero de 2027", inum="INFORME TÉCNICO Nro. [POR CONFIRMAR]-2027", idatos=[["Para", "[POR CONFIRMAR], Dirección del Parque Nacional Galápagos"], ["De", "Paula Rivas, responsable de Control y Vigilancia"], ["Asunto", "Resultados de los operativos de control de 2026"], ["Fecha", "8 de enero de 2027"]],
 itabla=[fila5(i, x) for i, x in R5["islas"].items()] + [fila5("Total", R5["total"])], ifirmas=[["Paula Rivas\nResponsable de Control y Vigilancia\n[Firma]", "[POR CONFIRMAR]\n[Cargo]\n[Firma]"]],
 mpara="[POR CONFIRMAR]\n\t**Dirección del Parque Nacional Galápagos**", masunto="Envío del informe de operativos de control de 2026", mfirma="Paula Rivas\n**RESPONSABLE DE CONTROL Y VIGILANCIA**", manexos="- Informe técnico\n- Dashboard de operativos", mcopia="[POR CONFIRMAR]", ini="pr",
 mcuerpo=["Para su conocimiento y fines pertinentes, remito el Informe Técnico Nro. [POR CONFIRMAR]-2027, correspondiente a los operativos de control de 2026.", f"Como resultado de la revisión, se contaron {R5['total']['op']} operativos y {R5['total']['inf']} infracciones: {co(R5['total']['tasa'])} por cada 100 inspecciones. Isabela registra {co(R5['islas']['Isabela']['tasa'])}, casi el doble del promedio general.", "Por lo expuesto, solicito se autorice reforzar el control en Isabela de agosto a octubre de 2027.", "Particular que comunico para los fines pertinentes."])
W1["1"] = ["Se revisaron los operativos de control y vigilancia de enero a diciembre de 2026 en Santa Cruz, San Cristóbal, Isabela y Floreana."]; W1["2"] = [SEC5[1][1][0].replace("[periodo]", "2026")]
W1["3"] = [SEC5[2][1][0].split(" [")[0] + f" La base tiene {len(F5)} registros: se contaron {R5['total']['op']} y quedaron fuera 5.", SEC5[2][1][1]]
W1["4"] = ["TABLA", f"Hay {R5['pend']} trámites pendientes. La infracción más frecuente es «Documentos vencidos», con {R5['tipos']['Documentos vencidos']} casos."]
W1["5"] = [f"Santa Cruz e Isabela tienen casi las mismas infracciones: {R5['islas']['Santa Cruz']['inf']} y {R5['islas']['Isabela']['inf']}. Sin embargo, Isabela tuvo cerca de la mitad de inspecciones.", f"De las {R5['islas']['Isabela']['inf']} infracciones de Isabela, {TRI[1]} ocurrieron entre agosto y octubre. La base no explica la causa."]
W1["6"] = ["Isabela registra la mayor cantidad de infracciones por cada 100 inspecciones.", "Más de la mitad se concentra en tres meses."]; W1["7"] = ["Reforzar el control en Isabela de agosto a octubre de 2027.", f"Cerrar los {R5['pend']} trámites pendientes. Responsable y fecha: [POR CONFIRMAR]."]; W1["8"] = ["- Dashboard de operativos"]
d = nuevo("Modelo resuelto del Día 5"); informe2(d, W1); memo(d, W1, False); d.guardar("Docente-D5-documentos-modelo")

d = Doc("Rúbrica de evaluación", "100 puntos · Aprobación sugerida: 70/100 y 80 % de asistencia", aviso=False)
d.tabla(["Criterio", "Puntos", "Logrado", "Por mejorar"], [["Prompts y veracidad", 20, "Usa los seis elementos y marca lo que falta", "Prompts vagos o datos inventados"], ["Documentos", 20, "Informe, memorando y oficio claros, con su formato", "Faltan secciones o no se sabe qué se pide"], ["Acta y audio", 20, "Distingue propuesta de acuerdo; 4 compromisos exactos", "Registra como aprobado lo que solo se propuso"], ["Datos y presentación", 30, "Dashboard con fórmulas y filtros, comparación correcta y 5 diapositivas", "Resultados escritos a mano o cifras que no se pueden rastrear"], ["Privacidad y proceso", 10, "Usa solo datos ficticios y guarda versiones", "Sube información real o no deja rastro"]], [4, 1.8, 5.6, 5]); d.guardar("D5-rubrica", "solo")

PRUEBA = [
("¿Qué hace una IA generativa cuando no tiene un dato?", ["Siempre avisa que no lo sabe", "Puede escribir algo que suena bien pero es falso", "Se detiene hasta tenerlo"], 1),
("¿Qué significa la «I» de R-O-C-I-F-V?", ["Idioma", "Insumos", "Intención"], 1),
("Falta la fecha en un oficio. ¿Qué escribes?", ["La fecha de hoy", "La que sugiera la IA", "[POR CONFIRMAR]"], 2),
("¿Qué puedes subir a un asistente en este taller?", ["Expedientes reales, si borro los nombres", "Solo el material ficticio", "Cualquier archivo interno"], 1),
("Alguien dice: «Propongo colocar piedras en la playa». Nadie responde. ¿Qué registras?", ["Un acuerdo", "Una propuesta, no un acuerdo", "Un compromiso"], 1),
("En una reunión se dice «el diez… no, perdón, el ocho». ¿Qué fecha vale?", ["El 10", "El 8", "Las dos"], 1),
("Dos islas tienen 28 infracciones. ¿Cómo sabes dónde hay más problemas?", ["Están iguales", "Comparo las infracciones por cada 100 inspecciones", "Elijo la isla más grande"], 1),
("A un registro le falta el número de inspecciones. ¿Qué haces?", ["Borro la fila", "Pongo cero", "Lo marco «Por confirmar» y no lo cuento"], 2),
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
caja(s, "Parque Nacional Galápagos · Ejercicio con datos simulados", .7, 4.9, 11, .6, 20, color=PR(0xE3, 0xD0, 0xF7)); caja(s, "[Tu nombre] · [Fecha]", .7, 5.6, 11, .5, 16, color=PR(0xE3, 0xD0, 0xF7))
s = lam("[Resultado general y qué isla destaca]", "Reemplaza los ceros con tus cifras: clic derecho en el gráfico, Editar datos.")
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
cd = CategoryChartData(number_format="0.0"); cd.categories = K4.ISLAS; cd.add_series("Por cada 100 inspecciones", (0, 0, 0, 0)); g = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(5.2), Inches(1.9), Inches(7.4), Inches(4.8), cd).chart
g.has_legend = False; g.has_title = False; g.value_axis.minimum_scale = 0; g.value_axis.has_major_gridlines = False; g.value_axis.tick_labels.font.size = g.category_axis.tick_labels.font.size = PPt(14); pl = g.plots[0]; pl.gap_width = 70; pl.has_data_labels = True; pl.data_labels.font.size = PPt(16); pl.data_labels.number_format = "0.0"; pl.data_labels.number_format_is_linked = False; pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END; pl.series[0].format.fill.solid(); pl.series[0].format.fill.fore_color.rgb = PR(0x9E, 6, 0xE4)
caja(s, "[0,0]", .7, 2.1, 4, 1.3, 66, True, PR(0x7A, 4, 0xB3)); caja(s, "infracciones por cada 100 inspecciones", .7, 3.6, 4, 1, 18); caja(s, "Operativos de 2026. [Cuántos registros quedaron fuera.]", .7, 5.6, 4, 1, 14, color=GRIS)
s = lam("[El hallazgo más importante, en una frase]", "Tres hallazgos: el dato y con qué se compara.")
for i in range(3): caja(s, f"[Dato {i+1}]", .7 + i*4.05, 2.1, 3.8, 1.5, 28, True, BLANCO, PR(0x7A, 4, 0xB3)); caja(s, "[Con qué se compara y qué significa]", .7 + i*4.05, 3.9, 3.8, 2, 18, relleno=LILA)
s = lam("[Qué proponemos, quién lo hace y cuándo]", "Si no conoces el responsable o la fecha, escribe [POR CONFIRMAR].")
tb = s.shapes.add_table(5, 3, Inches(.7), Inches(2), Inches(11.9), Inches(4.2)).table
for j, a in enumerate((6.4, 2.7, 2.8)): tb.columns[j].width = Inches(a)
for i in range(5):
    for j in range(3):
        c = tb.cell(i, j); c.text = ("Acción", "Responsable", "Fecha")[j] if i == 0 else "[ ]"; c.vertical_anchor = MSO_ANCHOR.MIDDLE; q = c.text_frame.paragraphs[0].runs[0]; q.font.size = PPt(18); q.font.bold = i == 0; q.font.color.rgb = BLANCO if i == 0 else PR(0x1A, 0x14, 0x26); c.fill.solid(); c.fill.fore_color.rgb = PR(0x3A, 0x11, 0x60) if i == 0 else (LILA if i % 2 else BLANCO)
s = lam("[La decisión que pido hoy]", "30 segundos. Di qué necesitas, de quién y para cuándo.")
caja(s, "[Qué se decide]", .7, 2.1, 11.9, 1.9, 30, True, BLANCO, PR(0x7A, 4, 0xB3)); caja(s, "Quién decide\n[Cargo]", .7, 4.3, 5.8, 1.7, 20, relleno=LILA); caja(s, "Para cuándo\n[Fecha]", 6.8, 4.3, 5.8, 1.7, 20, relleno=LILA)
pr.core_properties.title = "Plantilla de presentación ejecutiva"; pr.save(R + "D5-plantilla-presentacion.pptx")

# ------------------------------------------------------------------ Cuaderno y solucionario
d = Doc("Cuaderno del participante", "Taller virtual de IA aplicada a la gestión administrativa y la ofimática")
d.h("Cómo usar este cuaderno"); d.li(["Copia el prompt, reemplaza lo que está entre corchetes y adjunta el archivo que corresponda.", "Trabaja solo con el material ficticio del curso.", "Revisa cada respuesta con el documento original antes de usarla."])
d.tabla(["Día", "Tema", "Prompts"], [["1", "Primeros pasos y prompts", "P01 a P06"], ["2", "Informes, memorandos y oficios", "P07 a P13"], ["3", "De audio a acta y compromisos", "P14 a P20"], ["4", "Dashboard de control y vigilancia", "P21 a P25"], ["5", "Informe y presentación de resultados", "P26 a P30"]], [1.6, 10.4, 4.4])
T5 = {1: "Primeros pasos y prompts", 2: "Informes, memorandos y oficios", 3: "De audio a acta y compromisos", 4: "Dashboard de control y vigilancia", 5: "Informe y presentación de resultados"}
for dia in range(1, 6):
    h = d.h(f"Día {dia}. {T5[dia]}"); h.paragraph_format.page_break_before = True
    for p in (p for p in PROMPTS if p["dia"] == dia): d.h(f"{p['id']} · {p['titulo']}", 2); d.caja(p["texto"], tam=10)
h = d.h("Voces del audio"); d.p("La reunión simulada usa voces sintéticas de Piper: es_AR-daniela (datos OpenSLR 61, CC BY-SA 4.0), es_ES-sharvard (Universidad de Edimburgo, CC BY 3.0), es_ES-davefx (CC0), es_MX-ald (Unlicense) y es_MX-claude (Apache 2.0).", tam=9.5)
d.guardar("Cuaderno-del-participante", True)

pc = lambda a, b: f"{100*a/b:.1f} %".replace(".", ",")
d = Doc("Solucionario del docente", "No compartir con participantes", cab="LogicielAi · SOLO DOCENTES", aviso=False)
d.h("Día 1. Antecedentes"); d.li(["**Contradicción:** los albergues abiertos en Santa Cruz aparecen como 3 y como 4. El informe n.º 160 de Gestión de Riesgos registra 3; un cuarto, en el Colegio Nacional Galápagos, cerró el 4 de noviembre.", "**Opinión, no hecho:** en San Cristóbal la gente está «mucho más tranquila».", "**Sin confirmar:** el día de la próxima reunión, la compra de dos tabletas y quién pide a los municipios las cifras por isla.", "**Con fuente:** 24 eventos, 8442 personas impactadas, 3310 viviendas afectadas, la emergencia en Santa Cruz, los 189 litros por metro cuadrado, las cañadas de San Cristóbal y la vía Antonio Gil en Isabela."])
d.h("Día 2. Archivo central"); d.p(f"**Totales:** {T2['filas']} filas, {T2['exp']} expedientes, {T2['listos']} listos, {T2['corregir']} por corregir y {T2['espera']} que todavía no se transfieren. Tomás dice 40 porque cuenta una fila repetida.")
d.tabla(["Expediente", "Resultado", "Novedad"], [[f["num"], e[0].capitalize(), e[1]] for f, e in zip(F2, R2) if e[0] != "LISTO"] + [[c[0], "Sin inventariar", f"Está en la caja {c[1]} y no en el inventario"] for c in X2], [4, 3.6, 8.8])
d.li(["**Debe decir [POR CONFIRMAR]:** los números de los tres documentos, el nombre y el cargo de quien dirige el Parque Nacional, el nombre de quien firma el oficio y el plazo de respuesta.", "**No se puede afirmar:** que sean 40 expedientes, que los que faltan estén en Santa Cruz ni que el archivo central esté lleno.", "**Preguntas que la guía no responde:** los días para resolver diferencias, quién paga las cajas y qué hacer si se pierde un expediente que nunca se prestó.",
      f"**Isabela:** {T3['exp']} expedientes, {T3['listos']} listos, {T3['corregir']} por corregir y {T3['espera']} que todavía no se transfiere."])
d.h("Día 3. Errores de la transcripción"); d.tabla(["Dice", "Debe decir"], [[b, f"{a}. {n}"] for a, b, n in ERR], [7.4, 9])
d.h("Compromisos correctos", 2); d.tabla(["N.º", "Compromiso", "Responsable", "Fecha"], [[i, a, b, c] for i, (a, b, c, _) in enumerate(COMPROMISOS, 1)], [1.2, 7.4, 3.3, 4.5])
d.p("**No se aprobó:** construir el muro ni colocar piedras en la playa. **Solo fue una idea:** la caminata con la comunidad. **Sin fecha, no es compromiso:** la ayuda de Esteban para revisar el documento. **Acuerdos:** no informar longitudes ni costos hasta tener el plano, y comparar tres opciones: muro, recuperación de la duna y reposición de arena. **Por confirmar:** quién paga los estudios y la fecha de la próxima reunión.")
d.h("Día 4. Registros con problemas"); d.tabla(["Código", "Columna", "Problema"], [list(e) for e in E4], [2.4, 3.4, 10.6])
d.tabla(["Isla", "Operativos", "Inspecciones", "Infracciones", "Por cada 100"], [fila5(i, x) for i, x in R4["islas"].items()] + [fila5("Total", R4["total"])], [4.8, 2.9, 2.9, 2.9, 2.9])
d.li([f"**Se cuentan 145 de 150.** Quedan fuera un repetido y cuatro por confirmar. Los tres nombres de isla mal escritos se corrigen con la fórmula y sí se cuentan.", f"**Trámites pendientes:** {R4['pend']}. **Isabela, de agosto a octubre:** {TRI[1]} de sus {R4['islas']['Isabela']['inf']} infracciones.", f"**Después del formulario:** {R5['total']['op']} operativos, {R5['total']['inf']} infracciones y {co(R5['total']['tasa'])} por cada 100. Isabela sube a {co(R5['islas']['Isabela']['tasa'])} y los pendientes, a {R5['pend']}.", "**Error común:** decir que Santa Cruz es el mayor problema porque tiene más infracciones. También tiene casi el doble de inspecciones.", "**No se puede afirmar:** por qué hay más infracciones en Isabela. La base no lo dice."])
d.h("Día 5. Prueba"); d.tabla(["Pregunta", "Respuesta"], [[i, f"{'abc'[k]}) {o[k]}"] for i, (_, o, k) in enumerate(PRUEBA, 1)], [2.6, 13.8])
d.guardar("Docente-solucionario")

for n in a_pdf: subprocess.run([sys.executable, os.environ["SOFFICE"], "--headless", "--convert-to", "pdf", "--outdir", R, R + n + ".docx"], check=True, capture_output=True)
for b in borrar: os.remove(b)
import zipfile
for dia in range(1, 6):
    with zipfile.ZipFile(R + f"Dia-{dia}-materiales.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(R)):
            if f.startswith(f"D{dia}-"): z.write(R + f, f)
json.dump(dict(dia4=R4, dia5=R5, prueba=PRUEBA), open("contenido/aula/cifras.json", "w"), ensure_ascii=False, indent=1)
