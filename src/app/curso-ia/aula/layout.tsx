import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { THEME } from "@/components/curso-ia/content";

export const metadata: Metadata = { title: "Aula del taller de IA", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{ "--ia-accent": THEME.accent, "--ia-accent-soft": THEME.accentSoft } as CSSProperties}
      className="min-h-screen bg-[#F3EEF9] px-3 pb-14 pt-4 text-[#1A1426] antialiased sm:px-6"
    >
      <div className="mx-auto w-full max-w-[1360px]">{children}</div>
    </div>
  );
}
