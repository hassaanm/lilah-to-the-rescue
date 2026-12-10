// Emoji picker for heroes: finds emoji that fit a hero's power word and name.
//
// To add emoji, add a line to EMOJI_INDEX: [emoji, "keywords separated by spaces"].
// Order matters: when several emoji match the same word, the earlier one wins.

const EMOJI_INDEX = [
  // generic hero words (kept first so "Super" gives stars and bursts)
  ["⭐", "super star starry captain hero wonder shine"],
  ["🌟", "super star starry glow glowing shining wonder bright"],
  ["💥", "super boom bang pow power mighty mega ultra blast smash crash kaboom"],
  ["💫", "cosmic dizzy star wonder galaxy"],
  ["🦸", "hero superhero"],
  ["🦸‍♀️", "hero heroine supergirl wonderwoman"],
  ["🦸‍♂️", "hero superman superboy"],
  ["💪", "strong strength muscle mighty power hulk tough buff"],
  ["🛡️", "shield captain guard guardian defender protector knight"],

  // the classics
  ["🕷️", "spider spidey spiderman spidergirl web bug crawl crawly arachnid"],
  ["🕸️", "spider spidey spiderman web webs webby cobweb"],
  ["🦇", "bat batty batman batgirl cave wing"],
  ["🤖", "iron robot robo metal machine tin cyborg mech bot techno"],
  ["🦾", "iron bionic cyber robo metal strong arm"],
  ["⚡", "flash thunder lightning speedy speed turbo zap zappy electric bolt sparky quick fast hyper zoom"],
  ["🏎️", "race racer racing speedy speed turbo fast zoom vroom car"],
  ["👑", "princess queen king royal crown prince majesty regal"],
  ["👸", "princess queen royal"],
  ["🤴", "prince king royal"],
  ["🏰", "castle kingdom princess royal palace"],
  ["❄️", "ice icy frozen frost frosty snow snowy freeze winter elsa cold chilly"],
  ["⛄", "snow snowman frosty olaf winter"],
  ["🦖", "dino dinosaur rex trex roar roary jurassic"],
  ["🦕", "dino dinosaur bronto longneck"],
  ["🦈", "shark sharky fin jaws chomp"],
  ["🔥", "fire flame flamey blaze hot burn burning torch inferno phoenix"],
  ["💧", "water aqua drop drip splash splashy rain"],
  ["🌊", "wave ocean sea aqua surf tide water splash"],
  ["🌪️", "tornado storm whirlwind twister wind spin"],
  ["🌬️", "wind windy breeze blow gust air"],
  ["⛈️", "storm stormy thunder"],
  ["🌈", "rainbow colors colorful color"],
  ["🦄", "unicorn magic magical rainbow sparkle"],
  ["✨", "sparkle sparkly magic glitter glittery shiny twinkle twinkly"],
  ["🪄", "wand magic magical wizard spell"],
  ["🔮", "crystal magic magical fortune"],
  ["🧙", "wizard witch magic spell merlin"],
  ["🧚", "fairy pixie tinker fae"],
  ["🧜‍♀️", "mermaid ariel ocean sea"],
  ["🧞", "genie wish"],
  ["👻", "ghost invisible boo spooky"],
  ["🥷", "ninja stealth sneaky shadow"],
  ["🏴‍☠️", "pirate pirates ahoy"],
  ["⚔️", "sword knight brave"],
  ["🏹", "arrow archer bow hawkeye"],
  ["🔨", "hammer thor builder"],
  ["🧲", "magnet magnetic"],
  ["🧪", "science potion lab chemist"],
  ["🩺", "doctor doc nurse medic heal healer"],
  ["🩹", "bandage heal healer medic"],
  ["🚨", "alarm siren alert police"],
  ["🦹", "villain sneaky"],

  // space
  ["🚀", "rocket space blast launch astro astronaut zoom"],
  ["👽", "alien martian space"],
  ["🛸", "ufo saucer alien"],
  ["🧑‍🚀", "astronaut astro space"],
  ["🪐", "planet saturn space orbit"],
  ["🌌", "galaxy cosmic space"],
  ["☄️", "comet meteor"],
  ["🌠", "shooting star wish"],
  ["☀️", "sun sunny sunshine solar day"],
  ["🌙", "moon night luna lunar midnight"],
  ["🌑", "dark shadow eclipse"],
  ["🌍", "earth world planet globe"],
  ["☁️", "cloud cloudy sky"],

  // animals
  ["🐱", "cat kitty kitten meow catgirl catwoman"],
  ["🐶", "dog doggy puppy pup woof"],
  ["🦁", "lion leo roar brave mane"],
  ["🐯", "tiger tigger stripes stripy"],
  ["🐻", "bear teddy grizzly"],
  ["🐼", "panda"],
  ["🐨", "koala"],
  ["🐰", "bunny rabbit hop hoppy"],
  ["🦊", "fox foxy sly"],
  ["🐺", "wolf howl"],
  ["🐸", "frog froggy ribbit hop"],
  ["🐢", "turtle tortoise shell"],
  ["🐙", "octopus octo tentacle inky"],
  ["🦑", "squid"],
  ["🐬", "dolphin"],
  ["🐳", "whale"],
  ["🐠", "fish fishy nemo"],
  ["🦀", "crab crabby"],
  ["🐝", "bee bumble buzz buzzy honey"],
  ["🦋", "butterfly flutter flutterby wings"],
  ["🐞", "ladybug bug"],
  ["🐜", "ant ants antman tiny"],
  ["🐍", "snake slither sneaky"],
  ["🦎", "lizard gecko"],
  ["🐊", "croc crocodile alligator gator chomp"],
  ["🐉", "dragon fire"],
  ["🐲", "dragon"],
  ["🐴", "horse pony"],
  ["🦅", "eagle hawk falcon soar"],
  ["🦉", "owl night wise hoot"],
  ["🐧", "penguin"],
  ["🦜", "parrot"],
  ["🐦", "bird birdie tweet robin"],
  ["🦆", "duck ducky quack"],
  ["🐥", "chick chicky"],
  ["🦩", "flamingo"],
  ["🦚", "peacock"],
  ["🐘", "elephant ellie"],
  ["🦒", "giraffe"],
  ["🦓", "zebra"],
  ["🦏", "rhino"],
  ["🦛", "hippo"],
  ["🐒", "monkey cheeky"],
  ["🦍", "gorilla hulk strong"],
  ["🐷", "pig piggy oink"],
  ["🐮", "cow moo"],
  ["🐑", "sheep lamb"],
  ["🐭", "mouse mice mickey minnie"],
  ["🐹", "hamster"],
  ["🦔", "hedgehog sonic spiky"],
  ["🦦", "otter"],
  ["🦥", "sloth sleepy"],
  ["🐌", "snail slow"],
  ["🐛", "caterpillar worm bug"],
  ["🐆", "leopard cheetah fast"],
  ["🦘", "kangaroo jump jumpy bounce bouncy"],
  ["🦌", "deer reindeer"],
  ["🦙", "llama"],
  ["🐿️", "squirrel chipmunk nutty"],
  ["🦝", "raccoon"],
  ["🕊️", "dove peace"],
  ["🦢", "swan"],
  ["🐾", "paw paws pet claw claws"],

  // nature
  ["🌸", "flower blossom bloom cherry petal lily"],
  ["🌺", "hibiscus flower aloha"],
  ["🌻", "sunflower sunny"],
  ["🌹", "rose"],
  ["🌷", "tulip"],
  ["🍀", "lucky clover luck"],
  ["🌿", "leaf plant green nature ivy"],
  ["🌳", "tree forest jungle"],
  ["🌵", "cactus desert spiky"],
  ["🍄", "mushroom"],
  ["🪨", "rock stone"],
  ["⛰️", "mountain"],
  ["🌋", "volcano lava magma"],
  ["🍁", "autumn maple"],

  // vehicles
  ["🚗", "car auto"],
  ["🚓", "police cop"],
  ["🚒", "firetruck firefighter fireman"],
  ["🚑", "ambulance"],
  ["🚁", "helicopter chopper"],
  ["✈️", "plane jet pilot fly flying"],
  ["🚂", "train choo"],
  ["🚜", "tractor farm farmer"],
  ["🚚", "truck"],
  ["🚲", "bike bicycle"],
  ["🛹", "skate skater skateboard"],
  ["🚤", "boat speedboat"],
  ["⛵", "sail sailor"],
  ["🪽", "wing wings fly flying angel"],

  // food
  ["🍭", "candy lolli lollipop sweet sweetie sugar"],
  ["🍬", "candy sweet"],
  ["🧁", "cupcake cake sweet"],
  ["🍰", "cake"],
  ["🍩", "donut doughnut"],
  ["🍪", "cookie cookies"],
  ["🍦", "icecream cream"],
  ["🍓", "strawberry berry"],
  ["🍌", "banana"],
  ["🍎", "apple"],
  ["🍕", "pizza"],
  ["🍉", "watermelon melon"],
  ["🍒", "cherry"],
  ["🍫", "chocolate cocoa"],
  ["🥕", "carrot"],
  ["🍯", "honey"],
  ["🍋", "lemon"],
  ["🍑", "peach peachy"],
  ["🫐", "blueberry"],
  ["🫧", "bubble bubbles bubbly soap"],

  // hearts and colors
  ["💖", "love heart sparkle pink lovely sweetheart"],
  ["❤️", "heart red love"],
  ["🩷", "pink heart"],
  ["💙", "blue heart"],
  ["💜", "purple violet heart"],
  ["💚", "green heart"],
  ["💛", "yellow gold golden"],
  ["🧡", "orange"],
  ["🖤", "black"],
  ["🤍", "white"],
  ["🎀", "bow ribbon pretty cute"],
  ["💎", "diamond gem crystal jewel"],

  // fun and games
  ["🎉", "party celebrate"],
  ["🎈", "balloon party"],
  ["🎨", "art paint painter artist color"],
  ["🎵", "music song sing"],
  ["🎸", "guitar rockstar"],
  ["🥁", "drum drummer"],
  ["🎤", "singer microphone popstar"],
  ["💃", "dance dancer dancing"],
  ["🩰", "ballet ballerina tutu"],
  ["⚽", "soccer ball kick"],
  ["🏀", "basketball hoops"],
  ["⚾", "baseball"],
  ["🏈", "football"],
  ["🥋", "karate kungfu judo"],
  ["🏆", "champion champ trophy winner"],
  ["🥇", "gold medal"],
  ["🎯", "target aim bullseye"],
  ["🧩", "puzzle"],
  ["🪁", "kite"],
  ["🧸", "teddy toy"],
  ["🎮", "game gamer"],
  ["🧠", "brain smart genius brainy"],
  ["👀", "eyes look vision"],
  ["🤸", "flip gymnast acrobat bouncy"],
  ["👟", "sneaker runner run fast dash"],
  ["🕶️", "cool sunglasses shades"],
  ["🎩", "tophat magician"],
  ["💡", "light bright idea"],
  ["🔦", "flashlight torch"],
];

