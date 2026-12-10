"""Record test lines with Kokoro into samples/try/ and append them to samples/try/index.json.

Usage: SPEED=0.9 .venv/bin/python tools/kokoro_try.py "af_bella,af_heart" "line one" "line two" ...
"""
import json, os, subprocess, sys, tempfile
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

SPEED = float(os.environ.get("SPEED", "0.9"))
kokoro = Kokoro("tools/models/kokoro-v1.0.onnx", "tools/models/voices-v1.0.bin")
voices, lines = sys.argv[1].split(","), sys.argv[2:]
out = Path("samples/try"); out.mkdir(parents=True, exist_ok=True)
index_file = out / "index.json"
index = json.loads(index_file.read_text()) if index_file.exists() else []
for v in voices:
    for n, line in enumerate(lines):
        audio, rate = kokoro.create(line, voice=v, speed=SPEED, lang="en-us")
        name = f"{v}-{SPEED}-{abs(hash(line)) % 10**8}.mp3"
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            sf.write(wav.name, audio, rate)
            subprocess.run(["lame", "--quiet", "-m", "m", "-b", "64", wav.name, str(out / name)], check=True)
        index.append({"voice": v, "speed": SPEED, "line": line, "file": name})
index_file.write_text(json.dumps(index, indent=1))
print(len(index), "clips in index")
