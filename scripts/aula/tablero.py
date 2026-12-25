"""Dashboard del Día 4. De las mismas fórmulas salen el libro de Excel y el código de Google Sheets."""
import json, re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.formatting.rule import ColorScaleRule
from openpyxl.worksheet.datavalidation import DataValidation
import caso4 as K
FIN = 500
rg = lambda c: f"Base!${c}$2:${c}${FIN}"
CALC = {  # columnas que se agregan a la Base; {f} es la fila
 "L": ("Isla_limpia", '=IF(C{f}="","",IF(ISNUMBER(SEARCH("cruz",C{f})),"Santa Cruz",IF(ISNUMBER(SEARCH("crist",C{f})),"San Cristóbal",IF(ISNUMBER(SEARCH("isab",C{f})),"Isabela",IF(ISNUMBER(SEARCH("flor",C{f})),"Floreana","")))))'),
 "M": ("Mes", '=IF(ISNUMBER(B{f}),CHOOSE(MONTH(B{f}),' + ",".join(f'"{m}"' for m in K.MESES) + '),"")'),
 "N": ("Revision", '=IF(A{f}="","",IF(COUNTIF(A$2:A{f},A{f})>1,"Repetido",IF(OR(L{f}="",M{f}="",F{f}="",G{f}>F{f}),"Por confirmar","Correcto")))'),
}
ISLA, MES, TIPO, EST = "$O$3", "$O$4", "$O$5", "$O$6"
FIL = [("B5", "Isla", K.ISLAS), ("E5", "Mes", K.MESES), ("H5", "Tipo de control", K.CONTROLES), ("K5", "Estado del trámite", K.ESTADOS)]
def cond(isla=ISLA, mes=MES, tipo=TIPO, est=EST, extra=""):
    return f'{rg("N")},"Correcto",{rg("L")},{isla},{rg("M")},{mes},{rg("D")},{tipo},{rg("I")},{est}{extra}'
cuenta = lambda **k: f"COUNTIFS({cond(**k)})"
suma = lambda c, **k: f"SUMIFS({rg(c)},{cond(**k)})"
# Hoja Calculos: {celda: valor}
CA = {"A1": "Por mes", "A2": "Mes", "B2": "Operativos", "C2": "Infracciones", "E1": "Por isla", "E2": "Isla", "F2": "Operativos", "G2": "Inspecciones", "H2": "Infracciones", "I2": "Por cada 100 inspecciones", "K1": "Por tipo de infracción", "K2": "Tipo", "L2": "Infracciones", "N1": "Filtros", "N2": "Filtro", "O2": "Criterio"}
for i, m in enumerate(K.MESES, 3): CA[f"A{i}"] = m; CA[f"B{i}"] = "=IF(OR({m}=\"*\",{m}=A{i}),{c},0)".format(m=MES, i=i, c=cuenta(mes=f"$A{i}")); CA[f"C{i}"] = "=IF(OR({m}=\"*\",{m}=A{i}),{c},0)".format(m=MES, i=i, c=suma("G", mes=f"$A{i}"))
for i, s in enumerate(K.ISLAS, 3):
    v = lambda x: "=IF(OR({m}=\"*\",{m}=E{i}),{c},0)".format(m=ISLA, i=i, c=x)
    CA[f"E{i}"] = s; CA[f"F{i}"] = v(cuenta(isla=f"$E{i}")); CA[f"G{i}"] = v(suma("F", isla=f"$E{i}")); CA[f"H{i}"] = v(suma("G", isla=f"$E{i}")); CA[f"I{i}"] = f"=IF(G{i}=0,0,H{i}/G{i}*100)"
