(function () {
  "use strict";

  const CONFIG = {
    COLS: 10,
    ROWS: 20,
    HIDDEN_ROWS: 2,
    CELL: 30,
    DAS_MS: 150,
    ARR_MS: 35,
    SOFT_DROP_ARR_MS: 35,
    LOCK_DELAY_MS: 500,
    MAX_LOCK_RESETS: 15,
    CLEAR_FLASH_MS: 210,
    RUNE_FLASH_MS: 380,
    SPRINT_LINES: 40,
    FEVER_MS: 8000,
    COUNTDOWN_STEP_MS: 520,
    GAMEOVER_FADE_MS: 650
  };

  const STORAGE = {
    best: "blockfall_best_score_v1",
    sprintBest: "blockfall_sprint_best_ms_v1",
    mode: "blockfall_mode_v1",
    muted: "blockfall_muted_v1",
    itemsBest: "blockfall_items_best_v1",
    dailyBest: "blockfall_daily_best_v1",
    music: "blockfall_music_v1",
    theme: "blockfall_theme_v4",
    controls: "blockfall_controls_v1"
  };

  const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];

  const COLORS = {
    I: { fill: "#f0643b", light: "#ffaa8a", dark: "#a63014" },
    O: { fill: "#4b76e8", light: "#96b5ff", dark: "#23429c" },
    T: { fill: "#32ccf0", light: "#9cf0ff", dark: "#0b7ea3" },
    S: { fill: "#e04f94", light: "#ffa0cc", dark: "#941e58" },
    Z: { fill: "#2ec484", light: "#8cf0c2", dark: "#0f7a50" },
    J: { fill: "#f4be37", light: "#ffe58f", dark: "#ad7408" },
    L: { fill: "#7c3cb8", light: "#c08df0", dark: "#471978" },
    X: { fill: "#3f4e6b", light: "#607396", dark: "#242e42" }
  };

  const SHAPES = {
    I: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    O: [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    T: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    S: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    Z: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    J: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    L: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  };

  const JLSTZ_KICKS = {
    "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "2>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "3>2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "3>0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "0>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
  };

  const I_KICKS = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
  };

  const IDLE_STACK = [
    "..........",
    "..........",
    "..........",
    "..........",
    ".........I",
    "L........I",
    "L.SS..OO.I",
    "LLSSTTOOJI",
    "ZZ.TTJJJJ.",
    "LZZ.TOOSS.",
    "LLLTTTOOSS"
  ];

  const motionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function reducedMotion() {
    return motionQuery.matches;
  }

  const MODES = ["endless", "sprint", "items", "daily"];

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function dailyKey(date) {
    const d = date || new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function dailySeed(key) {
    let h = 0x811c9dc5;
    const text = `blockfall-daily-${key}`;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  const RUNES = {
    bomb: { name: "炸彈", hint: "這一行消掉時，上下兩行一起炸掉", tone: "combo" },
    laser: { name: "貫穿", hint: "這一行消掉時，整條直行一起清空", tone: "quad" },
    prism: { name: "稜鏡", hint: "這一行消掉時，同顏色的方塊全部消失", tone: "tspin" }
  };

  function runeFor(seed, index) {
    if (index < 3) return null;
    const rng = mulberry32((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
    if (rng() >= 0.17) return null;
    const pick = rng();
    return pick < 0.4 ? "bomb" : pick < 0.7 ? "laser" : "prism";
  }

  function runeOf(matrix) {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (typeof matrix[r][c] === "string") return matrix[r][c];
      }
    }
    return null;
  }

  function rotateMatrix(matrix, dir) {
    const n = matrix.length;
    const out = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (dir > 0) {
          out[c][n - 1 - r] = matrix[r][c];
        } else {
          out[n - 1 - c][r] = matrix[r][c];
        }
      }
    }
    return out;
  }

  function getGravityMs(level) {
    return Math.max(60, Math.round(800 * Math.pow(0.85, level - 1)));
  }

  function safeStorageGet(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value !== null ? value : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (_err) {
      return;
    }
  }

  function formatTime(ms, digits) {
    if (ms === null || ms === undefined || !isFinite(ms)) return "--";
    const d = digits === undefined ? 3 : digits;
    const totalSec = Math.max(0, ms) / 1000;
    const minutes = Math.floor(totalSec / 60);
    const seconds = totalSec - minutes * 60;
    let secText = seconds.toFixed(d);
    if (parseFloat(secText) >= 60) {
      return formatTime((minutes + 1) * 60000, d);
    }
    if (seconds < 10) secText = "0" + secText;
    return `${minutes}:${secText}`;
  }

  function formatNumber(n) {
    return Number(n).toLocaleString("en-US");
  }

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = safeStorageGet(STORAGE.muted, "0") === "1";
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      safeStorageSet(STORAGE.muted, this.muted ? "1" : "0");
      return this.muted;
    }

    tone(freq, durationSec, type, gainPeak, endFreq, delaySec) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    }

    bell(freq, delaySec, peak) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + delaySec;
      [[1, 1, 1.1], [2, 0.22, 0.45], [3, 0.06, 0.25]].forEach(([mult, level, decay]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * mult, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(peak * level, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.02);
      });
    }

    thump(peak) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      gain.gain.setValueAtTime(peak, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    noiseTick(duration, peak) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      const hp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = buffer;
      hp.type = "highpass";
      hp.frequency.value = 1200;
      gain.gain.value = peak;
      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
    }

    swish(delaySec, peak, duration) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + delaySec;
      const len = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = buffer;
      band.type = "bandpass";
      band.Q.value = 1.2;
      band.frequency.setValueAtTime(700, t);
      band.frequency.exponentialRampToValueAtTime(3600, t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + duration * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(band);
      band.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
    }

    chime(count, combo, warm) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
      const base = Math.min(Math.max(combo, 0), scale.length - count);
      this.swish(0, 0.06, 0.2);
      for (let i = 0; i < count; i++) {
        const freq = scale[Math.min(scale.length - 1, base + i * (count >= 4 ? 2 : 1))];
        this.bell(freq, 0.04 + i * 0.055, 0.075);
        this.bell(freq, 0.24 + i * 0.055, 0.02);
      }
      if (warm) {
        this.tone(220, 0.9, "triangle", 0.045, null, 0.04);
        this.tone(329.63, 0.9, "triangle", 0.035, null, 0.04);
      }
    }

    play(event, info) {
      if (this.muted) return;
      const count = (info && info.count) || 1;
      const combo = (info && info.combo) || 0;
      switch (event) {
        case "move":
          this.tone(240, 0.035, "triangle", 0.035);
          break;
        case "rotate":
          this.tone(360, 0.05, "sine", 0.05, 440);
          break;
        case "softDrop":
          this.tone(180, 0.025, "triangle", 0.025);
          break;
        case "hardDrop":
          this.thump(0.2);
          this.noiseTick(0.015, 0.11);
          break;
        case "feverReady":
          this.bell(1046.5, 0, 0.05);
          this.bell(1567.98, 0.08, 0.05);
          break;
        case "fever":
          this.thump(0.26);
          [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.bell(f, 0.04 + i * 0.05, 0.06));
          this.swish(0.02, 0.07, 0.32);
          break;
        case "feverEnd":
          this.tone(783.99, 0.18, "sine", 0.05, 392);
          break;
        case "hold":
          this.tone(310, 0.06, "sine", 0.045, 260);
          break;
        case "clear":
          this.chime(count, combo, false);
          break;
        case "quad":
          this.chime(4, combo, true);
          break;
        case "tspin":
          this.chime(Math.max(2, count), combo + 2, true);
          break;
        case "rune":
          this.tone(150, 0.32, "sine", 0.16, 48);
          this.chime(Math.min(4, count + 1), combo + 1, true);
          break;
        case "perfect":
          this.tone(523.25, 0.1, "triangle", 0.08);
          this.tone(659.25, 0.1, "triangle", 0.08, null, 0.08);
          this.tone(783.99, 0.1, "triangle", 0.08, null, 0.16);
          this.tone(1046.5, 0.24, "triangle", 0.09, null, 0.24);
          break;
        case "levelUp":
          this.tone(587.33, 0.1, "sine", 0.07, 880, 0.12);
          break;
        case "count":
          this.tone(660, 0.07, "sine", 0.06);
          break;
        case "go":
          this.tone(990, 0.16, "sine", 0.07, 1320);
          break;
        case "finish":
          this.tone(659.25, 0.12, "triangle", 0.08);
          this.tone(880, 0.12, "triangle", 0.08, null, 0.1);
          this.tone(1318.5, 0.3, "triangle", 0.08, null, 0.2);
          break;
        case "gameOver":
          this.tone(260, 0.28, "sawtooth", 0.06, 95);
          break;
      }
    }
  }

  const SONG = {
    chords: [
      { root: 45, tones: [57, 60, 64] },
      { root: 41, tones: [57, 60, 65] },
      { root: 48, tones: [55, 60, 64] },
      { root: 43, tones: [55, 59, 62] },
      { root: 45, tones: [57, 60, 64] },
      { root: 41, tones: [57, 60, 65] },
      { root: 48, tones: [55, 60, 64] },
      { root: 40, tones: [56, 59, 64] }
    ],
    lead: [
      [76, 0, 69, 0, 72, 74, 76, 0],
      [77, 76, 74, 72, 69, 0, 0, 0],
      [67, 0, 72, 0, 76, 79, 76, 0],
      [74, 0, 71, 0, 67, 0, 0, 0],
      [69, 72, 76, 81, 79, 76, 0, 0],
      [77, 0, 76, 0, 72, 0, 69, 0],
      [76, 74, 72, 74, 76, 0, 79, 0],
      [74, 0, 0, 71, 0, 0, 68, 0]
    ],
    bass: [0, 0, 12, 0, 7, 0, 12, 7]
  };

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  class MusicEngine {
    constructor(sound) {
      this.sound = sound;
      this.enabled = safeStorageGet(STORAGE.music, "1") === "1";
      this.playing = false;
      this.bus = null;
      this.timer = null;
      this.step = 0;
      this.nextTime = 0;
      this.bpm = 112;
      this.noise = null;
      this.danger = false;
    }

    setup(ctx) {
      if (this.bus) return;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 5200;
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      this.bus.connect(filter);
      filter.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.05);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }

    toggle() {
      this.enabled = !this.enabled;
      safeStorageSet(STORAGE.music, this.enabled ? "1" : "0");
      if (!this.enabled) this.stop();
      return this.enabled;
    }

    setTempo(level, mode, danger) {
      const base = mode === "sprint" ? 136 : Math.min(160, 108 + (level - 1) * 5);
      this.danger = !!danger;
      this.bpm = this.danger ? base * 1.15 : base;
    }

    start() {
      if (!this.enabled || this.playing) return;
      const ctx = this.sound.ensureContext();
      if (!ctx) return;
      this.setup(ctx);
      this.playing = true;
      const now = ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setValueAtTime(this.bus.gain.value, now);
      this.bus.gain.linearRampToValueAtTime(0.5, now + 0.4);
      this.nextTime = now + 0.06;
      this.timer = setInterval(() => this.schedule(ctx), 25);
    }

    stop() {
      if (!this.playing) return;
      this.playing = false;
      clearInterval(this.timer);
      this.timer = null;
      const ctx = this.sound.ctx;
      if (ctx && this.bus) {
        const now = ctx.currentTime;
        this.bus.gain.cancelScheduledValues(now);
        this.bus.gain.setValueAtTime(this.bus.gain.value, now);
        this.bus.gain.linearRampToValueAtTime(0, now + 0.25);
      }
    }

    reset() {
      this.step = 0;
    }

    schedule(ctx) {
      const sixteenth = 60 / this.bpm / 4;
      while (this.nextTime < ctx.currentTime + 0.12) {
        this.playStep(ctx, this.step, this.nextTime, sixteenth);
        this.nextTime += sixteenth;
        this.step = (this.step + 1) % (SONG.chords.length * 16);
      }
    }

    voice(ctx, type, freq, t, dur, peak) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    playStep(ctx, step, t, sixteenth) {
      const bar = Math.floor(step / 16);
      const pos = step % 16;
      const chord = SONG.chords[bar];

      if (pos % 2 === 0) {
        const eighth = pos / 2;
        const note = SONG.lead[bar][eighth];
        if (note) {
          let hold = 1;
          while (eighth + hold < 8 && SONG.lead[bar][eighth + hold] === 0 && hold < 3) hold += 1;
          this.voice(ctx, "square", midiToHz(note), t, sixteenth * 2 * hold * 0.9, 0.11);
          this.voice(ctx, "triangle", midiToHz(note), t, sixteenth * 2 * hold * 0.9, 0.12);
        }
        const b = chord.root + 12 + SONG.bass[eighth];
        this.voice(ctx, "triangle", midiToHz(b), t, sixteenth * 1.7, 0.16);
      }

      const arp = chord.tones[[0, 1, 2, 1][pos % 4]] + 12;
      this.voice(ctx, "triangle", midiToHz(arp), t, sixteenth * 0.9, 0.06);

      if (pos % 4 === 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(170, t);
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
        g.gain.setValueAtTime(pos % 8 === 0 ? 0.2 : 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(g);
        g.connect(this.bus);
        osc.start(t);
        osc.stop(t + 0.16);
      }

      if (this.danger && pos % 8 === 0) {
        [0, 0.17].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const at = t + offset;
          osc.type = "sine";
          osc.frequency.setValueAtTime(i ? 62 : 70, at);
          osc.frequency.exponentialRampToValueAtTime(40, at + 0.14);
          g.gain.setValueAtTime(i ? 0.38 : 0.5, at);
          g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
          osc.connect(g);
          g.connect(this.bus);
          osc.start(at);
          osc.stop(at + 0.2);
        });
      }

      if (pos % 4 === 2) {
        const src = ctx.createBufferSource();
        const hp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        src.buffer = this.noise;
        hp.type = "highpass";
        hp.frequency.value = 6000;
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.bus);
        src.start(t);
      }
    }
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomSeed() {
    if (window.crypto && window.crypto.getRandomValues) {
      return window.crypto.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 4294967296);
  }

  class BagRandomizer {
    constructor() {
      this.rng = Math.random;
      this.queue = [];
      this.refill();
    }

    refill() {
      const bag = PIECE_TYPES.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        const tmp = bag[i];
        bag[i] = bag[j];
        bag[j] = tmp;
      }
      this.queue.push(...bag);
    }

    next() {
      if (this.queue.length <= 7) {
        this.refill();
      }
      return this.queue.shift();
    }

    peek(count) {
      while (this.queue.length < count) {
        this.refill();
      }
      return this.queue.slice(0, count);
    }

    reset(seed) {
      this.rng = mulberry32(seed);
      this.queue = [];
      this.refill();
    }
  }

  class KuaifallGame {
    constructor(sound, hooks) {
      this.sound = sound;
      this.hooks = hooks;
      this.totalRows = CONFIG.ROWS + CONFIG.HIDDEN_ROWS;
      const storedSprint = parseInt(safeStorageGet(STORAGE.sprintBest, ""), 10);
      this.bestSprintMs = storedSprint > 0 ? storedSprint : null;
      const storedMode = safeStorageGet(STORAGE.mode, "endless");
      this.mode = MODES.includes(storedMode) ? storedMode : "endless";
      this.dailyDate = dailyKey();
      this.loadBest();
      this.bag = new BagRandomizer();
      this.seed = 0;
      this.challenge = null;
      this.resetState("idle");
    }

    isScoreMode() {
      return this.mode !== "sprint";
    }

    feverEnabled() {
      return this.mode !== "sprint";
    }

    loadBest() {
      if (this.mode === "endless") {
        this.bestScore = parseInt(safeStorageGet(STORAGE.best, "0"), 10) || 0;
      } else if (this.mode === "items") {
        this.bestScore = parseInt(safeStorageGet(STORAGE.itemsBest, "0"), 10) || 0;
      } else if (this.mode === "daily") {
        let best = 0;
        try {
          const saved = JSON.parse(safeStorageGet(STORAGE.dailyBest, "{}"));
          if (saved && saved.d === this.dailyDate) best = parseInt(saved.s, 10) || 0;
        } catch (_err) {
          best = 0;
        }
        this.bestScore = best;
      } else {
        this.bestScore = 0;
      }
    }

    saveBest() {
      if (this.challenge) return;
      if (this.mode === "endless") safeStorageSet(STORAGE.best, this.bestScore);
      else if (this.mode === "items") safeStorageSet(STORAGE.itemsBest, this.bestScore);
      else if (this.mode === "daily") {
        safeStorageSet(STORAGE.dailyBest, JSON.stringify({ d: this.dailyDate, s: this.bestScore }));
      }
    }

    scoreMult() {
      return this.feverMs > 0 ? 2 : 1;
    }

    chargeFever(amount) {
      if (!this.feverEnabled() || this.feverMs > 0 || amount <= 0) return;
      const before = this.fever;
      this.fever = Math.min(100, this.fever + amount);
      if (before < 100 && this.fever >= 100) {
        this.sound.play("feverReady");
        this.emit("feverReady");
      }
    }

    activateFever() {
      if (!this.feverEnabled() || this.status !== "playing" || this.fever < 100 || this.feverMs > 0) {
        return false;
      }
      if (this.clearingRows.length > 0) {
        this.feverQueued = true;
        return true;
      }
      this.feverQueued = false;
      this.feverMs = CONFIG.FEVER_MS;
      const bottom = this.totalRows - 1;
      const removed = this.board[bottom].slice();
      const hadBlocks = removed.some((cell) => cell !== null);
      if (hadBlocks) {
        this.board.splice(bottom, 1);
        this.runes.splice(bottom, 1);
        this.board.unshift(Array(CONFIG.COLS).fill(null));
        this.runes.unshift(Array(CONFIG.COLS).fill(null));
        if (this.current) {
          while (!this.isValid(this.current.matrix, this.current.x, this.current.y) && this.current.y > 0) {
            this.current.y -= 1;
          }
          if (!this.isValid(this.current.matrix, this.current.x, this.current.y)) {
            this.endGame();
            return true;
          }
          this.updateGroundedState();
        }
      }
      this.sound.play("fever");
      this.emit("feverStart", { row: bottom, cells: removed, hadBlocks });
      this.emit("ui");
      return true;
    }

    emit(name, payload) {
      const fn = this.hooks[name];
      if (fn) fn(payload);
    }

    resetState(status) {
      this.board = Array.from({ length: this.totalRows }, () =>
        Array(CONFIG.COLS).fill(null)
      );
      this.runes = Array.from({ length: this.totalRows }, () =>
        Array(CONFIG.COLS).fill(null)
      );
      this.drawIndex = 0;
      this.holdRune = null;
      this.fever = 0;
      this.feverMs = 0;
      this.feverQueued = false;
      this.maxCombo = 0;
      this.clearingCells = [];
      this.clearFlashTotal = CONFIG.CLEAR_FLASH_MS;
      this.status = status;
      this.score = 0;
      this.lines = 0;
      this.level = 1;
      this.combo = -1;
      this.backToBack = false;
      this.isNewRecord = false;
      this.initialBestScore = this.bestScore;
      this.piecesPlaced = 0;
      this.elapsedMs = 0;
      this.countdownMs = 0;
      this.goMs = 0;
      this.gameOverMs = 0;

      this.holdType = null;
      this.canHold = true;
      this.current = null;

      this.dropTimer = 0;
      this.lockTimer = 0;
      this.lockResets = 0;
      this.isGrounded = false;
      this.lastMoveWasRotation = false;

      this.clearingRows = [];
      this.clearFlashTimer = 0;
      this.pendingClearInfo = null;
      this.dropTrails = [];
      this.settle = null;
    }

    pieceCells(piece) {
      const cells = [];
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (piece.matrix[r][c]) {
            cells.push({ x: piece.x + c, y: piece.y + r - CONFIG.HIDDEN_ROWS });
          }
        }
      }
      return cells;
    }

    setMode(mode, force) {
      if (!MODES.includes(mode)) return;
      if (mode === this.mode) return;
      const active = this.status === "playing" || this.status === "paused" || this.status === "countdown";
      if (active && !force) return;
      if (this.challenge && this.challenge.mode !== mode) {
        this.challenge = null;
        this.emit("challengeExit");
      }
      this.mode = mode;
      safeStorageSet(STORAGE.mode, mode);
      this.dailyDate = dailyKey();
      this.loadBest();
      this.resetState("idle");
      this.emit("ui");
    }

    start() {
      this.dailyDate = dailyKey();
      this.loadBest();
      if (this.challenge) this.seed = this.challenge.seed;
      else if (this.mode === "daily") this.seed = dailySeed(this.dailyDate);
      else this.seed = randomSeed();
      this.bag.reset(this.seed);
      if (this.mode === "sprint") {
        this.resetState("countdown");
        this.countdownMs = CONFIG.COUNTDOWN_STEP_MS * 3;
        this.sound.play("count");
      } else {
        this.resetState("playing");
        this.spawnNext();
      }
      this.emit("ui");
      this.emit("start");
    }

    togglePause() {
      if (this.status === "playing") {
        this.status = "paused";
        this.emit("ui");
      } else if (this.status === "paused") {
        this.status = "playing";
        this.emit("ui");
      }
    }

    readyToStart() {
      if (this.status === "idle") return true;
      if (this.status !== "gameover" && this.status !== "finished") return false;
      return performance.now() - (this.endedAt || 0) >= 1200;
    }

    endGame() {
      this.endedAt = performance.now();
      this.current = null;
      this.feverMs = 0;
      this.feverQueued = false;
      this.status = "gameover";
      this.gameOverMs = 0;
      this.sound.play("gameOver");
      this.emit("gameOver");
      this.emit("ui");
    }

    finishSprint() {
      this.endedAt = performance.now();
      this.current = null;
      this.status = "finished";
      if (this.bestSprintMs === null || this.elapsedMs < this.bestSprintMs) {
        this.isNewRecord = true;
        this.bestSprintMs = Math.round(this.elapsedMs);
        safeStorageSet(STORAGE.sprintBest, this.bestSprintMs);
      }
      this.sound.play("finish");
      this.emit("finish");
      this.emit("ui");
    }

    createPiece(type, rune) {
      const matrix = SHAPES[type].map((row) => row.slice());
      if (rune) {
        let k = 0;
        const target = type === "I" ? 2 : 1;
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (!matrix[r][c]) continue;
            if (k === target) matrix[r][c] = rune;
            k += 1;
          }
        }
      }
      const x = Math.floor((CONFIG.COLS - matrix[0].length) / 2);
      const y = type === "I" ? CONFIG.HIDDEN_ROWS - 1 : CONFIG.HIDDEN_ROWS;
      return { type, matrix, rot: 0, x, y };
    }

    runeAt(index) {
      return this.mode === "items" ? runeFor(this.seed, index) : null;
    }

    upcomingRunes(count) {
      const out = [];
      for (let i = 0; i < count; i++) out.push(this.runeAt(this.drawIndex + i));
      return out;
    }

    spawnNext() {
      const rune = this.runeAt(this.drawIndex);
      this.drawIndex += 1;
      this.spawnPiece(this.bag.next(), rune);
    }

    spawnPiece(type, rune) {
      const piece = this.createPiece(type, rune);
      let lifted = 0;
      while (!this.isValid(piece.matrix, piece.x, piece.y) && lifted < CONFIG.HIDDEN_ROWS) {
        piece.y -= 1;
        lifted += 1;
      }
      if (!this.isValid(piece.matrix, piece.x, piece.y)) {
        this.endGame();
        return;
      }
      this.current = piece;
      this.dropTimer = 0;
      this.lockTimer = 0;
      this.lockResets = 0;
      this.lastMoveWasRotation = false;
      this.updateGroundedState();
      if (rune) this.emit("runeSpawn", rune);
    }

    isValid(matrix, offsetX, offsetY) {
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (!matrix[r][c]) continue;
          const x = offsetX + c;
          const y = offsetY + r;
          if (x < 0 || x >= CONFIG.COLS || y >= this.totalRows) {
            return false;
          }
          if (y >= 0 && this.board[y][x] !== null) {
            return false;
          }
        }
      }
      return true;
    }

    updateGroundedState() {
      if (!this.current) {
        this.isGrounded = false;
        return;
      }
      this.isGrounded = !this.isValid(
        this.current.matrix,
        this.current.x,
        this.current.y + 1
      );
    }

    resetLockDelayIfGrounded() {
      this.updateGroundedState();
      if (this.isGrounded && this.lockResets < CONFIG.MAX_LOCK_RESETS) {
        this.lockTimer = 0;
        this.lockResets += 1;
      }
    }

    canAct() {
      return this.status === "playing" && this.current && this.clearingRows.length === 0;
    }

    move(dx) {
      if (!this.canAct()) return false;
      if (this.isValid(this.current.matrix, this.current.x + dx, this.current.y)) {
        this.current.x += dx;
        this.lastMoveWasRotation = false;
        this.resetLockDelayIfGrounded();
        this.sound.play("move");
        return true;
      }
      return false;
    }

    rotate(dir) {
      if (!this.canAct()) return false;
      const piece = this.current;
      if (piece.type === "O") {
        this.sound.play("rotate");
        return true;
      }

      const nextRot = (piece.rot + (dir > 0 ? 1 : 3)) % 4;
      const rotated = rotateMatrix(piece.matrix, dir);
      const kickKey = `${piece.rot}>${nextRot}`;
      const kickTable = piece.type === "I" ? I_KICKS[kickKey] : JLSTZ_KICKS[kickKey];

      for (let i = 0; i < kickTable.length; i++) {
        const [kx, ky] = kickTable[i];
        if (this.isValid(rotated, piece.x + kx, piece.y + ky)) {
          piece.x += kx;
          piece.y += ky;
          piece.matrix = rotated;
          piece.rot = nextRot;
          this.lastMoveWasRotation = true;
          this.resetLockDelayIfGrounded();
          this.sound.play("rotate");
          return true;
        }
      }
      return false;
    }

    softDrop() {
      if (!this.canAct()) return false;
      if (this.isValid(this.current.matrix, this.current.x, this.current.y + 1)) {
        this.current.y += 1;
        this.dropTimer = 0;
        this.lastMoveWasRotation = false;
        this.addScore(this.scoreMult());
        this.updateGroundedState();
        this.sound.play("softDrop");
        this.emit("ui");
        return true;
      }
      return false;
    }

    hardDrop() {
      if (!this.canAct()) return;
      const startY = this.current.y;
      let dropped = 0;
      while (this.isValid(this.current.matrix, this.current.x, this.current.y + 1)) {
        this.current.y += 1;
        dropped += 1;
      }
      if (dropped > 0) {
        const piece = this.current;
        let minC = piece.matrix[0].length;
        let maxC = -1;
        for (let r = 0; r < piece.matrix.length; r++) {
          for (let c = 0; c < piece.matrix[r].length; c++) {
            if (piece.matrix[r][c]) {
              minC = Math.min(minC, c);
              maxC = Math.max(maxC, c);
            }
          }
        }
        if (maxC >= minC) {
          this.dropTrails.push({
            x: piece.x + minC,
            width: maxC - minC + 1,
            startY: startY,
            endY: piece.y + 1,
            type: piece.type,
            ttl: 140,
            maxTtl: 140
          });
        }
        this.lastMoveWasRotation = false;
        this.addScore(dropped * 2 * this.scoreMult());
      }
      this.sound.play("hardDrop");
      this.emit("hardDrop", { cells: this.pieceCells(this.current), type: this.current.type });
      this.lockCurrentPiece();
    }

    hold() {
      if (!this.canAct() || !this.canHold) return false;
      const activeType = this.current.type;
      const activeRune = runeOf(this.current.matrix);
      if (this.holdType === null) {
        this.holdType = activeType;
        this.holdRune = activeRune;
        this.spawnNext();
      } else {
        const swapType = this.holdType;
        const swapRune = this.holdRune;
        this.holdType = activeType;
        this.holdRune = activeRune;
        this.spawnPiece(swapType, swapRune);
      }
      if (this.status !== "playing") return false;
      this.canHold = false;
      this.sound.play("hold");
      this.emit("ui");
      return true;
    }

    getGhostY() {
      if (!this.current) return 0;
      let y = this.current.y;
      while (this.isValid(this.current.matrix, this.current.x, y + 1)) {
        y += 1;
      }
      return y;
    }

    detectTSpin() {
      if (!this.current || this.current.type !== "T" || !this.lastMoveWasRotation) {
        return false;
      }
      const cx = this.current.x + 1;
      const cy = this.current.y + 1;
      const corners = [
        [cx - 1, cy - 1],
        [cx + 1, cy - 1],
        [cx - 1, cy + 1],
        [cx + 1, cy + 1]
      ];
      let occupied = 0;
      for (const [x, y] of corners) {
        if (x < 0 || x >= CONFIG.COLS || y >= this.totalRows) {
          occupied += 1;
        } else if (y >= 0 && this.board[y][x] !== null) {
          occupied += 1;
        }
      }
      return occupied >= 3;
    }

    lockCurrentPiece() {
      const piece = this.current;
      if (!piece) return;

      const isTSpin = this.detectTSpin();
      this.emit("lock", { cells: this.pieceCells(piece), type: piece.type });
      let aboveVisible = true;

      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (!piece.matrix[r][c]) continue;
          const x = piece.x + c;
          const y = piece.y + r;
          if (y >= CONFIG.HIDDEN_ROWS) {
            aboveVisible = false;
          }
          if (y >= 0 && y < this.totalRows) {
            this.board[y][x] = piece.type;
            this.runes[y][x] = typeof piece.matrix[r][c] === "string" ? piece.matrix[r][c] : null;
          }
        }
      }

      this.piecesPlaced += 1;

      if (aboveVisible) {
        this.endGame();
        return;
      }

      this.current = null;
      this.canHold = true;

      const fullRows = [];
      for (let r = 0; r < this.totalRows; r++) {
        if (this.board[r].every((cell) => cell !== null)) {
          fullRows.push(r);
        }
      }

      if (fullRows.length > 0) {
        const blast = this.resolveRunes(fullRows);
        this.clearingRows = blast.rows;
        this.clearingCells = blast.cells;
        this.clearFlashTotal = blast.fired.length ? CONFIG.RUNE_FLASH_MS : CONFIG.CLEAR_FLASH_MS;
        this.clearFlashTimer = this.clearFlashTotal;
        this.pendingClearInfo = { count: fullRows.length, isTSpin, fired: blast.fired, extra: blast.rows.length - fullRows.length, extraCells: blast.cells.length };
        this.emit("clearStart", {
          rows: blast.rows.slice(),
          cells: blast.rows.map((r) => this.board[r].slice()),
          count: fullRows.length,
          isTSpin
        });
        if (blast.fired.length) {
          this.emit("runeBlast", {
            fired: blast.fired,
            cells: blast.cells.map((k) => ({ r: k.r, c: k.c, type: this.board[k.r][k.c] }))
          });
        }
      } else {
        this.combo = -1;
        if (isTSpin) {
          const points = 400 * this.level * this.scoreMult();
          this.addScore(points);
          this.chargeFever(12);
          this.sound.play("tspin");
          this.emit("feedback", {
            title: "T-Spin",
            sub: "",
            tier: "major",
            tone: "tspin",
            points,
            centerRow: piece.y + 1 - CONFIG.HIDDEN_ROWS
          });
        }
        this.spawnNext();
        this.emit("ui");
      }
    }

    resolveRunes(fullRows) {
      const cols = CONFIG.COLS;
      const rows = new Set(fullRows);
      const cells = new Set();
      const seen = new Set();
      const queue = [];
      const fired = [];
      const consider = (r, c) => {
        const key = r * cols + c;
        if (seen.has(key) || !this.runes[r][c]) return;
        seen.add(key);
        queue.push({ r, c, kind: this.runes[r][c] });
      };
      const addRow = (r) => {
        if (r < 0 || r >= this.totalRows || rows.has(r)) return;
        if (!this.board[r].some((cell) => cell !== null)) return;
        rows.add(r);
        for (let c = 0; c < cols; c++) consider(r, c);
      };
      const addCell = (r, c) => {
        if (this.board[r][c] === null) return;
        cells.add(r * cols + c);
        consider(r, c);
      };
      rows.forEach((r) => {
        for (let c = 0; c < cols; c++) consider(r, c);
      });
      while (queue.length) {
        const hit = queue.shift();
        fired.push(hit);
        if (hit.kind === "bomb") {
          addRow(hit.r - 1);
          addRow(hit.r + 1);
        } else if (hit.kind === "laser") {
          for (let r = 0; r < this.totalRows; r++) addCell(r, hit.c);
        } else if (hit.kind === "prism") {
          const color = this.board[hit.r][hit.c];
          for (let r = 0; r < this.totalRows; r++) {
            for (let c = 0; c < cols; c++) {
              if (this.board[r][c] === color) addCell(r, c);
            }
          }
        }
      }
      const cellList = [];
      cells.forEach((key) => {
        const r = Math.floor(key / cols);
        if (!rows.has(r)) cellList.push({ r, c: key % cols });
      });
      return { rows: Array.from(rows).sort((a, b) => a - b), cells: cellList, fired };
    }

    commitLineClear() {
      this.clearingCells.forEach(({ r, c }) => {
        this.board[r][c] = null;
        this.runes[r][c] = null;
      });
      this.clearingCells = [];
      const rowsToRemove = new Set(this.clearingRows);
      const removedRows = this.clearingRows.slice();
      const kept = [];
      const keptRunes = [];
      const keptShift = [];
      for (let r = 0; r < this.totalRows; r++) {
        if (!rowsToRemove.has(r)) {
          kept.push(this.board[r]);
          keptRunes.push(this.runes[r]);
          keptShift.push(removedRows.filter((x) => x > r).length);
        }
      }
      const shifts = Array(this.totalRows - kept.length).fill(0).concat(keptShift);
      if (shifts.some((v) => v > 0)) {
        this.settle = { shifts, age: 0, life: 170 };
      }
      while (kept.length < this.totalRows) {
        kept.unshift(Array(CONFIG.COLS).fill(null));
        keptRunes.unshift(Array(CONFIG.COLS).fill(null));
      }
      this.board = kept;
      this.runes = keptRunes;

      const { count, isTSpin, fired, extra, extraCells } = this.pendingClearInfo;
      this.clearingRows = [];
      this.pendingClearInfo = null;

      const perfect = this.board.every((row) => row.every((cell) => cell === null));

      this.combo += 1;
      const isDifficult = count === 4 || isTSpin;
      const basePoints = isTSpin
        ? [0, 800, 1200, 1600][count] || 1600
        : [0, 100, 300, 500, 800][count] || 800;

      let gained = basePoints * this.level;
      const b2b = isDifficult && this.backToBack;
      if (b2b) {
        gained = Math.round(gained * 1.5);
      }
      if (this.combo > 0) {
        gained += 50 * this.combo * this.level;
      }
      if (perfect) {
        gained += [0, 800, 1200, 1800, 2000][count] * this.level;
      }
      if (fired.length) {
        gained += (extra * CONFIG.COLS + extraCells) * 20 * this.level * fired.length;
      }

      gained *= this.scoreMult();
      this.backToBack = isDifficult;
      this.addScore(gained);
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.chargeFever(
        [0, 8, 15, 24, 36][count] + (isTSpin ? 18 : 0) + Math.min(this.combo, 6) * 2 + fired.length * 6
      );

      const prevLevel = this.level;
      this.lines += removedRows.length;
      if (this.mode !== "sprint") {
        this.level = Math.floor(this.lines / 10) + 1;
      }

      const chimeInfo = { count, combo: this.combo };
      if (fired.length) {
        this.sound.play("rune", chimeInfo);
      } else if (perfect) {
        this.sound.play("perfect");
      } else if (isTSpin) {
        this.sound.play("tspin", chimeInfo);
      } else if (count === 4) {
        this.sound.play("quad", chimeInfo);
      } else {
        this.sound.play("clear", chimeInfo);
      }

      const names = ["", "單消", "雙消", "三消", "四消"];
      let title = "";
      let tone = "neutral";
      let tier = "minor";
      if (isTSpin) {
        title = `T-Spin ${names[count]}`;
        tone = "tspin";
        tier = "major";
      } else if (count === 4) {
        title = "四消";
        tone = "quad";
        tier = "major";
      } else if (count >= 2) {
        title = names[count];
      }
      if (fired.length) {
        const lead = RUNES[fired[0].kind];
        title = fired.length > 1 ? `${lead.name}連鎖` : lead.name;
        tone = lead.tone;
        tier = "major";
      }
      if (perfect) {
        title = "全消";
        tone = "perfect";
        tier = "major";
      }

      const subs = [];
      if (fired.length > 1) subs.push(`${fired.length} 個特殊方塊`);
      if (b2b) subs.push("Back-to-Back");
      if (this.combo > 0) subs.push(`${this.combo} 連擊`);
      if (!title && this.combo > 0) {
        title = `${this.combo} 連擊`;
        subs.pop();
      }
      if (this.combo >= 4 && tier === "minor") {
        tone = "combo";
      }

      const centerRow =
        removedRows.reduce((a, b) => a + b, 0) / removedRows.length - CONFIG.HIDDEN_ROWS;

      this.emit("feedback", {
        title,
        sub: subs.join(" · "),
        tier,
        tone,
        points: gained,
        count,
        combo: this.combo,
        centerRow
      });

      if (this.level > prevLevel) {
        this.sound.play("levelUp");
        this.emit("levelUp", this.level);
      }

      if (this.mode === "sprint" && this.lines >= CONFIG.SPRINT_LINES) {
        this.lines = CONFIG.SPRINT_LINES;
        this.finishSprint();
        return;
      }

      this.spawnNext();
      this.emit("ui");
    }

    addScore(points) {
      this.score += points;
      if (this.mode === "sprint") return;
      if (this.score > this.bestScore && !this.challenge) {
        this.bestScore = this.score;
        this.saveBest();
      }
      if (this.score > this.initialBestScore && this.score > 0 && !this.challenge) {
        this.isNewRecord = true;
      }
    }

    piecesPerSecond() {
      if (this.elapsedMs < 500) return 0;
      return this.piecesPlaced / (this.elapsedMs / 1000);
    }

    tickClock(realDtMs) {
      if (this.status === "playing") {
        this.elapsedMs += realDtMs;
      }
    }

    update(dtMs) {
      if (this.goMs > 0) {
        this.goMs = Math.max(0, this.goMs - dtMs);
      }

      if (this.settle) {
        this.settle.age += dtMs;
        if (this.settle.age >= this.settle.life) this.settle = null;
      }

      if (this.dropTrails.length > 0) {
        this.dropTrails = this.dropTrails.filter((trail) => {
          trail.ttl -= dtMs;
          return trail.ttl > 0;
        });
      }

      if (this.status === "gameover") {
        this.gameOverMs += dtMs;
        return;
      }

      if (this.status === "countdown") {
        const before = Math.ceil(this.countdownMs / CONFIG.COUNTDOWN_STEP_MS);
        this.countdownMs -= dtMs;
        const after = Math.ceil(this.countdownMs / CONFIG.COUNTDOWN_STEP_MS);
        if (this.countdownMs <= 0) {
          this.countdownMs = 0;
          this.goMs = 420;
          this.status = "playing";
          this.sound.play("go");
          this.spawnNext();
          this.emit("ui");
        } else if (after < before) {
          this.sound.play("count");
        }
        return;
      }

      if (this.status !== "playing") return;

      if (this.feverMs > 0) {
        this.feverMs = Math.max(0, this.feverMs - dtMs);
        this.fever = (this.feverMs / CONFIG.FEVER_MS) * 100;
        if (this.feverMs === 0) {
          this.fever = 0;
          this.sound.play("feverEnd");
          this.emit("feverEnd");
          this.emit("ui");
        }
      }

      if (this.feverQueued && this.clearingRows.length === 0) {
        this.activateFever();
      }

      if (this.clearingRows.length > 0) {
        this.clearFlashTimer -= dtMs;
        if (this.clearFlashTimer <= 0) {
          this.commitLineClear();
        }
        return;
      }

      if (!this.current) return;

      this.updateGroundedState();
      if (this.isGrounded) {
        this.lockTimer += dtMs;
        if (this.lockTimer >= CONFIG.LOCK_DELAY_MS) {
          this.lockCurrentPiece();
        }
        return;
      }

      this.lockTimer = 0;
      this.dropTimer += dtMs;
      const gravity = getGravityMs(this.level);
      while (this.dropTimer >= gravity) {
        this.dropTimer -= gravity;
        if (this.isValid(this.current.matrix, this.current.x, this.current.y + 1)) {
          this.current.y += 1;
          this.lastMoveWasRotation = false;
        } else {
          this.updateGroundedState();
          break;
        }
      }
    }
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c = 1.5;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  }

  const CELEBRATE_COLORS = ["I", "O", "T", "S", "Z", "J", "L"].map((k) => COLORS[k].light);

  class Effects {
    constructor() {
      this.reset();
    }

    reset() {
      this.particles = [];
      this.popups = [];
      this.impacts = [];
      this.flashes = [];
    }

    spawn(p) {
      if (this.particles.length < 320) this.particles.push(p);
    }

    burstRows(rows, cells, intensity) {
      if (reducedMotion()) return;
      const size = CONFIG.CELL;
      const perCell = intensity > 1 ? 3 : 2;
      rows.forEach((row, i) => {
        const vy0 = row - CONFIG.HIDDEN_ROWS;
        for (let c = 0; c < CONFIG.COLS; c++) {
          const type = cells[i][c];
          if (!type) continue;
          const spread = (c - (CONFIG.COLS - 1) / 2) / CONFIG.COLS;
          for (let k = 0; k < perCell; k++) {
            this.spawn({
              x: c * size + size / 2 + (Math.random() - 0.5) * size * 0.7,
              y: vy0 * size + size / 2 + (Math.random() - 0.5) * size * 0.5,
              vx: spread * 0.24 + (Math.random() - 0.5) * 0.2,
              vy: -0.08 - Math.random() * 0.22 * intensity,
              size: 3 + Math.random() * 3.5,
              rot: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 0.012,
              gravity: 0.0009,
              color: Math.random() < 0.35 ? COLORS[type].light : COLORS[type].fill,
              glow: false,
              age: 0,
              life: 520 + Math.random() * 380
            });
          }
          if (Math.random() < 0.45 * intensity) {
            this.spawn({
              x: c * size + size / 2,
              y: vy0 * size + size / 2,
              vx: spread * 0.3 + (Math.random() - 0.5) * 0.32,
              vy: -0.12 - Math.random() * 0.3 * intensity,
              size: 1.6 + Math.random() * 1.6,
              rot: 0,
              spin: 0,
              gravity: 0.0005,
              color: "#fffaf0",
              glow: true,
              age: 0,
              life: 380 + Math.random() * 320
            });
          }
        }
      });
    }

    burstCells(cells) {
      if (reducedMotion()) return;
      const size = CONFIG.CELL;
      cells.forEach((cell) => {
        if (!cell.type) return;
        const cx = cell.c * size + size / 2;
        const cy = (cell.r - CONFIG.HIDDEN_ROWS) * size + size / 2;
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * Math.PI * 2;
          const v = 0.06 + Math.random() * 0.16;
          this.spawn({
            x: cx,
            y: cy,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 0.05,
            size: 2.5 + Math.random() * 3,
            rot: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.014,
            gravity: 0.0008,
            color: Math.random() < 0.4 ? COLORS[cell.type].light : COLORS[cell.type].fill,
            glow: false,
            age: 0,
            life: 460 + Math.random() * 320
          });
        }
        this.spawn({
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -0.1 - Math.random() * 0.2,
          size: 1.8 + Math.random() * 1.6,
          rot: 0,
          spin: 0,
          gravity: 0.0005,
          color: "#fffaf0",
          glow: true,
          age: 0,
          life: 360 + Math.random() * 300
        });
      });
    }

    impact(cells, type, strong) {
      if (reducedMotion() || !cells.length) return;
      this.impacts.push({ cells, age: 0, life: strong ? 200 : 130, strength: strong ? 0.6 : 0.32 });
      if (!strong) return;
      let bottom = -1;
      cells.forEach((cell) => {
        bottom = Math.max(bottom, cell.y);
      });
      cells.forEach((cell) => {
        if (cell.y !== bottom) return;
        for (let k = 0; k < 3; k++) {
          const dir = Math.random() < 0.5 ? -1 : 1;
          this.spawn({
            x: (cell.x + 0.5) * CONFIG.CELL + (Math.random() - 0.5) * CONFIG.CELL,
            y: (cell.y + 1) * CONFIG.CELL - 1,
            vx: dir * (0.04 + Math.random() * 0.09),
            vy: -0.03 - Math.random() * 0.07,
            size: 1.5 + Math.random() * 2,
            rot: 0,
            spin: 0,
            gravity: 0.0004,
            color: COLORS[type].light,
            glow: false,
            age: 0,
            life: 260 + Math.random() * 160
          });
        }
      });
    }

    flash(color, strength) {
      if (reducedMotion()) return;
      this.flashes.push({ color, strength: strength || 0.2, age: 0, life: 300 });
    }

    celebrate() {
      if (reducedMotion()) return;
      const w = CONFIG.COLS * CONFIG.CELL;
      const h = CONFIG.ROWS * CONFIG.CELL;
      for (let i = 0; i < 110; i++) {
        const fromLeft = i % 2 === 0;
        this.spawn({
          x: fromLeft ? Math.random() * w * 0.2 : w - Math.random() * w * 0.2,
          y: h - 4,
          vx: (fromLeft ? 1 : -1) * (0.04 + Math.random() * 0.16),
          vy: -0.45 - Math.random() * 0.4,
          size: 3 + Math.random() * 4,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.02,
          gravity: 0.00085,
          color: CELEBRATE_COLORS[i % CELEBRATE_COLORS.length],
          glow: false,
          age: 0,
          life: 1300 + Math.random() * 600
        });
      }
    }

    popup(text, row, tone, emphasis) {
      const y = Math.max(1.2, Math.min(CONFIG.ROWS - 0.6, row + 0.5)) * CONFIG.CELL;
      this.popups.push({ text, y, tone, emphasis: emphasis || 0, age: 0, life: 950 });
      if (this.popups.length > 4) this.popups.shift();
    }

    update(dt) {
      if (this.particles.length) {
        this.particles = this.particles.filter((p) => {
          p.age += dt;
          p.vy += p.gravity * dt;
          p.vx *= 1 - 0.0006 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          return p.age < p.life;
        });
      }
      const tick = (list) => list.filter((e) => {
        e.age += dt;
        return e.age < e.life;
      });
      if (this.popups.length) this.popups = tick(this.popups);
      if (this.impacts.length) this.impacts = tick(this.impacts);
      if (this.flashes.length) this.flashes = tick(this.flashes);
    }

    drawUnder(ctx, width, height) {
      for (let i = 0; i < this.flashes.length; i++) {
        const f = this.flashes[i];
        const t = f.age / f.life;
        ctx.globalAlpha = f.strength * Math.pow(1 - t, 2);
        ctx.fillStyle = f.color;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalAlpha = 1;
    }

    draw(ctx) {
      const size = CONFIG.CELL;
      for (let i = 0; i < this.impacts.length; i++) {
        const im = this.impacts[i];
        const t = im.age / im.life;
        ctx.globalAlpha = im.strength * Math.pow(1 - t, 2);
        ctx.fillStyle = "#ffffff";
        im.cells.forEach((cell) => {
          if (cell.y >= 0) ctx.fillRect(cell.x * size + 1, cell.y * size + 1, size - 2, size - 2);
        });
      }

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const t = p.age / p.life;
        const alpha = Math.max(0, 1 - t * t);
        const s = p.size * (1 - t * 0.4);
        if (p.glow) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = alpha * 0.35;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - s * 1.5, p.y - s * 1.5, s * 3, s * 3);
          ctx.globalAlpha = alpha;
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
          ctx.globalCompositeOperation = "source-over";
        } else if (p.spin) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-s / 2, -s / 2, s, s);
          ctx.restore();
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;

      if (!this.popups.length) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const still = reducedMotion();
      for (let i = 0; i < this.popups.length; i++) {
        const p = this.popups[i];
        const t = p.age / p.life;
        const rise = still ? 0 : 30 * easeOutCubic(Math.min(1, t * 1.4));
        const pop = still ? 1 : 0.85 + 0.15 * easeOutBack(Math.min(1, t * 4.5));
        const px = 17 + p.emphasis * 2;
        ctx.font = `700 ${px}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
        ctx.save();
        ctx.translate(CONFIG.COLS * CONFIG.CELL / 2, p.y - rise);
        ctx.scale(pop, pop);
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(12, 15, 20, 0.85)";
        ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = TONE_COLORS[p.tone] || "#f8f5ef";
        ctx.fillText(p.text, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  let cachedThemePalette = null;

  function invalidateThemePalette() {
    cachedThemePalette = null;
  }

  function getThemePalette() {
    if (!cachedThemePalette) cachedThemePalette = buildThemePalette();
    return cachedThemePalette;
  }

  function buildThemePalette() {
    const isDark = document.documentElement.dataset.theme !== "light";
    if (isDark) {
      return {
        boardBg: "#060e21",
        grid: "rgba(76, 138, 224, 0.16)",
        cellBorder: "rgba(3, 8, 18, 0.85)",
        ghostStroke: "rgba(180, 224, 255, 0.55)",
        ghostFill: "rgba(94, 231, 255, 0.08)"
      };
    }
    return {
      boardBg: "#edf2f8",
      grid: "rgba(36, 62, 108, 0.13)",
      cellBorder: "rgba(18, 32, 58, 0.72)",
      ghostStroke: "rgba(36, 62, 108, 0.5)",
      ghostFill: "rgba(36, 62, 108, 0.07)"
    };
  }

  const TONE_COLORS = {
    neutral: "#f8f5ef",
    quad: "#f09d8f",
    tspin: "#67c7ba",
    perfect: "#f5d778",
    combo: "#f2ab69"
  };

  class Renderer {
    constructor(boardCanvas, holdCanvas, nextCanvases) {
      this.boardCanvas = boardCanvas;
      this.holdCanvas = holdCanvas;
      this.nextSlots = nextCanvases.map((canvas, i) => ({
        canvas,
        w: i === 0 ? 120 : 88,
        h: i === 0 ? 84 : 56,
        ctx: null
      }));
      this.fx = new Effects();
      this.resize();
    }

    setupHiDPI(canvas, logicalW, logicalH) {
      const dpr = window.devicePixelRatio || 1;
      const shown = canvas.getBoundingClientRect().width || logicalW;
      const scale = Math.min(4, Math.max(1, (shown / logicalW) * dpr));
      canvas.width = Math.round(logicalW * scale);
      canvas.height = Math.round(logicalH * scale);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      return ctx;
    }

    resize() {
      this.boardCtx = this.setupHiDPI(this.boardCanvas, 300, 600);
      this.holdCtx = this.setupHiDPI(this.holdCanvas, 120, 84);
      this.nextSlots.forEach((slot) => {
        slot.ctx = this.setupHiDPI(slot.canvas, slot.w, slot.h);
      });
    }

    drawCell(ctx, px, py, size, type, alpha) {
      const palette = COLORS[type];
      const theme = getThemePalette();
      ctx.save();
      if (alpha !== undefined) {
        ctx.globalAlpha = alpha;
      }

      ctx.fillStyle = theme.cellBorder;
      ctx.fillRect(px, py, size, size);

      const x = px + 1;
      const y = py + 1;
      const w = size - 2;
      const h = size - 2;

      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, palette.light);
      grad.addColorStop(0.2, palette.fill);
      grad.addColorStop(1, palette.fill);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      const bev = Math.max(2, Math.round(size * 0.1));
      ctx.fillStyle = palette.light;
      ctx.fillRect(x, y, w, bev);
      ctx.fillRect(x, y, bev, h);

      ctx.fillStyle = palette.dark;
      ctx.fillRect(x, y + h - bev, w, bev);
      ctx.fillRect(x + w - bev, y, bev, h);

      ctx.restore();
    }

    drawRune(ctx, px, py, size, kind, alpha) {
      const cx = px + size / 2;
      const cy = py + size / 2;
      const s = size / 30;
      ctx.save();
      ctx.globalAlpha = alpha === undefined ? 1 : alpha;
      ctx.fillStyle = "rgba(12, 15, 20, 0.62)";
      ctx.beginPath();
      ctx.arc(cx, cy, 9.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fffaf0";
      ctx.fillStyle = "#fffaf0";
      ctx.lineWidth = 2 * s;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      if (kind === "bomb") {
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI / 4) * i + Math.PI / 8;
          const len = i % 2 ? 4.8 : 6.8;
          ctx.moveTo(cx + Math.cos(a) * 3 * s, cy + Math.sin(a) * 3 * s);
          ctx.lineTo(cx + Math.cos(a) * len * s, cy + Math.sin(a) * len * s);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "laser") {
        ctx.moveTo(cx, cy - 6.5 * s);
        ctx.lineTo(cx, cy + 6.5 * s);
        ctx.moveTo(cx - 3 * s, cy - 3.5 * s);
        ctx.lineTo(cx, cy - 6.5 * s);
        ctx.lineTo(cx + 3 * s, cy - 3.5 * s);
        ctx.moveTo(cx - 3 * s, cy + 3.5 * s);
        ctx.lineTo(cx, cy + 6.5 * s);
        ctx.lineTo(cx + 3 * s, cy + 3.5 * s);
        ctx.stroke();
      } else {
        ctx.moveTo(cx, cy - 6 * s);
        ctx.lineTo(cx + 5 * s, cy);
        ctx.lineTo(cx, cy + 6 * s);
        ctx.lineTo(cx - 5 * s, cy);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 5 * s, cy);
        ctx.lineTo(cx + 5 * s, cy);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawGhostCell(ctx, px, py, size, type) {
      const theme = getThemePalette();
      ctx.save();
      ctx.fillStyle = theme.ghostFill;
      ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
      ctx.strokeStyle = theme.ghostStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(px + 2.5, py + 2.5, size - 5, size - 5);
      ctx.restore();
    }

    drawPreviewPiece(ctx, type, centerX, centerY, cellSize, dimmed, align, edge, rune) {
      if (!type) return;
      const matrix = rune ? KuaifallGame.prototype.createPiece.call(null, type, rune).matrix : SHAPES[type];
      let minR = matrix.length;
      let maxR = -1;
      let minC = matrix[0].length;
      let maxC = -1;

      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (matrix[r][c]) {
            minR = Math.min(minR, r);
            maxR = Math.max(maxR, r);
            minC = Math.min(minC, c);
            maxC = Math.max(maxC, c);
          }
        }
      }

      const w = (maxC - minC + 1) * cellSize;
      const h = (maxR - minR + 1) * cellSize;
      let startX = centerX - w / 2;
      if (align === "right") startX = edge - w;
      if (align === "left") startX = edge;
      const startY = centerY - h / 2;

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (!matrix[r][c]) continue;
          const px = startX + (c - minC) * cellSize;
          const py = startY + (r - minR) * cellSize;
          this.drawCell(ctx, px, py, cellSize, type, dimmed ? 0.4 : 1);
          if (typeof matrix[r][c] === "string") this.drawRune(ctx, px, py, cellSize, matrix[r][c], dimmed ? 0.4 : 1);
        }
      }
    }

    render(game, dt) {
      this.fx.update(dt || 0);
      this.renderBoard(game);
      this.renderHold(game);
      this.renderNext(game);
    }

    renderClearingRow(ctx, game, row, visibleRow) {
      const size = CONFIG.CELL;
      const width = CONFIG.COLS * size;
      const py = visibleRow * size;
      const progress = 1 - Math.max(0, game.clearFlashTimer) / game.clearFlashTotal;

      if (reducedMotion()) {
        ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "#8fd0f2" : "#faf8f3";
        ctx.fillRect(1, py + 1, width - 2, size - 2);
        return;
      }

      for (let c = 0; c < CONFIG.COLS; c++) {
        const cell = game.board[row][c];
        if (cell) this.drawCell(ctx, c * size, py, size, cell);
        if (game.runes[row][c]) this.drawRune(ctx, c * size, py, size, game.runes[row][c]);
      }

      const light = document.documentElement.dataset.theme === "light";
      const flash = light ? "120, 196, 238" : "250, 248, 243";
      const band = light ? "24, 130, 184" : "255, 255, 255";
      ctx.fillStyle = `rgba(${flash}, ${0.15 + progress * 0.8})`;
      ctx.fillRect(0, py + 1, width, size - 2);

      const bandX = -60 + progress * (width + 120);
      const grad = ctx.createLinearGradient(bandX - 60, 0, bandX + 60, 0);
      grad.addColorStop(0, `rgba(${band}, 0)`);
      grad.addColorStop(0.5, `rgba(${band}, 0.9)`);
      grad.addColorStop(1, `rgba(${band}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, py, width, size);

      const squash = progress * progress * (size / 2 - 1);
      if (squash > 0.5) {
        ctx.fillStyle = getThemePalette().boardBg;
        ctx.fillRect(0, py, width, squash);
        ctx.fillRect(0, py + size - squash, width, squash);
      }
    }

    renderBoard(game) {
      const ctx = this.boardCtx;
      const cellSize = CONFIG.CELL;
      const width = CONFIG.COLS * cellSize;
      const height = CONFIG.ROWS * cellSize;

      const theme = getThemePalette();
      ctx.fillStyle = theme.boardBg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < CONFIG.COLS; c++) {
        const x = c * cellSize + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let r = 1; r < CONFIG.ROWS; r++) {
        const y = r * cellSize + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      if (game.mode === "sprint" && game.status !== "idle") {
        const remaining = CONFIG.SPRINT_LINES - game.lines;
        if (remaining > 0 && remaining < CONFIG.ROWS) {
          const y = (CONFIG.ROWS - remaining) * cellSize + 0.5;
          ctx.save();
          ctx.strokeStyle = "rgba(229, 91, 60, 0.55)";
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
          ctx.restore();
        }
      }

      this.fx.drawUnder(ctx, width, height);

      const clearingSet = new Set(game.clearingRows);
      const blastSet = new Set(game.clearingCells.map((k) => k.r * CONFIG.COLS + k.c));
      const blastProgress = 1 - Math.max(0, game.clearFlashTimer) / game.clearFlashTotal;
      let settleK = 0;
      if (game.settle && !reducedMotion()) {
        settleK = 1 - easeOutCubic(Math.min(1, game.settle.age / game.settle.life));
      }

      if (game.dropTrails.length > 0) {
        for (let i = 0; i < game.dropTrails.length; i++) {
          const t = game.dropTrails[i];
          const visStart = Math.max(0, t.startY - CONFIG.HIDDEN_ROWS);
          const visEnd = Math.max(visStart, t.endY - CONFIG.HIDDEN_ROWS);
          if (visEnd <= visStart) continue;
          const x = t.x * cellSize;
          const y = visStart * cellSize;
          const w = t.width * cellSize;
          const h = (visEnd - visStart) * cellSize;
          const alpha = (t.ttl / t.maxTtl) * 0.24;
          const grad = ctx.createLinearGradient(x, y, x, y + h);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(1, COLORS[t.type].light);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = grad;
          ctx.fillRect(x + 2, y, w - 4, h);
          ctx.globalAlpha = 1;
        }
      }

      if (game.status === "idle") {
        const offset = CONFIG.ROWS - IDLE_STACK.length;
        for (let r = 0; r < IDLE_STACK.length; r++) {
          for (let c = 0; c < CONFIG.COLS; c++) {
            const ch = IDLE_STACK[r][c];
            if (ch && ch !== ".") {
              this.drawCell(ctx, c * cellSize, (offset + r) * cellSize, cellSize, ch, 0.55);
            }
          }
        }
      }

      let grayFromRow = game.totalRows;
      if (game.status === "gameover") {
        const t = reducedMotion() ? 1 : Math.min(1, game.gameOverMs / CONFIG.GAMEOVER_FADE_MS);
        grayFromRow = game.totalRows - Math.ceil(t * CONFIG.ROWS);
      }

      for (let r = CONFIG.HIDDEN_ROWS; r < game.totalRows; r++) {
        const visibleRow = r - CONFIG.HIDDEN_ROWS;
        if (clearingSet.has(r)) {
          this.renderClearingRow(ctx, game, r, visibleRow);
          continue;
        }
        const lift = settleK ? game.settle.shifts[r] * cellSize * settleK : 0;
        for (let c = 0; c < CONFIG.COLS; c++) {
          const cell = game.board[r][c];
          if (!cell) continue;
          const px = c * cellSize;
          const py = visibleRow * cellSize - lift;
          const gray = r >= grayFromRow;
          this.drawCell(ctx, px, py, cellSize, gray ? "X" : cell);
          const rune = game.runes[r][c];
          if (rune && !gray) this.drawRune(ctx, px, py, cellSize, rune);
          if (blastSet.size && blastSet.has(r * CONFIG.COLS + c)) {
            const k = reducedMotion() ? 1 : blastProgress;
            ctx.fillStyle = `rgba(255, 250, 240, ${0.2 + k * 0.75})`;
            const inset = k * k * (cellSize / 2 - 1);
            ctx.fillRect(px + 1 + inset, py + 1 + inset, cellSize - 2 - inset * 2, cellSize - 2 - inset * 2);
          }
        }
      }

      if (game.current && game.clearingRows.length === 0) {
        const piece = game.current;
        const ghostY = game.getGhostY();

        if (ghostY !== piece.y) {
          for (let r = 0; r < piece.matrix.length; r++) {
            for (let c = 0; c < piece.matrix[r].length; c++) {
              if (!piece.matrix[r][c]) continue;
              const vr = ghostY + r - CONFIG.HIDDEN_ROWS;
              if (vr < 0) continue;
              this.drawGhostCell(ctx, (piece.x + c) * cellSize, vr * cellSize, cellSize, piece.type);
            }
          }
        }

        let activeAlpha = 1;
        if (game.isGrounded && game.lockTimer > 0) {
          const ratio = Math.min(1, game.lockTimer / CONFIG.LOCK_DELAY_MS);
          activeAlpha = 1 - ratio * 0.35;
        }

        for (let r = 0; r < piece.matrix.length; r++) {
          for (let c = 0; c < piece.matrix[r].length; c++) {
            if (!piece.matrix[r][c]) continue;
            const vr = piece.y + r - CONFIG.HIDDEN_ROWS;
            if (vr < 0) continue;
            this.drawCell(ctx, (piece.x + c) * cellSize, vr * cellSize, cellSize, piece.type, activeAlpha);
            if (typeof piece.matrix[r][c] === "string") {
              this.drawRune(ctx, (piece.x + c) * cellSize, vr * cellSize, cellSize, piece.matrix[r][c], activeAlpha);
            }
          }
        }
      }

      this.fx.draw(ctx);

      if (game.status === "countdown") {
        this.renderCountdown(ctx, game, width, height);
      } else if (game.goMs > 0) {
        this.renderGo(ctx, game, width, height);
      }
    }

    renderCountdown(ctx, game, width, height) {
      const step = CONFIG.COUNTDOWN_STEP_MS;
      const n = Math.max(1, Math.ceil(game.countdownMs / step));
      const t = 1 - (game.countdownMs - (n - 1) * step) / step;
      const scale = reducedMotion() ? 1 : 1.25 - 0.25 * Math.min(1, t * 2.2);
      const alpha = reducedMotion() ? 1 : Math.min(1, t * 5) * (t > 0.8 ? (1 - t) * 5 : 1);
      ctx.save();
      ctx.fillStyle = "rgba(12, 15, 20, 0.45)";
      ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2, height / 2 - 10);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 88px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = "#f8f5ef";
      ctx.fillText(String(n), 0, 0);
      ctx.restore();
    }

    renderGo(ctx, game, width, height) {
      const t = 1 - game.goMs / 420;
      const still = reducedMotion();
      ctx.save();
      ctx.globalAlpha = still ? (t < 0.8 ? 1 : (1 - t) * 5) : Math.pow(1 - t, 1.6);
      ctx.translate(width / 2, height / 2 - 10);
      const k = still ? 1 : 1 + 0.18 * easeOutCubic(t);
      ctx.scale(k, k);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 54px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(12, 15, 20, 0.7)";
      ctx.strokeText("開始", 0, 0);
      ctx.fillStyle = "#f5d778";
      ctx.fillText("開始", 0, 0);
      ctx.restore();
    }

    renderHold(game) {
      const ctx = this.holdCtx;
      ctx.clearRect(0, 0, 120, 84);
      if (game.holdType !== this.lastHold) {
        this.holdPopAt = this.lastHold === undefined || reducedMotion() ? 0 : performance.now();
        this.lastHold = game.holdType;
      }
      if (game.holdType) {
        const age = this.holdPopAt ? performance.now() - this.holdPopAt : 999;
        const pop = age < 220 ? 0.82 + 0.18 * easeOutBack(age / 220) : 1;
        ctx.save();
        ctx.translate(60, 42);
        ctx.scale(pop, pop);
        ctx.translate(-60, -42);
        this.drawPreviewPiece(ctx, game.holdType, 60, 42, 22, !game.canHold, null, 0, game.holdRune);
        ctx.restore();
      }
    }

    renderNext(game) {
      const nextPieces = game.bag.peek(3);
      const runes = game.status === "idle" ? [null, null, null] : game.upcomingRunes(3);
      this.nextSlots.forEach((slot, idx) => {
        const ctx = slot.ctx;
        ctx.clearRect(0, 0, slot.w, slot.h);
        const size = idx === 0 ? 22 : 16;
        this.drawPreviewPiece(ctx, nextPieces[idx], slot.w / 2, slot.h / 2, size, false, null, 0, runes[idx]);
      });
    }
  }

  class InputController {
    constructor(game, uiActions) {
      this.game = game;
      this.uiActions = uiActions;

      this.heldKeys = new Set();
      this.horizDir = 0;
      this.dasTimer = 0;
      this.arrTimer = 0;
      this.softDropActive = false;
      this.softDropTimer = 0;

      this.touchRepeatTimer = null;
      this.touchRepeatDelay = null;

      this.gesture = null;

      this.bindKeyboard();
      this.bindTouch();
      this.bindGestures();
    }

    gesturesOn() {
      return document.documentElement.classList.contains("controls-gesture");
    }

    bindGestures() {
      const surface = document.querySelector(".board-wrap");
      const canvas = document.getElementById("board-canvas");
      if (!surface || !canvas) return;

      const end = (e, cancelled) => {
        const g = this.gesture;
        if (!g || g.id !== e.pointerId) return;
        this.gesture = null;
        if (cancelled || this.game.status !== "playing") return;
        const now = performance.now();
        const dt = Math.max(1, now - g.t0);
        const dx = e.clientX - g.sx;
        const dy = e.clientY - g.sy;
        const cell = g.cell;
        g.samples.push({ t: now, y: e.clientY });
        const recent = g.samples.filter((pt) => now - pt.t <= 120);
        const first = recent.length > 1 ? recent[0] : g.samples[Math.max(0, g.samples.length - 2)];
        const vy = (e.clientY - first.y) / Math.max(16, now - first.t);
        if (!g.moved && !g.soft && Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 320) {
          this.game.rotate(1);
          return;
        }
        if (Math.abs(dx) < cell * 1.5 && dy > cell * 2 && vy > 0.45) {
          this.game.hardDrop();
          if (navigator.vibrate) {
            try {
              navigator.vibrate(8);
            } catch (_err) {
              return;
            }
          }
          return;
        }
        if (!g.moved && Math.abs(dx) < cell * 1.5 && dy < -cell * 2 && vy < -0.35) {
          this.game.hold();
        }
      };

      surface.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" || !this.gesturesOn()) return;
        if (this.game.status !== "playing") return;
        if (e.target.closest(".board-overlay")) return;
        e.preventDefault();
        if (this.gesture && this.gesture.id !== e.pointerId) return;
        try {
          surface.setPointerCapture(e.pointerId);
        } catch (_err) {
          /* capture is optional */
        }
        const cell = canvas.getBoundingClientRect().width / CONFIG.COLS || 20;
        this.gesture = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ax: e.clientX, ay: e.clientY, t0: performance.now(), cell, moved: false, soft: false, axis: null, samples: [{ t: performance.now(), y: e.clientY }] };
      });

      surface.addEventListener("pointermove", (e) => {
        const g = this.gesture;
        if (!g || g.id !== e.pointerId || this.game.status !== "playing") return;
        e.preventDefault();
        g.samples.push({ t: performance.now(), y: e.clientY });
        if (g.samples.length > 12) g.samples.shift();
        const totalX = Math.abs(e.clientX - g.sx);
        const totalY = e.clientY - g.sy;
        if (!g.axis && (totalX > 10 || Math.abs(totalY) > 10)) {
          g.axis = totalX >= Math.abs(totalY) ? "x" : "y";
        }
        if (g.axis === "x") {
          while (e.clientX - g.ax >= g.cell) {
            g.ax += g.cell;
            g.moved = true;
            if (!this.game.move(1)) break;
          }
          while (g.ax - e.clientX >= g.cell) {
            g.ax -= g.cell;
            g.moved = true;
            if (!this.game.move(-1)) break;
          }
        } else if (g.axis === "y" && totalY > 0) {
          const dt = performance.now() - g.t0;
          if (dt > 140) {
            while (e.clientY - g.ay >= g.cell) {
              g.ay += g.cell;
              g.soft = true;
              if (!this.game.softDrop()) break;
            }
          }
        }
      });

      surface.addEventListener("pointerup", (e) => end(e, false));
      surface.addEventListener("pointercancel", (e) => end(e, true));
      surface.addEventListener("contextmenu", (e) => {
        if (this.gesturesOn()) e.preventDefault();
      });
    }

    bindKeyboard() {
      const gameKeys = new Set([
        "ArrowLeft",
        "ArrowRight",
        "ArrowDown",
        "ArrowUp",
        "KeyA",
        "KeyD",
        "KeyS",
        "KeyW",
        "Space",
        "KeyZ",
        "KeyX",
        "KeyC",
        "KeyP",
        "KeyR",
        "KeyM",
        "KeyB",
        "KeyE",
        "ShiftLeft",
        "ShiftRight"
      ]);

      window.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const onButton = e.target && e.target.closest && e.target.closest("button, a");
        if (onButton && (e.code === "Space" || e.code === "Enter") && (this.game.status !== "playing" || onButton.closest(".touch-controls"))) return;
        if (gameKeys.has(e.code)) {
          e.preventDefault();
        }
        if (e.repeat) return;

        const status = this.game.status;

        if (e.code === "KeyM") {
          this.uiActions.toggleSound();
          return;
        }
        if (e.code === "KeyB") {
          this.uiActions.toggleMusic();
          return;
        }
        if (e.code === "KeyP" || e.code === "Escape") {
          this.game.togglePause();
          return;
        }
        if (e.code === "KeyR") {
          this.game.start();
          return;
        }

        const digit = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
        if (digit >= 0 && (status === "idle" || status === "gameover" || status === "finished" || status === "paused")) {
          this.uiActions.setMode(MODES[digit]);
          return;
        }

        if (status === "idle" || status === "gameover" || status === "finished") {
          if ((e.code === "Space" || e.code === "Enter") && this.game.readyToStart()) {
            this.game.start();
          }
          return;
        }

        if (status !== "playing") return;

        switch (e.code) {
          case "ArrowLeft":
          case "KeyA":
            this.heldKeys.add("left");
            this.horizDir = -1;
            this.dasTimer = 0;
            this.arrTimer = 0;
            this.game.move(-1);
            break;
          case "ArrowRight":
          case "KeyD":
            this.heldKeys.add("right");
            this.horizDir = 1;
            this.dasTimer = 0;
            this.arrTimer = 0;
            this.game.move(1);
            break;
          case "ArrowDown":
          case "KeyS":
            this.softDropActive = true;
            this.softDropTimer = 0;
            this.game.softDrop();
            break;
          case "ArrowUp":
          case "KeyW":
          case "KeyX":
            this.game.rotate(1);
            break;
          case "KeyZ":
            this.game.rotate(-1);
            break;
          case "Space":
            this.game.hardDrop();
            break;
          case "KeyC":
          case "ShiftLeft":
          case "ShiftRight":
            this.game.hold();
            break;
          case "KeyE":
            this.game.activateFever();
            break;
        }
      });

      window.addEventListener("keyup", (e) => {
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          this.heldKeys.delete("left");
          this.horizDir = this.heldKeys.has("right") ? 1 : 0;
          this.dasTimer = 0;
          this.arrTimer = 0;
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          this.heldKeys.delete("right");
          this.horizDir = this.heldKeys.has("left") ? -1 : 0;
          this.dasTimer = 0;
          this.arrTimer = 0;
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          this.softDropActive = false;
          this.softDropTimer = 0;
        }
      });

      window.addEventListener("blur", () => {
        this.heldKeys.clear();
        this.horizDir = 0;
        this.softDropActive = false;
        this.clearTouchRepeat();
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && this.game.status === "playing") {
          this.game.togglePause();
        }
      });
    }

    clearTouchRepeat() {
      if (this.touchRepeatDelay) {
        clearTimeout(this.touchRepeatDelay);
        this.touchRepeatDelay = null;
      }
      if (this.touchRepeatTimer) {
        clearInterval(this.touchRepeatTimer);
        this.touchRepeatTimer = null;
      }
    }

    triggerTouchAction(action) {
      const status = this.game.status;
      if (action === "fever") {
        this.game.activateFever();
        return;
      }
      if (status === "idle" || status === "gameover" || status === "finished") {
        if (this.game.readyToStart()) this.game.start();
        return;
      }
      if (status !== "playing") return;

      switch (action) {
        case "left":
          this.game.move(-1);
          break;
        case "right":
          this.game.move(1);
          break;
        case "down":
          this.game.softDrop();
          break;
        case "rotate-cw":
          this.game.rotate(1);
          break;
        case "rotate-ccw":
          this.game.rotate(-1);
          break;
        case "hard-drop":
          this.game.hardDrop();
          break;
        case "hold":
          this.game.hold();
          break;
      }
    }

    bindTouch() {
      const buttons = document.querySelectorAll(".touch-controls [data-action]");
      buttons.forEach((btn) => {
        const action = btn.dataset.action;
        const repeatable = action === "left" || action === "right" || action === "down";

        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.clearTouchRepeat();
          this.triggerTouchAction(action);
          if (navigator.vibrate && action === "hard-drop") {
            try {
              navigator.vibrate(8);
            } catch (_err) {
              return;
            }
          }

          if (repeatable) {
            this.touchRepeatDelay = setTimeout(() => {
              this.touchRepeatTimer = setInterval(() => {
                if (this.game.status !== "playing") {
                  this.clearTouchRepeat();
                  return;
                }
                this.triggerTouchAction(action);
              }, 50);
            }, 170);
          }
        });

        btn.addEventListener("click", (e) => {
          if (e.detail === 0) this.triggerTouchAction(action);
        });

        btn.addEventListener("contextmenu", (e) => e.preventDefault());

        const stop = () => this.clearTouchRepeat();
        btn.addEventListener("pointerup", stop);
        btn.addEventListener("pointercancel", stop);
        btn.addEventListener("pointerleave", stop);
      });
    }

    update(dtMs) {
      if (this.game.status !== "playing") return;

      if (this.horizDir !== 0) {
        this.dasTimer += dtMs;
        if (this.dasTimer >= CONFIG.DAS_MS) {
          this.arrTimer += dtMs;
          while (this.arrTimer >= CONFIG.ARR_MS) {
            this.arrTimer -= CONFIG.ARR_MS;
            if (!this.game.move(this.horizDir)) break;
          }
        }
      }

      if (this.softDropActive) {
        this.softDropTimer += dtMs;
        while (this.softDropTimer >= CONFIG.SOFT_DROP_ARR_MS) {
          this.softDropTimer -= CONFIG.SOFT_DROP_ARR_MS;
          if (!this.game.softDrop()) break;
        }
      }
    }
  }

  const SCORE_SLOTS = { hero: "分數", time: "時間", combo: "連擊", lines: "行數", level: "等級" };

  const MODE_COPY = {
    endless: {
      name: "經典無盡",
      tag: "CLASSIC",
      intro: "疊到頂端才結束，每消 10 行升一級。沒有特殊方塊，純比技術。",
      slots: SCORE_SLOTS
    },
    sprint: {
      name: "40 行競速",
      tag: "SPRINT",
      intro: "用最短時間消掉 40 行，計時到毫秒。沒有特殊方塊，也沒有 FEVER。",
      slots: { hero: "時間", time: "每秒方塊", combo: "連擊", lines: "剩餘行數", level: "最佳紀錄" }
    },
    items: {
      name: "道具狂熱",
      tag: "ITEMS",
      intro: "炸彈、貫穿、稜鏡會隨機出現，還能連鎖引爆。",
      slots: SCORE_SLOTS
    },
    daily: {
      name: "每日挑戰",
      tag: "DAILY",
      intro: "",
      slots: SCORE_SLOTS
    }
  };

  function formatClock(ms) {
    const total = Math.floor(Math.max(0, ms) / 1000);
    return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
  }

  function shortDate(key) {
    const parts = key.split("-");
    return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const dom = {
      root: document.documentElement,
      shell: document.querySelector(".app-shell"),
      cabinet: document.querySelector(".cabinet"),
      layout: document.querySelector(".game-layout"),
      boardCanvas: $("board-canvas"),
      boardWrap: document.querySelector(".board-wrap"),
      holdCanvas: $("hold-canvas"),
      nextCanvases: [$("next-canvas-1"), $("next-canvas-2"), $("next-canvas-3")],
      levelPanel: document.querySelector(".level-panel"),
      levelProgressFill: $("level-progress-fill"),
      levelProgressText: $("level-progress-text"),
      modeTag: $("mode-tag"),
      levelTag: $("level-tag"),
      status: $("board-status"),
      statusText: $("status-text"),
      fever: $("fever"),
      feverFill: $("fever-fill"),
      feverTrack: document.querySelector(".fever-track"),
      touchFever: $("touch-fever"),
      overlay: $("board-overlay"),
      overlayBadge: $("overlay-badge"),
      overlayTitle: $("overlay-title"),
      overlaySubtitle: $("overlay-subtitle"),
      overlayScore: $("overlay-score"),
      overlayMeta: $("overlay-meta"),
      overlayHint: $("overlay-hint"),
      modeSwitch: $("mode-switch"),
      modeWarning: $("mode-warning"),
      btnStart: $("btn-start"),
      btnPause: $("btn-pause"),
      btnRestart: $("btn-restart"),
      btnSound: $("btn-sound"),
      btnMusic: $("btn-music"),
      btnTheme: $("btn-theme"),
      btnMode: $("btn-mode"),
      btnCopy: $("btn-copy"),
      btnShare: $("btn-share"),
      banner: $("action-banner"),
      challengeNote: $("challenge-note"),
      shareStatus: $("share-status"),
      bannerTitle: $("banner-title"),
      bannerSub: $("banner-sub"),
      slotLabels: {},
      slotValues: {}
    };

    ["hero", "time", "combo", "lines", "level"].forEach((slot) => {
      dom.slotLabels[slot] = document.querySelectorAll(`[data-slot="${slot}-label"]`);
      dom.slotValues[slot] = document.querySelectorAll(`[data-slot="${slot}"]`);
    });

    const modeButtons = Array.from(dom.modeSwitch.querySelectorAll("[data-mode]"));
    const compactQuery = window.matchMedia("(max-width: 767px)");
    const storedControls = safeStorageGet(STORAGE.controls, "");
    let gestureControls = storedControls ? storedControls === "gesture" : true;

    function applyControls(useGestures, persist) {
      gestureControls = useGestures;
      document.documentElement.classList.toggle("controls-gesture", useGestures);
      const btn = document.getElementById("touch-style");
      if (btn) {
        btn.textContent = useGestures ? "改用按鈕" : "改用手勢";
        btn.setAttribute("aria-pressed", useGestures ? "true" : "false");
        btn.title = useGestures ? "目前是手勢操作，點一下改成按鈕" : "目前是按鈕操作，點一下改成手勢";
      }
      if (persist) safeStorageSet(STORAGE.controls, useGestures ? "gesture" : "buttons");
    }
    applyControls(gestureControls, false);
    const touchQuery = window.matchMedia("(pointer: coarse)");

    const sound = new SoundEngine();
    const music = new MusicEngine(sound);
    const renderer = new Renderer(dom.boardCanvas, dom.holdCanvas, dom.nextCanvases);
    let game;

    const storedTheme = safeStorageGet(STORAGE.theme, "");
    const systemLight = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
    const systemTheme = () => (systemLight && systemLight.matches ? "light" : "dark");
    let themeChosen = storedTheme === "dark" || storedTheme === "light";
    let currentTheme = themeChosen ? storedTheme : systemTheme();

    function applyTheme(theme, persist) {
      currentTheme = theme;
      dom.root.dataset.theme = theme;
      if (persist) {
        safeStorageSet(STORAGE.theme, theme);
        themeChosen = true;
      }
      invalidateThemePalette();
      dom.btnTheme.textContent = theme === "dark" ? "淺色" : "深色";
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
        meta.setAttribute("content", theme === "dark" ? "#060e21" : "#dde5ef");
      });
    }

    function restartAnimation(el, className) {
      if (!el) return;
      el.classList.remove(className);
      void el.offsetWidth;
      el.classList.add(className);
    }

    let bannerTimer = null;

    let bannerQueueTimer = null;
    let queuedBanner = null;

    function showBanner(data, queue) {
      const visible = dom.banner.classList.contains("visible");
      if (queue && visible) {
        queuedBanner = data;
        return;
      }
      dom.bannerTitle.textContent = data.title;
      dom.bannerSub.textContent = data.sub || "";
      dom.bannerSub.hidden = !data.sub;
      dom.banner.dataset.tier = data.tier || "minor";
      dom.banner.dataset.tone = data.tone || "neutral";
      if (data.tone && data.tone !== "neutral") {
        dom.banner.style.setProperty("--banner-tone", TONE_COLORS[data.tone]);
      } else {
        dom.banner.style.removeProperty("--banner-tone");
      }
      dom.banner.classList.remove("visible");
      void dom.banner.offsetWidth;
      dom.banner.classList.add("visible");
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => {
        dom.banner.classList.remove("visible");
        bannerTimer = null;
        if (queuedBanner) {
          const next = queuedBanner;
          queuedBanner = null;
          bannerQueueTimer = setTimeout(() => {
            bannerQueueTimer = null;
            showBanner(next, false);
          }, 140);
        }
      }, data.tier === "major" ? 1300 : 1000);
    }

    function hideBanner() {
      queuedBanner = null;
      if (bannerQueueTimer) clearTimeout(bannerQueueTimer);
      bannerQueueTimer = null;
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = null;
      dom.banner.classList.remove("visible");
    }

    let dangerOn = false;

    function syncMusic() {
      const live = game.status === "playing" || game.status === "countdown";
      if (live && music.enabled && !sound.muted) {
        music.setTempo(game.level, game.mode, dangerOn);
        music.start();
      } else {
        music.stop();
      }
    }

    function setToggle(btn, on) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.querySelector(".ctl-state").textContent = on ? "開" : "關";
    }

    function syncMusicButton() {
      setToggle(dom.btnMusic, music.enabled);
    }

    function syncSoundButton() {
      setToggle(dom.btnSound, !sound.muted);
    }

    function setSlot(slot, value) {
      dom.slotValues[slot].forEach((el) => {
        if (el.textContent !== value) el.textContent = value;
      });
    }

    function setText(el, value) {
      if (el.textContent !== value) el.textContent = value;
    }

    function syncClock() {
      if (game.mode === "sprint") {
        setSlot("hero", formatTime(game.elapsedMs, 2));
        const pps = game.piecesPerSecond();
        setSlot("time", pps > 0 ? pps.toFixed(2) : "0.00");
      } else {
        setSlot("time", formatClock(game.elapsedMs));
      }
    }

    function syncStats() {
      const copy = MODE_COPY[game.mode];
      Object.keys(dom.slotLabels).forEach((slot) => {
        dom.slotLabels[slot].forEach((el) => setText(el, copy.slots[slot]));
      });
      setSlot("combo", `${Math.max(0, game.combo)}x`);
      setText(dom.modeTag, copy.name);

      if (game.isScoreMode()) {
        if (game.score === 0 || game.status !== "playing" || reducedMotion()) shownScore = game.score;
        setSlot("hero", formatNumber(Math.round(shownScore)));
        setSlot("lines", String(game.lines));
        setSlot("level", String(game.level));
        const linesInLevel = game.lines % 10;
        dom.levelProgressFill.style.width = `${linesInLevel * 10}%`;
        setText(dom.levelProgressText, `${linesInLevel} / 10 行`);
        setText(dom.levelTag, `LV ${pad2(game.level)}`);
      } else {
        setSlot("lines", String(CONFIG.SPRINT_LINES - game.lines));
        setSlot("level", formatTime(game.bestSprintMs, 2));
        dom.levelProgressFill.style.width = `${(game.lines / CONFIG.SPRINT_LINES) * 100}%`;
        setText(dom.levelProgressText, `${game.lines} / ${CONFIG.SPRINT_LINES} 行`);
        setText(dom.levelTag, `${pad2(game.lines)} / 40`);
      }
      syncClock();
    }

    function syncModeSwitch() {
      modeButtons.forEach((btn) => {
        const active = btn.dataset.mode === game.mode;
        btn.setAttribute("aria-checked", active ? "true" : "false");
        btn.tabIndex = active ? 0 : -1;
      });
    }

    function showOverlay(show) {
      dom.overlay.classList.toggle("hidden", !show);
      dom.overlay.setAttribute("aria-hidden", show ? "false" : "true");
      dom.overlay.inert = !show;
    }

    let overlayHoldUntil = 0;
    let overlayHoldTimer = null;

    function holdOverlay(ms) {
      if (reducedMotion()) return;
      overlayHoldUntil = performance.now() + ms;
    }

    function introFor(mode) {
      if (mode === "daily") {
        return `今天（${shortDate(dailyKey())}）大家的方塊順序都一樣，打完複製戰績貼到群組比。`;
      }
      return MODE_COPY[mode].intro;
    }

    function bestText() {
      if (game.mode === "sprint") {
        return game.bestSprintMs ? `個人最佳 ${formatTime(game.bestSprintMs, 3)}` : "";
      }
      if (game.bestScore <= 0) return "";
      return game.mode === "daily"
        ? `今天最佳 ${formatNumber(game.bestScore)}`
        : `最高分 ${formatNumber(game.bestScore)}`;
    }

    function syncOverlay() {
      const status = game.status;
      if (status === "gameover" || status === "finished") {
        const wait = overlayHoldUntil - performance.now();
        if (wait > 0) {
          showOverlay(false);
          dom.btnPause.disabled = true;
          if (!overlayHoldTimer) {
            overlayHoldTimer = setTimeout(() => {
              overlayHoldTimer = null;
              syncOverlay();
            }, wait);
          }
          return;
        }
      } else {
        overlayHoldUntil = 0;
      }

      if (status === "playing" || status === "countdown") {
        showOverlay(false);
        dom.btnStart.blur();
        dom.btnPause.disabled = status !== "playing";
        dom.btnPause.textContent = "暫停";
        return;
      }

      showOverlay(true);
      dom.btnPause.disabled = status !== "paused";
      dom.btnPause.textContent = status === "paused" ? "繼續" : "暫停";
      dom.modeWarning.hidden = status !== "paused";
      dom.overlayHint.hidden = status === "paused";
      dom.overlayBadge.hidden = true;
      dom.overlayScore.hidden = true;
      dom.overlayMeta.hidden = true;

      if (status === "idle") {
        dom.overlayTitle.textContent = "準備開局";
        dom.overlaySubtitle.textContent = introFor(game.mode);
        const best = bestText();
        dom.overlayMeta.textContent = best;
        dom.overlayMeta.hidden = !best;
        dom.btnStart.textContent = "開始遊戲";
      } else if (status === "paused") {
        dom.overlayTitle.textContent = "暫停中";
        dom.overlaySubtitle.textContent = touchQuery.matches ? "點下面的按鈕繼續，也可以在上面換模式。" : "按 P 或下面的按鈕繼續，也可以在上面換模式。";
        dom.btnStart.textContent = "繼續遊戲";
      } else if (status === "gameover") {
        if (game.isScoreMode()) {
          dom.overlayBadge.hidden = !game.isNewRecord;
          dom.overlayTitle.textContent = game.mode === "daily"
            ? `每日挑戰 ${shortDate(game.dailyDate)}`
            : "遊戲結束";
          dom.overlaySubtitle.textContent = game.mode === "daily"
            ? "按「複製戰績」貼到群組，看誰今天最高。"
            : "按 R 可以立刻再來一局。";
          dom.overlayScore.textContent = formatNumber(game.score);
          dom.overlayMeta.textContent = `消行 ${game.lines} · 等級 ${game.level} · 最高連擊 ${game.maxCombo}`;
        } else {
          dom.overlayTitle.textContent = "差一點";
          dom.overlaySubtitle.textContent = `還剩 ${CONFIG.SPRINT_LINES - game.lines} 行就完成了。`;
          dom.overlayScore.textContent = formatTime(game.elapsedMs, 3);
          dom.overlayMeta.textContent = `已消 ${game.lines} 行 · 方塊 ${game.piecesPlaced}`;
        }
        dom.overlayScore.hidden = false;
        dom.overlayMeta.hidden = false;
        dom.btnStart.textContent = "再玩一局";
      } else if (status === "finished") {
        dom.overlayBadge.hidden = !game.isNewRecord;
        dom.overlayTitle.textContent = "40 行完成";
        dom.overlaySubtitle.textContent = game.isNewRecord
          ? "刷新個人最佳。"
          : `個人最佳 ${formatTime(game.bestSprintMs, 3)}`;
        dom.overlayScore.textContent = formatTime(game.elapsedMs, 3);
        dom.overlayMeta.textContent =
          `方塊 ${game.piecesPlaced} · 每秒 ${game.piecesPerSecond().toFixed(2)} 個`;
        dom.overlayScore.hidden = false;
        dom.overlayMeta.hidden = false;
        dom.btnStart.textContent = "再挑戰一次";
      }
      syncChallenge(status);
    }

    function focusRestartLater(ms) {
      const endedAt = game.endedAt;
      setTimeout(() => {
        if (game.endedAt !== endedAt || (game.status !== "gameover" && game.status !== "finished")) return;
        const active = document.activeElement;
        if (!active || active === document.body) dom.btnStart.focus({ preventScroll: true });
      }, Math.max(ms, 1250));
    }

    function challengeResult() {
      if (game.status === "finished") return Math.round(game.elapsedMs);
      if (game.status === "gameover" && game.isScoreMode()) return game.score;
      return null;
    }

    let lastOverlayStatus = "";

    function syncChallenge(status) {
      const ch = game.challenge;
      let note = "";
      let won = false;
      if (ch && ch.target !== null) {
        const targetText = ch.mode === "sprint" ? formatTime(ch.target, 3) : `${formatNumber(ch.target)} 分`;
        if (status === "idle") {
          note = ch.mode === "sprint"
            ? `朋友的戰帖：${targetText}。方塊順序和他一模一樣，看你能不能更快。`
            : `朋友的戰帖：${targetText}。方塊順序和他一模一樣，看你能不能更高。`;
        } else if (status === "finished") {
          const diff = Math.round(game.elapsedMs) - ch.target;
          won = diff < 0;
          if (won) note = `你贏了，比朋友快 ${(-diff / 1000).toFixed(3)} 秒。`;
          else if (diff === 0) note = "跟朋友一樣快，平手。";
          else note = `朋友領先 ${(diff / 1000).toFixed(3)} 秒，再來一次？`;
        } else if (status === "gameover") {
          if (ch.mode === "sprint") {
            note = `朋友用 ${targetText} 跑完了，你還差 ${CONFIG.SPRINT_LINES - game.lines} 行。`;
          } else {
            const diff = game.score - ch.target;
            won = diff > 0;
            if (won) note = `你贏了，多了 ${formatNumber(diff)} 分。`;
            else if (diff === 0) note = "跟朋友同分，平手。";
            else note = `朋友領先 ${formatNumber(-diff)} 分，再來一次？`;
          }
        }
      } else if (ch && status === "idle") {
        note = "朋友的戰帖：這局的方塊順序和他一模一樣。";
      }
      dom.challengeNote.classList.toggle("is-win", won);
      dom.challengeNote.textContent = note;
      dom.challengeNote.hidden = !note;
      const hasResult = challengeResult() !== null;
      dom.btnCopy.hidden = !hasResult;
      dom.btnShare.hidden = !hasResult || game.mode === "daily";
      if (status !== lastOverlayStatus) {
        dom.shareStatus.hidden = true;
        lastOverlayStatus = status;
      }
    }

    const MODE_PARAM = { endless: "e", sprint: "s", items: "i", daily: "e" };
    const PARAM_MODE = { e: "endless", s: "sprint", i: "items" };

    function pageUrl() {
      if (location.origin && location.origin !== "null") return `${location.origin}${location.pathname}`;
      return location.href.split(/[?#]/)[0];
    }

    function buildChallengeUrl() {
      const params = new URLSearchParams();
      params.set("c", (game.seed >>> 0).toString(36));
      params.set("m", MODE_PARAM[game.mode]);
      params.set("r", String(challengeResult()));
      return `${pageUrl()}?${params.toString()}`;
    }

    function say(msg) {
      dom.shareStatus.textContent = msg;
      dom.shareStatus.hidden = false;
    }

    function resultSummary() {
      const name = MODE_COPY[game.mode].name;
      if (game.mode === "sprint") {
        if (game.status === "finished") {
          return `落塊 ${name}｜${formatTime(game.elapsedMs, 3)}｜方塊 ${game.piecesPlaced}｜每秒 ${game.piecesPerSecond().toFixed(2)} 個`;
        }
        return `落塊 ${name}｜消了 ${game.lines} 行，還差 ${CONFIG.SPRINT_LINES - game.lines} 行`;
      }
      const title = game.mode === "daily" ? `${name} ${game.dailyDate}` : name;
      return `落塊 ${title}｜${formatNumber(game.score)} 分｜消行 ${game.lines}｜等級 ${game.level}｜最高連擊 ${game.maxCombo}`;
    }

    async function copyResult() {
      if (challengeResult() === null) return;
      const link = game.mode === "daily" ? `${pageUrl()}?mode=daily` : buildChallengeUrl();
      const text = `${resultSummary()}\n${link}`;
      try {
        await navigator.clipboard.writeText(text);
        say("戰績已複製，貼到群組就能比。");
      } catch (_err) {
        say(text);
      }
    }

    async function shareChallenge() {
      const result = challengeResult();
      if (result === null) return;
      const url = buildChallengeUrl();
      const text = game.mode === "sprint"
        ? `我在落塊 40 行競速跑了 ${formatTime(result, 3)}，用同一組方塊來挑戰我：`
        : `我在落塊${MODE_COPY[game.mode].name}拿了 ${formatNumber(result)} 分，用同一組方塊來挑戰我：`;
      if (navigator.share && touchQuery.matches) {
        try {
          await navigator.share({ title: "落塊 Kuaifall", text, url });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text}${url}`);
        say("戰帖連結已複製，貼給朋友就能挑戰。");
      } catch (_err) {
        say(url);
      }
    }

    function readLinkParams() {
      const params = new URLSearchParams(location.search);
      const c = params.get("c");
      const m = params.get("m");
      const r = params.get("r");
      const plain = params.get("mode");
      if (!c && MODES.includes(plain)) return { mode: plain, challenge: null };
      if (!c || !/^[0-9a-z]{1,7}$/.test(c) || !Object.prototype.hasOwnProperty.call(PARAM_MODE, m)) return null;
      const seed = parseInt(c, 36);
      if (!(seed >= 0 && seed <= 0xffffffff)) return null;
      let target = null;
      if (r && /^\d{1,9}$/.test(r)) {
        target = parseInt(r, 10);
        if (m === "s" && target < 1000) target = null;
        if (m !== "s" && target <= 0) target = null;
      }
      const mode = PARAM_MODE[m];
      return { mode, challenge: { seed, mode, target } };
    }

    let lastStatusKey = "";
    let lastStatusTone = "";
    let statusPopTimer = null;

    function popStatus() {
      dom.status.classList.add("pop");
      if (statusPopTimer) clearTimeout(statusPopTimer);
      statusPopTimer = setTimeout(() => {
        dom.status.classList.remove("pop");
        statusPopTimer = null;
      }, 2600);
    }

    function setStatus(text, tone) {
      const key = `${tone}|${text}`;
      if (key === lastStatusKey) return;
      lastStatusKey = key;
      if (tone && (tone !== lastStatusTone || tone === "rune")) popStatus();
      lastStatusTone = tone || "";
      dom.statusText.textContent = text;
      if (tone) dom.status.dataset.tone = tone;
      else delete dom.status.dataset.tone;
    }

    function currentRune() {
      return game.current && game.status === "playing" ? runeOf(game.current.matrix) : null;
    }

    function syncStatus() {
      const status = game.status;
      const copy = MODE_COPY[game.mode];
      if (status === "idle" && game.mode === "daily" && dailyKey() !== game.dailyDate) {
        game.dailyDate = dailyKey();
        game.loadBest();
        game.initialBestScore = game.bestScore;
        syncOverlay();
      }
      if (status === "idle") {
        setStatus(game.mode === "daily" ? `${copy.name} ${shortDate(dailyKey())}：按開始` : `${copy.name}：按開始`, "");
        return;
      }
      if (status === "countdown") return setStatus("準備……", "");
      if (status === "paused") return setStatus("暫停中", "");
      if (status === "gameover" || status === "finished") return setStatus(status === "finished" ? "完成！" : "這局結束了", "");
      if (game.feverMs > 0) {
        return setStatus("FEVER 中：得分 2 倍", "fever");
      }
      const rune = currentRune();
      if (rune) return setStatus(`這顆帶${RUNES[rune].name}：${RUNES[rune].hint}`, "rune");
      if (game.feverEnabled() && game.fever >= 100) {
        return setStatus(touchQuery.matches ? "FEVER 滿了，點 FEVER 發動" : "FEVER 滿了，按 E 發動", "fever");
      }
      if (dangerOn) return setStatus("快堆滿了，小心", "danger");
      if (game.mode === "items") return setStatus("道具狂熱：特殊方塊會隨機出現", "");
      if (game.mode === "daily") return setStatus(`每日挑戰 ${shortDate(game.dailyDate)}：大家的方塊都一樣`, "");
      return setStatus(copy.name, "");
    }

    let lastFeverKey = "";

    function syncFever() {
      const enabled = game.feverEnabled();
      const ready = enabled && game.status === "playing" && game.fever >= 100 && game.feverMs === 0;
      const active = game.feverMs > 0;
      const level = enabled ? Math.max(0, Math.min(1, game.fever / 100)) : 0;
      const key = `${enabled}|${ready}|${active}|${level.toFixed(3)}`;
      if (key === lastFeverKey) return;
      lastFeverKey = key;
      dom.fever.classList.toggle("is-off", !enabled);
      dom.fever.classList.toggle("is-ready", ready);
      dom.fever.classList.toggle("is-active", active);
      dom.fever.style.setProperty("--fever", level.toFixed(3));
      dom.feverTrack.setAttribute("aria-valuenow", String(Math.round(level * 100)));
      dom.touchFever.disabled = !ready;
      dom.touchFever.classList.toggle("is-off", !enabled);
      dom.boardWrap.classList.toggle("is-fever", active);
    }

    function syncUI() {
      syncStats();
      syncModeSwitch();
      syncOverlay();
      syncMusic();
      syncStatus();
      syncFever();
    }

    function onFeedback(info) {
      if (game.isScoreMode() && info.points > 0) {
        renderer.fx.popup(
          `+${formatNumber(info.points)}`,
          info.centerRow,
          info.tone,
          Math.min(6, Math.max(info.combo || 0, info.tier === "major" ? 3 : 0))
        );
      }
      if (info.title) {
        showBanner(info, false);
      }
      if (info.tier === "major") {
        dom.boardWrap.style.setProperty("--pulse-color", TONE_COLORS[info.tone] || "#f8f5ef");
        restartAnimation(dom.boardWrap, "pulse-major");
        renderer.fx.flash(TONE_COLORS[info.tone] || "#f8f5ef", info.tone === "perfect" ? 0.3 : 0.2);
        if (info.tone === "quad" || info.tone === "perfect") {
          restartAnimation(dom.boardWrap, "shake");
        }
      }
      if (game.isScoreMode()) {
        dom.slotValues.hero.forEach((el) => restartAnimation(el, "tick"));
      }
    }

    let justHardDropped = false;
    let shownScore = 0;

    function syncScoreTween(dt) {
      if (!game.isScoreMode()) return;
      const target = game.score;
      if (shownScore === target) return;
      if (reducedMotion() || target < shownScore) {
        shownScore = target;
      } else {
        const step = (target - shownScore) * Math.min(1, dt / 110);
        shownScore = target - shownScore < 2 ? target : shownScore + Math.max(1, step);
      }
      setSlot("hero", formatNumber(Math.round(shownScore)));
    }

    function syncDanger() {
      let danger = false;
      if (game.status === "playing" || game.status === "gameover") {
        for (let r = CONFIG.HIDDEN_ROWS; r < CONFIG.HIDDEN_ROWS + 7 && !danger; r++) {
          if (game.board[r].some((cell) => cell !== null)) danger = true;
        }
      }
      if (danger !== dangerOn) {
        dangerOn = danger;
        dom.boardWrap.classList.toggle("danger", danger);
        syncMusic();
      }
    }

    game = new KuaifallGame(sound, {
      ui: syncUI,
      feedback: onFeedback,
      hardDrop: (info) => {
        justHardDropped = true;
        renderer.fx.impact(info.cells, info.type, true);
        if (!dom.boardWrap.classList.contains("shake")) restartAnimation(dom.boardWrap, "drop-bump");
      },
      lock: (info) => {
        if (justHardDropped) {
          justHardDropped = false;
          return;
        }
        renderer.fx.impact(info.cells, info.type, false);
      },
      gameOver: () => {
        const record = game.isScoreMode() && game.isNewRecord;
        holdOverlay(record ? 1100 : 750);
        focusRestartLater(record ? 1100 : 750);
        if (record) renderer.fx.celebrate();
      },
      clearStart: (info) => {
        renderer.fx.burstRows(info.rows, info.cells, info.count >= 4 || info.isTSpin ? 1.6 : 1);
      },
      levelUp: (level) => {
        renderer.fx.flash("#e55b3c", 0.12);
        showBanner({ title: `等級 ${level}`, sub: "速度提升", tier: "level", tone: "neutral" }, true);
        dom.slotValues.level.forEach((el) => restartAnimation(el, "tick"));
        restartAnimation(dom.levelPanel, "flash");
      },
      finish: () => {
        holdOverlay(1100);
        focusRestartLater(1100);
        renderer.fx.celebrate();
        dom.boardWrap.style.setProperty("--pulse-color", TONE_COLORS.perfect);
        restartAnimation(dom.boardWrap, "pulse-major");
      },
      runeBlast: (info) => {
        renderer.fx.burstCells(info.cells);
        renderer.fx.flash(TONE_COLORS[RUNES[info.fired[0].kind].tone], 0.24);
        restartAnimation(dom.boardWrap, "shake");
      },
      feverReady: () => {
        syncFever();
      },
      feverStart: (info) => {
        if (info.hadBlocks) renderer.fx.burstRows([info.row], [info.cells], 1.4);
        renderer.fx.flash(TONE_COLORS.perfect, 0.26);
        dom.boardWrap.style.setProperty("--pulse-color", TONE_COLORS.perfect);
        restartAnimation(dom.boardWrap, "pulse-major");
        restartAnimation(dom.boardWrap, "shake");
        showBanner({ title: "FEVER", sub: "8 秒內得分 2 倍", tier: "major", tone: "perfect" }, false);
      },
      feverEnd: () => {
        syncFever();
      },
      challengeExit: () => {
        if (location.search && window.history && history.replaceState) {
          history.replaceState(null, "", location.pathname);
        }
      },
      start: () => {
        renderer.fx.reset();
        music.reset();
        shownScore = 0;
        setSlot("hero", game.isScoreMode() ? "0" : formatTime(0, 2));
        justHardDropped = false;
        hideBanner();
        dom.shareStatus.hidden = true;
        dom.boardWrap.classList.remove("pulse-major", "shake", "drop-bump");
      }
    });

    dom.boardWrap.addEventListener("animationend", (e) => {
      if (e.animationName === "board-shake") dom.boardWrap.classList.remove("shake");
      if (e.animationName === "board-drop-bump") dom.boardWrap.classList.remove("drop-bump");
    });

    function focusModeSwitch() {
      const active = modeButtons.find((btn) => btn.dataset.mode === game.mode);
      if (active && !compactQuery.matches) active.focus();
    }

    const uiActions = {
      toggleSound: () => {
        sound.toggleMute();
        syncSoundButton();
        syncMusic();
      },
      toggleMusic: () => {
        music.toggle();
        syncMusicButton();
        syncMusic();
      },
      setMode: (mode) => {
        if (mode === game.mode) return;
        const wasPaused = game.status === "paused";
        game.setMode(mode, wasPaused);
        renderer.fx.reset();
        hideBanner();
        if (wasPaused) focusModeSwitch();
      },
      openModes: () => {
        if (game.status === "countdown") return;
        if (game.status === "playing") game.togglePause();
        focusModeSwitch();
      }
    };

    const input = new InputController(game, uiActions);

    dom.btnStart.addEventListener("click", (e) => {
      e.currentTarget.blur();
      if (game.status === "paused") {
        game.togglePause();
      } else if (game.status === "idle" || game.readyToStart()) {
        game.start();
      }
    });

    dom.btnPause.addEventListener("click", (e) => {
      e.currentTarget.blur();
      game.togglePause();
    });

    dom.btnRestart.addEventListener("click", (e) => {
      e.currentTarget.blur();
      game.start();
    });

    dom.btnMusic.addEventListener("click", (e) => {
      e.currentTarget.blur();
      uiActions.toggleMusic();
    });

    dom.btnSound.addEventListener("click", (e) => {
      e.currentTarget.blur();
      uiActions.toggleSound();
    });

    dom.btnTheme.addEventListener("click", (e) => {
      e.currentTarget.blur();
      applyTheme(currentTheme === "dark" ? "light" : "dark", true);
    });

    dom.btnMode.addEventListener("click", (e) => {
      e.currentTarget.blur();
      uiActions.openModes();
    });

    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => uiActions.setMode(btn.dataset.mode));
      btn.addEventListener("keydown", (e) => {
        const step = { ArrowLeft: -1, ArrowUp: -2, ArrowRight: 1, ArrowDown: 2 }[e.key];
        if (!step) return;
        e.preventDefault();
        e.stopPropagation();
        const idx = modeButtons.indexOf(btn);
        const next = modeButtons[(idx + step + modeButtons.length) % modeButtons.length];
        uiActions.setMode(next.dataset.mode);
        next.focus();
      });
    });

    dom.btnCopy.addEventListener("click", (e) => {
      e.currentTarget.blur();
      copyResult();
    });

    dom.btnShare.addEventListener("click", (e) => {
      e.currentTarget.blur();
      shareChallenge();
    });

    const link = readLinkParams();
    if (link) {
      game.setMode(link.mode);
      if (link.challenge) game.challenge = link.challenge;
    }

    function shellContentHeight() {
      const shellStyle = getComputedStyle(dom.shell);
      const gap = parseFloat(shellStyle.rowGap) || 0;
      let total = parseFloat(shellStyle.paddingTop) + parseFloat(shellStyle.paddingBottom);
      let visible = 0;
      Array.from(dom.shell.children).forEach((el) => {
        if (getComputedStyle(el).display === "none") return;
        visible += 1;
        total += el.offsetHeight;
      });
      return total + gap * Math.max(0, visible - 1);
    }

    function fitMobileBoard() {
      dom.root.style.setProperty("--board-w", "300px");
      const boardH = dom.boardCanvas.offsetHeight;
      const rest = shellContentHeight() - boardH;
      const byHeight = (window.innerHeight - rest - 2) / 2;
      const boardRow = dom.boardCanvas.closest(".board-row");
      const feverW = dom.fever.offsetWidth + (parseFloat(getComputedStyle(boardRow).columnGap) || 0);
      const frameW = dom.boardWrap.offsetWidth - dom.boardCanvas.offsetWidth;
      const cabinetPad = dom.cabinet.offsetWidth - dom.layout.offsetWidth;
      const shellPad = parseFloat(getComputedStyle(dom.shell).paddingLeft) * 2;
      const layoutStyle = getComputedStyle(dom.layout);
      let sideW = 0;
      const areas = layoutStyle.gridTemplateAreas;
      const colGap = parseFloat(layoutStyle.columnGap) || 0;
      if (areas.includes("hold board next")) {
        sideW = document.querySelector(".hold-card").offsetWidth + document.querySelector(".next-card").offsetWidth + colGap * 2;
      } else if (areas.includes("board hold")) {
        sideW = Math.max(document.querySelector(".hold-card").offsetWidth, document.querySelector(".next-card").offsetWidth) + colGap;
      }
      const byWidth = window.innerWidth - shellPad - cabinetPad - sideW - feverW - frameW - 2;
      const width = Math.max(120, Math.floor(Math.min(300, byHeight, byWidth)));
      dom.root.style.setProperty("--board-w", `${width}px`);
    }

    function fitLayout() {
      let zoom = 1;
      if (compactQuery.matches) {
        dom.root.style.setProperty("--layout-zoom", "1");
        fitMobileBoard();
      } else {
        dom.root.style.removeProperty("--board-w");
        dom.root.style.setProperty("--layout-zoom", "1");
        const layout = dom.layout.getBoundingClientRect();
        const shellStyle = getComputedStyle(dom.shell);
        const gap = parseFloat(shellStyle.rowGap) || 0;
        let other = parseFloat(shellStyle.paddingTop) + parseFloat(shellStyle.paddingBottom);
        let visible = 0;
        Array.from(dom.shell.children).forEach((el) => {
          if (getComputedStyle(el).display === "none") return;
          visible += 1;
          if (el !== dom.cabinet) other += el.offsetHeight;
        });
        other += gap * Math.max(0, visible - 1);
        const cabinetExtraH = dom.cabinet.offsetHeight - layout.height;
        const cabinetExtraW = dom.cabinet.offsetWidth - layout.width;
        const byHeight = (window.innerHeight - other - cabinetExtraH - 2) / layout.height;
        const byWidth = (window.innerWidth - 40 - cabinetExtraW - 2) / layout.width;
        zoom = Math.max(0.6, Math.min(1.8, byHeight, byWidth));
      }
      dom.root.style.setProperty("--layout-zoom", zoom.toFixed(3));
      renderer.resize();
    }

    let fitQueued = false;
    function queueFit() {
      if (fitQueued) return;
      fitQueued = true;
      requestAnimationFrame(() => {
        fitQueued = false;
        fitLayout();
      });
    }
    window.addEventListener("resize", queueFit);
    const landscapeQuery = window.matchMedia("(orientation: landscape) and (max-height: 500px) and (pointer: coarse)");
    const pauseForRotation = () => {
      if (landscapeQuery.matches && game.status === "playing") game.togglePause();
    };
    if (landscapeQuery.addEventListener) landscapeQuery.addEventListener("change", pauseForRotation);
    const styleBtn = document.getElementById("touch-style");
    if (styleBtn) {
      styleBtn.addEventListener("click", (e) => {
        applyControls(!gestureControls, true);
        e.currentTarget.blur();
        queueFit();
      });
    }
    if (compactQuery.addEventListener) compactQuery.addEventListener("change", queueFit);

    applyTheme(currentTheme, false);
    if (systemLight) {
      const followSystem = () => {
        if (!themeChosen) applyTheme(systemTheme(), false);
      };
      if (systemLight.addEventListener) systemLight.addEventListener("change", followSystem);
      else if (systemLight.addListener) systemLight.addListener(followSystem);
    }
    syncSoundButton();
    syncMusicButton();
    syncUI();
    fitLayout();
    renderer.render(game, 0);

    let lastTime = performance.now();
    function loop(now) {
      const raw = Math.max(0, now - lastTime);
      const dt = Math.min(raw, 100);
      lastTime = now;

      input.update(dt);
      game.tickClock(raw);
      game.update(dt);
      syncClock();
      syncScoreTween(raw);
      syncDanger();
      syncStatus();
      syncFever();
      renderer.render(game, dt);

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.Kuaifall = { game, renderer, sound, music, input, CONFIG };
  });
})();
