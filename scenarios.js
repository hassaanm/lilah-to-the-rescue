// Super Lilah to the Rescue — scenario builder.
//
// To add more adventures, edit the lists below:
//   FRIENDS  - toys and people Lilah can help
//   ROOMS    - rooms in the house ("in the ___")
//   SPOTS    - things in the house ("by the ___")
//   MISSIONS - each one makes many scenarios by mixing in the lists above
//
// Each mission has:
//   emoji  - the big picture on the card
//   say    - list of templates; {friend}, {room}, {spot} and any key in `extra` get filled in
//   hint   - what Lilah can do (shown small for Daddy)
//   extra  - optional extra word lists used only by this mission

const FRIENDS = [
  "Sharky", "Sharky", "Sharky", // Sharky shows up more often
  "Daddy", "Mommy", "Teddy Bear", "Baby Dolly", "Bunny", "Puppy", "Kitty", "Dino",
];

const ROOMS = [
  "kitchen", "living room", "dining room", "bathroom", "bedroom", "hallway",
  "playroom", "closet",
];

const SPOTS = [
  "couch", "ball", "dining table", "front door", "toy box", "stairs", "rug",
  "window", "bathtub", "bed", "bookshelf", "fridge", "high chair", "play mat",
  "shoe pile", "big pillow", "TV",
];

const MISSIONS = [
  {
    emoji: "🔥",
    say: [
      "The {spot} is on fire!",
      "There's a teeny tiny fire by the {spot}!",
      "Smoke is coming out of the {room}!",
    ],
    hint: "Spray the super water hose! Splash, splash!",
  },
  {
    emoji: "👾",
    say: [
      "There's a {kind} monster in the {room}!",
      "A {kind} monster is hiding behind the {spot}!",
      "A {kind} monster is sitting on the {spot}!",
    ],
    extra: { kind: ["silly", "grumpy", "sneaky", "stinky", "giggly", "fuzzy", "purple", "noisy", "wiggly", "tickly"] },
    hint: "Zap it with super powers and say \"GO AWAY, MONSTER!\"",
  },
  {
    emoji: "🩹",
    say: [
      "{friend} has an ouchie on the {body}!",
      "{friend} bumped the {body} on the {spot}!",
      "{friend} fell down in the {room} and has an ouchie!",
    ],
    extra: { body: ["knee", "elbow", "tummy", "nose", "toe", "finger", "head", "tail"] },
    hint: "Kiss it better and give a pretend band-aid!",
  },
  {
    emoji: "💧",
    say: [
      "{liquid} spilled on the floor by the {spot}!",
      "{liquid} is all over the {room} floor!",
    ],
    extra: { liquid: ["Water", "Milk", "Juice", "Rainbow paint", "Bubble soap", "Chocolate milk", "Pink lemonade"] },
    hint: "Wipe it up! Wipe, wipe, wipe!",
  },
  {
    emoji: "🆘",
    say: [
      "{friend} is stuck under the {spot}!",
      "{friend} is stuck on top of the {spot}!",
      "{friend} is stuck in the {room} and can't get out!",
    ],
    hint: "Use super strength to pull them out! Heave-ho!",
  },
  {
    emoji: "😢",
    say: [
      "{friend} is sad and needs a big hug!",
      "{friend} is crying in the {room}!",
      "{friend} is lonely by the {spot}!",
    ],
    hint: "Give the biggest, squeeziest super hug!",
  },
  {
    emoji: "🔎",
    say: [
      "{friend} lost their {item}! Maybe it's near the {spot}?",
      "{friend}'s {item} is missing from the {room}!",
    ],
    extra: { item: ["blankie", "shoe", "hat", "sock", "binky", "crown", "cup", "favorite ball", "sunglasses", "snack"] },
    hint: "Search everywhere with super eyes and bring it back!",
  },
  {
    emoji: "🐸",
    say: [
      "A {critter} got loose in the {room}!",
      "A {critter} is hopping around the {spot}!",
    ],
    extra: { critter: ["bouncy frog", "wiggly worm", "runaway bunny", "baby duck", "silly chicken", "little ladybug", "zoomy puppy", "baby penguin"] },
    hint: "Catch it gently and take it home!",
  },
  {
    emoji: "🌧️",
    say: [
      "It's raining inside the {room}!",
      "A rain cloud is stuck over the {spot}!",
    ],
    hint: "Blow the rain cloud away! Whoooosh!",
  },
  {
    emoji: "🥶",
    say: [
      "{friend} is freezing cold in the {room}!",
      "{friend} is cold and shivering by the {spot}!",
    ],
    hint: "Bring a warm blanket and tuck them in!",
  },
  {
    emoji: "🌙",
    say: [
      "{friend} can't fall asleep!",
      "{friend} had a bad dream in the {room}!",
    ],
    hint: "Sing a lullaby and pat-pat-pat them to sleep!",
  },
  {
    emoji: "🍪",
    say: [
      "{friend} is sooo hungry!",
      "{friend}'s tummy is rumbling in the {room}!",
    ],
    hint: "Cook a pretend snack and feed them!",
  },
  {
    emoji: "🧸",
    say: [
      "Toys are all over the {spot}!",
      "The {room} is a big messy mess!",
    ],
    hint: "Super speed clean-up! Zoom zoom zoom!",
  },
  {
    emoji: "🌋",
    say: [
      "The floor turned into lava! Get to the {spot}!",
      "The {room} floor is hot lava!",
    ],
    hint: "Jump to safety and rescue {friend} too!",
  },
  {
    emoji: "🎈",
    say: [
      "{friend}'s balloon is floating away in the {room}!",
      "A balloon is stuck up high above the {spot}!",
    ],
    hint: "Super jump and grab it!",
  },
  {
    emoji: "🫧",
    say: [
      "Bubbles are filling up the {room}!",
      "A giant bubble trapped {friend} by the {spot}!",
    ],
    hint: "Pop, pop, pop all the bubbles!",
  },
  {
    emoji: "🦹",
    say: [
      "The Cookie Thief is sneaking into the {room}!",
      "The Sock Snatcher took {friend}'s socks!",
      "The Tickle Bandit is hiding by the {spot}!",
    ],
    hint: "Chase the bad guy and save the day!",
  },
  {
    emoji: "🕷️",
    say: [
      "A tiny spider is scaring {friend} in the {room}!",
      "A buzzy bee flew into the {room}!",
    ],
    hint: "Gently help it back outside. Bye-bye, buggy!",
  },
  {
    emoji: "🎵",
    say: [
      "The music stopped and {friend} needs a dance partner!",
      "{friend} forgot how to dance!",
    ],
    hint: "Do a super dance! Wiggle, wiggle, spin!",
  },
  {
    emoji: "⭐",
    say: [
      "A star fell out of the sky into the {room}!",
      "The moon is lost and hiding by the {spot}!",
    ],
    hint: "Find it and fly it back up into the sky!",
  },
  {
    emoji: "🤧",
    say: [
      "{friend} has the sniffles!",
      "{friend} has a tummy ache in the {room}!",
    ],
    hint: "Be the doctor! Check their heartbeat and give pretend medicine.",
  },
  {
    emoji: "🌱",
    say: [
      "The plants are thirsty in the {room}!",
      "A flower is drooping by the {spot}!",
    ],
    hint: "Water them! Drip, drip, drip!",
  },
];

