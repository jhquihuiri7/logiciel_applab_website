"""Genera el audio de la reunión simulada con voces sintéticas de Piper. Uso: audio.py <carpeta de voces> <salida.mp3>"""
import sys, json, wave, io, subprocess, glob
import numpy as np
from piper import PiperVoice, SynthesisConfig
from caso3 import REUNION, L, A, P, S, R
V, OUT = sys.argv[1], sys.argv[2]
VOCES = {L: ("es_AR-daniela-high", 0, 1.0), A: ("es_MX-ald-medium", 0, 1.0), P: ("es_ES-sharvard-medium", 1, 1.05), S: ("es_ES-davefx-medium", 0, 1.0), R: ("es_MX-claude-high", 0, 1.0)}
SR = 22050
cargadas = {}
def voz(n):
    if n not in cargadas: cargadas[n] = PiperVoice.load(glob.glob(f"{V}/vits-piper-{n}/*.onnx")[0])
    return cargadas[n]
rng = np.random.default_rng(4)
partes, marcas, t = [np.zeros(int(SR * .6))], [], .6
for p, texto in REUNION:
    n, sid, ritmo = VOCES[p]
    x = []
    for c in voz(n).synthesize(texto, syn_config=SynthesisConfig(speaker_id=sid if n.startswith("es_ES-sharvard") else None, length_scale=ritmo * 1.12, normalize_audio=True)):
        assert c.sample_rate == SR
        x += [c.audio_float_array, np.zeros(int(SR * .32))]
    x = np.concatenate(x); x = x * (.09 / np.sqrt((x[np.abs(x) > .01] ** 2).mean()))
    marcas.append(round(t, 1)); partes += [x, np.zeros(int(SR * rng.uniform(.45, .95)))]; t += (len(partes[-1]) + len(x)) / SR
a = np.concatenate(partes); a = a + rng.normal(0, .0009, len(a)); a = np.clip(a, -.95, .95)
w = io.BytesIO()
with wave.open(w, "wb") as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((a * 32767).astype("<i2").tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "-", "-c:a", "libmp3lame", "-b:a", "64k", OUT], input=w.getvalue(), check=True)
json.dump(dict(marcas=marcas, duracion=round(t, 1)), open("contenido/aula/marcas.json", "w"))
print("duración", round(t / 60, 2), "min")
