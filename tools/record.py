"""Records every line the app speaks with Kokoro into audio/<id>.mp3 (id = audioId(text)).
The voice is given sayAs(text), so respellings like "Dyno" never change the file name.
Also writes audio/manifest.json, the list of clip ids the app can play.

Trims silence at both ends. Skips clips that already exist and deletes clips no line uses, so rerun it after editing scenarios.
Usage (from the repo root): .venv/bin/python tools/record.py
Options: VOICE=af_bella SPEED=0.9 WORKERS=4
"""
import json, os, subprocess, tempfile
from multiprocessing import Pool
from pathlib import Path

VOICE = os.environ.get("VOICE", "af_bella")
SPEED = float(os.environ.get("SPEED", "0.9"))
WORKERS = int(os.environ.get("WORKERS", "4"))
OUT = Path("audio")
kokoro = None


def init():
    global kokoro
    from kokoro_onnx import Kokoro
    kokoro = Kokoro("tools/models/kokoro-v1.0.onnx", "tools/models/voices-v1.0.bin")


def trim(audio, rate, pad=0.03):
    """Cut the silence Kokoro leaves before and after the words, keeping a short pad."""
    import numpy as np
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    if not len(loud):
        return audio
    p = int(pad * rate)
    return audio[max(0, loud[0] - p): loud[-1] + p]


def record(item):
    import soundfile as sf
    audio, rate = kokoro.create(item["say"], voice=VOICE, speed=SPEED, lang="en-us")
    audio = trim(audio, rate)
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        sf.write(wav.name, audio, rate)
        subprocess.run(["lame", "--quiet", "-m", "m", "-b", "40", "--resample", "22.05",
                        wav.name, str(OUT / f"{item['id']}.mp3")], check=True)


if __name__ == "__main__":
    lines = json.loads(subprocess.run(["node", "tools/lines.mjs"], capture_output=True, text=True, check=True).stdout)
    # Warn about words Kokoro would spell out letter by letter (like "Pshhhhh" or "Brrr").
    import re
    from kokoro_onnx import Kokoro
    checker = Kokoro("tools/models/kokoro-v1.0.onnx", "tools/models/voices-v1.0.bin")
    words = {w for l in lines for w in re.findall(r"[A-Za-z][A-Za-z'-]*", l["say"])}
    spelled = sorted(w for w in words if re.search(r"eɪtʃ|ˌɛs|ˌɑːɹ|ˌiːˌ", checker.tokenizer.phonemize(w, "en-us")))
    if spelled:
        print("WARNING: these words will be spelled out letter by letter:", spelled, flush=True)
    del checker

    OUT.mkdir(exist_ok=True)
    todo = [l for l in lines if not (OUT / f"{l['id']}.mp3").exists()]
    print(f"{len(lines)} lines, {len(todo)} to record with {VOICE}", flush=True)
    with Pool(WORKERS, initializer=init) as pool:
        for n, _ in enumerate(pool.imap_unordered(record, todo, chunksize=8), 1):
            if n % 250 == 0:
                print(f"  {n}/{len(todo)}", flush=True)
    keep = {f"{l['id']}.mp3" for l in lines}
    stale = [f for f in OUT.glob("*.mp3") if f.name not in keep]
    for f in stale:
        f.unlink()
    missing = [l["text"] for l in lines if not (OUT / f"{l['id']}.mp3").exists()]
    if missing:
        raise SystemExit(f"{len(missing)} clips are missing, for example {missing[:3]}")
    ids = sorted(l["id"] for l in lines)
    (OUT / "manifest.json").write_text(json.dumps(ids, separators=(",", ":")) + "\n")
    print(f"Done. Removed {len(stale)} unused clips. Wrote audio/manifest.json with {len(ids)} ids.", flush=True)
