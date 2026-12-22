"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Copy, CreditCard, FileCheck2, Landmark, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CIERRE_TEXTO,
  inscripcionesAbiertas,
  MAX_COMPROBANTE,
  PRECIO_TEXTO,
  TIPOS_COMPROBANTE,
  validarDatos,
  type Errores,
  type Opciones,
} from "@/lib/inscripcion/publico";
import { FORMS, whatsappUrl } from "./content";
import { primaryButton, SecondaryLink, WhatsappIcon } from "./ui";

type Metodo = "tarjeta" | "transferencia";
type Respuesta = {
  ok: boolean;
  mensaje?: string;
  pago?: string;
  resultado?: string;
  errores?: Errores;
  procesando?: boolean;
  nuevoIntento?: boolean;
  cerradas?: boolean;
};

type Turnstile = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

const input =
  "h-12 w-full rounded-xl border border-[#8A8791] bg-white px-4 text-[16px] font-normal text-[#1A1426] outline-none transition-colors focus:border-[var(--ia-accent)] focus:ring-2 focus:ring-[#9E06E4]/20 aria-[invalid=true]:border-[#C0262D]";

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Un mismo intento conserva su identificador aunque se pulse dos veces, se
 * corte la conexión o se recargue la página. El servidor lo usa para no duplicar.
 */
const claveIntento = (metodo: Metodo, correo: string) => `inscripcion:${metodo}:${correo.trim().toLowerCase()}`;
const memoria = new Map<string, string>();
function intentoDe(clave: string) {
  let v = memoria.get(clave) ?? null;
  try {
    v ??= sessionStorage.getItem(clave);
  } catch {}
  if (!v) {
    v = crypto.randomUUID();
    try {
      sessionStorage.setItem(clave, v);
    } catch {}
  }
  memoria.set(clave, v);
  return v;
}
function olvidarIntento(clave: string) {
  memoria.delete(clave);
  try {
    sessionStorage.removeItem(clave);
  } catch {}
}

/** Reduce las fotos del celular para que suban rápido y no superen 4 MB. */
async function prepararArchivo(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/") || archivo.size < 1_200_000) return archivo;
  try {
    const foto = await createImageBitmap(archivo);
    const escala = Math.min(1, 2200 / Math.max(foto.width, foto.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(foto.width * escala);
    lienzo.height = Math.round(foto.height * escala);
    lienzo.getContext("2d")!.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < archivo.size ? new File([blob], "comprobante.jpg", { type: "image/jpeg" }) : archivo;
  } catch {
    return archivo;
  }
}

function Campo({ id, etiqueta, error, children }: { id: string; etiqueta: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-medium">
        {etiqueta}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[13.5px] text-[#B01F26]">
          {error}
        </p>
      )}
    </div>
  );
}

function Dato({ nombre, valor, copiar }: { nombre: string; valor: string; copiar?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <dt className="text-[13px] text-[#59565F]">{nombre}</dt>
        <dd className="break-words text-[15.5px] font-medium">{valor}</dd>
      </div>
      {copiar && (
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(valor);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2000);
            } catch {}
          }}
          aria-label={`Copiar ${nombre.toLowerCase()}`}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#1A1426]/20 bg-white px-3.5 text-[13.5px] font-medium hover:border-[#1A1426]"
        >
          {copiado ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          <span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span>
        </button>
      )}
    </div>
  );
}