for i, t in enumerate(K.TIPOS, 3): CA[f"K{i}"] = t; CA[f"L{i}"] = "=" + suma("G", extra=f',{rg("H")},$K{i}')
for i, (c, n, _) in enumerate(FIL, 3): CA[f"N{i}"] = n; CA[f"O{i}"] = f'=IF(Dashboard!${c[0]}${c[1:]}="Todos","*",Dashboard!${c[0]}${c[1:]})'
KPI = [("B", "Operativos", "=SUM(Calculos!B3:B14)", "0"), ("D", "Inspecciones", "=SUM(Calculos!G3:G6)", "#,##0"), ("F", "Infracciones", "=SUM(Calculos!H3:H6)", "0"), ("H", "Por cada 100 inspecciones", "=IF(D8=0,0,F8/D8*100)", "0.0"),
       ("J", "Trámites pendientes", f'=IF(OR(Calculos!{EST}="*",Calculos!{EST}="Por notificar"),COUNTIFS({cond(est=chr(34)+"Por notificar"+chr(34)).replace("$O$","Calculos!$O$")}),0)+IF(OR(Calculos!{EST}="*",Calculos!{EST}="En trámite"),COUNTIFS({cond(est=chr(34)+"En trámite"+chr(34)).replace("$O$","Calculos!$O$")}),0)', "0"),
       ("L", "Registros por revisar", f'=COUNTIF({rg("N")},"Por confirmar")+COUNTIF({rg("N")},"Repetido")', "0")]
TAB = {"H27": "Isla", "I27": "Operativos", "J27": "Inspecciones", "K27": "Infracciones", "L27": "Por cada 100"}
for i in range(4):
    for a, b in zip("HIJKL", "EFGHI"): TAB[f"{a}{28+i}"] = f"=Calculos!{b}{3+i}"
TAB |= {"H32": "Total", "I32": "=SUM(I28:I31)", "J32": "=SUM(J28:J31)", "K32": "=SUM(K28:K31)", "L32": "=IF(J32=0,0,K32/J32*100)"}
fijo = f'{rg("N")},"Correcto"'
CR = {"A1": "Operativos por isla y tipo de control", "A2": "Isla", "E2": "Total", "A9": "Infracciones por mes e isla", "A10": "Mes", "F10": "Total"}
for j, t in enumerate(K.CONTROLES): CR["BCD"[j] + "2"] = t
for i, s in enumerate(K.ISLAS, 3):
    CR[f"A{i}"] = s; CR[f"E{i}"] = f"=SUM(B{i}:D{i})"
    for c in "BCD": CR[f"{c}{i}"] = f'=COUNTIFS({fijo},{rg("L")},$A{i},{rg("D")},{c}$2)'
CR["A7"] = "Total"
for c in "BCDE": CR[f"{c}7"] = f"=SUM({c}3:{c}6)"
for j, s in enumerate(K.ISLAS): CR["BCDE"[j] + "10"] = s
for i, m in enumerate(K.MESES, 11):
    CR[f"A{i}"] = m; CR[f"F{i}"] = f"=SUM(B{i}:E{i})"
    for c in "BCDE": CR[f"{c}{i}"] = f'=SUMIFS({rg("G")},{fijo},{rg("M")},$A{i},{rg("L")},{c}$10)'
CR["A23"] = "Total"
for c in "BCDEF": CR[f"{c}23"] = f"=SUM({c}11:{c}22)"
LEE = ["Dashboard de control y vigilancia", "Ejercicio de capacitación. Los 150 operativos son simulados y no corresponden a embarcaciones ni personas reales.", "", "1. Entra en la hoja «Dashboard» y elige una opción en los cuatro filtros morados.", "2. Los indicadores, los gráficos y la tabla cambian solos: todo son fórmulas.", "3. Para agregar un operativo, escríbelo en la primera fila vacía de la hoja «Base», en las columnas A a K.", "4. No escribas en las columnas L, M y N de la «Base» ni en «Calculos» o «Cruces».",
       "", "Un registro cuenta solo si la columna Revision dice «Correcto». Quedan fuera los repetidos y los que tienen un dato por confirmar.", "", "Para comparar: cifras reales de 2025 del informe de rendición de cuentas del Parque Nacional Galápagos"] + [f"{n}: {v:,}".replace(",", ".") for n, v in K.REALES]