// Fallbacks when nothing matches, by hero style.
const STYLE_EMOJI = {
  girl: ["💖", "✨", "👑", "🌸", "🦄", "🎀", "🌈"],
  boy: ["💙", "⚡", "🚀", "🦖", "🏎️", "🦈", "🔥"],
  any: ["⭐", "🌈", "✨", "🎉", "🎈", "🌟", "🚀"],
};

// Power words that only mean "hero": their stars and bursts get mixed with the style set.
const GENERIC_POWERS = new Set([
  "super", "mighty", "mega", "ultra", "captain", "wonder", "hyper", "amazing", "incredible",
  "power", "awesome", "brave", "hero", "the", "great", "little", "big",
]);

const EMOJI_KEYS = EMOJI_INDEX.map(([emoji, words]) => ({ emoji, words: words.split(" ") }));

function emojiWords(text) {
  return String(text || "").toLowerCase().replace(/['’]/g, "").split(/[^a-z]+/).filter(Boolean);
}

// "Spide" fits "spider" (a short ending is missing); "Batboy" fits "bat" (a hero ending is added).
const HERO_ENDINGS = ["man", "woman", "girl", "boy", "kid", "y", "ie", "o", "er", "zilla"];
function isCloseWord(word, keyword) {
  if (word.length >= 4 && keyword.startsWith(word) && keyword.length - word.length <= 2) return true;
  return keyword.length >= 3 && word.startsWith(keyword) && HERO_ENDINGS.includes(word.slice(keyword.length));
}

// Emoji whose keywords fit one word: exact matches first, then close ones ("Spiders", "Batgirl").
function emojiForWord(word) {
  const exact = [], close = [];
  const singular = word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : null;
  for (const { emoji, words } of EMOJI_KEYS) {
    if (words.includes(word) || (singular && words.includes(singular))) exact.push(emoji);
    else if (words.some((k) => isCloseWord(word, k))) close.push(emoji);
  }
  return [...exact, ...close];
}

function uniqueEmoji(list) { return [...new Set(list)]; }

// Emoji found from the hero's own words: specific power words ("Spider") and the name.
function heroOwnEmoji(hero) {
  const words = [...emojiWords(hero && hero.power).filter((w) => !GENERIC_POWERS.has(w)), ...emojiWords(hero && hero.name)];
  return uniqueEmoji(words.flatMap(emojiForWord));
}

// A few emoji that fit the hero, best first. Searches the power word, then the name,
// then falls back to the style set.
function heroEmojiSuggestions(hero, count = 8) {
  const styleSet = STYLE_EMOJI[hero && hero.style] || STYLE_EMOJI.any;
  const own = heroOwnEmoji(hero);
  const generic = uniqueEmoji(emojiWords(hero && hero.power).filter((w) => GENERIC_POWERS.has(w)).flatMap(emojiForWord)).slice(0, 3);
  let ordered;
  if (own.length) {
    ordered = [...own, ...generic, ...styleSet];
  } else {
    // Only generic hero words ("Super"): interleave their stars and bursts with the style set.
    ordered = [];
    for (let i = 0; i < styleSet.length; i++) {
      if (generic[i]) ordered.push(generic[i]);
      ordered.push(styleSet[i]);
    }
  }
  return uniqueEmoji(ordered).slice(0, count);
}

// The emoji shown on the hero's chip.
function heroEmoji(hero) {
  return (hero && hero.emoji) || heroEmojiSuggestions(hero, 1)[0] || "⭐";
}

// A small set for the background and confetti: the chip emoji plus a few that fit.
function heroEmojiSet(hero) {
  const own = heroOwnEmoji(hero);
  const set = own.length >= 2 ? own.slice(0, 3) : heroEmojiSuggestions(hero, 4);
  return uniqueEmoji([heroEmoji(hero), ...set]).slice(0, 4);
}

// Choices for the emoji picker in settings.
function heroEmojiChoices(hero) {
  return uniqueEmoji([
    ...heroEmojiSuggestions(hero, 9),
    "🦸", "🦸‍♀️", "🦸‍♂️", "⭐", "⚡", "🚀", "🦄", "🦖", "🌈", "👑", "🔥", "🐱",
  ]).slice(0, 14);
}
