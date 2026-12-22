# Inscripciones y pagos de /curso-ia

## Configuración (una sola vez)

Escribe las claves tú mismo en `.env.local` y en Vercel. No van en GitHub ni por chat.
La lista completa está en `.env.example`.

1. **Redis.** En Vercel, abre el proyecto y agrega la integración Upstash Redis (Storage). Vercel crea `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
2. **Turnstile.** En Cloudflare, crea un widget para `www.logicielapplab.com`. Copia `TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`.
3. **Google.** En Google Cloud:
   - crea un proyecto y activa Google Drive API y Google Sheets API;
   - configura la pantalla de consentimiento como externa y **publícala** (en modo de prueba el permiso vence a los 7 días);
   - crea un cliente OAuth de tipo «App de escritorio» y copia su ID y secreto en `.env.local`;
   - ejecuta `npm install` y `npm run configurar:google`, abre el enlace y acepta. Se crean la hoja, la carpeta privada y las claves restantes.
4. **Payphone.** En Payphone Developer, crea una aplicación de tipo **WEB**:
   - dominio: `https://www.logicielapplab.com`
   - URL de respuesta: `https://www.logicielapplab.com/api/pagos/payphone/retorno`
   - copia `PAYPHONE_TOKEN` y `PAYPHONE_STORE_ID`. Empieza en ambiente de pruebas.
   - opcional: pide a Payphone activar la notificación externa con `https://www.logicielapplab.com/api/pagos/payphone/NotificacionPago`.
5. **Cuenta bancaria.** Llena las variables `BANCO_…`.
6. Copia todas las variables a Vercel (entorno Production) y vuelve a desplegar.

Mientras falte algo, el sitio no falla: oculta la forma de pago incompleta o, si no hay ninguna, invita a inscribirse por WhatsApp.

## Uso diario

- **Sin verificar** (amarillo): revisa el comprobante y la cuenta, y cambia el estado a «Verificado».
- **Por revisar** (rojo): compara con Payphone Business antes de decidir.
- **Pago en proceso** (gris): la persona está pagando. Si abandona, pasa a «Cancelado».
- No borres ni cambies el N.º de inscripción, el orden de las columnas ni el nombre de la pestaña.

## Cambiar precio o fecha

- Cierre de inscripciones: `CIERRE_INSCRIPCIONES` y `CIERRE_TEXTO` en `src/lib/inscripcion/publico.ts`.
- Fechas y horario de clases: `CLASES`, en el mismo archivo.
- Precio: `PRECIO_TEXTO` en `publico.ts`, `MONTO` en `config.ts` (en centavos: base + IVA = total) y el valor `50` en `agregarFila` de `google.ts`.

## Pruebas

`npm run build && npm run probar:inscripcion` ejecuta las pruebas con servicios simulados: no cobra ni escribe en tu Drive.
Para ver el recorrido: `node tests/inscripcion/probar.mjs --servir`.

## Videos de la página

Guárdalos en `public/videos/curso-ia/` como MP4 (H.264 + AAC) y agrega su ruta a la imagen, como `video` (portada con sonido) o `bucle` (sin sonido), en `src/components/curso-ia/content.ts`.

- **Portada** (`IMAGES.hero`): vertical 4:5, con sonido. Conviene que pese menos de 15 MB.
- **Días** (`MODULES.items`): proporción de la foto, sin sonido, 3 a 5 segundos y con el mismo cuadro al inicio y al final. Conviene que pesen menos de 1 MB.
