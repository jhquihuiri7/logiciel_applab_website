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
# Reunión simulada: (persona, texto)
REUNION = [
 (M,"Buenos días a todos. Hoy es lunes nueve de noviembre de dos mil veintiséis y son las nueve de la mañana. Soy Marina Salas, coordinadora del Plan de Modernización de la Institución Alfa. Esta reunión es virtual y se graba con el consentimiento de los cuatro participantes. Por favor, preséntense."),
 (T,"Buenos días. Tomás Vera, técnico de campo."),
 (E,"Buenos días. Elena Ruiz, del área administrativa y financiera."),
 (D,"Hola, buenos días. Diego Paredes, de comunicación y atención ciudadana."),
 (M,"Gracias. Tenemos tres puntos: el avance de la matriz de actividades, la compra de escáneres y las comunicaciones de cierre. Empecemos con el avance. Tomás, adelante."),
 (T,"La matriz tiene treinta actividades registradas en las tres islas. Isla Centro es la que mejor avanza. En Isla Sur tenemos retrasos, sobre todo en la digitalización de expedientes. El mantenimiento de equipos en Isla Sur todavía no ha empezado."),
 (M,"¿Ya podemos informar el porcentaje de avance global?"),
 (T,"Todavía no. Hay tres registros con datos incompletos: en uno falta la cantidad ejecutada, en otro la meta está en cero y en otro no consta el responsable. Prefiero no dar un porcentaje hasta completarlos."),
 (M,"De acuerdo. Entonces no se informa ningún porcentaje hasta tener la matriz completa. ¿Para cuándo la tendrías?"),
 (T,"Me comprometo a entregar la matriz completa el quince de noviembre. No, perdón, el quince es domingo. La entrego el viernes trece de noviembre."),
 (M,"Queda para el viernes trece de noviembre. Elena, ¿cómo estamos con el gasto?"),
 (E,"El gasto está registrado por actividad, pero falta cotejarlo con las facturas. Puedo enviar el consolidado de gasto, ya revisado, el lunes dieciséis de noviembre."),
 (M,"Perfecto, Elena. Consolidado de gasto para el lunes dieciséis. Pasemos al segundo punto."),
 (T,"Yo propongo comprar dos escáneres para Isla Sur. Con eso podríamos recuperar el retraso de la digitalización."),
 (E,"Entiendo la necesidad, pero no tenemos cotizaciones ni confirmación de presupuesto. Hoy no lo podemos aprobar."),
 (M,"Tienes razón. La compra de los escáneres no queda aprobada. Se puede volver a tratar cuando existan cotizaciones, pero hoy no hay acuerdo sobre ese punto."),
 (T,"Entendido. Queda solo como propuesta."),
 (M,"Tercer punto, comunicaciones. Diego, por favor."),
 (D,"Necesitamos informar a los usuarios sobre el nuevo formulario de seguimiento. Puedo preparar el borrador del comunicado, con lenguaje sencillo, para el miércoles dieciocho de noviembre."),
 (M,"Aprobado. Borrador del comunicado para el miércoles dieciocho. Que no incluya cifras de avance."),
 (D,"Correcto, sin cifras. También había pensado en ampliar el horario de atención en diciembre, pero eso todavía tendría que conversarlo con el equipo."),
 (M,"Bien, eso queda como una idea para otra reunión. No lo registremos como acuerdo. Por mi parte, me comprometo a enviar el oficio a la Institución Beta, para pedir el uso de su sala de capacitación, el viernes veinte de noviembre."),
 (E,"Marina, ¿el oficio necesita algún dato de mi área?"),
 (M,"Sí, el número de participantes. Todavía no lo tenemos, así que en el borrador irá por confirmar."),
 (E,"De acuerdo."),
 (M,"Repaso los compromisos. Tomás entrega la matriz completa el viernes trece de noviembre. Elena envía el consolidado de gasto el lunes dieciséis. Diego presenta el borrador del comunicado el miércoles dieciocho. Y yo envío el oficio a la Institución Beta el viernes veinte. ¿Alguna observación?"),
 (T,"Ninguna."),
 (D,"Todo claro."),
 (E,"Solo recordar que la compra de escáneres no se aprobó."),
 (M,"Así es, y constará en el acta. La próxima reunión todavía no tiene fecha; la confirmaremos por correo. Son las nueve y treinta. Gracias a todos."),
]
COMPROMISOS = [
 ("Entregar la matriz de actividades completa",T,"Viernes 13 de noviembre de 2026","Matriz con los tres registros completos"),
 ("Enviar el consolidado de gasto revisado",E,"Lunes 16 de noviembre de 2026","Consolidado cotejado con facturas"),
 ("Presentar el borrador del comunicado, sin cifras de avance",D,"Miércoles 18 de noviembre de 2026","Borrador del comunicado"),
 ("Enviar el oficio a la Institución Beta para pedir su sala de capacitación",M,"Viernes 20 de noviembre de 2026","Oficio enviado"),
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
    r,t,e=resumen(); print(r,t,e,{k:round(v["ejec"]/v["meta"],4) for k,v in r.items()},t["ejec"]/t["meta"]); print(sum(len(x.split()) for _,x in REUNION))
    m=[b[5]/b[4] for b in BASE if b[4] and b[5] is not None]; print("promedio simple",sum(m)/len(m))
