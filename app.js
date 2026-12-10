// To the Rescue! — main screen, settings screen, theme and voice playback.
// Content (scenarios, names, audio ids) comes from scenarios.js; hero emoji from emoji.js.
"use strict";

(() => {
  const $ = (id) => document.getElementById(id);

  // Small DOM builder: el("button", { class: "x", text: "Hi", onclick: fn }, child, ...)
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
    return n;
  }

  function safe(fn, fallback) {
    try { return fn(); } catch (e) { console.warn("To the Rescue:", e); return fallback; }
  }
  function load(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function store(key, value) { try { localStorage.setItem(key, value); } catch {} }

  const cleanText = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // Same entry? audioId ignores case, extra spaces and curly vs straight apostrophes.
  const textKey = (s) => safe(() => audioId(s), String(s).toLowerCase());
  const uniqueText = (list) => {
    const seen = new Set();
    return list.filter((t) => { const k = textKey(t); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  const joinNames = (names) => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];

  // ---------- settings ----------
  const SETTINGS_KEY = "ttr-settings";
  const STYLES = ["girl", "boy", "any"];

  function cleanSettings(raw) {
    const d = defaultSettings();
    if (!raw || typeof raw !== "object") return d;
    const list = (v) => Array.isArray(v) ? v : null;
    const s = {};
    s.heroes = (list(raw.heroes) || d.heroes).filter((h) => h && typeof h === "object").map((h) => ({
      power: cleanText(h.power),
      name: cleanText(h.name),
      style: STYLES.includes(h.style) ? h.style : "any",
      emoji: typeof h.emoji === "string" && h.emoji ? h.emoji : null,
      active: h.active !== false,
    }));
    s.mode = raw.mode === "turns" ? "turns" : "together";
    s.friends = uniqueText((list(raw.friends) || d.friends).map(cleanText).filter(Boolean));
    s.houses = (list(raw.houses) || d.houses).filter((h) => h && typeof h === "object").map((h, i) => ({
      name: cleanText(h.name) || `House ${i + 1}`,
      places: uniqueText((list(h.places) || []).map(cleanText).filter(Boolean)),
    }));
    if (!s.houses.length) s.houses = d.houses;
    s.house = Number.isInteger(raw.house) && raw.house >= 0 && raw.house < s.houses.length ? raw.house : 0;
    return s;
  }

  function loadSettings() {
    const raw = load(SETTINGS_KEY);
    if (!raw) return cleanSettings(defaultSettings());
    return safe(() => cleanSettings(JSON.parse(raw)), null) || cleanSettings(defaultSettings());
  }
  function saveSettings() { store(SETTINGS_KEY, JSON.stringify(settings)); }

  let settings = loadSettings();

  // Heroes who play right now: switched on and named.
  const playingHeroes = () => settings.heroes.filter((h) => h.active && h.name);
  // What the content functions see: only the playing heroes, so blank or switched-off heroes never break play.
  const playSettings = () => ({ ...settings, heroes: playingHeroes() });
  const titleOf = (h) => safe(() => heroTitle(h), cleanText(`${h.power || ""} ${h.name || ""}`));
  // makeScenario may return copies of heroes; find ours to get style and emoji.
  const ourHero = (h) => settings.heroes.find((x) => x === h) || settings.heroes.find((x) => titleOf(x) === titleOf(h)) || h;

  // ---------- voice ----------
  // Plays a list of utterances in order. Each one is a recorded clip when audio/manifest.json
  // lists its id, otherwise the device voice (speechSynthesis). One Audio element is reused
  // because iOS only lets an element play from a tap once, then keeps allowing it.
  const Voice = (() => {
    const player = new Audio();
    player.preload = "auto";
    const tts = "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function" ? window.speechSynthesis : null;
    const GAP = 280, HERO_GAP = 110;
    let ids = new Set();
    let manifest = "loading"; // "loading" | "ok" | "failed"
    let queue = [], token = 0, current = null, timer = 0, watchdog = 0;
    let speechUnlocked = false, audioUnlocked = false, priming = false;
    const prefetched = new Set();
    const log = [];
    const listeners = [];

    const ready = fetch("audio/manifest.json", { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(`manifest ${r.status}`); return r.json(); })
      .then((list) => { ids = new Set(Array.isArray(list) ? list : []); manifest = "ok"; })
      .catch(() => { ids = new Set(); manifest = "failed"; })
      .then(() => listeners.forEach((fn) => safe(fn)));

    const clipUrl = (text) => `audio/${audioId(text)}.mp3`;
    const hasClip = (text) => safe(() => ids.has(audioId(text)), false);

    let voice = null;
    function pickVoice() {
      if (voice || !tts) return voice;
      const all = safe(() => tts.getVoices(), []) || [];
      const us = all.filter((v) => /^en[-_]US/i.test(v.lang));
      const en = all.filter((v) => /^en/i.test(v.lang));
      voice = us.find((v) => /samantha/i.test(v.name))
        || us.find((v) => /female|ava|allison|susan|zira|aria|jenny|google us english/i.test(v.name))
        || us[0] || en[0] || null;
      return voice;
    }
    if (tts && "onvoiceschanged" in tts) tts.addEventListener("voiceschanged", () => { voice = null; });

    let onPlayerEnd = null, onPlayerFail = null;
    player.addEventListener("ended", () => onPlayerEnd && onPlayerEnd());
    player.addEventListener("error", () => onPlayerFail && onPlayerFail());

    function stop() {
      token++;
      queue = [];
      current = null;
      onPlayerEnd = onPlayerFail = null;
      clearTimeout(timer); clearTimeout(watchdog);
      player.pause();
      if (tts && (tts.speaking || tts.pending)) safe(() => tts.cancel());
    }

    function speakDevice(item, done) {
      if (!tts) { record(item, "skipped"); done(); return; }
      record(item, item.via === "clip" ? "device (clip failed)" : "device");
      const u = new SpeechSynthesisUtterance(safe(() => sayAs(item.text), item.text));
      u.lang = "en-US";
      const v = pickVoice();
      if (v) u.voice = v;
      u.rate = 0.95;
      u.onend = done;
      u.onerror = done;
      item.utterance = u; // keep a reference: some browsers drop events of collected utterances
      // If the engine never reports the end, move on anyway.
      watchdog = setTimeout(done, 4000 + item.text.length * 150);
      safe(() => tts.speak(u));
    }

    function record(item, via) {
      log.push({ text: item.text, via, at: Date.now() });
      if (log.length > 200) log.shift();
    }

    function step(t) {
      if (t !== token) return;
      const item = queue.shift();
      current = item || null;
      if (!item) return;
      let finished = false;
      const done = () => {
        if (finished || t !== token) return;
        finished = true;
        clearTimeout(watchdog);
        onPlayerEnd = onPlayerFail = null;
        timer = setTimeout(() => step(t), item.gap);
      };
      if (item.via === "clip") {
        record(item, "clip");
        priming = false;
        player.muted = false;
        onPlayerEnd = done;
        // A clip that fails to load is said by the device voice instead.
        onPlayerFail = () => { if (!finished && t === token) { onPlayerEnd = onPlayerFail = null; speakDevice(item, done); } };
        player.src = clipUrl(item.text);
        const p = safe(() => player.play());
        if (p && p.then) {
          p.then(() => { audioUnlocked = true; }).catch((e) => {
            if (t !== token || finished || (e && e.name === "AbortError")) return;
            done(); // blocked by the browser: skip it
          });
        }
      } else {
        speakDevice(item, done);
      }
    }

    // Must be called from a tap so iOS allows the sound.
    function play(lines, opts = {}) {
      stop();
      const tight = opts.tight || new Set();
      const texts = (lines || []).map(cleanText).filter(Boolean);
      queue = texts.map((text, i) => ({
        text,
        via: hasClip(text) ? "clip" : "device",
        gap: tight.has(text) && tight.has(texts[i + 1]) ? HERO_GAP : GAP,
      }));
      if (!queue.length) return;
      const needsSpeech = queue.some((q) => q.via === "device");
      const firstClip = queue.find((q) => q.via === "clip");

      // iOS: speech only works later if it was started inside a tap once.
      if (tts && !speechUnlocked && queue[0].via !== "device" && needsSpeech) {
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        safe(() => tts.speak(u));
        speechUnlocked = true;
      }
      if (queue[0].via === "device") speechUnlocked = true;
      // iOS: same for the audio element when the first utterance is the device voice.
      if (!audioUnlocked && queue[0].via === "device" && firstClip) {
        priming = true;
        player.muted = true;
        player.src = clipUrl(firstClip.text);
        const p = safe(() => player.play());
        if (p && p.then) p.then(() => { audioUnlocked = true; if (priming) { player.pause(); player.muted = false; } }).catch(() => { player.muted = false; });
      }

      const t = token;
      step(t);
      // Warm the HTTP cache for the rest of the clips without delaying the first one.
      setTimeout(() => {
        for (const q of queue) {
          if (q.via !== "clip") continue;
          const url = clipUrl(q.text);
          if (prefetched.has(url)) continue;
          prefetched.add(url);
          fetch(url).catch(() => prefetched.delete(url));
        }
      }, 0);
    }

    return {
      play, stop, hasClip, ready, log,
      get manifest() { return manifest; },
      get canSpeak() { return manifest === "ok" || !!tts; },
      onManifest(fn) { listeners.push(fn); },
    };
  })();

  // Values that come with recorded clips (defaults and quick-add suggestions).
  const known = (() => {
    const d = safe(() => defaultSettings(), { friends: [], houses: [] });
    const sug = safe(() => SUGGESTIONS, {}) || {};
    const starter = safe(() => STARTER_PLACES, []) || [];
    return {
      friends: uniqueText([...(d.friends || []), ...(sug.friends || [])]),
      places: uniqueText([...(d.houses || []).flatMap((h) => h.places || []), ...starter, ...(sug.places || [])]),
      powers: uniqueText(sug.powers || []),
    };
  })();
  const knownFriend = new Set(known.friends.map(textKey));
  const knownPlace = new Set(known.places.map(textKey));
  const showMarkers = () => Voice.manifest === "ok";
  const heroHasVoice = (h) => Voice.hasClip(titleOf(h) + "!");
  const phoneMark = () => el("span", { class: "phone", title: "Phone voice", "aria-label": "phone voice", text: "📱" });

  // ---------- theme ----------
  const PALETTE = {
    girl: { hot: "#e6007e", accent: "#ff4fa3", soft: "#ffe3f1", shade: "#6a2bd9", tint: "#fff0f7", blend: "#ffc2e2", glow: "#ffe1f0", solo: ["#ffc2e2", "#f3c6ff", "#c9b2ff"], glow2: "#e7d8ff" },
    boy: { hot: "#1769e0", accent: "#4a95ff", soft: "#e0eeff", shade: "#1d3a9e", tint: "#f0f6ff", blend: "#b8d6ff", glow: "#e3f2ff", solo: ["#bfe3ff", "#b9cfff", "#c9c2ff"], glow2: "#dcd8ff" },
    any: { hot: "#7b2ff0", accent: "#a970ff", soft: "#f0e6ff", shade: "#6a2bd9", tint: "#f8f2ff", blend: "#ffe2a0", glow: "#fff4d1", solo: ["#e6d2ff", "#f6d2f2", "#ffe3a0"], glow2: "#fff0c4" },
  };
  const LAVENDER = "#e6c8ff";
  const paletteOf = (h) => PALETTE[h && h.style] || PALETTE.any;

  const sparkleSpans = [];
  for (let i = 0; i < 18; i++) {
    const s = el("span", { style: `left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * 3}s` });
    sparkleSpans.push(s);
    $("sparkles").append(s);
  }

  // Round-robin over each hero's emoji set, so every hero shows up.
  function mixEmoji(heroes, extra) {
    const sets = heroes.map((h) => safe(() => heroEmojiSet(h), [heroEmoji(h)]));
    const out = [];
    for (let i = 0; i < 4; i++) for (const s of sets) if (s[i] && !out.includes(s[i])) out.push(s[i]);
    return out.concat(extra.filter((e) => !out.includes(e)));
  }

  function applyTheme() {
    const heroes = playingHeroes();
    const styles = [...new Set(heroes.map((h) => (STYLES.includes(h.style) ? h.style : "any")))];
    if (!styles.length) styles.push("any");
    const root = document.documentElement.style;
    let stops, hot, shade, soft, go;
    if (styles.length === 1) {
      const p = PALETTE[styles[0]];
      stops = p.solo; hot = p.hot; shade = p.shade; soft = p.soft;
      go = `linear-gradient(180deg, ${p.accent}, ${p.hot})`;
    } else {
      stops = [];
      styles.forEach((st, i) => { if (i) stops.push(LAVENDER); stops.push(PALETTE[st].blend); });
      hot = "#7b2ff0"; shade = "#5a2bc9"; soft = "#f1e6ff";
      go = `linear-gradient(100deg, ${styles.map((st) => PALETTE[st].hot).join(", ")})`;
    }
    const first = PALETTE[styles[0]], last = PALETTE[styles[styles.length - 1]];
    root.setProperty("--bg", `linear-gradient(160deg, ${stops.map((c, i) => `${c} ${Math.round((i / (stops.length - 1)) * 100)}%`).join(", ")})`);
    root.setProperty("--glow1", first.glow);
    root.setProperty("--glow2", styles.length === 1 ? first.glow2 : last.glow);
    root.setProperty("--hot", hot);
    root.setProperty("--shade", shade);
    root.setProperty("--soft", soft);
    root.setProperty("--go", go);
    document.documentElement.style.background = stops[Math.floor(stops.length / 2)];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", stops[0]);

    const glyphs = heroes.length ? mixEmoji(heroes, ["✨"]) : ["✨", "⭐", "💖", "🌟", "💙"];
    sparkleSpans.forEach((s, i) => { s.textContent = glyphs[i % glyphs.length]; });
  }

  // ---------- main screen ----------
  let turn = parseInt(load("ttr-turn"), 10) || 0;
  let recent = [];
  let current = null;       // the scenario on the card
  let lastSpeak = null;     // what 🔊 replays: { lines, tight }
  let muted = (load("ttr-muted") ?? load("lilah-muted")) === "1";

  // A hero's colored chip. `short` shows only the name (used in the card, where space is tight).
  function heroChip(h, extraClass, short) {
    const hero = ourHero(h);
    return el("span", { class: "chip-hero" + (extraClass ? " " + extraClass : ""), style: `--c:${paletteOf(hero).hot}` },
      el("span", { class: "e", "aria-hidden": "true", text: heroEmoji(hero) }), short ? hero.name : titleOf(hero));
  }

  // Whose turn the header highlights: the hero on the card, or the next one before any scenario.
  function turnHero() {
    const heroes = playingHeroes();
    if (settings.mode !== "turns" || !heroes.length) return null;
    if (current && current.heroes && current.heroes.length === 1) return ourHero(current.heroes[0]);
    return heroes[turn % heroes.length];
  }

  function renderTeam() {
    const team = $("team");
    const heroes = playingHeroes();
    team.replaceChildren();
    team.classList.toggle("turns", settings.mode === "turns" && heroes.length > 1);
    if (!heroes.length) {
      team.append(el("span", { class: "chip-hero empty", text: settings.heroes.length ? "🦸 Switch on heroes in ⚙️" : "🦸 Add heroes in ⚙️" }));
      return;
    }
    const now = turnHero();
    heroes.forEach((h, i) => {
      const chip = heroChip(h, h === now ? "is-turn" : "");
      chip.style.setProperty("--tilt", `${i % 2 ? 2 : -2}deg`);
      team.append(chip);
    });
  }

  function renderCalling(heroes, asTurn) {
    const box = $("calling");
    box.replaceChildren();
    if (!heroes || !heroes.length) return;
    if (asTurn && heroes.length === 1) {
      box.append(el("div", { class: "turn-banner" }, el("span", { class: "turn-tag", text: "Your turn!" }), heroChip(heroes[0])));
    } else {
      heroes.forEach((h) => box.append(heroChip(h, "", heroes.length > 1)));
    }
  }

  function renderCount() {
    const n = safe(() => countScenarios(playSettings()), 0);
    $("count").textContent = n ? `${Number(n).toLocaleString()} adventures` : "";
  }

  function popCard() {
    const card = $("card");
    card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    $("burst").classList.toggle("spin");
  }

  function renderIdle() {
    const heroes = playingHeroes();
    const turnsNow = settings.mode === "turns" && heroes.length > 1;
    $("ohno").textContent = heroes.length === 1 ? "Ready, hero?" : "Ready, heroes?";
    renderCalling(turnsNow ? [heroes[turn % heroes.length]] : [], true);
    $("emoji").textContent = heroes.length === 1 ? heroEmoji(heroes[0]) : "🦸";
    $("text").textContent = "Press the button to find out what happened!";
    $("where").textContent = "";
    $("hint").textContent = heroes.length
      ? `${joinNames(heroes.map(titleOf))} ${heroes.length === 1 ? "is" : "are"} ready!`
      : settings.heroes.length ? "Tap ⚙️ to pick today's heroes." : "Tap ⚙️ to add your heroes.";
  }

  function renderMain() {
    applyTheme();
    renderTeam();
    renderCount();
    if (!current) renderIdle();
  }

  const FALLBACK_SCENARIO = {
    emoji: "🦸", opener: "Oh no!", heroes: [], friend: null,
    problem: "Something silly happened!", place: null, hint: "Go save the day!",
    speak: ["Oh no!", "Something silly happened!", "Go save the day!"],
  };

  function say(lines, heroes) {
    const tight = new Set((heroes || []).map((h) => titleOf(h) + "!"));
    lastSpeak = { lines: [...(lines || [])], tight };
    if (!muted) Voice.play(lastSpeak.lines, { tight });
  }

  function next() {
    const ps = playSettings();
    const scenarioKey = (s) => `${s.problem}|${s.place}`;
    // Avoid repeating anything from the last 40 picks.
    let s, tries = 0;
    do {
      s = safe(() => makeScenario(ps, { turn }), null) || FALLBACK_SCENARIO;
    } while (recent.includes(scenarioKey(s)) && ++tries < 40);
    recent.push(scenarioKey(s));
    if (recent.length > 40) recent.shift();
    if (ps.mode === "turns" && ps.heroes.length) { turn++; store("ttr-turn", String(turn)); }
    current = s;

    $("ohno").textContent = s.opener || "Oh no!";
    renderCalling(s.heroes, ps.mode === "turns");
    $("emoji").textContent = s.emoji || "🦸";
    $("text").textContent = s.problem || "";
    $("where").textContent = s.place ? `📍 ${s.place}` : "";
    $("hint").textContent = s.hint ? `Mission: ${s.hint}` : "";
    renderTeam();
    say(s.speak, s.heroes);
    popCard();
  }

  function celebrate() {
    const heroes = current && current.heroes ? current.heroes : playingHeroes();
    const c = safe(() => makeCelebration(heroes), null) || { cheer: "Hurray!", praise: "You saved the day!", speak: ["Hurray!", "You saved the day!"] };
    const bits = mixEmoji(heroes.map(ourHero), ["⭐", "🎉", "✨", "🌟"]);
    for (let i = 0; i < 40; i++) {
      const piece = el("div", {
        class: "confetti", text: bits[i % bits.length],
        style: `left:${Math.random() * 100}vw;animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.4}s`,
      });
      document.body.append(piece);
      setTimeout(() => piece.remove(), 4500);
    }
    $("ohno").textContent = c.cheer || "Hurray!";
    renderCalling(heroes, false);
    $("emoji").textContent = "🏆";
    $("text").textContent = c.praise || "";
    $("where").textContent = "";
    const e = heroes.length ? heroEmoji(ourHero(heroes[0])) : "💖";
    $("hint").textContent = `${e} Mission complete! ${e}`;
    say(c.speak, heroes);
    popCard();
  }

  function showMute() {
    $("mute").textContent = muted ? "🔕" : "🔔";
    $("mute").setAttribute("aria-label", muted ? "Turn voice on" : "Turn voice off");
  }

  $("go").addEventListener("click", next);
  $("done").addEventListener("click", celebrate);
  $("speak").addEventListener("click", () => {
    if (lastSpeak) Voice.play(lastSpeak.lines, { tight: lastSpeak.tight });
  });
  $("mute").addEventListener("click", () => {
    muted = !muted;
    store("ttr-muted", muted ? "1" : "0");
    if (muted) Voice.stop();
    showMute();
  });
  document.addEventListener("keydown", (e) => {
    if (!$("sheet").hidden) return;
    if (/^(BUTTON|INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); next(); }
  });

  // ---------- settings screen ----------
  let openHero = null; // the hero whose editor is open

  function changed() {
    saveSettings();
    renderMain();
  }

  // A hero without a name is dropped when its editor closes.
  function dropBlankHeroes() {
    const before = settings.heroes.length;
    settings.heroes = settings.heroes.filter((h) => h.name || h === openHero);
    if (settings.heroes.length !== before) changed();
  }

  function openSettings() {
    Voice.stop();
    $("sheet").hidden = false;
    $("main").setAttribute("aria-hidden", "true");
    document.body.classList.add("locked");
    renderSettings();
    $("sheet").scrollTop = 0;
  }
  function closeSettings() {
    openHero = null;
    dropBlankHeroes();
    $("sheet").hidden = true;
    $("main").removeAttribute("aria-hidden");
    document.body.classList.remove("locked");
    recent = [];
    saveSettings();
    if (current && settings.mode === "turns") current = null; // the old "your turn" may be stale
    renderMain();
  }

  function renderSettings() {
    $("voice-note").textContent = Voice.manifest === "failed"
      ? "📱 The recorded voice didn't load, so the phone's own voice reads everything for now."
      : "📱 = no recorded voice yet, so the phone's own voice says that word.";
    renderHeroes();
    renderMode();
    renderFriends();
    renderPlaces();
  }

  // Heroes
  function heroSub(h) {
    const style = { girl: "Girl", boy: "Boy", any: "No preference" }[h.style] || "No preference";
    return `${style} · ${h.active ? "Playing today" : "Not playing"}`;
  }

  function renderHeroes() {
    const ul = $("hero-list");
    ul.replaceChildren(...settings.heroes.map(buildHero));
    if (!settings.heroes.length) ul.append(el("li", { class: "empty-line", text: "No heroes yet. Add one below!" }));
  }

  function buildHero(h) {
    const p = paletteOf(h);
    const isOpen = h === openHero;
    const li = el("li", { class: "hero" + (isOpen ? " open" : "") + (h.active ? "" : " off"), style: `--c:${p.hot};--hs:${p.tint}` });

    const emo = el("span", { class: "hero-emo", "aria-hidden": "true" });
    const title = el("span", { class: "hero-title" });
    const sub = el("span", { class: "hero-sub" });
    function refreshRow() {
      emo.textContent = heroEmoji(h);
      const t = titleOf(h);
      title.replaceChildren(h.name ? t : "Type a name…");
      title.classList.toggle("blank", !h.name);
      if (h.name && showMarkers() && !heroHasVoice(h)) title.append(" ", phoneMark());
      sub.textContent = heroSub(h);
    }
    refreshRow();

    const openBtn = el("button", {
      class: "hero-open", type: "button", "aria-expanded": String(isOpen),
      onclick: () => {
        const was = openHero;
        openHero = isOpen ? null : h;
        if (was && was !== h && !was.name) settings.heroes = settings.heroes.filter((x) => x !== was);
        dropBlankHeroes();
        renderHeroes();
      },
    }, emo, el("span", { class: "hero-text" }, title, sub), el("span", { class: "chev", "aria-hidden": "true", text: "▾" }));

    const sw = el("button", {
      class: "switch", type: "button", role: "switch", "aria-checked": String(h.active),
      "aria-label": `${titleOf(h) || "Hero"} is playing today`,
      onclick: () => { h.active = !h.active; changed(); renderHeroes(); },
    });
    li.append(el("div", { class: "hero-row" }, openBtn, el("label", { class: "switch-wrap" }, sw, "Playing")));
    if (!isOpen) return li;

    // Editor
    const edit = el("div", { class: "hero-edit" });
    const powerIn = el("input", { class: "inp", value: h.power, placeholder: "Super", autocapitalize: "words", enterkeyhint: "next", maxlength: "20", "aria-label": "Power word" });
    const nameIn = el("input", { class: "inp", value: h.name, placeholder: "Name", autocapitalize: "words", enterkeyhint: "done", maxlength: "24", "aria-label": "Name" });
    const powerChips = el("div", { class: "chips scroll" });
    const emojiGrid = el("div", { class: "emoji-grid", role: "radiogroup", "aria-label": "Emoji" });

    function refreshEditor() {
      refreshRow();
      powerChips.replaceChildren(...[...known.powers, ""].map((pw) => el("button", {
        class: "chip-add" + (textKey(pw) === textKey(h.power) ? " on" : ""), type: "button",
        text: pw || "No power word",
        onclick: () => { h.power = pw; powerIn.value = pw; heroChanged(); },
      })));
      emojiGrid.replaceChildren(
        el("button", { class: "auto", type: "button", role: "radio", "aria-checked": String(!h.emoji), text: "Auto", onclick: () => { h.emoji = null; heroChanged(); } }),
        ...heroEmojiChoices({ ...h, emoji: null }).map((e) => el("button", {
          type: "button", role: "radio", "aria-checked": String(h.emoji === e), "aria-label": e, text: e,
          onclick: () => { h.emoji = e; heroChanged(); },
        })),
      );
    }
    function heroChanged() { refreshEditor(); changed(); }

    const onType = (field) => (e) => { h[field] = capFirst(cleanText(e.target.value)); heroChanged(); };
    powerIn.addEventListener("input", onType("power"));
    nameIn.addEventListener("input", onType("name"));
    powerIn.addEventListener("change", () => { powerIn.value = h.power; });
    nameIn.addEventListener("change", () => { nameIn.value = h.name; });
    powerIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); nameIn.focus(); } });
    nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); nameIn.blur(); } });

    const styleSeg = el("div", { class: "seg", role: "radiogroup", "aria-label": "Style" },
      ...[["girl", "👧 Girl"], ["boy", "👦 Boy"], ["any", "🌈 No preference"]].map(([st, label]) => el("button", {
        type: "button", role: "radio", "aria-checked": String(h.style === st), text: label,
        style: `--c:${PALETTE[st].hot}`,
        onclick: () => { h.style = st; changed(); renderHeroes(); },
      })));

    refreshEditor();
    edit.append(
      el("div", { class: "name-grid" },
        el("label", null, "Power word", powerIn),
        el("label", null, "Name", nameIn)),
      el("div", { class: "field-label", text: "Power ideas" }), powerChips,
      el("div", { class: "field-label", text: "Style (colors and emoji)" }), styleSeg,
      el("div", { class: "field-label", text: "Emoji" }), emojiGrid,
      el("div", { style: "margin-top:14px" }, el("button", {
        class: "btn btn-danger btn-wide", type: "button", text: `🗑️ Remove ${titleOf(h) || "this hero"}`,
        onclick: () => {
          if (h.name && !confirm(`Remove ${titleOf(h)}?`)) return;
          settings.heroes = settings.heroes.filter((x) => x !== h);
          openHero = null;
          changed(); renderHeroes();
        },
      })),
    );
    li.append(edit);
    li._focusName = () => nameIn.focus();
    return li;
  }

  $("add-hero").addEventListener("click", () => {
    if (openHero && !openHero.name) { renderHeroes(); return; }
    const h = { power: "Super", name: "", style: "any", emoji: null, active: true };
    settings.heroes.push(h);
    openHero = h;
    dropBlankHeroes();
    renderHeroes();
    const li = $("hero-list").lastElementChild;
    if (li && li._focusName) li._focusName();
    if (li) li.scrollIntoView({ block: "center", behavior: "smooth" });
  });

  // Play mode
  function renderMode() {
    for (const b of $("mode-seg").children) b.setAttribute("aria-checked", String(b.dataset.mode === settings.mode));
  }
  $("mode-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mode]");
    if (!b) return;
    settings.mode = b.dataset.mode;
    changed(); renderMode();
  });

  // Chip helpers for friends and places
  function removableChip(text, hasVoice, onRemove) {
    return el("span", { class: "chip" }, text, hasVoice ? null : phoneMark(),
      el("button", { class: "x", type: "button", "aria-label": `Remove ${text}`, text: "✕", onclick: onRemove }));
  }
  function quickChips(box, all, current, onAdd) {
    const have = new Set(current.map(textKey));
    const left = all.filter((t) => !have.has(textKey(t)));
    box.replaceChildren(...left.map((t) => el("button", { class: "chip-add", type: "button", text: `+ ${t}`, onclick: () => onAdd(t) })));
    if (!left.length) box.append(el("span", { class: "empty-line", text: "All added!" }));
  }

  // Who needs help
  function renderFriends() {
    const box = $("friend-chips");
    box.replaceChildren(...settings.friends.map((f) => removableChip(f, !showMarkers() || knownFriend.has(textKey(f)), () => {
      settings.friends = settings.friends.filter((x) => x !== f);
      changed(); renderFriends();
    })));
    if (!settings.friends.length) box.append(el("span", { class: "empty-line", text: "Nobody yet: the heroes will fix monsters, spills and fires." }));
    quickChips($("friend-quick"), known.friends, settings.friends, addFriend);
  }
  function addFriend(text) {
    const v = capFirst(cleanText(text));
    if (!v || settings.friends.some((f) => textKey(f) === textKey(v))) return false;
    settings.friends.push(v);
    changed(); renderFriends();
    return true;
  }
  $("friend-form").addEventListener("submit", (e) => {
    e.preventDefault();
    addFriend($("friend-input").value);
    $("friend-input").value = "";
  });

  // Places and houses
  let houseFormMode = null; // "new" | "rename" | null
  const currentHouse = () => settings.houses[settings.house] || settings.houses[0];

  function renderPlaces() {
    const tabs = $("house-tabs");
    tabs.replaceChildren(
      ...settings.houses.map((h, i) => el("button", {
        class: "house-tab", type: "button", role: "radio", "aria-checked": String(i === settings.house), text: `🏠 ${h.name}`,
        onclick: () => { settings.house = i; houseFormMode = null; changed(); renderPlaces(); },
      })),
      el("button", { class: "chip-add", type: "button", text: "+ New house", onclick: () => showHouseForm("new") }),
    );
    $("house-form").hidden = !houseFormMode;
    $("house-tools").hidden = !!houseFormMode;
    $("house-delete").hidden = settings.houses.length < 2;

    const house = currentHouse();
    const box = $("place-chips");
    box.replaceChildren(...house.places.map((pl) => removableChip(pl, !showMarkers() || knownPlace.has(textKey(pl)), () => {
      house.places = house.places.filter((x) => x !== pl);
      changed(); renderPlaces();
    })));
    if (!house.places.length) box.append(el("span", { class: "empty-line", text: "No places yet: the heroes rescue right where they are." }));
    quickChips($("place-quick"), known.places, house.places, addPlace);
  }

  function addPlace(text) {
    const raw = cleanText(text);
    if (!raw) return false;
    const v = cleanText(safe(() => normalizePlace(raw), raw));
    const house = currentHouse();
    if (!v || house.places.some((p) => textKey(p) === textKey(v))) return false;
    house.places.push(v);
    changed(); renderPlaces();
    return true;
  }
  function showPlacePreview() {
    const raw = cleanText($("place-input").value);
    const box = $("place-preview");
    box.replaceChildren();
    if (!raw) return;
    box.append("Will say: “…to ", el("b", { text: cleanText(safe(() => normalizePlace(raw), raw)) }), "!”");
  }
  $("place-input").addEventListener("input", showPlacePreview);
  $("place-form").addEventListener("submit", (e) => {
    e.preventDefault();
    addPlace($("place-input").value);
    $("place-input").value = "";
    showPlacePreview();
  });

  function showHouseForm(mode) {
    houseFormMode = mode;
    renderPlaces();
    const input = $("house-input");
    input.value = mode === "rename" ? currentHouse().name : "";
    input.placeholder = mode === "rename" ? "House name" : "Name, like Grandma's house";
    $("house-save").textContent = mode === "rename" ? "Save" : "Create";
    input.focus();
  }
  $("house-rename").addEventListener("click", () => showHouseForm("rename"));
  $("house-cancel").addEventListener("click", () => { houseFormMode = null; renderPlaces(); });
  $("house-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = capFirst(cleanText($("house-input").value));
    if (name) {
      const same = settings.houses.findIndex((h) => textKey(h.name) === textKey(name));
      if (houseFormMode === "rename") {
        if (same === -1 || same === settings.house) currentHouse().name = name;
      } else if (same !== -1) {
        settings.house = same; // already exists: just switch to it
      } else {
        settings.houses.push({ name, places: [...safe(() => STARTER_PLACES, [])] });
        settings.house = settings.houses.length - 1;
      }
      changed();
    }
    houseFormMode = null;
    renderPlaces();
  });
  $("house-delete").addEventListener("click", () => {
    if (settings.houses.length < 2) return;
    const house = currentHouse();
    if (!confirm(`Delete “${house.name}” and its places?`)) return;
    settings.houses.splice(settings.house, 1);
    settings.house = Math.max(0, settings.house - 1);
    changed(); renderPlaces();
  });

  // Reset
  $("reset").addEventListener("click", () => {
    if (!confirm("Reset everything? Heroes, friends and places go back to the starting lists.")) return;
    settings = cleanSettings(defaultSettings());
    openHero = null; houseFormMode = null; current = null; turn = 0; recent = [];
    store("ttr-turn", "0");
    changed(); renderSettings();
  });

  $("gear").addEventListener("click", openSettings);
  $("sheet-done").addEventListener("click", closeSettings);
  $("sheet-done-2").addEventListener("click", closeSettings);

  // ---------- start ----------
  showMute();
  renderMain();
  Voice.onManifest(() => {
    if (!Voice.canSpeak) { $("speak").hidden = true; $("mute").hidden = true; }
    if (!$("sheet").hidden) renderSettings();
  });

  // For testing in the browser console.
  window.TTR = { Voice, get settings() { return settings; }, next, celebrate };
})();
