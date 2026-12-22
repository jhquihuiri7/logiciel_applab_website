import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { after } from "next/server";
import EntradaPanel from "@/components/panel/entrada";
import Inscritos from "@/components/panel/inscritos";
import { THEME } from "@/components/curso-ia/content";
import { sora } from "@/components/curso-ia/fonts";
import { listar, probarBase } from "@/lib/inscripcion/base";
import { probarRedis } from "@/lib/inscripcion/almacen";
import { configuracion } from "@/lib/inscripcion/config";
import { sincronizar } from "@/lib/inscripcion/flujo";
import { estadoClave, haySesion, MINIMO } from "@/lib/inscripcion/panel";
import { fechaLocal } from "@/lib/inscripcion/publico";
import { registrar } from "@/lib/inscripcion/red";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inscritos del taller de IA", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CLAVE = {
  falta: "Crea en Vercel la variable PANEL_CLAVE con una contraseña larga, en Production, y vuelve a desplegar.",
  corta: `La contraseña de PANEL_CLAVE es muy corta. Usa al menos ${MINIMO} caracteres y vuelve a desplegar.`,
  lista: null,
};

export default async function Pagina() {
  return (
    <div style={{ "--ia-accent": THEME.accent } as CSSProperties} className="min-h-screen bg-[#F3EEF9] px-3 pb-14 pt-6 text-[#1A1426] antialiased sm:px-6">
      <div className="mx-auto w-full max-w-[1360px]">{(await haySesion()) ? <Contenido /> : <EntradaPanel aviso={CLAVE[estadoClave()]} />}</div>
    </div>
  );
}

const probar = (t: () => Promise<unknown>) => t().then(() => true, (e) => (registrar("panel_prueba", null, e), false));

async function Contenido() {
  const servicios = configuracion();
  const completo = (inicio: string) => servicios.find((s) => s.nombre.startsWith(inicio))!.faltan.length === 0;
  const [filas, neon, redis] = await Promise.all([
    completo("Neon") ? listar().catch(() => null) : null,
    completo("Neon") ? probar(probarBase) : true,
    completo("Upstash") ? probar(probarRedis) : true,
  ]);
  if (filas && redis) after(() => sincronizar().catch(() => undefined));
  const problemas = [
    ...servicios.filter((s) => s.faltan.length).map((s) => ({ nombre: s.nombre, texto: `Falta en Vercel: ${s.faltan.join(", ")}` })),
    ...(neon ? [] : [{ nombre: "Neon (inscritos)", texto: "La base no responde. Revisa que DATABASE_URL sea la que creó Neon." }]),
    ...(redis ? [] : [{ nombre: "Upstash Redis (evita pagos dobles)", texto: "No responde. Revisa que la base siga activa en Vercel." }]),
  ];
  return (
    <main>
      <h1 className={cn(sora.className, "px-1 text-[length:clamp(28px,3.4vw,42px)] font-semibold tracking-[-0.03em]")}>Inscritos</h1>
      {problemas.length > 0 && (
        <section className="mt-5 rounded-[20px] bg-[#FFF3CF] p-5 sm:p-6">
          <h2 className={cn(sora.className, "text-[19px] font-semibold")}>Falta terminar la configuración</h2>
          <dl className="mt-3 grid gap-3 text-[15.5px] leading-[1.5]">
            {problemas.map((p) => (
              <div key={p.nombre + p.texto}>
                <dt className="font-semibold">{p.nombre}</dt>
                <dd className="break-words text-[#4A4650]">{p.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[15px] text-[#4A4650]">Después de agregar una variable, pulsa Redeploy en Vercel.</p>
        </section>
      )}
      <Inscritos
        conBase={Boolean(filas)}
        filas={(filas ?? []).map((f) => ({ ...f, creada: fechaLocal(f.creada), verificada: f.verificada ? fechaLocal(f.verificada) : "" }))}
      />
    </main>
  );
}
