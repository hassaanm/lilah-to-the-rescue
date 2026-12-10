// Prints every line the app speaks as JSON: [{id, text}, ...]. Used by tools/record.py.
import { readFileSync } from "node:fs";
import vm from "node:vm";
const ctx = {};
vm.runInNewContext(readFileSync("scenarios.js", "utf8") + ";this.out=[...allLines(), ...EXTRA_LINES].map(t=>({id:audioId(t),text:t}));", ctx);
console.log(JSON.stringify(ctx.out));
