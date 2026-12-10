"""Record voice samples with Kokoro (local, free) into samples/kokoro-<voice>-<n>.mp3.

Usage (from the repo root): .venv/bin/python tools/kokoro_samples.py
"""
import subprocess
import tempfile
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

MODELS = Path("tools/models")
LINES = [
    "Oh no! Sharky has an ouchie on the knee!",
    "Oh no! There's a silly monster in the kitchen!",
    "Hooray! Super Lilah saved the day!",
]
# Warm, friendly-sounding voices. Prefix: a = American, b = British; f = female, m = male.
VOICES = ["af_heart", "af_bella", "af_nicole", "af_sarah", "af_sky", "bf_emma", "am_michael"]
SPEED = 0.9  # a little slower for a toddler

kokoro = Kokoro(str(MODELS / "kokoro-v1.0.onnx"), str(MODELS / "voices-v1.0.bin"))
out = Path("samples")
out.mkdir(exist_ok=True)

for voice in VOICES:
    lang = "en-gb" if voice.startswith("b") else "en-us"
    for n, line in enumerate(LINES):
        audio, rate = kokoro.create(line, voice=voice, speed=SPEED, lang=lang)
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            sf.write(wav.name, audio, rate)
            mp3 = out / f"kokoro-{voice.replace('_', '')}-{n}.mp3"
            subprocess.run(["lame", "--quiet", "-m", "m", "-b", "64", wav.name, str(mp3)], check=True)
        print("wrote", mp3)
