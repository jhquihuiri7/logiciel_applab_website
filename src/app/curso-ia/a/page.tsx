import { permanentRedirect } from "next/navigation";

// Enlace que se usó para comparar vistas previas: lleva a la página del curso.
export default function Page() {
  permanentRedirect("/curso-ia");
}
