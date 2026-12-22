import Image from "next/image";
import type { CSSProperties } from "react";
import type { CourseImage } from "./content";

/**
 * Foto con profundidad: la persona se acerca despacio y la pared casi no se
 * mueve, en bucle. Usa dos capas del mismo tamaño junto a la foto original:
 * `<foto>-fondo.webp` y `<foto>-persona.webp`.
 */
export default function FotoProfunda({ image, orden, sizes }: { image: CourseImage; orden: number; sizes: string }) {
  const capa = (nombre: string) => image.src.replace(/\.webp$/, `-${nombre}.webp`);
  // Cada tarjeta arranca en otro punto del ciclo para que no se muevan a la vez.
  const estilo = { "--foco": image.foco ?? "60%", animationDelay: `${orden * -2.6}s` } as CSSProperties;
  return (
    <>
      <Image src={capa("fondo")} alt="" fill sizes={sizes} className="foto-fondo object-cover" style={estilo} />
      <Image src={capa("persona")} alt={image.alt} fill sizes={sizes} className="foto-persona object-cover" style={estilo} />
    </>
  );
}
