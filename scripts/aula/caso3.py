"""Datos del Día 3: reunión simulada sobre la erosión de la playa de Puerto Villamil, en Isabela.
Las personas y lo que dicen son inventados. Los hechos con fuente están en D3-contexto-isabela.docx."""
L, A, P, S, R = "Lucía Andrade", "Andrés Molina", "Paula Rivas", "Esteban Lara", "Rosa Cedeño"
ROLES = {L: "Consejo de Gobierno", A: "Municipio de Isabela, obras públicas", P: "Parque Nacional Galápagos", S: "Grupo local de conservación", R: "Junta Ciudadana de Isabela"}
FECHA = "martes 22 de diciembre de 2026"
REUNION = [
 (L,"Buenos días a todos. Hoy es martes veintidós de diciembre de dos mil veintiséis y son las nueve de la mañana. Soy Lucía Andrade, del Consejo de Gobierno. Esta reunión es virtual y se graba con el consentimiento de los cinco participantes. Por favor, preséntense."),
 (A,"Buenos días. Andrés Molina, de obras públicas del Municipio de Isabela."),
 (P,"Buenos días. Paula Rivas, del Parque Nacional Galápagos."),
 (S,"Hola, buenos días. Esteban Lara, de un grupo local de conservación."),
 (R,"Buenos días. Rosa Cedeño, de la Junta Ciudadana de Isabela."),
 (L,"Gracias. Tenemos tres puntos: qué está pasando en la playa de Puerto Villamil, la propuesta de un muro de contención y los siguientes pasos. Andrés, empecemos por la playa."),
 (A,"El mar está llegando más adentro. El veintiséis de noviembre la marea inundó la vía Antonio Gil y el sector de Concha de Perla. En algunos tramos vemos menos arena que antes, pero todavía no tenemos mediciones."),
 (R,"Los vecinos estamos preocupados. El agua ya llegó al pie de las edificaciones. Por eso pedimos que se construya el muro a lo largo de la costa."),
 (L,"¿Ya sabemos cuántos metros mediría el muro y cuánto costaría?"),
 (A,"Todavía no. Sin un plano con medidas, cualquier cifra sería inventada."),
 (L,"De acuerdo. Entonces no se informa ninguna longitud ni ningún costo hasta tener el plano. ¿Para cuándo lo tendrías?"),
 (A,"Me comprometo a entregar el plano de los tramos afectados el diez de enero. No, perdón, el diez es domingo. Lo entrego el viernes ocho de enero."),
 (L,"Queda para el viernes ocho de enero. Paula, ¿qué debemos considerar desde el Parque Nacional?"),
 (P,"Dos cosas. Primero, una obra en la costa necesita autorización ambiental antes de empezar. Segundo, las tortugas marinas anidan entre diciembre y mayo, y las iguanas marinas también ponen sus huevos en esa playa. Puedo enviar la lista de requisitos ambientales y el mapa de las zonas de anidación el lunes once de enero."),
 (L,"Perfecto, Paula. Requisitos y mapa para el lunes once. Esteban, adelante."),
 (S,"Un muro puede proteger la calle, pero también puede hacer que se pierda más arena delante o a los costados. Pido comparar otras opciones, como recuperar la vegetación de la duna o reponer arena."),
 (A,"Me parece bien, siempre que el muro siga entre las opciones."),
 (L,"Entonces lo acordamos así: el proyecto comparará tres opciones, que son el muro, la recuperación de la duna y la reposición de arena. ¿Están de acuerdo?"),
 (P,"De acuerdo."),
 (R,"De acuerdo, pero no podemos esperar tanto. Yo propongo colocar piedras en la playa esta misma semana, para proteger los negocios."),
 (P,"Entiendo la urgencia, pero estamos en temporada de anidación y no hay autorización. Hoy no lo podemos aprobar."),
 (L,"Tienes razón. La colocación de piedras no queda aprobada. Se puede volver a tratar cuando exista un informe técnico, pero hoy no hay acuerdo sobre ese punto."),
 (R,"Entendido. Queda solo como propuesta. Lo que sí puedo hacer es entregar la lista de casas y negocios afectados, con las fechas en que entró el agua. La tengo para el miércoles trece de enero."),
 (L,"Muy bien. Lista de casas y negocios afectados para el miércoles trece."),
 (S,"Yo puedo ayudar a revisar el documento. También había pensado en organizar una caminata por la playa con la comunidad."),
 (L,"Gracias, Esteban. La caminata queda como una idea para otra reunión. No la registremos como acuerdo. Por mi parte, me comprometo a preparar el borrador del perfil del proyecto, con las tres opciones, para el viernes veintidós de enero."),
 (A,"Lucía, ¿quién va a pagar los estudios?"),
 (L,"Todavía no está definido. En el borrador irá por confirmar."),
 (L,"Repaso los compromisos. Andrés entrega el plano de los tramos afectados el viernes ocho de enero. Paula envía los requisitos ambientales y el mapa de anidación el lunes once. Rosa entrega la lista de casas y negocios el miércoles trece. Y yo presento el borrador del perfil el viernes veintidós. ¿Alguna observación?"),
 (A,"Ninguna."),
 (R,"Todo claro."),
 (S,"Solo recordar que hoy no se aprobó construir el muro ni colocar piedras."),
 (L,"Así es, y constará en el acta. Hoy acordamos comparar opciones, no construir. La próxima reunión todavía no tiene fecha; la confirmaremos por correo. Son las nueve y treinta. Gracias a todos."),
]
COMPROMISOS = [
 ("Entregar el plano de los tramos afectados, con medidas",A,"Viernes 8 de enero de 2027","Plano entregado"),
 ("Enviar los requisitos ambientales y el mapa de las zonas de anidación",P,"Lunes 11 de enero de 2027","Lista y mapa enviados"),
 ("Entregar la lista de casas y negocios afectados, con fechas",R,"Miércoles 13 de enero de 2027","Lista entregada"),
 ("Presentar el borrador del perfil del proyecto, con las tres opciones",L,"Viernes 22 de enero de 2027","Borrador del perfil"),
]
# (texto original, texto con error, explicación)
ERRORES = [
 ("Andrés Molina, de obras públicas", "Andrés Medina, de obras públicas", "Apellido cambiado: es Molina, no Medina."),
 ("El veintiséis de noviembre la marea", "El dieciséis de noviembre la marea", "La inundación fue el 26 de noviembre, no el 16."),
 ("Lo entrego el viernes ocho de enero", "Lo entrego el viernes diez de enero", "La fecha válida es el viernes 8; el 10 es domingo."),
 ("La colocación de piedras no queda aprobada", "La colocación de piedras queda aprobada", "Se perdió el «no»: colocar piedras NO se aprobó."),
 ("La tengo para el miércoles trece de enero", "La tengo para el miércoles tres de enero", "Es el miércoles 13."),
]
if __name__ == "__main__":
    import datetime as d
    for x, w in (((2026,12,22),1),((2027,1,8),4),((2027,1,10),6),((2027,1,11),0),((2027,1,13),2),((2027,1,22),4)): assert d.date(*x).weekday() == w, x
    for a, b, _ in ERRORES: assert sum(a in t for _, t in REUNION) == 1, a
    print(sum(len(t.split()) for _, t in REUNION), "palabras")
