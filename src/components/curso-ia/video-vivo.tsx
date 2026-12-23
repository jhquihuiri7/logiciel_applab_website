"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

/** Segundo en que el video muestra su botón "Inscríbete aquí". */
const BOTON_DESDE = 20;

const movimientoReducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Foto viva de una tarjeta: bucle sin sonido sobre la foto, que sigue debajo.
 * Solo se descarga y se mueve mientras la tarjeta está en pantalla.
 */
export function FotoViva({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [lista, setLista] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || movimientoReducido()) return;
    video.muted = true;
    const observador = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) video.play().catch(() => undefined);
        else video.pause();
      },
      { threshold: 0.25 },
    );
    observador.observe(video);
    return () => observador.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setLista(true)}
      className={cn("pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-500", lista ? "opacity-100" : "opacity-0")}
    />
  );
}

/**
 * Video de la portada, sin controles de reproducción. Suena solo cuando el
 * navegador lo permite; si no, empieza en silencio y activa el sonido con el
 * primer clic o toque en la página. Al salir de pantalla se pausa y, al volver,
 * continúa donde quedó. Al terminar se queda en el cierre, con el botón de
 * inscripción que trae dibujado: encima va un enlace real.
 */
export function VideoPortada({ src, enlace }: { src: string; enlace: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [mudo, setMudo] = useState(true);
  const [visible, setVisible] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const [cierre, setCierre] = useState(false);
  /** Lo que la persona eligió con el botón manda sobre lo automático. */
  const eligio = useRef(false);

  const reproducir = useCallback(async () => {
    const video = ref.current;
    if (!video || video.ended) return;
    try {
      await video.play();
    } catch (e) {
      // NotAllowedError: el navegador no permite sonido sin un clic previo.
      if (!(e instanceof DOMException) || e.name !== "NotAllowedError" || video.muted) return;
      video.muted = true;
      await video.play().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const quieto = movimientoReducido();
    let enPantalla = false;
    video.muted = false;

    const actualizar = () => {
      const tapado = document.hidden || document.querySelector("dialog[open]") !== null;
      if (enPantalla && !tapado) {
        if (!quieto || eligio.current) void reproducir();
      } else video.pause();
    };
    const observador = new IntersectionObserver(
      ([e]) => {
        enPantalla = e.intersectionRatio >= 0.35;
        actualizar();
      },
      { threshold: [0, 0.35] },
    );
    observador.observe(video);
    // Las ventanas de inscripción y programa tapan el video: también lo pausan.
    const ventanas = new MutationObserver(actualizar);
    document.querySelectorAll("dialog").forEach((d) => ventanas.observe(d, { attributes: true, attributeFilter: ["open"] }));
    document.addEventListener("visibilitychange", actualizar);

    const primerGesto = (e: Event) => {
      quitarGestos();
      if (eligio.current || quieto || (e.target as Element).closest?.("[data-sonido]")) return;
      video.muted = false;
      if (!video.paused) void reproducir();
    };
    const gestos = ["click", "keydown"] as const;
    const quitarGestos = () => gestos.forEach((g) => document.removeEventListener(g, primerGesto, true));
    gestos.forEach((g) => document.addEventListener(g, primerGesto, true));

    return () => {
      observador.disconnect();
      ventanas.disconnect();
      document.removeEventListener("visibilitychange", actualizar);
      quitarGestos();
    };
  }, [reproducir]);

  const alternar = () => {
    const video = ref.current;
    if (!video) return;
    eligio.current = true;
    if (video.ended) video.currentTime = 0;
    // Quieto o terminado: el botón lo pone en marcha con sonido.
    video.muted = video.paused ? false : !video.muted;
    void reproducir();
  };

  return (
    <>
      <video
        ref={ref}
        src={src}
        playsInline
        disablePictureInPicture
        preload="auto"
        aria-label="Video de presentación del curso"
        onPlaying={() => {
          setVisible(true);
          setTerminado(false);
        }}
        onEnded={() => setTerminado(true)}
        onTimeUpdate={(e) => setCierre(e.currentTarget.currentTime >= BOTON_DESDE)}
        onVolumeChange={(e) => setMudo(e.currentTarget.muted)}
        className={cn("absolute inset-0 size-full object-cover transition-opacity duration-500", visible ? "opacity-100" : "opacity-0")}
      />
      {visible && cierre && (
        <a
          href={enlace}
          aria-label="Inscríbete aquí"
          className="absolute left-[13%] top-[78.5%] z-10 h-[13%] w-[74%] rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426]"
        />
      )}
      <button
        type="button"
        data-sonido
        onClick={alternar}
        aria-label={!visible ? "Ver el video con sonido" : terminado ? "Ver el video otra vez" : mudo ? "Activar sonido" : "Silenciar"}
        className="absolute bottom-3 right-3 z-10 inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white/90 px-3.5 text-[14px] font-medium text-[#1A1426] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1426]"
      >
        {terminado ? <RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.8} /> : visible && !mudo ? <Volume2 aria-hidden="true" className="size-5" strokeWidth={1.8} /> : <VolumeX aria-hidden="true" className="size-5" strokeWidth={1.8} />}
        {/* En el celular, al final queda solo el ícono para no tapar la dirección escrita en el video. */}
        <span className={cn("empty:hidden", visible && cierre && "max-sm:hidden")}>
          {!visible ? "Ver video" : terminado ? "Ver otra vez" : mudo ? "Activar sonido" : null}
        </span>
      </button>
    </>
  );
}
