// Prints every line to pre-record as JSON: [{id, text, say}, ...].
// `id` comes from the display text (audioId); `say` is what the voice engine is given (sayAs).
// Used by tools/record.py.
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ctx = {};
vm.runInNewContext(readFileSync("scenarios.js", "utf8"), ctx);
const out = [];
const seen = new Map();
for (const text of ctx.allLines()) {
  const id = ctx.audioId(text);
  if (seen.has(id) && seen.get(id) !== text) throw new Error(`audioId collision: "${text}" vs "${seen.get(id)}"`);
  if (seen.has(id)) continue;
  seen.set(id, text);
  out.push({ id, text, say: ctx.sayAs(text) });
}
console.log(JSON.stringify(out));
