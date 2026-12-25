import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DIAS } from "@/components/aula/dias";
import { AntesDeClase, Descarga } from "@/components/aula/dia";
import Entrada from "@/components/aula/entrada";
import { sora } from "@/components/curso-ia/fonts";
import { hayCodigo, rolActual } from "@/lib/aula/acceso";
import { CLASES } from "@/lib/inscripcion/publico";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const h2 = cn(sora.className, "text-[23px] font-semibold tracking-[-0.02em]");

export default async function Aula({ searchParams }: { searchParams: Promise<{ docente?: string }> }) {
  const rol = await rolActual();
  // /curso-ia/aula?docente pide el código de docente aunque el aula esté abierta.
  const pideDocente = (await searchParams).docente !== undefined && rol !== "docente" && hayCodigo("docente");
  if (!rol || pideDocente) return <Entrada lista={hayCodigo(pideDocente ? "docente" : "participante")} />;
  return (
    <main>
      <header className="px-2 pb-8 pt-6 sm:pt-10">
        <h1 className={cn(sora.className, "text-[length:clamp(32px,4.6vw,56px)] font-semibold leading-[1.1] tracking-[-0.03em]")}>Tu aula del taller de IA</h1>
        <p className="mt-4 max-w-[640px] text-[17px] leading-[1.6] text-[#4A4650]">Clases en vivo del {CLASES.fechas}, {CLASES.horario}. Aquí quedan las diapositivas, los tutoriales y los archivos de cada tema.</p>
      </header>
      <AntesDeClase className="mb-4 rounded-[24px]" />
      <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DIAS.map((d) => (
          <li key={d.slug}>
            <Link href={`/curso-ia/aula/${d.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white text-[#1A1426] hover:text-[#1A1426] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A1426]">
              <span className="relative block aspect-[16/8] overflow-hidden"><Image src={d.imagen} alt="" fill sizes="(min-width: 1280px) 440px, (min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" /></span>
              <span className="flex flex-1 flex-col p-6">
                <span className="text-[15px] font-medium text-[var(--ia-accent)]">Día {d.n} · {d.dia} {d.fecha}</span>
                <span className={cn(sora.className, "mt-2 text-[21px] font-semibold leading-[1.3] tracking-[-0.02em]")}>{d.titulo}</span>
                <span className="mt-2.5 text-[15.5px] leading-[1.55] text-[#59565F]">Terminas con: {d.producto.charAt(0).toLowerCase() + d.producto.slice(1)}</span>
                <span className="mt-auto flex items-center justify-between pt-5 text-[15px] font-medium">{d.temas.filter((t) => t.escena !== "bienvenida").length} temas<ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1" /></span>
              </span>
            </Link>
          </li>
        ))}
        <li className="flex flex-col gap-3 rounded-[24px] bg-[#E3D0F7] p-6">
          <h2 className={h2}>Para toda la semana</h2>
          <Descarga id="cuaderno" /><Descarga id="cuadernoWord" /><Descarga id="rubrica" />
        </li>
      </ol>
      {rol === "docente" && (
        <section className="mt-5 rounded-[24px] bg-[#1A1426] p-6 text-white sm:p-8">
          <h2 className={h2}>Solo docentes</h2>
          <p className="mt-2 text-[15.5px] text-[#DCCBEC]">En cada diapositiva tienes también el botón de notas, con lo que conviene decir.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><Descarga id="solucionario" /><Descarga id="modelo" /><Descarga id="modeloFinal" /><Descarga id="inventarioResuelto" /></div>
        </section>
      )}
    </main>
  );
}
