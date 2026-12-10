// To the Rescue! — scenario content and builder.
//
// A scenario is a short list of complete utterances ("speak"). Each utterance has at most ONE
// customizable thing in it (a hero, a friend, or a place), so each one is a small set of
// pre-recorded clips and a custom name only affects its own utterance.
//
//   opener  "Oh no!"                                   (no names)
//   heroes  "Super Lilah!", "Spider Micah!"            (one call per hero)
//   problem "Sharky has an ouchie on the knee!"        (at most one friend, no place)
//   place   "Fly over to the kitchen!"
//   hint    "Kiss it better and give a pretend band-aid!"  (no names, no places)
//
// This file defines plain browser globals (see the list at the bottom). No DOM, no modules.
// To add adventures, edit PROBLEMS below, then run `.venv/bin/python tools/record.py`.

(function () {
  const DEFAULT_HEROES = [
    { power: "Super", name: "Lilah", style: "girl", emoji: null, active: true },
    { power: "Spider", name: "Micah", style: "boy", emoji: null, active: true },
  ];

  // Characters who need help. "Brother" is a hero, so he is only a suggestion.
  const DEFAULT_FRIENDS = ["Sharky", "Mom", "Dad", "Dino", "Mickey Mouse", "Baby"];

  // Stored exactly as spoken after "to". No outdoor places on purpose.
  const DEFAULT_PLACES = [
    "the living room", "the kitchen", "the dining table", "the couch", "Mom and Dad's room",
    "Brother's room", "Lilah's room", "Dad's office", "the bathtub", "the Christmas tree",
    "the gymnastics bar", "the fridge", "the kitchen windows", "the front door", "the shoe closet",
    "Lilah's bed", "Brother's bed", "Mom and Dad's bed", "the closet",
  ];

  // Generic places for a newly added house. All of them have clips.
  const STARTER_PLACES = [
    "the living room", "the kitchen", "the couch", "the table", "the bathroom", "the front door",
    "the bedroom", "the hallway", "the stairs", "the rug", "the window", "the TV",
  ];

  // Extra values that also have clips, so common additions sound seamless.
  const SUGGESTIONS = {
    friends: [
      "Brother", "Sister", "Lilah", "Micah", "Dallas", "Teddy", "Bunny", "Puppy", "Kitty", "Dolly",
      "Minnie Mouse", "Grandma", "Grandpa", "Bluey", "Elmo", "Ducky", "Froggy", "Piggy", "Monkey",
    ],
    places: [
      "the bathroom", "the hallway", "the stairs", "the playroom", "the toy box", "the bookshelf",
      "the rug", "the window", "the TV", "the high chair", "the play mat", "the big pillow",
      "the bedroom", "the table", "the guest room", "the basement", "Grandma's room",
      "Grandpa's room", "Baby's room", "Micah's room", "Dallas's room", "the crib", "the chair",
      "the door", "the laundry room", "the pantry", "the dining room", "the sofa", "the bed",
      "the bunk bed", "the rocking chair", "the nursery", "the toy shelf", "the art table",
    ],
    powers: [
      "Super", "Spider", "Bat", "Iron", "Captain", "Wonder", "Princess", "Ninja", "Mighty", "Turbo",
      "Rocket", "Robo", "Dino", "Fairy", "Unicorn", "Magic", "Thunder", "Flash", "Ice", "Fire",
      "Star", "Speedy", "Tiger", "Dragon", "Mermaid", "Doctor",
    ],
    heroNames: [
      "Lilah", "Micah", "Sharky", "Dino", "Dallas", "Baby", "Mom", "Dad", "Mickey", "Brother", "Sister",
    ],
  };

  // ---- pronunciation ----
  // Respellings for the voice engine. The clip id always comes from the DISPLAY text.
  // Kokoro says "Dino" as "DEE-no"; "Dyno" gives the phonemes dˈaɪnoʊ ("DIE-no").
  // It also says "Bluey" as "BLOO-wye" and "heroes" as "HEE-uh-roze".
  const SAY_AS = {
    dino: "Dyno",
    bluey: "Blooey",
    hero: "Heero",
    heroes: "Heeroes",
    superhero: "Superheero",
    superheroes: "Superheeroes",
  };
  const SAY_AS_RE = new RegExp("\\b(" + Object.keys(SAY_AS).join("|") + ")\\b", "gi");

  // Keeps the casing of the first letter, so "heroes" in the middle of a sentence stays lowercase.
  function sayAs(text) {
    return String(text).replace(/[\u2018\u2019]/g, "'").replace(SAY_AS_RE, (m) => {
      const rep = SAY_AS[m.toLowerCase()];
      return m[0] === m[0].toLowerCase() ? rep[0].toLowerCase() + rep.slice(1) : rep;
    });
  }

  // ---- utterances ----
  // Openers have no names. Pools depend on how many heroes are called.
  const OPENERS = {
    any: ["Oh no!", "Uh oh!", "Help!", "Emergency!", "Oh my goodness!", "Yikes!"],
    one: ["Superhero, we need you!", "Quick, superhero!"],
    many: ["Calling all superheroes!", "Heroes, we need you!", "Quick, heroes!"],
  };

  const CHEERS = ["Hurray!", "Yay!", "Wow!", "Amazing!", "You did it!"];
  const PRAISE = {
    any: ["You saved the day!", "Everyone is safe now!"],
    one: ["Great job, superhero!", "Thank you, superhero!"],
    many: ["Great job, superheroes!", "Thank you, heroes!"],
  };

  // Place sentence = variant + " " + place + "!". Each one works for a room and for an object.
  const PLACE_VARIANTS = ["Hurry to", "Run to", "Fly over to", "Zoom over to", "Quick, go to"];

  // Problems. Each mission has:
  //   emoji - the big picture on the card
  //   say   - templates. {friend} and any key in `extra` get filled in. No place words.
  //   hint  - what the heroes can do. One fixed line: no names, no places.
  //   extra - optional word lists used only by this mission
  const PROBLEMS = [
    {
      emoji: "🔥",
      say: ["There's a teeny tiny fire!", "Smoke! Something is burning!"],
      hint: "Spray the super water hose! Splash, splash!",
    },
    {
      emoji: "👾",
      say: ["There's a {kind} monster!", "A {kind} monster is hiding!"],
      extra: { kind: ["silly", "grumpy", "sneaky", "stinky", "giggly", "fuzzy", "purple", "noisy", "wiggly", "tickly"] },
      hint: "Zap it with super powers and say \"GO AWAY, MONSTER!\"",
    },
    {
      emoji: "🩹",
      say: [
        "{friend} has an ouchie on the {body}!",
        "{friend} bumped the {body}!",
        "{friend} fell down and has an ouchie!",
      ],
      extra: { body: ["knee", "elbow", "tummy", "nose", "toe", "finger", "head", "tail"] },
      hint: "Kiss it better and give a pretend band-aid!",
    },
    {
      emoji: "💧",
      say: ["{liquid} spilled all over the floor!", "{liquid} is everywhere!"],
      extra: { liquid: ["Water", "Milk", "Juice", "Rainbow paint", "Bubble soap", "Chocolate milk", "Pink lemonade"] },
      hint: "Wipe it up! Wipe, wipe, wipe!",
    },
    {
      emoji: "🆘",
      say: ["{friend} is stuck and can't get out!", "{friend} is stuck up high!"],
      hint: "Use super strength to pull them out! Heave-ho!",
    },
    {
      emoji: "😢",
      say: ["{friend} is sad and needs a big hug!", "{friend} is crying!", "{friend} is lonely!"],
      hint: "Give the biggest, squeeziest super hug!",
    },
    {
      emoji: "🔎",
      say: ["{friend}'s {item} is missing!", "{friend} can't find the {item}!"],
      extra: { item: ["blankie", "shoe", "hat", "sock", "binky", "crown", "cup", "favorite ball", "sunglasses", "snack"] },
      hint: "Search everywhere with super eyes and bring it back!",
    },
    {
      emoji: "🐸",
      say: ["A {critter} got loose!", "Look out! A {critter} is on the loose!"],
      extra: { critter: ["bouncy frog", "wiggly worm", "runaway bunny", "baby duck", "silly chicken", "little ladybug", "zoomy puppy", "baby penguin"] },
      hint: "Catch it gently and take it home!",
    },
    {
      emoji: "🌧️",
      say: ["It's raining inside the house!"],
      hint: "Blow the rain cloud away! Whoooosh!",
    },
    {
      emoji: "🥶",
      say: ["{friend} is freezing cold!", "{friend} is cold and shivering!"],
      hint: "Bring a warm blanket and tuck them in!",
    },
    {
      emoji: "🌙",
      say: ["{friend} can't fall asleep!", "{friend} had a bad dream!"],
      hint: "Sing a lullaby and pat-pat-pat them to sleep!",
    },
    {
      emoji: "🍪",
      say: ["{friend} is sooo hungry!", "{friend}'s tummy is rumbling!"],
      hint: "Cook a pretend snack and feed them!",
    },
    {
      emoji: "🧸",
      say: ["Toys are all over the floor!", "It's a big messy mess!"],
      hint: "Super speed clean-up! Zoom zoom zoom!",
    },
    {
      emoji: "🌋",
      say: ["The floor turned into lava!", "The floor is hot lava!"],
      hint: "Jump to safety! Don't touch the lava!",
    },
    {
      emoji: "🎈",
      say: ["{friend}'s balloon is floating away!", "A balloon is stuck up high!"],
      hint: "Super jump and grab it!",
    },
    {
      emoji: "🫧",
      say: ["Bubbles are filling up the house!", "A giant bubble trapped {friend}!"],
      hint: "Pop, pop, pop all the bubbles!",
    },
    {
      emoji: "🦹",
      say: [
        "The Cookie Thief is sneaking around!",
        "The Sock Snatcher took {friend}'s socks!",
        "The Tickle Bandit is hiding!",
      ],
      hint: "Chase the bad guy and save the day!",
    },
    {
      emoji: "🕷️",
      say: ["A tiny spider is scaring {friend}!", "A buzzy bee flew into the house!"],
      hint: "Gently shoo it away. Bye-bye, buggy!",
    },
    {
      emoji: "🎵",
      say: ["The music stopped and {friend} needs a dance partner!", "{friend} forgot how to dance!"],
      hint: "Do a super dance! Wiggle, wiggle, spin!",
    },
    {
      emoji: "⭐",
      say: ["A star fell out of the sky!"],
      hint: "Find it and fly it back up into the sky!",
    },
    {
      emoji: "🤧",
      say: ["{friend} has the sniffles!", "{friend} has a tummy ache!"],
      hint: "Be the doctor! Check their heartbeat and give pretend medicine.",
    },
    {
      emoji: "🌱",
      say: ["The plants are thirsty!"],
      hint: "Water them! Drip, drip, drip!",
    },
  ];

  // One entry per template: { emoji, text, hint, extraKeys, needsFriend }.
  const TEMPLATES = PROBLEMS.flatMap((m) =>
    m.say.map((text) => ({
      emoji: m.emoji,
      text,
      hint: m.hint,
      extra: m.extra || {},
      needsFriend: text.includes("{friend}"),
    }))
  );

  // ---- helpers ----
  const clean = (s) => String(s == null ? "" : s).replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
  const unique = (list) => [...new Set(list)];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function fill(template, words) {
    return template.replace(/\{(\w+)\}/g, (_, key) => (words[key] != null ? words[key] : `{${key}}`));
  }

  function defaultSettings() {
    return {
      heroes: DEFAULT_HEROES.map((h) => ({ ...h })),
      mode: "together",
      friends: [...DEFAULT_FRIENDS],
      houses: [{ name: "Home", places: [...DEFAULT_PLACES] }],
      house: 0,
    };
  }

  function heroTitle(hero) {
    return clean([hero && hero.power, hero && hero.name].filter(Boolean).join(" "));
  }

  // Place as spoken after "to": "kitchen" -> "the kitchen"; "Grandma's room" stays as it is.
  function normalizePlace(text) {
    const t = clean(text);
    if (!t) return "";
    const words = t.split(" ");
    if (/^(the|a|an|my|our|your|his|her|their)$/i.test(words[0])) return t;
    if (words.some((w) => /'s$/i.test(w) || /^(his|her|their)$/i.test(w))) return t;
    return "the " + t;
  }

  // Short id for a line of text; clips live at audio/<id>.mp3. Case-insensitive, collapses
  // spaces, and treats curly and straight apostrophes the same (53-bit hash, base 36).
  function audioId(text) {
    const s = clean(text).toLowerCase();
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  function heroCall(hero) {
    const title = heroTitle(hero);
    return title ? title + "!" : null;
  }

  function activeHeroes(settings) {
    return ((settings && settings.heroes) || []).filter((h) => h && h.active !== false && heroTitle(h));
  }

  function currentPlaces(settings) {
    const houses = (settings && settings.houses) || [];
    const house = houses[(settings && settings.house) | 0] || houses[0];
    return ((house && house.places) || []).map(clean).filter(Boolean);
  }

  function poolFor(pools, heroCount) {
    return pools.any.concat(heroCount === 1 ? pools.one : pools.many);
  }

  function makeScenario(settings, opts) {
    const s = settings || defaultSettings();
    const all = activeHeroes(s);
    let heroes = all;
    if (s.mode === "turns" && all.length) {
      const turn = (opts && opts.turn) | 0;
      heroes = [all[((turn % all.length) + all.length) % all.length]];
    }
    const friends = (s.friends || []).map(clean).filter(Boolean);
    const places = currentPlaces(s);

    const template = pick(friends.length ? TEMPLATES : TEMPLATES.filter((t) => !t.needsFriend));
    const words = {};
    let friend = null;
    if (template.needsFriend) words.friend = friend = pick(friends);
    for (const [key, list] of Object.entries(template.extra)) {
      if (template.text.includes(`{${key}}`)) words[key] = pick(list);
    }
    const problem = fill(template.text, words);
    const place = places.length ? `${pick(PLACE_VARIANTS)} ${pick(places)}!` : null;
    const opener = pick(poolFor(OPENERS, heroes.length));

    // Only "Take turns" says the hero's name, so the kids hear whose turn it is.
    // "Together" skips the names: the chips and colors already show them, and it keeps each tap short.
    const speak = [opener];
    if (s.mode === "turns") for (const h of heroes) speak.push(heroCall(h));
    speak.push(problem);
    if (place) speak.push(place);
    speak.push(template.hint);
    return { emoji: template.emoji, opener, heroes, friend, problem, place, hint: template.hint, speak };
  }

  function makeCelebration(heroes) {
    const hs = (heroes || []).filter((h) => h && heroTitle(h));
    const cheer = pick(CHEERS);
    const praise = pick(poolFor(PRAISE, hs.length));
    return { cheer, praise, speak: [cheer, ...hs.map(heroCall), praise] };
  }

  // Every distinct problem text the template list can make for a set of friends.
  function problemCount(friendCount) {
    let total = 0;
    for (const t of TEMPLATES) {
      if (t.needsFriend && !friendCount) continue;
      let n = t.needsFriend ? friendCount : 1;
      for (const [key, list] of Object.entries(t.extra)) if (t.text.includes(`{${key}}`)) n *= list.length;
      total += n;
    }
    return total;
  }

  // Distinct problem x place combinations (for the "N adventures" badge).
  function countScenarios(settings) {
    const s = settings || defaultSettings();
    const friends = unique((s.friends || []).map(clean).filter(Boolean));
    const places = unique(currentPlaces(s));
    return problemCount(friends.length) * Math.max(places.length, 1);
  }

  // Every distinct text for one template, for the given friends.
  function expandTemplate(t, friends) {
    let out = [t.text];
    const keys = unique([...t.text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
    for (const key of keys) {
      const list = key === "friend" ? friends : t.extra[key];
      out = out.flatMap((text) => list.map((w) => text.split(`{${key}}`).join(w)));
    }
    return out;
  }

  // Every utterance to pre-record.
  function allLines() {
    const lines = new Set();
    for (const pools of [OPENERS, PRAISE]) for (const list of Object.values(pools)) list.forEach((l) => lines.add(l));
    CHEERS.forEach((l) => lines.add(l));

    const powers = unique([...DEFAULT_HEROES.map((h) => h.power), ...SUGGESTIONS.powers]);
    const names = unique([...DEFAULT_HEROES.map((h) => h.name), ...SUGGESTIONS.heroNames]);
    for (const name of names) {
      lines.add(`${name}!`);
      for (const power of powers) if (power !== name) lines.add(`${power} ${name}!`);
    }

    const friends = unique([...DEFAULT_FRIENDS, ...SUGGESTIONS.friends]);
    for (const t of TEMPLATES) {
      expandTemplate(t, friends).forEach((l) => lines.add(l));
      lines.add(t.hint);
    }

    const places = unique([...DEFAULT_PLACES, ...STARTER_PLACES, ...SUGGESTIONS.places]);
    for (const v of PLACE_VARIANTS) for (const p of places) lines.add(`${v} ${p}!`);
    return [...lines];
  }

  Object.assign(globalThis, {
    defaultSettings, STARTER_PLACES, SUGGESTIONS, heroTitle, normalizePlace, makeScenario,
    makeCelebration, audioId, sayAs, countScenarios, allLines,
    // Extra, for tools and the check script only.
    __content: { TEMPLATES, PROBLEMS, OPENERS, CHEERS, PRAISE, PLACE_VARIANTS, DEFAULT_PLACES, DEFAULT_FRIENDS, SAY_AS },
  });
})();
