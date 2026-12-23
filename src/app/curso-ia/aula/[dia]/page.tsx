import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import DiaAula, { type Prompt } from "@/components/aula/dia";
import { DIAS } from "@/components/aula/dias";
import { sora } from "@/components/curso-ia/fonts";
import { rolActual } from "@/lib/aula/acceso";
import { cn } from "@/lib/utils";
import PROMPTS from "../../../../../contenido/aula/prompts.json";

export const dynamic = "force-dynamic";

export default async function PaginaDia({ params }: { params: Promise<{ dia: string }> }) {
  const { dia: slug } = await params;
  const dia = DIAS.find((d) => d.slug === slug);
  if (!dia) notFound();
  const s = DIAS[DIAS.indexOf(dia) + 1];
  const rol = await rolActual();
  if (!rol) redirect("/curso-ia/aula");
  return (
    <main>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 pb-5">
        <Link href="/curso-ia/aula" className="inline-flex h-11 items-center gap-2 text-[15px] font-medium text-[#1A1426] underline-offset-4 hover:text-[#1A1426] hover:underline"><ArrowLeft aria-hidden="true" className="size-4" /> Aula</Link>
        <h1 className={cn(sora.className, "order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-0 text-[length:clamp(19px,2vw,25px)] font-semibold tracking-[-0.02em]")}>Día {dia.n}. {dia.titulo}</h1>
        <nav aria-label="Días" className="ml-auto flex gap-1.5">
          {DIAS.map((d) => (
            <Link key={d.slug} href={`/curso-ia/aula/${d.slug}`} aria-label={`Día ${d.n}: ${d.titulo}`} aria-current={d === dia ? "page" : undefined} className={cn("grid size-11 place-items-center rounded-full text-[16px] font-semibold", d === dia ? "bg-[var(--ia-accent)] text-white hover:text-white" : "bg-white text-[#1A1426] hover:bg-[#E3D0F7] hover:text-[#1A1426]")}>{d.n}</Link>
          ))}
        </nav>
      </header>
      <DiaAula key={dia.slug} dia={rol === "docente" ? dia : { ...dia, temas: dia.temas.map((t) => ({ ...t, pasos: t.pasos.map((p) => ({ ...p, di: "" })) as typeof t.pasos })) }} prompts={(PROMPTS as Prompt[]).filter((p) => p.dia === dia.n)} docente={rol === "docente"} siguiente={s && { slug: s.slug, n: s.n, titulo: s.titulo }} />
    </main>
  );
}
