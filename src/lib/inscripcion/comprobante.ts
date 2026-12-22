import "server-only";
import sharp from "sharp";
import { MAX_COMPROBANTE } from "./publico";

export type Archivo = { contenido: Buffer; tipo: "image/jpeg" | "application/pdf"; extension: "jpg" | "pdf"; original: Buffer };

const empieza = (b: Buffer, firma: number[]) => firma.every((v, i) => b[i] === v);

/**
 * Decide el tipo por el contenido, no por el nombre. Las imágenes se vuelven a
 * generar, lo que elimina metadatos (ubicación) y cualquier contenido oculto.
 */
export async function revisarComprobante(archivo: unknown): Promise<Archivo | null> {
  if (!(archivo instanceof File) || archivo.size < 100 || archivo.size > MAX_COMPROBANTE) return null;
  const b = Buffer.from(await archivo.arrayBuffer());
  if (empieza(b, [0xff, 0xd8, 0xff]) || empieza(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    try {
      const imagen = sharp(b, { limitInputPixels: 40_000_000, failOn: "error" });
      const { format, width = 0, height = 0 } = await imagen.metadata();
      if ((format !== "jpeg" && format !== "png") || width < 100 || height < 100) return null;
      const contenido = await imagen
        .rotate()
        .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 84 })
        .toBuffer();
      return { contenido, tipo: "image/jpeg", extension: "jpg", original: b };
    } catch {
      return null;
    }
  }
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") {
    const texto = b.toString("latin1");
    if (!texto.slice(-2048).includes("%%EOF")) return null;
    if (/\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|RichMedia)\b/.test(texto)) return null;
    return { contenido: b, tipo: "application/pdf", extension: "pdf", original: b };
  }
  return null;
}
