"""Datos del Día 2: expedientes simulados que pasan de las oficinas al archivo central."""
import random
from datetime import date, timedelta
CORTE = date(2027, 1, 5)
LIMITE = date(2025, 1, 5)  # Dos años en el archivo de gestión (Regla Técnica Nacional, art. 11).
TER, DIS = "Gestión de Territorio, Ambiente y Riesgos", "Gestión Distrital de Santa Cruz e Isabela"
# Serie: (código, acceso, años en gestión, años en central, destino, valor). Plazos inventados para practicar.
SERIES = {
 "Informes técnicos territoriales": ("ITT", "Público", 2, 13, "Conservación", "Administrativo"),
 "Informes de gestión de riesgos": ("IGR", "Público", 2, 13, "Conservación", "Administrativo"),
 "Correspondencia institucional": ("COR", "Público", 2, 5, "Eliminación", "Administrativo"),
 "Autorizaciones de ingreso de vehículos": ("AIV", "Público", 2, 8, "Eliminación", "Legal"),
 "Trámites de residencia": ("RES", "Confidencial", 2, 13, "Conservación", "Legal"),
}
DESC = {
 "ITT": ["Informe de límite urbano", "Informe de uso de suelo rural", "Inspección de predio en zona agrícola", "Informe de cartografía base", "Revisión de plan de ordenamiento"],
 "IGR": ["Evaluación de riesgo por oleaje", "Inspección después de lluvias intensas", "Informe de amenaza de inundación", "Simulacro de evacuación por tsunami"],
 "COR": ["Oficios recibidos", "Oficios enviados", "Memorandos internos"],
 "AIV": ["Solicitud de reemplazo de vehículo", "Solicitud de ingreso de motocicleta eléctrica", "Solicitud de ingreso de maquinaria"],
 "RES": ["Trámite de residencia temporal", "Trámite de residencia permanente", "Renovación de residencia temporal"],
}
COLS = ["N.º", "Sección documental", "Subsección documental", "Serie documental", "N.º de expediente", "Descripción", "Fecha de apertura", "Fecha de cierre", "Valor documental", "Acceso", "Años en gestión", "Años en central", "Destino final", "N.º de fojas", "Tomo", "Caja", "Soporte", "Ubicación"]

def _base(semilla, grupos, pre=""):
    z, filas, sec = random.Random(semilla), [], {}
    for secc, sub, serie, n, caja in grupos:
        cod, acc, g, c, des, val = SERIES[serie]
        for _ in range(n):
            anio = z.choice([2021, 2022, 2022, 2023])
            sec[cod, anio] = sec.get((cod, anio), 0) + 1
            ap = date(anio, 1, 10) + timedelta(days=z.randrange(300)); ci = ap + timedelta(days=z.randrange(45, 330))
            filas.append(dict(secc=secc, sub=sub, serie=serie, num=f"{cod}-{pre}{anio}-{sec[cod, anio]:03d}", desc=DESC[cod][(sec[cod, anio] + anio) % len(DESC[cod])], ap=ap, ci=ci, val=val, acc=acc, g=g, c=c, des=des, fojas=z.randrange(18, 196), tomo="1/1", caja=caja, sop="Papel", ubi=f"Est. {(caja + 1)//2} · Band. {1 + caja % 3}"))
    return filas

def _cotejo(filas, distintas, faltan, extra):
    out, vistos = [], set()
    for f in filas:
        if f["num"] in vistos or f["num"] in faltan: continue
        vistos.add(f["num"]); out.append([f["num"], f["caja"], distintas.get(f["num"], f["fojas"]), ""])
    for num, caja, fo in extra: out.append([num, caja, fo, "Está en la caja. No tiene carátula"])
    return sorted(out, key=lambda x: (x[1], x[0]))

def principal():
    F = _base(7, [(TER, "San Cristóbal", "Informes técnicos territoriales", 9, 1), (TER, "San Cristóbal", "Informes de gestión de riesgos", 8, 2), (TER, "San Cristóbal", "Correspondencia institucional", 6, 3),
                  (DIS, "Santa Cruz", "Autorizaciones de ingreso de vehículos", 8, 4), (DIS, "Santa Cruz", "Trámites de residencia", 8, 5)])
    # Cuatro expedientes cerrados hace menos de dos años.
    for i, (d, m) in zip((3, 12, 26, 35), ((14, 3), (2, 6), (21, 8), (9, 10))): F[i]["ci"] = date(2025, m, d); F[i]["desc"] += " (con ampliación)"
    F[19]["ci"] = None                                                     # sin fecha de cierre
    F[28]["ap"], F[28]["ci"] = F[28]["ci"], F[28]["ap"]                    # fechas invertidas
    F[33]["acc"] = F[37]["acc"] = "Público"                               # residencia marcada como pública
    for i in (5, 14): F[i]["desc"] += ", con copia enviada al Parque Nacional Galápagos"
    dist = {F[1]["num"]: F[1]["fojas"] - 12, F[10]["num"]: F[10]["fojas"] + 5, F[24]["num"]: F[24]["fojas"] - 3}
    faltan = {F[5]["num"], F[14]["num"]}
    F.insert(23, dict(F[21]))                                              # fila repetida
    return F, _cotejo(F, dist, faltan, [("AIV-2023-009", 4, 47)])

def isabela():
    F = _base(21, [(DIS, "Isabela", "Autorizaciones de ingreso de vehículos", 6, 1), (DIS, "Isabela", "Trámites de residencia", 6, 2)], "ISA-")
    F[2]["ci"] = date(2025, 5, 16); F[8]["acc"] = "Público"
    return F, _cotejo(F, {F[4]["num"]: F[4]["fojas"] - 7}, set(), [])

def revisar(F, C):
    """Estado y novedad de cada fila, con el mismo criterio que explica la clase."""
    cot = {c[0]: c for c in C}; vistos, out = set(), []
    for f in F:
        n = f["num"]
        if n in vistos: out.append(("REPETIDO", "El número ya aparece en otra fila")); continue
        vistos.add(n); m = []
        if f["ci"] is None: m.append("No tiene fecha de cierre")
        elif f["ci"] < f["ap"]: m.append("El cierre es anterior a la apertura")
        if n not in cot: m.append("No está en la caja")
        elif cot[n][2] != f["fojas"]: m.append(f"El inventario dice {f['fojas']} fojas y se contaron {cot[n][2]}")
        if f["acc"] != SERIES[f["serie"]][1]: m.append("Debe ser de acceso confidencial")
        reciente = f["ci"] and f["ci"] > LIMITE and f["ci"] >= f["ap"]
        if reciente: assert not m; out.append(("NO TRANSFERIR", "Se cerró hace menos de dos años"))
        elif m: assert len(m) == 1, (n, m); out.append(("CORREGIR", m[0]))
        else: out.append(("LISTO", ""))
    extra = [c for c in C if c[0] not in vistos]
    return out, extra

def totales(F, C):
    r, extra = revisar(F, C); k = lambda e: sum(x[0] == e for x in r)
    return dict(filas=len(F), exp=len(F) - k("REPETIDO"), listos=k("LISTO"), corregir=k("CORREGIR"), espera=k("NO TRANSFERIR"), repetidos=k("REPETIDO"), extra=len(extra), cotejo=len(C))

if __name__ == "__main__":
    for x in (principal, isabela):
        F, C = x(); print(totales(F, C)); r, e = revisar(F, C)
        for f, s in zip(F, r):
            if s[0] != "LISTO": print(f["num"], f["desc"], f["ap"], f["ci"], s)
        print(e)
