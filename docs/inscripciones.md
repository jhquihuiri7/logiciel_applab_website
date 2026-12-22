# Inscripciones y pagos de /curso-ia

## Configuración (una sola vez)

Escribe las claves tú mismo en Vercel (Settings > Environment Variables, entorno Production). No van en GitHub ni por chat.
La lista completa está en `.env.example`.

1. **Neon.** En Vercel > Storage, crea una base Neon y conéctala al proyecto. Vercel agrega `DATABASE_URL`. Las tablas se crean solas.
2. **Redis.** En Vercel > Storage, crea una base Upstash Redis. Vercel agrega `KV_REST_API_URL` y `KV_REST_API_TOKEN`. No la reemplaces con inscripciones activas: firma los enlaces de resultado.
3. **Turnstile.** En Cloudflare, crea un widget para `www.logicielapplab.com`. Copia `TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`.
4. **Payphone.** En Payphone Developer, crea una aplicación de tipo **WEB**:
   - dominio: `https://www.logicielapplab.com`
   - URL de respuesta: `https://www.logicielapplab.com/api/pagos/payphone/retorno`
   - copia `PAYPHONE_TOKEN` y `PAYPHONE_STORE_ID`. Empieza en ambiente de pruebas.
   - opcional: pide a Payphone activar la notificación externa con `https://www.logicielapplab.com/api/pagos/payphone/NotificacionPago`.
5. **Panel.** Define `PANEL_CLAVE` con una contraseña de 12 caracteres o más.
6. **Cuenta bancaria** (solo para transferencia). Llena las variables `BANCO_…`.
7. Vuelve a desplegar.

Mientras falte algo, el sitio no falla: oculta la forma de pago incompleta o, si no hay ninguna, invita a inscribirse por WhatsApp. El panel dice qué variable falta.

## Uso diario: /curso-ia/inscritos

- **Sin verificar** (amarillo): abre el comprobante, revisa la cuenta y pulsa «Marcar verificado».
- **Por revisar** (rojo): compara con Payphone Business antes de decidir.
- **Pago en proceso** (gris): la persona está pagando. Si abandona, pasa a «Cancelado».
- «Cancelar inscripción» libera el correo para inscribirse otra vez. No devuelve dinero. También sirve con un pago en proceso; si Payphone confirma ese cobro después, la inscripción pasa sola a «Verificado».
- «Descargar Excel» baja la lista completa. Contiene datos personales: guárdala en un lugar privado.
- Antes de vender, borra los pagos de prueba desde el editor SQL de Neon.

## Cambiar precio o fecha

- Cierre de inscripciones: `CIERRE_INSCRIPCIONES` y `CIERRE_TEXTO` en `src/lib/inscripcion/publico.ts`.
- Fechas y horario de clases: `CLASES`, en el mismo archivo.
- Precio: `PRECIO_TEXTO` en `publico.ts` y `MONTO` en `config.ts` (en centavos: base + IVA = total).

## Pruebas

Necesitan un PostgreSQL local vacío; borran sus tablas. No cobran ni tocan Neon.

`npm run build && PRUEBA_BASE=postgres://usuario@localhost:5432/prueba npm run probar:inscripcion`

Para ver el recorrido, agrega `-- --servir`. La contraseña del panel es `panel-de-pruebas`.

## Videos de la página

Guárdalos en `public/videos/curso-ia/` como MP4 (H.264 + AAC) y agrega su ruta a la imagen, como `video` (portada con sonido) o `bucle` (sin sonido), en `src/components/curso-ia/content.ts`.

- **Portada** (`IMAGES.hero`): vertical 4:5, con sonido. Conviene que pese menos de 15 MB.
- **Días** (`MODULES.items`): proporción de la foto, sin sonido, 3 a 5 segundos y con el mismo cuadro al inicio y al final. Conviene que pesen menos de 1 MB.
