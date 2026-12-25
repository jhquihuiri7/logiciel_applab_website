"""Datos del caso ficticio. Todos los materiales salen de aquí para que coincidan entre sí."""
T, E, D, M = "Tomás Vera", "Elena Ruiz", "Diego Paredes", "Marina Salas"
N, C, S = "Isla Norte", "Isla Centro", "Isla Sur"
# ID, isla, actividad, responsable, meta, ejecutado, gasto, estado
BASE = [
 ("A-01",N,"Digitalizar expedientes de atención",T,400,360,1800,"En ejecución"),
 ("A-02",N,"Capacitar al personal de ventanilla",D,25,25,620,"Finalizada"),
 ("A-03",N,"Actualizar el inventario de archivo",T,300,210,540,"En ejecución"),
 ("A-04",N,"Instalar señalética de atención",E,12,12,480,"Finalizada"),
 ("A-05","norte ","Publicar guías de trámites",D,10,7,350,"En ejecución"),
 ("A-06",N,"Encuestar a usuarios",D,150,96,300,"En ejecución"),
 ("A-07",N,"Depurar documentos duplicados",T,500,180,410,"Retrasada"),
 ("A-08",N,"Realizar talleres comunitarios",D,8,6,720,"En ejecución"),
 ("A-09",N,"Revisar formularios en papel",E,20,20,90,"Finalizada"),
 ("A-10",N,"Mantener equipos de cómputo",T,18,9,860,"Retrasada"),
 ("A-11",C,"Digitalizar expedientes de atención",T,450,430,1950,"En ejecución"),
 ("A-12",C,"Encuestar a usuarios",D,180,None,340,"En ejecución"),
 ("A-13",C,"Capacitar al personal de ventanilla",D,30,30,700,"Finalizada"),
 ("A-14",C,"Actualizar el inventario de archivo",T,350,322,610,"En ejecución"),
 ("A-15",C,"Instalar señalética de atención",E,15,15,590,"Finalizada"),
 ("A-16","ISLA CENTRO","Publicar guías de trámites",D,12,12,420,"Finalizada"),
 ("A-17",C,"Depurar documentos duplicados",T,480,400,395,"En ejecución"),
 ("A-18",C,"Realizar talleres comunitarios",D,10,9,810,"En ejecución"),
 ("A-19",C,"Habilitar punto de consulta digital",E,0,0,0,"No iniciada"),
 ("A-20",C,"Mantener equipos de cómputo",T,22,20,930,"En ejecución"),
 ("A-21",S,"Digitalizar expedientes de atención",T,350,140,1320,"Retrasada"),
 ("A-22",S,"Capacitar al personal de ventanilla",D,20,16,510,"En ejecución"),
 ("A-23",S,"Actualizar el inventario de archivo","",250,95,380,"Retrasada"),
 ("A-24",S,"Instalar señalética de atención",E,10,6,390,"En ejecución"),
 ("A-25",S,"Publicar guías de trámites",D,8,3,260,"Retrasada"),
 ("A-26",S,"Encuestar a usuarios",D,120,54,240,"Retrasada"),
 ("A-27",N,"Realizar talleres comunitarios",D,8,6,720,"En ejecución"),
 ("A-28",S,"Realizar talleres comunitarios",D,6,3,560,"En ejecución"),
 ("A-29",S,"Revisar formularios en papel",E,18,18,85,"Finalizada"),
 ("A-30",S,"Mantener equipos de cómputo",T,14,0,0,"No iniciada"),
]
def isla(v): 
    v=v.strip().lower().replace("isla ","")
    return {"norte":N,"centro":C,"sur":S}[v]
PROBLEMAS = [
 ("A-05","Isla","Texto escrito de otra forma: «norte »"),
 ("A-12","Ejecutado","Vacío: falta el dato de encuestas"),
 ("A-16","Isla","Texto escrito de otra forma: «ISLA CENTRO»"),
 ("A-19","Meta","Meta en cero: no se puede dividir"),
 ("A-23","Responsable","Vacío: no consta quién responde"),
 ("A-27","Fila completa","Posible duplicado de A-08"),
]
def resumen():
    r={}
    for i in (N,C,S):
        f=[b for b in BASE if isla(b[1])==i]
        r[i]=dict(n=len(f),meta=sum(b[4] for b in f),ejec=sum(b[5] or 0 for b in f),gasto=sum(b[6] for b in f))
    t={k:sum(v[k] for v in r.values()) for k in("n","meta","ejec","gasto")}
    est={}
    for b in BASE: est[b[7]]=est.get(b[7],0)+1
    return r,t,est
if __name__=="__main__": 
    r,t,e=resumen(); print(r,t,e,{k:round(v["ejec"]/v["meta"],4) for k,v in r.items()},t["ejec"]/t["meta"])
    m=[b[5]/b[4] for b in BASE if b[4] and b[5] is not None]; print("promedio simple",sum(m)/len(m))
