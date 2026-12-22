# Aula del curso (/curso-ia/aula)

## Abrirla

Hoy el aula está abierta: sin `AULA_CODIGO`, cualquiera con el enlace entra como participante.

Para que pida código, define en Vercel estos valores largos y distintos, vuelve a desplegar y cámbialos en cada edición:

- `AULA_CODIGO`: el que envías a cada persona inscrita y verificada. Al definirlo, el aula se cierra para los demás.
- `AULA_CODIGO_DOCENTE`: agrega las notas de cada paso, el solucionario y la base resuelta. Se escribe en `/curso-ia/aula?docente`, también con el aula abierta.

Sin `AULA_CODIGO_DOCENTE`, nadie ve el material docente en producción. En las vistas previas de Vercel y en tu computadora se abre sin código.

## Dar la clase

- Avanza con clic, flechas, barra espaciadora o un control de presentaciones. `F` abre la pantalla completa.
- El botón de notas muestra qué decir en cada paso. Al compartir pantalla, usa la pantalla completa: ahí no aparecen.
- «Ir a la práctica» sale de la pantalla completa y baja a los ejercicios del tema.

## Cambiar contenido

- Textos, notas, tiempos y ejercicios: `src/components/aula/dias.ts`.
- Animaciones: `src/components/aula/escenas.tsx` (una por tema, lienzo de 800 × 600).
- Tutoriales guiados: `src/components/aula/recorridos-datos.ts`.
- Prompts: `contenido/aula/prompts.json`.
- Archivos descargables: `contenido/aula/recursos`. Se generan con `scripts/aula/generar.py` a partir de `scripts/aula/caso.py`, para que las cifras coincidan en todos. Si reemplazas uno a mano, conserva el nombre.

## Privacidad del material

El código protege las descargas del sitio. Si el repositorio de GitHub es público, cualquiera puede verlas ahí, incluido el solucionario: ponlo en privado antes de vender el curso.
