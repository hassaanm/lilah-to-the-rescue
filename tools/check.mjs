// Checks scenarios.js against the recorded clips. Run from the repo root: node tools/check.mjs
// Exits with a non-zero code if any check fails.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.runInNewContext(readFileSync("scenarios.js", "utf8"), ctx);
const { defaultSettings, SUGGESTIONS, STARTER_PLACES, makeScenario, makeCelebration, audioId, allLines, heroTitle, normalizePlace, countScenarios } = ctx;

const manifest = new Set(JSON.parse(readFileSync("audio/manifest.json", "utf8")));
const hasClip = (text) => manifest.has(audioId(text)) && existsSync(`audio/${audioId(text)}.mp3`);
const N = 20000;
let failed = 0;
const ok = (name, pass, detail = "") => {
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
  if (!pass) failed++;
};

// Walks every string a scenario or celebration exposes.
const allStrings = (s) => [s.emoji, s.opener, s.problem, s.place, s.hint, s.friend, ...s.speak, s.cheer, s.praise].filter((x) => typeof x === "string");

function run(settings, count, onSpeak) {
  const stats = { speak: 0, misses: 0, braces: 0 };
  const turnsSettings = { ...settings, mode: "turns" };
  for (let i = 0; i < count; i++) {
    const useTurns = i % 4 === 3;
    const s = makeScenario(useTurns ? turnsSettings : settings, { turn: i });
    const c = makeCelebration(s.heroes);
    for (const obj of [s, c]) {
      for (const t of allStrings(obj)) if (/[{}]/.test(t)) stats.braces++;
      for (const t of obj.speak) {
        stats.speak++;
        if (!hasClip(t)) stats.misses++;
        onSpeak?.(t);
      }
    }
  }
  return stats;
}

// 1 + 2. Defaults and every suggestion: zero misses, no braces.
const def = defaultSettings();
const full = defaultSettings();
full.friends = [...new Set([...full.friends, ...SUGGESTIONS.friends])];
full.houses = [
  { name: "Home", places: [...new Set([...full.houses[0].places, ...STARTER_PLACES, ...SUGGESTIONS.places])] },
  { name: "Starter", places: [...STARTER_PLACES] },
];
full.heroes = [];
for (let i = 0; i < 8; i++) {
  const power = SUGGESTIONS.powers[(i * 3) % SUGGESTIONS.powers.length];
  const name = SUGGESTIONS.heroNames[(i * 5 + 1) % SUGGESTIONS.heroNames.length];
  if (power !== name) full.heroes.push({ power, name, style: "any", emoji: null, active: true });
}
full.heroes.push({ power: "", name: "Lilah", style: "girl", emoji: null, active: true });
full.heroes.push({ power: "Mermaid", name: "Micah", style: "boy", emoji: null, active: false });
const fullAllHeroes = { ...full, heroes: [] };
for (const power of SUGGESTIONS.powers)
  for (const name of SUGGESTIONS.heroNames)
    if (power !== name) fullAllHeroes.heroes.push({ power, name, style: "any", emoji: null, active: true });

for (const [label, settings] of [["default settings", def], ["every suggestion", full], ["every power x name (one hero per turn)", { ...fullAllHeroes, mode: "turns" }]]) {
  const r = run(settings, N);
  ok(`${label}: ${N} scenarios, ${r.speak} utterances, zero clip misses`, r.misses === 0, `misses=${r.misses}`);
  ok(`${label}: no "{" or "}" in any text`, r.braces === 0, `braces=${r.braces}`);
}
// Second house of the full settings uses the starter places.
{
  const r = run({ ...full, house: 1 }, 5000);
  ok("starter house: zero clip misses", r.misses === 0, `misses=${r.misses}`);
}

