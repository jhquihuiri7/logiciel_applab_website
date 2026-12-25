"""Datos de los días 4 y 5: operativos simulados de control y vigilancia del Parque Nacional Galápagos."""
import random
from datetime import date, timedelta
ISLAS = ["Santa Cruz", "San Cristóbal", "Isabela", "Floreana"]
MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
CONTROLES = ["Marino", "Muelle", "Terrestre"]
ACTIVIDADES = {"Marino": ["Pesca", "Turismo"], "Muelle": ["Pesca", "Turismo", "Carga"], "Terrestre": ["Turismo", "Carga"]}
TIPOS = ["Documentos vencidos", "Sin permiso", "Zona no autorizada", "Equipo no permitido"]
ESTADOS = ["No aplica", "Por notificar", "En trámite", "Cerrado"]
COLS = ["Codigo", "Fecha", "Isla", "Tipo_control", "Actividad", "Inspecciones", "Infracciones", "Tipo_infraccion", "Estado_tramite", "Horas", "Equipo"]
# Cifras reales de 2025: informe de rendición de cuentas del Parque Nacional Galápagos. Solo como referencia.
REALES = [("Operativos de control en la Reserva Marina", 782), ("Controles en muelles", 1613), ("Actas de inspección", 1938), ("Infracciones registradas", 77)]

def base():
    z = random.Random(892); f = []
    for isla, n, tasa in (("Santa Cruz", 62, .042), ("San Cristóbal", 45, .034), ("Isabela", 30, .062), ("Floreana", 12, .02)):
        for _ in range(n):
            d = date(2026, 1, 3) + timedelta(days=z.randrange(359)); t = z.choices(CONTROLES, (4, 4, 2))[0]
            insp = z.randrange(4, 14); p = tasa * (2.2 if isla == "Isabela" and d.month in (8, 9, 10) else 1)
            inf = min(3, sum(z.random() < p for _ in range(insp)))
            tipo = z.choices(TIPOS, (5, 3, 3, 1))[0] if inf else "Ninguna"
            est = z.choices(ESTADOS[1:], (2, 4, 6))[0] if inf else "No aplica"
            f.append([d, isla, t, z.choice(ACTIVIDADES[t]), insp, inf, tipo, est, z.randrange(2, 9), f"Equipo {z.choice('ABCD')}"])
    f.sort(key=lambda x: x[0]); f = [[f"OP-{i:03d}"] + x for i, x in enumerate(f, 1)]
    err = []
    def cambia(cond, col, val, txt):
        k = next(i for i, x in enumerate(f) if cond(x) and x[0] not in [e[0] for e in err]); f[k][col] = val(f[k]) if callable(val) else val; err.append((f[k][0], COLS[col], txt)); return k
    cambia(lambda x: x[2] == "Santa Cruz" and x[1].month == 2, 2, "Sta. Cruz", "La isla está escrita de otra forma: «Sta. Cruz»")
    cambia(lambda x: x[2] == "San Cristóbal" and x[1].month == 3, 2, "san cristobal", "La isla está escrita de otra forma: «san cristobal»")
    cambia(lambda x: x[2] == "Isabela" and x[1].month == 5, 2, "ISABELA ", "La isla está escrita de otra forma: «ISABELA »")
    cambia(lambda x: x[1].month == 4 and x[6] == 0, 1, "mediados de abril", "La fecha es un texto: «mediados de abril»")
    cambia(lambda x: x[1] != "mediados de abril" and x[1].month == 6 and x[6] == 0, 5, None, "Falta el número de inspecciones")
    cambia(lambda x: x[1] != "mediados de abril" and x[1].month == 7 and x[6] == 0 and x[2] == "Santa Cruz", 2, None, "Falta la isla")
    k = cambia(lambda x: x[1] != "mediados de abril" and x[1].month == 9 and x[6] == 1 and x[2] == "Santa Cruz" and x[5] < 10, 6, lambda x: x[5] + 10, "Hay más infracciones que inspecciones")
    k = next(i for i, x in enumerate(f) if x[1] != "mediados de abril" and x[1].month == 11 and x[6] == 1)
    f.insert(k + 1, f[k][:]); err.append((f[k][0], "Fila completa", "El código está repetido"))
    return f, sorted(err)

def limpia(v):
    v = (v or "").lower()
    return "Santa Cruz" if "cruz" in v else "San Cristóbal" if "crist" in v else "Isabela" if "isab" in v else "Floreana" if "flor" in v else ""
def revision(f):
    vistos, out = set(), []
    for x in f:
        r = "Repetido" if x[0] in vistos else "Por confirmar" if not limpia(x[2]) or not isinstance(x[1], date) or x[5] is None or x[6] > x[5] else "Correcto"
        vistos.add(x[0]); out.append(r)
    return out
def resumen(f, isla=None, mes=None, tipo=None, estado=None):
    ok = [x for x, r in zip(f, revision(f)) if r == "Correcto"]
    ok = [x for x in ok if (not isla or limpia(x[2]) == isla) and (not mes or MESES[x[1].month - 1] == mes) and (not tipo or x[3] == tipo) and (not estado or x[8] == estado)]
    s = lambda g, c: sum(x[c] for x in g)
    por = lambda g: dict(op=len(g), insp=s(g, 5), inf=s(g, 6), tasa=int(1000 * s(g, 6) / s(g, 5) + .5) / 10 if s(g, 5) else 0)
    return dict(total=por(ok), pend=sum(x[8] in ("Por notificar", "En trámite") for x in ok), islas={i: por([x for x in ok if limpia(x[2]) == i]) for i in ISLAS},
                meses={m: por([x for x in ok if MESES[x[1].month - 1] == m]) for m in MESES}, tipos={t: s([x for x in ok if x[7] == t], 6) for t in TIPOS})
NUEVO = ["OP-150", date(2026, 12, 30), "Isabela", "Muelle", "Pesca", 10, 2, "Documentos vencidos", "En trámite"]  # el operativo que entra por el formulario

if __name__ == "__main__":
    f, e = base(); r = resumen(f); from collections import Counter
    print(len(f), Counter(revision(f)), r["total"], r["pend"]); print(r["islas"]); print({m: (v["op"], v["inf"]) for m, v in r["meses"].items()}); print(r["tipos"]); [print(x) for x in e]
    i = resumen(f, isla="Isabela")["meses"]; print({m: (v["op"], v["insp"], v["inf"]) for m, v in i.items()}, f[-1][0])