MOR, LIL, OSC = "9E06E4", "F5F0FC", "3A1160"
rell = lambda h: PatternFill("solid", fgColor=h)
fu = lambda t=10, b=False, c="1A1426": Font(name="Arial", size=t, bold=b, color=c)
CE = Alignment(horizontal="center", vertical="center", wrap_text=True)
def hoja_base(ws, filas, completa):
    cols = K.COLS + ([v[0] for v in CALC.values()] if completa else [])
    for j, c in enumerate(cols, 1):
        x = ws.cell(1, j, c); x.font = fu(10, True, "FFFFFF"); x.fill = rell(OSC if j < 12 else MOR); x.alignment = CE; ws.column_dimensions[x.column_letter].width = [11, 18, 16, 14, 13, 14, 13, 22, 16, 8, 11, 16, 13, 15][j-1]
    for f in filas: ws.append(f)
    n = FIN if completa else len(filas) + 1
    for i in range(2, n + 1):
        if completa:
            for c, (_, t) in CALC.items(): ws[f"{c}{i}"] = t.format(f=i)
        for j in range(1, len(cols) + 1): x = ws.cell(i, j); x.font = fu(); x.alignment = Alignment(horizontal="left" if j in (3, 8) else "center")
        ws.cell(i, 2).number_format = "yyyy-mm-dd"
    ws.row_dimensions[1].height = 28; ws.freeze_panes = "B2"; ws.auto_filter.ref = f"A1:{'N' if completa else 'K'}{n}"
def tabla(ws, zona, cab, tot=None):
    for f in ws[zona]:
        for x in f: x.font = fu(); x.alignment = CE; x.border = Border(bottom=Side(style="thin", color="D9CDE9"))
        f[0].alignment = Alignment(horizontal="left", vertical="center")
    for x in ws[cab][0]: x.font = fu(10, True, "FFFFFF"); x.fill = rell(OSC); x.alignment = CE
    if tot:
        for x in ws[tot][0]: x.font = fu(10, True); x.fill = rell(LIL)
def grafico(g, titulo, ancho, alto, color, num="0"):
    g.title = titulo; g.legend = None; g.title.overlay = False; g.roundedCorners = False; g.width, g.height = ancho, alto; g.x_axis.delete = g.y_axis.delete = False; g.y_axis.majorGridlines = None; g.y_axis.scaling.min = 0; g.y_axis.number_format = num
    g.series[0].graphicalProperties.solidFill = color; g.gapWidth = 55
    g.dataLabels = DataLabelList(); g.dataLabels.showVal = True; g.dataLabels.numFmt = num
    for k in ("showSerName", "showCatName", "showLegendKey", "showPercent"): setattr(g.dataLabels, k, False)