// Every line the recorder knows is in the manifest, and the manifest has no unused ids.
{
  const lines = allLines();
  const missing = lines.filter((l) => !hasClip(l));
  ok(`allLines(): ${lines.length} lines all have a clip`, missing.length === 0, missing.slice(0, 3).join(" | "));
  const ids = new Set(lines.map(audioId));
  ok("allLines(): no audioId collisions", ids.size === new Set(lines.map((l) => audioId(l))).size && ids.size === lines.length);
  const extra = [...manifest].filter((id) => !ids.has(id));
  ok("manifest has no ids without a line", extra.length === 0, `extra=${extra.length}`);
}

// 3. Custom friend, place and hero: only utterances with the custom text may miss.
{
  const custom = defaultSettings();
  custom.friends.push("Zzyzx");
  custom.houses[0].places.push("the secret cave");
  custom.heroes.push({ power: "Zippy", name: "Zorro", style: "any", emoji: null, active: true });
  custom.heroes.push({ power: "", name: "Zelda", style: "any", emoji: null, active: true });
  const bad = [];
  const seen = { friend: 0, place: 0, hero: 0, zelda: 0 };
  const r = run(custom, N, (t) => {
    const hasCustom = /Zzyzx|secret cave|Zippy Zorro|Zelda/.test(t);
    if (!hasClip(t) && !hasCustom) bad.push(t);
    if (hasCustom && hasClip(t)) bad.push("custom text has a clip?! " + t);
    if (/Zzyzx/.test(t)) seen.friend++;
    if (/secret cave/.test(t)) seen.place++;
    if (/Zippy Zorro/.test(t)) seen.hero++;
    if (/Zelda/.test(t)) seen.zelda++;
  });
  ok("custom friend/place/hero: only custom utterances miss", bad.length === 0, bad.slice(0, 3).join(" | "));
  ok("custom friend/place/hero: custom text was used", Object.values(seen).every((n) => n > 0), JSON.stringify(seen));
  // Custom things never leak into other utterances.
  let leak = 0;
  for (let i = 0; i < 3000; i++) {
    const s = makeScenario(custom, { turn: i });
    if (/Zzyzx/.test(s.hint) || /Zzyzx/.test(s.opener) || /secret cave/.test(s.problem)) leak++;
  }
  ok("custom text only appears in its own utterance", leak === 0, `leaks=${leak}`);
}

