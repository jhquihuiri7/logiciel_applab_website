"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { whatsappUrl } from "@/components/curso-ia/content";
import { sora } from "@/components/curso-ia/fonts";
import { primaryButton } from "@/components/curso-ia/ui";

/** Pantalla de acceso con el código que reciben las personas inscritas. */
export default function Entrada({ lista }: { lista: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    const codigo = String(new FormData(e.currentTarget).get("codigo") ?? "").trim();
    if (!codigo) return setError("Escribe tu código.");
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/aula/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo }) });
      const v = (await r.json()) as { ok: boolean; mensaje?: string };
      if (v.ok) return router.refresh();
      setError(v.mensaje ?? "No pudimos comprobar el código.");
    } catch {
      setError("Se cortó la conexión. Inténtalo de nuevo.");
    }
    setEnviando(false);
  };

  return (
    <main className="mx-auto mt-[12vh] w-full max-w-[460px] rounded-[24px] bg-white p-7 sm:p-10">
      <h1 className={cn(sora.className, "text-[28px] font-semibold leading-[1.2] tracking-[-0.025em]")}>{lista ? "Entra al aula" : "El aula todavía no está abierta"}</h1>
      <p className="mt-3 text-[16px] leading-[1.6] text-[#59565F]">{lista ? "Usa el código que recibiste al confirmar tu inscripción." : "Te enviaremos el código de acceso antes de la primera clase."}</p>
      {lista && (
        <form onSubmit={entrar} className="mt-6">
          <label htmlFor="codigo" className="text-[15px] font-medium">Código de acceso</label>
          <input id="codigo" name="codigo" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={80} aria-invalid={Boolean(error)} aria-describedby={error ? "codigo-error" : undefined} className="mt-2 h-14 w-full rounded-xl border border-[#8A8791] px-4 text-[18px] outline-none focus:border-[var(--ia-accent)] focus:ring-2 focus:ring-[#9E06E4]/20 aria-[invalid=true]:border-[#B01F26]" />
          {error && <p id="codigo-error" role="alert" className="mt-2 text-[15px] text-[#B01F26]">{error}</p>}
          <button type="submit" disabled={enviando} className={cn(primaryButton, "mt-5 w-full text-[17px] disabled:opacity-70")}>
            {enviando && <Loader2 aria-hidden="true" className="size-5 animate-spin" />}
            Entrar
          </button>
        </form>
      )}
      <p className="mt-6 text-[15px] text-[#59565F]">
        <a href={whatsappUrl("Hola, necesito ayuda para entrar al aula del taller de IA.")} target="_blank" rel="noopener noreferrer" className="font-medium text-[#1A1426] underline underline-offset-2">Pedir ayuda por WhatsApp</a>
      </p>
    </main>
  );
}
