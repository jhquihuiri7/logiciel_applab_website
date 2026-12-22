import type { Metadata } from "next";
import CursoIaLanding from "@/components/curso-ia/landing";
import { BRAND, COURSE, HERO } from "@/components/curso-ia/content";

const title = `${COURSE.name} | ${BRAND}`;

// Vista previa al compartir el enlace (WhatsApp, Facebook, LinkedIn).
// Textos cortos: WhatsApp recorta los largos. Si cambian las fechas o el
// precio, hay que actualizar también la imagen compartir.jpg.
const SITIO = "https://www.logicielapplab.com";
const compartir = {
  title: "Taller de IA: 5 días, un producto por día",
  description:
    "Termina cada clase con un documento listo. En vivo por Google Meet, 4 al 8 de enero. $50.",
};
const imagen = {
  url: "/images/curso-ia/compartir.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "5 días de IA para la oficina: prompts, informes, actas, datos y presentación. En vivo del 4 al 8 de enero, $50.",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title,
  description: HERO.description,
  alternates: { canonical: "/curso-ia" },
  openGraph: {
    ...compartir,
    url: "/curso-ia",
    siteName: "Logiciel AppLab",
    images: [imagen],
    type: "website",
    locale: "es_EC",
  },
  twitter: { card: "summary_large_image", ...compartir, images: [imagen] },
};

export default function CursoIaPage() {
  return <CursoIaLanding />;
}