// 4. Edge cases do not throw.
{
  const attempt = (label, fn) => {
    try { fn(); ok(`edge case: ${label}`, true); } catch (e) { ok(`edge case: ${label}`, false, e.message); }
  };
  const noHeroes = defaultSettings(); noHeroes.heroes.forEach((h) => (h.active = false));
  attempt("no active heroes", () => {
    for (let i = 0; i < 200; i++) {
      const s = makeScenario(noHeroes, { turn: i });
      if (s.heroes.length !== 0) throw new Error("heroes not empty");
      if (s.speak.some((t) => t === "Super Lilah!" || t === "Spider Micah!")) throw new Error("hero called");
      makeCelebration(s.heroes);
    }
  });
  const noHeroList = { ...defaultSettings(), heroes: [] };
  attempt("empty hero list", () => { for (let i = 0; i < 50; i++) { makeScenario(noHeroList, { turn: i }); makeScenario({ ...noHeroList, mode: "turns" }, { turn: i }); } });
  const noFriends = { ...defaultSettings(), friends: [] };
  attempt("empty friends: no scenario has a friend", () => {
    for (let i = 0; i < 2000; i++) {
      const s = makeScenario(noFriends, { turn: i });
      if (s.friend !== null) throw new Error("friend set");
      if (/\{|\}/.test(s.problem)) throw new Error("brace");
    }
  });
  const noPlaces = defaultSettings(); noPlaces.houses[0].places = [];
  attempt("empty places: place is null and not spoken", () => {
    for (let i = 0; i < 200; i++) {
      const s = makeScenario(noPlaces, { turn: i });
      if (s.place !== null) throw new Error("place not null");
      if (s.speak.some((t) => /^(Hurry to|Run to|Fly over to|Zoom over to|Quick, go to) /.test(t))) throw new Error("place spoken");
    }
  });
  attempt("no houses at all, house index out of range", () => {
    makeScenario({ ...defaultSettings(), houses: [] }, {});
    makeScenario({ ...defaultSettings(), house: 7 }, {});
  });
  attempt("nothing at all (no heroes, friends or places)", () => {
    const s = makeScenario({ heroes: [], friends: [], houses: [], house: 0, mode: "turns" }, { turn: 3 });
    if (!s.speak.length) throw new Error("empty speak");
    makeCelebration([]);
  });
  attempt("settings and opts undefined", () => { makeScenario(); makeScenario(undefined, { turn: 2 }); makeCelebration(); countScenarios(); });
  attempt("turns mode cycles through the heroes", () => {
    const s = { ...defaultSettings(), mode: "turns" };
    const names = [0, 1, 2, 3, 4].map((i) => heroTitle(makeScenario(s, { turn: i }).heroes[0]));
    if (names.join() !== "Super Lilah,Spider Micah,Super Lilah,Spider Micah,Super Lilah") throw new Error(names.join());
    if (makeScenario(s, { turn: 0 }).heroes.length !== 1) throw new Error("more than one hero");
  });
  attempt("turns mode skips inactive heroes", () => {
    const s = { ...defaultSettings(), mode: "turns" };
    s.heroes[0].active = false;
    for (let i = 0; i < 5; i++) if (heroTitle(makeScenario(s, { turn: i }).heroes[0]) !== "Spider Micah") throw new Error("inactive hero called");
  });
  attempt("negative turn", () => makeScenario({ ...defaultSettings(), mode: "turns" }, { turn: -3 }));
  attempt("together mode does not say hero names", () => {
    const s = makeScenario(defaultSettings(), {});
    if (s.speak.some((t) => t === "Super Lilah!" || t === "Spider Micah!")) throw new Error(s.speak.join("|"));
  });
  attempt("turns mode says the one hero's name", () => {
    const s = makeScenario({ ...defaultSettings(), mode: "turns" }, { turn: 1 });
    if (s.speak[1] !== "Spider Micah!") throw new Error(s.speak.join("|"));
  });
}

// 5. audioId, heroTitle, normalizePlace.
ok(`audioId("Grandma’s room") === audioId("grandma's  room")`, audioId("Grandma’s room") === audioId("grandma's  room"));
ok("audioId trims and ignores case", audioId("  Oh NO! ") === audioId("oh no!"));
ok("audioId differs for different text", audioId("Hurray!") !== audioId("Yay!"));
ok("heroTitle", heroTitle({ power: " Super ", name: "Lilah" }) === "Super Lilah" && heroTitle({ power: "", name: "Lilah" }) === "Lilah" && heroTitle({ power: "Super", name: "" }) === "Super");
{
  const cases = { kitchen: "the kitchen", "  living   room ": "the living room", "the couch": "the couch", "Grandma’s room": "Grandma's room",
    "Mom and Dad's room": "Mom and Dad's room", "a big tent": "a big tent", "my room": "my room", "": "" };
  const bad = Object.entries(cases).filter(([i, o]) => normalizePlace(i) !== o).map(([i]) => i);
  ok("normalizePlace", bad.length === 0, bad.join(" | "));
}
ok("sayAs: Dino -> Dyno, display text unchanged", ctx.sayAs("Dino's fire! dino") === "Dyno's fire! dyno" && audioId("Dino!") !== audioId("Dyno!"));
ok("sayAs: does not change other words", ctx.sayAs("Dinosaur") === "Dinosaur");

// Files on disk.
{
  const files = readdirSync("audio").filter((f) => f.endsWith(".mp3"));
  const small = files.filter((f) => statSync(`audio/${f}`).size < 2048);
  ok(`${files.length} mp3 files, none under 2 KB`, small.length === 0, small.slice(0, 5).join(" "));
  ok("every mp3 is in the manifest and every manifest id has an mp3", files.length === manifest.size && files.every((f) => manifest.has(f.slice(0, -4))), `files=${files.length} manifest=${manifest.size}`);
}

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
