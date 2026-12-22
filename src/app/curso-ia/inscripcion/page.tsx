import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { THEME } from "@/components/curso-ia/content";
import Resultado from "@/components/curso-ia/resultado";

export const metadata: Metadata = { title: "Tu inscripción", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 64) : "");

export default async function Page({ searchParams }: Props) {
  const q = await searchParams;
  return (
    <div
      style={{ "--ia-accent": THEME.accent, "--ia-accent-soft": THEME.accentSoft } as CSSProperties}
      className="grid min-h-screen place-items-center bg-[#F8F7FB] px-4 py-10 text-[#1A1426] antialiased"
    >
      <Resultado id={texto(q.ref)} t={texto(q.t)} />
    </div>
  );
}