def excel(ruta, filas=None):
    filas = filas or K.base()[0]; w = Workbook(); d = w.active; d.title = "Dashboard"; b = w.create_sheet("Base"); c = w.create_sheet("Cruces"); k = w.create_sheet("Calculos"); l = w.create_sheet("Leeme")
    hoja_base(b, filas, True)
    for h, m in ((k, CA), (c, CR), (d, TAB)):
        for ce, v in m.items(): h[ce] = v
    tabla(k, "A2:C14", "A2:C2"); tabla(k, "E2:I6", "E2:I2"); tabla(k, "K2:L6", "K2:L2"); tabla(k, "N2:O6", "N2:O2")
    for x in ("A1", "E1", "K1", "N1"): k[x].font = fu(12, True)
    for i in range(3, 7): k[f"I{i}"].number_format = "0.0"
    for a, n in zip("ABCDEFGHIJKLMNO", (13, 12, 13, 3, 16, 12, 13, 13, 16, 3, 24, 13, 3, 20, 16)): k.column_dimensions[a].width = n
    tabla(c, "A2:E7", "A2:E2", "A7:E7"); tabla(c, "A10:F23", "A10:F10", "A23:F23"); c["A1"].font = c["A9"].font = fu(13, True)
    for z in ("B3:D6", "B11:E22"): c.conditional_formatting.add(z, ColorScaleRule(start_type="min", start_color="FFFFFF", end_type="max", end_color="C77BF0"))
    for a, n in zip("ABCDEF", (18, 15, 15, 15, 15, 12)): c.column_dimensions[a].width = n
    # Dashboard
    d.column_dimensions["A"].width = 2
    for a in "BCDEFGHIJKLM": d.column_dimensions[a].width = 13.5
    d.column_dimensions["H"].width = 16
    for i in range(1, 44):
        for j in range(1, 15): d.cell(i, j).fill = rell("FFFFFF")
    def une(z, v=None, f=None, r=None, a=CE):
        d.merge_cells(z); x = d[z.split(":")[0]]
        if v is not None: x.value = v
        if f: x.font = f
        x.alignment = a
        if r:
            for q in d[z]:
                for y in q: y.fill = rell(r)
        return x
    une("B1:M1", "Control y vigilancia · Parque Nacional Galápagos", fu(20, True, "FFFFFF"), OSC); une("B2:M2", "Ejercicio con 150 operativos simulados de 2026. Elige una opción en cada filtro.", fu(10, False, "59565F"))
    for (ce, n, ops), z in zip(FIL, ("B{0}:D{0}", "E{0}:G{0}", "H{0}:J{0}", "K{0}:M{0}")):
        une(z.format(4), n, fu(10, True, "59565F")); une(z.format(5), "Todos", fu(13, True, "FFFFFF"), MOR)
        v = DataValidation(type="list", formula1='"' + ",".join(["Todos"] + ops) + '"', allow_blank=False, showErrorMessage=True); d.add_data_validation(v); v.add(ce)
    for (a, n, f, nf), a2 in zip(KPI, "CEGIKM"):
        une(f"{a}7:{a2}7", n, fu(9.5, True, "59565F"), LIL); x = une(f"{a}8:{a2}8", f, fu(24, True, "7A04B3"), LIL); x.number_format = nf
    bl = Side(style="thick", color="FFFFFF")
    for i in (4, 5, 7, 8):
        for a in ("EHK" if i < 6 else "DFHJL"): d[f"{a}{i}"].border = Border(left=bl)
    for i, h in ((1, 38), (4, 20), (5, 28), (7, 22), (8, 44)): d.row_dimensions[i].height = h
    une("H26:L26", "Comparación por isla", fu(12, True), a=Alignment(horizontal="left")); tabla(d, "H27:L32", "H27:L27", "H32:L32")
    for i in range(28, 33): d[f"L{i}"].number_format = "0.0"
    for ce, G, tit, dat, cat, col, nf in (("B10", BarChart, "Operativos por mes", ("B", 14), "A", "CDB3E8", "0"), ("H10", BarChart, "Infracciones por cada 100 inspecciones", ("I", 6), "E", MOR, "0.0"), ("B26", BarChart, "Infracciones por tipo", ("L", 6), "K", OSC, "0")):
        g = G(); o = lambda s: ord(s) - 64; g.add_data(Reference(k, min_col=o(dat[0]), min_row=3, max_row=dat[1])); g.set_categories(Reference(k, min_col=o(cat), min_row=3, max_row=dat[1])); g.type = "bar" if ce == "B26" else "col"
        if ce == "B26": g.x_axis.scaling.orientation = "maxMin"
        grafico(g, tit, 15.6 if ce[0] == "B" else 16, 7.6, col, nf); d.add_chart(g, ce)
    for i, t in enumerate(LEE, 1): l.cell(i, 1, t).font = fu(15 if i == 1 else 11, i in (1, 11)); l.cell(i, 1).alignment = Alignment(wrap_text=True, vertical="top")
    l.column_dimensions["A"].width = 105
    for h in (d, c, k, l): h.sheet_view.showGridLines = False
    d.page_setup.orientation = "landscape"; d.page_setup.fitToWidth = 1; d.page_setup.fitToHeight = 1; d.sheet_properties.pageSetUpPr.fitToPage = True; d.print_area = "A1:M42"
    w.save(ruta)

def pc(f):
    """Las hojas de Google aceptan punto y coma en cualquier configuración regional."""
    return "".join(t if i % 2 else t.replace(",", ";") for i, t in enumerate(re.split(r'("[^"]*")', f))) if isinstance(f, str) and f.startswith("=") else f