/** Formulario de inscripción: datos → forma de pago → envío al servidor. */
export default function RequestForm() {
  const [opciones, setOpciones] = useState<Opciones | null | "error">(null);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [datos, setDatos] = useState({ nombre: "", correo: "", whatsapp: "", sitio_web: "", acepta: false });
  const [metodo, setMetodo] = useState<Metodo | null>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [token, setToken] = useState("");
  // El estado de React tarda un instante en llegar al botón; esta marca bloquea el segundo clic de inmediato.
  const ocupado = useRef(false);
  const caja = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);

  const cargar = useCallback(async () => {
    setOpciones(null);
    try {
      const r = await fetch("/api/inscripcion/opciones", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setOpciones((await r.json()) as Opciones);
    } catch {
      setOpciones("error");
    }
  }, []);
  useEffect(() => void cargar(), [cargar]);

  // Al volver atrás desde Payphone, el navegador restaura la página tal como estaba.
  useEffect(() => {
    const volver = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      ocupado.current = false;
      setEnviando(false);
      if (widget.current) turnstile()?.reset(widget.current);
    };
    window.addEventListener("pageshow", volver);
    return () => window.removeEventListener("pageshow", volver);
  }, []);

  const clavePublica = opciones && opciones !== "error" ? opciones.turnstile : null;
  useEffect(() => {
    if (paso !== 2 || !clavePublica) return;
    let vivo = true;
    const montar = () => {
      if (!vivo || !caja.current || widget.current) return;
      widget.current =
        turnstile()?.render(caja.current, {
          sitekey: clavePublica,
          action: "inscripcion",
          language: "es",
          size: "flexible",
          callback: setToken,
          "expired-callback": () => setToken(""),
          "error-callback": () => setToken(""),
        }) ?? null;
    };
    if (turnstile()) montar();
    else {
      const src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      let s = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
      if (!s) {
        s = document.createElement("script");
        s.src = src;
        s.async = true;
        document.head.append(s);
      }
      s.addEventListener("load", montar);
    }
    return () => {
      vivo = false;
      if (widget.current) turnstile()?.remove(widget.current);
      widget.current = null;
      setToken("");
    };
  }, [paso, clavePublica]);

  const enfocarError = () =>
    requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const continuar = () => {
    const v = validarDatos(datos);
    setErrores(v.errores);
    if (Object.keys(v.errores).length) return enfocarError();
    setAviso("");
    setPaso(2);
    requestAnimationFrame(() => document.getElementById("insc-pago")?.focus());
  };

  const enviar = async () => {
    if (ocupado.current || !metodo) return;
    if (metodo === "transferencia" && !archivo) {
      setErrores({ comprobante: "Adjunta el comprobante de la transferencia." });
      return enfocarError();
    }
    if (clavePublica && !token) return setAviso("Espera a que termine la comprobación de seguridad y vuelve a pulsar.");

    ocupado.current = true;
    setEnviando(true);
    setAviso("");
    setErrores({});
    const clave = claveIntento(metodo, datos.correo);
    let saliendo = false;
    try {
      const foto = metodo === "transferencia" ? await prepararArchivo(archivo!) : null;
      if (foto && foto.size > MAX_COMPROBANTE) {
        setErrores({ comprobante: "El archivo pesa más de 4 MB. Adjunta una foto o un PDF más liviano." });
        return enfocarError();
      }
      let renovado = false;
      for (let vuelta = 0; vuelta < 14; vuelta++) {
        const campos = { ...datos, intento: intentoDe(clave), turnstile: token };
        let cuerpo: BodyInit;
        if (foto) {
          const f = new FormData();
          for (const [k, v] of Object.entries(campos)) f.set(k, String(v));
          f.set("comprobante", foto);
          cuerpo = f;
        } else cuerpo = JSON.stringify(campos);
        const r = await fetch(`/api/inscripcion/${metodo}`, {
          method: "POST",
          body: cuerpo,
          headers: foto ? undefined : { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(75_000),
        });
        const v = (await r.json()) as Respuesta;
        const destino = v.pago ?? v.resultado;
        if (v.ok && destino) {
          saliendo = true;
          window.location.assign(destino);
          return;
        }
        // El primer clic sigue en curso: se espera su respuesta en vez de crear otro.
        if (v.procesando) {
          await esperar(2500);
          continue;
        }
        if (v.nuevoIntento) {
          olvidarIntento(clave);
          if (r.status === 409 && !renovado) {
            renovado = true;
            continue;
          }
        }
        if (v.cerradas) await cargar();
        if (v.errores) {
          setErrores(v.errores);
          if (v.errores.nombre || v.errores.correo || v.errores.whatsapp || v.errores.acepta) setPaso(1);
          enfocarError();
        }
        setAviso(v.mensaje ?? "No pudimos completar el envío. Inténtalo de nuevo.");
        return;
      }
      setAviso("Está tardando más de lo normal. Vuelve a pulsar el botón: no se duplicará.");
    } catch {
      setAviso("Se cortó la conexión. Vuelve a pulsar el botón: si ya se había enviado, no se duplicará.");
    } finally {
      if (!saliendo) {
        ocupado.current = false;
        setEnviando(false);
        if (widget.current) turnstile()?.reset(widget.current);
        setToken("");
      }
    }
  };

  if (opciones === null)
    return (
      <p role="status" className="mt-8 flex items-center gap-3 text-[15px] text-[#59565F]">
        <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
        {FORMS.loading}
      </p>
    );

  const sinPago = opciones === "error" || (!opciones.tarjeta && !opciones.transferencia);
  const cerradas = opciones === "error" ? !inscripcionesAbiertas() : !opciones.abiertas;
  if (cerradas || sinPago)
    return (
      <div role="status" className="mt-6">
        <p className="text-[18px] font-semibold">{cerradas ? FORMS.closedTitle : FORMS.offlineTitle}</p>
        <p className="mt-2 text-[15px] leading-[1.6] text-[#59565F]">{cerradas ? FORMS.closedText : FORMS.offlineText}</p>
        <SecondaryLink href={whatsappUrl(cerradas ? FORMS.closedWhatsapp : FORMS.greeting)} className="mt-6">
          <WhatsappIcon className="size-[18px]" />
          {FORMS.whatsapp}
        </SecondaryLink>
      </div>
    );

  const cuenta = opciones.transferencia;
  const poner = (campo: keyof typeof datos) => (e: { target: { value: string } }) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }));
  const marcas = (campo: keyof Errores) => ({
    "aria-invalid": Boolean(errores[campo]),
    "aria-describedby": errores[campo] ? `insc-${campo}-error` : undefined,
  });
  const metodos = [
    ...(cuenta ? [{ id: "transferencia" as const, nombre: "Transferencia bancaria", detalle: "Adjuntas el comprobante", Icono: Landmark }] : []),
    ...(opciones.tarjeta ? [{ id: "tarjeta" as const, nombre: "Tarjeta de crédito o débito", detalle: "Pagas en la página segura de Payphone", Icono: CreditCard }] : []),
  ];

  return (
    <form
      ref={formulario}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (paso === 1) continuar();
        else void enviar();
      }}
      className="mt-6"
    >
      {/* Trampa para bots: las personas no la ven. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="sitio_web" tabIndex={-1} autoComplete="off" value={datos.sitio_web} onChange={poner("sitio_web")} />
      </div>

      {paso === 1 ? (
        <div className="flex flex-col gap-4">
          <Campo id="insc-nombre" etiqueta="Nombre y apellido" error={errores.nombre}>
            <input id="insc-nombre" name="nombre" autoComplete="name" maxLength={100} value={datos.nombre} onChange={poner("nombre")} className={input} {...marcas("nombre")} />
          </Campo>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Campo id="insc-correo" etiqueta="Correo electrónico" error={errores.correo}>
              <input id="insc-correo" name="correo" type="email" autoComplete="email" maxLength={120} value={datos.correo} onChange={poner("correo")} className={input} {...marcas("correo")} />
            </Campo>
            <Campo id="insc-whatsapp" etiqueta="WhatsApp" error={errores.whatsapp}>
              <input id="insc-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={datos.whatsapp} onChange={poner("whatsapp")} className={input} {...marcas("whatsapp")} />
            </Campo>
          </div>
          <div>
            <label className="flex items-start gap-3 text-[14px] leading-[1.55]">
              <input
                type="checkbox"
                name="acepta"
                checked={datos.acepta}
                onChange={(e) => setDatos((d) => ({ ...d, acepta: e.target.checked }))}
                className="mt-0.5 size-5 shrink-0 accent-[var(--ia-accent)]"
                {...marcas("acepta")}
              />
              <span>
                Acepto los{" "}
                <a href="/curso-ia#terminos" target="_blank" className="underline underline-offset-2">
                  términos y condiciones
                </a>
                , que incluyen la política de no reembolso, y la{" "}
                <a href="/curso-ia#privacidad" target="_blank" className="underline underline-offset-2">
                  política de privacidad
                </a>
                .
              </span>
            </label>
            {errores.acepta && (
              <p id="insc-acepta-error" className="mt-1.5 text-[13.5px] text-[#B01F26]">
                {errores.acepta}
              </p>
            )}
          </div>
          {aviso && <p role="alert" className="text-[14px] text-[#B01F26]">{aviso}</p>}
          <button type="submit" className={cn(primaryButton, "mt-2 h-12 self-start px-6 text-[16px]")}>
            Continuar al pago
          </button>
          <p className="text-[13px] leading-[1.5] text-[#59565F]">Inscripciones hasta el {CIERRE_TEXTO}.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <button
            type="button"
            disabled={enviando}
            onClick={() => setPaso(1)}
            className="inline-flex min-h-10 items-center gap-2 self-start text-[14px] font-medium underline-offset-2 hover:underline disabled:opacity-50"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Editar mis datos
          </button>
          <fieldset disabled={enviando} className="min-w-0">
            <legend id="insc-pago" tabIndex={-1} className="text-[16px] font-semibold outline-none">
              ¿Cómo quieres pagar los {PRECIO_TEXTO}?
            </legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {metodos.map(({ id, nombre, detalle, Icono }) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#8A8791] p-4 has-[:checked]:border-[var(--ia-accent)] has-[:checked]:bg-[#F5F0FC] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1A1426]"
                >
                  <input
                    type="radio"
                    name="metodo"
                    value={id}
                    checked={metodo === id}
                    onChange={() => {
                      setMetodo(id);
                      setErrores({});
                      setAviso("");
                    }}
                    className="sr-only"
                  />
                  <Icono aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--ia-accent)]" strokeWidth={1.8} />
                  <span>
                    <span className="block text-[15px] font-semibold leading-[1.35]">{nombre}</span>
                    <span className="mt-1 block text-[13.5px] leading-[1.45] text-[#59565F]">{detalle}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {metodo === "transferencia" && cuenta && (
            <>
              <div className="rounded-2xl bg-[#F5F0FC] px-5 py-4">
                <p className="text-[15px] font-semibold">Transfiere {PRECIO_TEXTO} a esta cuenta</p>
                <dl className="mt-1 divide-y divide-[#1A1426]/10">
                  <Dato nombre="Banco" valor={`${cuenta.banco}, ${cuenta.tipo}`} />
                  <Dato nombre="Número de cuenta" valor={cuenta.numero} copiar />
                  <Dato nombre="Titular" valor={cuenta.titular} />
                  <Dato nombre="Cédula o RUC" valor={cuenta.identificacion} copiar />
                </dl>
              </div>
              <Campo id="insc-comprobante" etiqueta="Comprobante de la transferencia" error={errores.comprobante}>
                <div className="relative flex min-h-[72px] items-center gap-3 rounded-xl border border-dashed border-[#8A8791] px-4 py-3 focus-within:border-[var(--ia-accent)] focus-within:ring-2 focus-within:ring-[#9E06E4]/20 hover:bg-[#FAF8FD]">
                  {archivo ? (
                    <FileCheck2 aria-hidden="true" className="size-6 shrink-0 text-[var(--ia-accent)]" strokeWidth={1.8} />
                  ) : (
                    <Upload aria-hidden="true" className="size-6 shrink-0 text-[var(--ia-accent)]" strokeWidth={1.8} />
                  )}
                  <span className="min-w-0 text-[14.5px]">
                    <span className="block truncate font-medium">{archivo ? archivo.name : "Elegir foto o PDF"}</span>
                    <span className="block text-[13px] text-[#59565F]">{archivo ? "Pulsa para cambiarlo" : "JPG, PNG o PDF de hasta 4 MB"}</span>
                  </span>
                  <input
                    id="insc-comprobante"
                    type="file"
                    accept={TIPOS_COMPROBANTE}
                    disabled={enviando}
                    onChange={(e) => {
                      setArchivo(e.target.files?.[0] ?? null);
                      setErrores({});
                    }}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    {...marcas("comprobante")}
                  />
                </div>
              </Campo>
            </>
          )}

          {metodo === "tarjeta" && (
            <p className="rounded-2xl bg-[#F5F0FC] px-5 py-4 text-[14.5px] leading-[1.6]">
              Te llevaremos a Payphone para pagar {PRECIO_TEXTO}, IVA incluido. Los datos de tu tarjeta se escriben allí y nunca pasan por
              esta página. Al terminar, espera a volver aquí para ver la confirmación.
            </p>
          )}

          <div ref={caja} className={clavePublica ? "min-h-[65px]" : "hidden"} />

          {aviso && (
            <p role="alert" className="rounded-xl bg-[#FDECEC] px-4 py-3 text-[14.5px] leading-[1.5] text-[#8C151B]">
              {aviso}
            </p>
          )}
          {metodo && (
            <button
              type="submit"
              disabled={enviando}
              aria-busy={enviando}
              className={cn(primaryButton, "h-12 self-start px-6 text-[16px] disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0")}
            >
              {enviando && <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />}
              {enviando ? "Procesando, no cierres esta ventana" : metodo === "tarjeta" ? `Pagar ${PRECIO_TEXTO} con tarjeta` : "Enviar inscripción"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
