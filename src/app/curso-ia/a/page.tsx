import type { Metadata } from "next";
import CursoIaLanding from "@/components/curso-ia/landing";

// Temporal: misma página del curso con la vista previa "A", para compararla en
// WhatsApp con la de /curso-ia. Se borra al elegir una.
const compartir = {
  title: "Taller de IA para la oficina | 4 al 8 de enero",
  description: "Aprende a hacer informes, actas, Excel y presentaciones con IA. En vivo por Google Meet. $50.",
};
const imagen = {
  url: "/images/curso-ia/compartir-a.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "IA para tu oficina: informes, actas, Excel y presentaciones. En vivo del 4 al 8 de enero por Google Meet, $50.",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.logicielapplab.com"),
  ...compartir,
  robots: { index: false },
  openGraph: { ...compartir, url: "/curso-ia/a", siteName: "Logiciel AppLab", images: [imagen], type: "website", locale: "es_EC" },
  twitter: { card: "summary_large_image", ...compartir, images: [imagen] },
};

export default function Page() {
  return <CursoIaLanding />;
}