def sheets():
    J = lambda x: json.dumps(x, ensure_ascii=False)
    mapa = lambda m: "{\n" + ",\n".join(f"    {J(c)}: {J(pc(v))}" for c, v in m.items()) + "\n  }"
    return f'''/**
 * Dashboard de control y vigilancia (ejercicio con datos simulados).
 * Cómo usarlo: en tu hoja de Google, abre Extensiones > Apps Script, borra lo que haya,
 * pega todo este código, guarda y ejecuta la función crearDashboard.
 * Solo trabaja en esta hoja. No cambia tus datos de las columnas A a K.
 */
const FIN = {FIN};
const OSCURO = "#{OSC}", MORADO = "#{MOR}", LILA = "#{LIL}";

function crearDashboard() {{
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const base = libro.getSheetByName("Base") || libro.getSheets()[0];
  if (String(base.getRange("A1").getValue()).trim() !== "Codigo") throw new Error("La primera hoja debe tener la base, con «Codigo» en la celda A1.");
  base.setName("Base");
  ["Dashboard", "Cruces", "Calculos", "Dinamica"].forEach(function (n) {{ const h = libro.getSheetByName(n); if (h) libro.deleteSheet(h); }});
  prepararBase(base);
  const tablero = libro.insertSheet("Dashboard", 0);
  const cruces = libro.insertSheet("Cruces", 2);
  const calculos = libro.insertSheet("Calculos", 3);
  escribir(calculos, CALCULOS); escribir(cruces, CRUCES);
  formatoCalculos(calculos); formatoCruces(cruces);
  armarTablero(tablero, calculos);
  tablaDinamica(libro, base);
  libro.setActiveSheet(tablero);
}}

function escribir(hoja, celdas) {{
  Object.keys(celdas).forEach(function (c) {{
    const v = celdas[c];
    if (String(v).charAt(0) === "=") hoja.getRange(c).setFormula(v); else hoja.getRange(c).setValue(v);
  }});
}}

function prepararBase(base) {{
  if (base.getMaxRows() < FIN) base.insertRowsAfter(base.getMaxRows(), FIN - base.getMaxRows());
  if (base.getMaxColumns() < 14) base.insertColumnsAfter(base.getMaxColumns(), 14 - base.getMaxColumns());
  base.getRange("L1:N1").setValues([[{", ".join(J(v[0]) for v in CALC.values())}]]);
{chr(10).join(f"  base.getRange({J(c + '2:' + c)} + FIN).setFormula({J(pc(t.format(f=2)))});" for c, (_, t) in CALC.items())}
  base.getRange("A1:K1").setBackground(OSCURO).setFontColor("#ffffff").setFontWeight("bold");
  base.getRange("L1:N1").setBackground(MORADO).setFontColor("#ffffff").setFontWeight("bold");
  base.getRange("B2:B" + FIN).setNumberFormat("yyyy-mm-dd");
  base.setFrozenRows(1);
}}

function encabezado(rango) {{ rango.setBackground(OSCURO).setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center").setWrap(true); }}
function total(rango) {{ rango.setBackground(LILA).setFontWeight("bold"); }}
function escala(hoja, zonas) {{
  hoja.setConditionalFormatRules(zonas.map(function (z) {{
    return SpreadsheetApp.newConditionalFormatRule().setGradientMinpoint("#ffffff").setGradientMaxpoint("#c77bf0").setRanges([hoja.getRange(z)]).build();
  }}));
}}

function formatoCalculos(h) {{
  ["A2:C2", "E2:I2", "K2:L2", "N2:O2"].forEach(function (z) {{ encabezado(h.getRange(z)); }});
  h.getRange("I3:I6").setNumberFormat("0.0");
  h.setColumnWidth(11, 170); h.setColumnWidth(14, 140);
}}

function formatoCruces(h) {{
  h.setHiddenGridlines(true);
  ["A2:E2", "A10:F10"].forEach(function (z) {{ encabezado(h.getRange(z)); }});
  ["A7:E7", "A23:F23"].forEach(function (z) {{ total(h.getRange(z)); }});
  ["A1", "A9"].forEach(function (c) {{ h.getRange(c).setFontSize(13).setFontWeight("bold"); }});
  h.getRange("B3:E7").setHorizontalAlignment("center"); h.getRange("B11:F23").setHorizontalAlignment("center");
  h.setColumnWidth(1, 150); h.setColumnWidths(2, 5, 115);
  escala(h, ["B3:D6", "B11:E22"]);
}}

function unir(h, zona, valor, tam, color, fondo) {{
  const r = h.getRange(zona).merge();
  if (String(valor).charAt(0) === "=") r.setFormula(valor); else r.setValue(valor);
  r.setFontSize(tam).setFontColor(color).setFontWeight("bold").setHorizontalAlignment("center").setVerticalAlignment("middle").setWrap(true);
  if (fondo) r.setBackground(fondo);
  return r;
}}

function armarTablero(h, calculos) {{
  h.setHiddenGridlines(true);
  h.setColumnWidth(1, 16); h.setColumnWidths(2, 12, 96);
  h.setRowHeight(1, 52); h.setRowHeight(5, 38); h.setRowHeight(8, 58);
  unir(h, "B1:M1", "Control y vigilancia · Parque Nacional Galápagos", 20, "#ffffff", OSCURO);
  unir(h, "B2:M2", "Ejercicio con operativos simulados de 2026. Elige una opción en cada filtro.", 10, "#59565f").setFontWeight("normal");
  FILTROS.forEach(function (f) {{
    unir(h, f.titulo, f.nombre, 10, "#59565f");
    const regla = SpreadsheetApp.newDataValidation().requireValueInList(["Todos"].concat(f.opciones), true).setAllowInvalid(false).build();
    unir(h, f.celda, "Todos", 13, "#ffffff", MORADO);
    h.getRange(f.celda.split(":")[0]).setDataValidation(regla);
  }});
  INDICADORES.forEach(function (k) {{
    unir(h, k.titulo, k.nombre, 10, "#59565f", LILA);
    unir(h, k.celda, k.formula, 24, "#7a04b3", LILA).setNumberFormat(k.formato);
  }});
  escribir(h, COMPARACION);
  h.getRange("H26").setValue("Comparación por isla").setFontSize(12).setFontWeight("bold");
  encabezado(h.getRange("H27:L27")); total(h.getRange("H32:L32"));
  h.getRange("I28:L32").setHorizontalAlignment("center"); h.getRange("L28:L32").setNumberFormat("0.0");
  grafico(h, calculos, Charts.ChartType.COLUMN, "A2:B14", "Operativos por mes", "#cdb3e8", 10, 2);
  grafico(h, calculos, Charts.ChartType.COLUMN, ["E2:E6", "I2:I6"], "Infracciones por cada 100 inspecciones", MORADO, 10, 8);
  grafico(h, calculos, Charts.ChartType.BAR, "K2:L6", "Infracciones por tipo", OSCURO, 26, 2);
}}

function grafico(h, datos, tipo, zonas, titulo, color, fila, columna) {{
  let g = h.newChart().setChartType(tipo).setNumHeaders(1);
  [].concat(zonas).forEach(function (z) {{ g = g.addRange(datos.getRange(z)); }});
  h.insertChart(g.setPosition(fila, columna, 0, 0)
    .setOption("title", titulo).setOption("legend", {{ position: "none" }}).setOption("colors", [color])
    .setOption("width", 565).setOption("height", 310).build());
}}

/** Tabla dinámica con un filtro propio (segmentación). */
function tablaDinamica(libro, base) {{
  const h = libro.insertSheet("Dinamica", 4);
  const datos = base.getRange("A1:N" + FIN);
  h.getRange("A1").setValue("Tabla dinámica: infracciones por isla y tipo").setFontSize(13).setFontWeight("bold");
  const t = h.getRange("A6").createPivotTable(datos);
  t.addRowGroup(12);
  t.addColumnGroup(8);
  t.addPivotValue(7, SpreadsheetApp.PivotTableSummarizeFunction.SUM).setDisplayName("Infracciones");
  t.addFilter(14, SpreadsheetApp.newFilterCriteria().setVisibleValues(["Correcto"]).build());
  const s = h.insertSlicer(datos, 2, 1);
  s.setTitle("Tipo de control").setColumnFilterCriteria(4, SpreadsheetApp.newFilterCriteria().whenCellNotEmpty().build());
}}

const FILTROS = [
{",{0}".format(chr(10)).join(f"  {{ nombre: {J(n)}, titulo: {J(z.format(4))}, celda: {J(z.format(5))}, opciones: {J(o)} }}" for (c, n, o), z in zip(FIL, ("B{0}:D{0}", "E{0}:G{0}", "H{0}:J{0}", "K{0}:M{0}")))}
];
const INDICADORES = [
{",{0}".format(chr(10)).join(f"  {{ nombre: {J(n)}, titulo: {J(f'{a}7:{b}7')}, celda: {J(f'{a}8:{b}8')}, formato: {J(nf)}, formula: {J(pc(f))} }}" for (a, n, f, nf), b in zip(KPI, "CEGIKM"))}
];
const COMPARACION = {mapa(TAB)};
const CALCULOS = {mapa(CA)};
const CRUCES = {mapa(CR)};
'''
if __name__ == "__main__":
    import sys; excel(sys.argv[1]); open(sys.argv[2], "w").write(sheets())
