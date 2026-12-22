"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { sora } from "@/components/curso-ia/fonts";
import { primaryButton } from "@/components/curso-ia/ui";
import { cn } from "@/lib/utils";

export default function EntradaPanel({ aviso }: { aviso: string | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    const clave = String(new FormData(e.currentTarget).get("clave") ?? "");
    if (!clave) return setError("Escribe la contraseña.");
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/panel/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave }) });
      const v = (await r.json()) as { ok: boolean; mensaje?: string };
      if (v.ok) return router.refresh();
      setError(v.mensaje ?? "No se pudo entrar.");
    } catch {
      setError("Se cortó la conexión. Inténtalo de nuevo.");
    }
    setEnviando(false);
  };

  return (
    <main className="mx-auto mt-[12vh] w-full max-w-[460px] rounded-[24px] bg-white p-7 sm:p-10">
      <h1 className={cn(sora.className, "text-[28px] font-semibold leading-[1.2] tracking-[-0.025em]")}>Inscritos del taller</h1>
      {aviso ? (
        <p className="mt-3 text-[16px] leading-[1.6] text-[#4A4650]">{aviso}</p>
      ) : (
        <form onSubmit={entrar} className="mt-6">
          <label htmlFor="clave" className="text-[15px] font-medium">Contraseña</label>
          <input id="clave" name="clave" type="password" autoComplete="current-password" maxLength={200} aria-invalid={Boolean(error)} aria-describedby={error ? "clave-error" : undefined} className="mt-2 h-14 w-full rounded-xl border border-[#8A8791] px-4 text-[18px] outline-none focus:border-[var(--ia-accent)] focus:ring-2 focus:ring-[#9E06E4]/20 aria-[invalid=true]:border-[#B01F26]" />
          {error && <p id="clave-error" role="alert" className="mt-2 text-[15px] text-[#B01F26]">{error}</p>}
          <button type="submit" disabled={enviando} className={cn(primaryButton, "mt-5 w-full text-[17px] disabled:opacity-70")}>
            {enviando && <Loader2 aria-hidden="true" className="size-5 animate-spin" />}
            Entrar
          </button>
        </form>
      )}
    </main>
  );
}