// The first thing Daddy says. One is picked at random for each scenario.
const OPENERS = [
  "Oh no!", "Uh oh!", "Help!", "Quick, Super Lilah!", "Super Lilah, come quick!",
  "Emergency!", "Oh my goodness!", "Yikes!", "Super Lilah, we need you!",
];

// Said when Daddy taps "Mission done!": a random cheer, then a random praise line.
const CHEERS = ["Hurray!", "Yay!", "Wow!", "Amazing!", "You did it!"];
const PRAISE = [
  "Super Lilah saved the day!",
  "Great job, superhero!",
  "Super Lilah to the rescue!",
  "Thank you, Super Lilah!",
  "Everyone is safe now!",
];

// Other lines the app speaks (also recorded).
const EXTRA_LINES = [...OPENERS, ...CHEERS, ...PRAISE];

// ---- builder (no need to edit below) ----

function fill(template, words) {
  return template.replace(/\{(\w+)\}/g, (_, key) => words[key] ?? `{${key}}`);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function makeScenario() {
  const mission = pick(MISSIONS);
  const words = { friend: pick(FRIENDS), room: pick(ROOMS), spot: pick(SPOTS) };
  for (const [key, list] of Object.entries(mission.extra || {})) words[key] = pick(list);
  return {
    emoji: mission.emoji,
    opener: pick(OPENERS),
    text: fill(pick(mission.say), words),
    hint: fill(mission.hint, words),
  };
}

// Short stable id for a line of text; audio clips are saved as audio/<id>.mp3.
function audioId(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

// Every possible line (scenarios + mission hints). Used by tools/record.mjs.
function allLines() {
  const lines = new Set();
  const base = { friend: [...new Set(FRIENDS)], room: ROOMS, spot: SPOTS };
  for (const m of MISSIONS) {
    const lists = { ...base, ...(m.extra || {}) };
    for (const t of [...m.say, m.hint]) {
      const keys = [...new Set([...t.matchAll(/\{(\w+)\}/g)].map((x) => x[1]))];
      const expand = (i, words) => {
        if (i === keys.length) return lines.add(fill(t, words));
        for (const w of lists[keys[i]]) expand(i + 1, { ...words, [keys[i]]: w });
      };
      expand(0, {});
    }
  }
  return [...lines];
}

// Count unique scenario texts (for the "N adventures" badge).
function countScenarios() {
  const unique = new Set(FRIENDS);
  let total = 0;
  for (const m of MISSIONS) {
    for (const t of m.say) {
      let n = 1;
      if (t.includes("{friend}")) n *= unique.size;
      if (t.includes("{room}")) n *= ROOMS.length;
      if (t.includes("{spot}")) n *= SPOTS.length;
      for (const [key, list] of Object.entries(m.extra || {})) if (t.includes(`{${key}}`)) n *= list.length;
      total += n;
    }
  }
  return total;
}
