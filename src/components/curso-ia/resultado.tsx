"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { CIERRE_TEXTO, type EstadoPublico } from "@/lib/inscripcion/publico";
import { whatsappUrl } from "./content";
import { sora } from "./fonts";
import { SecondaryLink, WhatsappIcon } from "./ui";

type Vista = EstadoPublico | "cargando" | "no_encontrada" | "error";

const TEXTOS: Record<Vista, { titulo: string; texto: string; Icono: typeof Clock; color: string }> = {
  cargando: { titulo: "Consultando tu inscripción", texto: "Un momento, por favor.", Icono: Loader2, color: "text-[#59565F]" },
  verificado: {
    titulo: "Pago confirmado",
    texto: "Tu inscripción está completa. Te escribiremos por correo o WhatsApp con el enlace de las clases.",
    Icono: CheckCircle2,
    color: "text-[#1C7A45]",
  },
  sin_verificar: {
    titulo: "Recibimos tu comprobante",
    texto: "Revisaremos la transferencia y te confirmaremos la inscripción por correo o WhatsApp.",
    Icono: Clock,
    color: "text-[var(--ia-accent)]",
  },
  pago_en_proceso: {
    titulo: "Estamos confirmando tu pago",
    texto: "Esta página se actualiza sola. No vuelvas a pagar mientras aparezca este mensaje.",
    Icono: Loader2,
    color: "text-[var(--ia-accent)]",
  },
  por_revisar: {
    titulo: "Tu pago necesita una revisión",
    texto: "Recibimos la respuesta de Payphone, pero algo no coincide. No vuelvas a pagar: escríbenos con tu número de inscripción.",
    Icono: AlertCircle,
    color: "text-[#9A5B00]",
  },
  cancelado: {
    titulo: "El pago no se completó",
    texto: "Payphone no aprobó ningún cobro. Puedes intentarlo otra vez o elegir transferencia.",
    Icono: XCircle,
    color: "text-[#B01F26]",
  },
  no_encontrada: {
    titulo: "No encontramos esta inscripción",
    texto: "El enlace está incompleto o ya no es válido.",
    Icono: AlertCircle,
    color: "text-[#9A5B00]",
  },
  error: {
    titulo: "No pudimos consultar el estado",
    texto: "Tu inscripción no se pierde. Recarga la página en unos segundos, sin volver a pagar.",
    Icono: AlertCircle,
    color: "text-[#9A5B00]",
  },
};

export default function Resultado({ id, t }: { id: string; t: string }) {
  const [vista, setVista] = useState<Vista>("cargando");

  useEffect(() => {
    let vivo = true;
    let espera: ReturnType<typeof setTimeout>;
    const consultar = async (vuelta: number) => {
      let siguiente: Vista;
      try {
        const r = await fetch(`/api/inscripcion/estado?${new URLSearchParams({ ref: id, t })}`, { cache: "no-store" });
        const v = (await r.json()) as { ok: boolean; estado?: EstadoPublico };
        siguiente = v.ok && v.estado ? v.estado : r.status === 404 ? "no_encontrada" : "error";
      } catch {
        siguiente = "error";
      }
      if (!vivo) return;
      setVista(siguiente);
      if ((siguiente === "pago_en_proceso" || siguiente === "error") && vuelta < 40) espera = setTimeout(() => void consultar(vuelta + 1), 5000);
    };
    void consultar(0);
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
  }, [id, t]);

  const { titulo, texto, Icono, color } = TEXTOS[vista];
  const conCodigo = vista !== "no_encontrada" && vista !== "cargando";
  return (
    <main className="mx-auto w-full max-w-[560px] rounded-[24px] bg-white px-6 py-9 sm:px-10 sm:py-11">
      <div role="status">
        <Icono aria-hidden="true" className={cn("size-10", color, Icono === Loader2 && "animate-spin motion-reduce:animate-none")} strokeWidth={1.7} />
        <h1 className={cn(sora.className, "mt-5 text-[length:clamp(24px,4vw,30px)] font-semibold leading-[1.2] tracking-[-0.02em]")}>{titulo}</h1>
        <p className="mt-3 text-[16px] leading-[1.6] text-[#59565F]">{texto}</p>
      </div>
      {conCodigo && (
        <p className="mt-6 rounded-2xl bg-[#F5F0FC] px-5 py-4 text-[14px] text-[#59565F]">
          Número de inscripción
          <span className="mt-0.5 block text-[19px] font-semibold tracking-[0.02em] text-[#1A1426]">{id}</span>
        </p>
      )}
      {vista === "cancelado" && <p className="mt-4 text-[14px] text-[#59565F]">Inscripciones hasta el {CIERRE_TEXTO}.</p>}
      <div className="mt-7 flex flex-wrap gap-3">
        <SecondaryLink href={vista === "cancelado" ? "/curso-ia#inscripcion" : "/curso-ia"}>
          {vista === "cancelado" ? "Intentar otra vez" : "Volver al curso"}
        </SecondaryLink>
        {vista !== "cargando" && (
          <SecondaryLink href={whatsappUrl(`Hola, tengo una consulta sobre mi inscripción${conCodigo ? ` ${id}` : ""}.`)}>
            <WhatsappIcon className="size-[18px]" />
            Escribir por WhatsApp
          </SecondaryLink>
        )}
      </div>
    </main>
  );
}
