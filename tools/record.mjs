// Records every scenario line with a macOS voice into audio/<id>.mp3.
// Skips clips that already exist, so rerun it after adding scenarios.
// Usage (from the repo root): node tools/record.mjs
// Options: VOICE="Zoe (Premium)" RATE=165 node tools/record.mjs
import { readFileSync, existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";

const run = promisify(execFile);
const VOICE = process.env.VOICE || "Zoe (Premium)";
const RATE = process.env.RATE || "165";

// Load our own scenarios.js (a plain browser script) to reuse allLines() and audioId().
const ctx = {};
vm.runInNewContext(readFileSync("scenarios.js", "utf8") + ";this.allLines=allLines;this.audioId=audioId;this.EXTRA=EXTRA_LINES;", ctx);

const lines = [...ctx.allLines(), ...ctx.EXTRA];
mkdirSync("audio", { recursive: true });
const todo = lines.filter((t) => !existsSync(`audio/${ctx.audioId(t)}.mp3`));
console.log(`${lines.length} lines, ${todo.length} to record with ${VOICE}`);

let done = 0;
async function record(text) {
  const id = ctx.audioId(text);
  const aiff = join(tmpdir(), `lilah-${id}.aiff`);
  await run("say", ["-v", VOICE, "-r", RATE, "-o", aiff, "--", text]);
  await run("lame", ["--quiet", "-m", "m", "-b", "40", "--resample", "22.05", aiff, `audio/${id}.mp3`]);
  rmSync(aiff, { force: true });
  if (++done % 250 === 0) console.log(`  ${done}/${todo.length}`);
}

const queue = [...todo];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) await record(queue.shift());
}));
console.log(`Done. ${readdirSync("audio").length} clips in audio/`);
