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
    COUNTDOWN_STEP_MS: 520,
    GAMEOVER_FADE_MS: 650
  };

  const STORAGE = {
    best: "blockfall_best_score_v1",
    sprintBest: "blockfall_sprint_best_ms_v1",
    mode: "blockfall_mode_v1",
    muted: "blockfall_muted_v1",
    music: "blockfall_music_v1",
    theme: "blockfall_theme_v1"
  };

  const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];

  const COLORS = {
    I: { fill: "#38b6d4", light: "#7ad8ee", dark: "#22859d" },
    O: { fill: "#e6b83a", light: "#f5d778", dark: "#b58b1f" },
    T: { fill: "#9b5de5", light: "#c194f2", dark: "#6f37b3" },
    S: { fill: "#43aa6f", light: "#77cf9b", dark: "#2c7c4e" },
    Z: { fill: "#d94e34", light: "#ed836f", dark: "#a3331e" },
    J: { fill: "#3d6fd6", light: "#739be8", dark: "#284da1" },
    L: { fill: "#e5822b", light: "#f2ab69", dark: "#b35e15" },
    X: { fill: "#3b424d", light: "#4d5561", dark: "#2b3139" }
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
      const scale = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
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
          this.tone(170, 0.09, "square", 0.06, 75);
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

    setTempo(level, mode) {
      this.bpm = mode === "sprint" ? 136 : Math.min(160, 108 + (level - 1) * 5);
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

  class BlockfallGame {
    constructor(sound, hooks) {
      this.sound = sound;
      this.hooks = hooks;
      this.totalRows = CONFIG.ROWS + CONFIG.HIDDEN_ROWS;
      this.bestScore = parseInt(safeStorageGet(STORAGE.best, "0"), 10) || 0;
      const storedSprint = parseInt(safeStorageGet(STORAGE.sprintBest, ""), 10);
      this.bestSprintMs = storedSprint > 0 ? storedSprint : null;
      this.mode = safeStorageGet(STORAGE.mode, "endless") === "sprint" ? "sprint" : "endless";
      this.bag = new BagRandomizer();
      this.seed = 0;
      this.challenge = null;
      this.resetState("idle");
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

    setMode(mode) {
      if (mode !== "endless" && mode !== "sprint") return;
      if (mode === this.mode) return;
      if (this.status === "playing" || this.status === "paused" || this.status === "countdown") {
        return;
      }
      if (this.challenge && this.challenge.mode !== mode) {
        this.challenge = null;
        this.emit("challengeExit");
      }
      this.mode = mode;
      safeStorageSet(STORAGE.mode, mode);
      this.resetState("idle");
      this.emit("ui");
    }

    start() {
      this.seed = this.challenge ? this.challenge.seed : randomSeed();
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

    endGame() {
      this.current = null;
      this.status = "gameover";
      this.gameOverMs = 0;
      this.sound.play("gameOver");
      this.emit("gameOver");
      this.emit("ui");
    }

    finishSprint() {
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

    upcomingRunes(count) {
      const out = [];
      for (let i = 0; i < count; i++) out.push(runeFor(this.seed, this.drawIndex + i));
      return out;
    }

    spawnNext() {
      const rune = runeFor(this.seed, this.drawIndex);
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
        this.addScore(1);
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
        this.addScore(dropped * 2);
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
          const points = 400 * this.level;
          this.addScore(points);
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

      this.backToBack = isDifficult;
      this.addScore(gained);

      const prevLevel = this.level;
      this.lines += removedRows.length;
      if (this.mode === "endless") {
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
      if (this.mode !== "endless") return;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        safeStorageSet(STORAGE.best, this.bestScore);
      }
      if (this.score > this.initialBestScore && this.score > 0) {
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

  const BOARD_BG = "#181d24";

  const TONE_COLORS = {
    neutral: "#f8f5ef",
    quad: "#7ad8ee",
    tspin: "#c194f2",
    perfect: "#f5d778",
    combo: "#f2ab69"
  };

  class Renderer {
    constructor(boardCanvas, holdCanvas, nextCanvas) {
      this.boardCanvas = boardCanvas;
      this.holdCanvas = holdCanvas;
      this.nextCanvas = nextCanvas;
      this.boardCtx = this.setupHiDPI(boardCanvas, 300, 600);
      this.holdCtx = this.setupHiDPI(holdCanvas, 120, 96);
      this.compactQuery = window.matchMedia
        ? window.matchMedia("(max-width: 767px)")
        : { matches: false };
      this.setupNext();
      if (this.compactQuery.addEventListener) {
        this.compactQuery.addEventListener("change", () => this.setupNext());
      }
      this.fx = new Effects();
    }

    setupNext() {
      this.nextHorizontal = this.compactQuery.matches;
      this.nextW = this.nextHorizontal ? 288 : 120;
      this.nextH = this.nextHorizontal ? 96 : 288;
      this.nextCtx = this.setupHiDPI(this.nextCanvas, this.nextW, this.nextH);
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
      this.holdCtx = this.setupHiDPI(this.holdCanvas, 120, 96);
      this.setupNext();
    }

    drawCell(ctx, px, py, size, type, alpha) {
      const palette = COLORS[type];
      if (alpha !== undefined) {
        ctx.globalAlpha = alpha;
      }
      ctx.fillStyle = palette.fill;
      ctx.fillRect(px + 1, py + 1, size - 2, size - 2);

      ctx.fillStyle = palette.light;
      ctx.fillRect(px + 1, py + 1, size - 2, 3);
      ctx.fillRect(px + 1, py + 1, 3, size - 2);

      ctx.fillStyle = palette.dark;
      ctx.fillRect(px + 1, py + size - 4, size - 2, 3);
      ctx.fillRect(px + size - 4, py + 1, 3, size - 2);
      ctx.globalAlpha = 1;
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
      const palette = COLORS[type];
      ctx.save();
      ctx.fillStyle = palette.fill;
      ctx.globalAlpha = 0.1;
      ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
      ctx.strokeStyle = palette.light;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, size - 5, size - 5);
      ctx.restore();
    }

    drawPreviewPiece(ctx, type, centerX, centerY, cellSize, dimmed, align, edge, rune) {
      if (!type) return;
      const matrix = rune ? BlockfallGame.prototype.createPiece.call(null, type, rune).matrix : SHAPES[type];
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
        ctx.fillStyle = "#faf8f3";
        ctx.fillRect(1, py + 1, width - 2, size - 2);
        return;
      }

      for (let c = 0; c < CONFIG.COLS; c++) {
        const cell = game.board[row][c];
        if (cell) this.drawCell(ctx, c * size, py, size, cell);
        if (game.runes[row][c]) this.drawRune(ctx, c * size, py, size, game.runes[row][c]);
      }

      ctx.fillStyle = `rgba(250, 248, 243, ${0.15 + progress * 0.8})`;
      ctx.fillRect(0, py + 1, width, size - 2);

      const bandX = -60 + progress * (width + 120);
      const grad = ctx.createLinearGradient(bandX - 60, 0, bandX + 60, 0);
      grad.addColorStop(0, "rgba(255, 255, 255, 0)");
      grad.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, py, width, size);

      const squash = progress * progress * (size / 2 - 1);
      if (squash > 0.5) {
        ctx.fillStyle = BOARD_BG;
        ctx.fillRect(0, py, width, squash);
        ctx.fillRect(0, py + size - squash, width, squash);
      }
    }

    renderBoard(game) {
      const ctx = this.boardCtx;
      const cellSize = CONFIG.CELL;
      const width = CONFIG.COLS * cellSize;
      const height = CONFIG.ROWS * cellSize;

      ctx.fillStyle = BOARD_BG;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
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
      ctx.clearRect(0, 0, 120, 96);
      if (game.holdType !== this.lastHold) {
        this.holdPopAt = this.lastHold === undefined || reducedMotion() ? 0 : performance.now();
        this.lastHold = game.holdType;
      }
      if (game.holdType) {
        const age = this.holdPopAt ? performance.now() - this.holdPopAt : 999;
        const pop = age < 220 ? 0.82 + 0.18 * easeOutBack(age / 220) : 1;
        ctx.save();
        ctx.translate(60, 48);
        ctx.scale(pop, pop);
        ctx.translate(-60, -48);
        const wide = !this.compactQuery.matches;
        this.drawPreviewPiece(ctx, game.holdType, 60, 48, 22, !game.canHold, wide ? "right" : null, 118, game.holdRune);
        ctx.restore();
      }
    }

    renderNext(game) {
      const ctx = this.nextCtx;
      ctx.clearRect(0, 0, this.nextW, this.nextH);
      const nextPieces = game.bag.peek(3);
      const runes = game.status === "idle" ? [null, null, null] : game.upcomingRunes(3);
      nextPieces.forEach((type, idx) => {
        const size = idx === 0 ? 24 : 20;
        const x = this.nextHorizontal ? 48 + idx * 96 : 60;
        const y = this.nextHorizontal ? 48 : 48 + idx * 96;
        this.drawPreviewPiece(ctx, type, x, y, size, false, this.nextHorizontal ? null : "left", 2, runes[idx]);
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

      this.bindKeyboard();
      this.bindTouch();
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
        "ShiftLeft",
        "ShiftRight"
      ]);

      window.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const onButton = e.target && e.target.closest && e.target.closest("button");
        if (onButton && this.game.status !== "playing" && (e.code === "Space" || e.code === "Enter")) return;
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

        if (status === "idle" || status === "gameover" || status === "finished") {
          if (e.code === "Space" || e.code === "Enter") {
            this.game.start();
          } else if (e.code === "Digit1") {
            this.uiActions.setMode("endless");
          } else if (e.code === "Digit2") {
            this.uiActions.setMode("sprint");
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
      if (status === "idle" || status === "gameover" || status === "finished") {
        this.game.start();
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
      const buttons = document.querySelectorAll(".touch-btn[data-action]");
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

  const MODE_COPY = {
    endless: {
      name: "經典無盡",
      intro: "疊到頂端才結束，每消 10 行升一級，速度越來越快。",
      slots: { hero: "分數", a: "等級", b: "消行", c: "最高分" },
      progress: "升級進度"
    },
    sprint: {
      name: "40 行競速",
      intro: "用最短時間消掉 40 行，計時精確到毫秒。",
      slots: { hero: "時間", a: "剩餘", b: "每秒方塊", c: "最佳" },
      progress: "完成進度"
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const dom = {
      root: document.documentElement,
      boardCanvas: $("board-canvas"),
      boardWrap: document.querySelector(".board-wrap"),
      holdCanvas: $("hold-canvas"),
      nextCanvas: $("next-canvas"),
      levelProgress: document.querySelector(".level-progress"),
      levelProgressLabel: $("level-progress-label"),
      levelProgressFill: $("level-progress-fill"),
      levelProgressText: $("level-progress-text"),
      overlay: $("board-overlay"),
      overlayBadge: $("overlay-badge"),
      overlayTitle: $("overlay-title"),
      overlaySubtitle: $("overlay-subtitle"),
      overlayScore: $("overlay-score"),
      overlayMeta: $("overlay-meta"),
      modeSwitch: $("mode-switch"),
      recEndless: $("rec-endless"),
      recSprint: $("rec-sprint"),
      btnStart: $("btn-start"),
      btnPause: $("btn-pause"),
      btnRestart: $("btn-restart"),
      btnSound: $("btn-sound"),
      btnMusic: $("btn-music"),
      btnTheme: $("btn-theme"),
      banner: $("action-banner"),
      challengeNote: $("challenge-note"),
      btnShare: $("btn-share"),
      shareStatus: $("share-status"),
      bannerTitle: $("banner-title"),
      bannerSub: $("banner-sub"),
      slotLabels: {},
      slotValues: {}
    };

    ["hero", "a", "b", "c"].forEach((slot) => {
      dom.slotLabels[slot] = document.querySelectorAll(`[data-slot="${slot}-label"]`);
      dom.slotValues[slot] = document.querySelectorAll(`[data-slot="${slot}"]`);
    });

    const modeButtons = dom.modeSwitch
      ? Array.from(dom.modeSwitch.querySelectorAll("[data-mode]"))
      : [];

    const sound = new SoundEngine();
    const music = new MusicEngine(sound);
    const renderer = new Renderer(dom.boardCanvas, dom.holdCanvas, dom.nextCanvas);
    let game;

    const storedTheme = safeStorageGet(STORAGE.theme, "");
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    let currentTheme = storedTheme === "dark" || storedTheme === "light"
      ? storedTheme
      : prefersDark ? "dark" : "light";

    function applyTheme(theme, persist) {
      currentTheme = theme;
      dom.root.dataset.theme = theme;
      if (persist) safeStorageSet(STORAGE.theme, theme);
      dom.btnTheme.textContent = theme === "dark" ? "淺色" : "深色";
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", theme === "dark" ? "#11151b" : "#f4f1ea");
    }

    function restartAnimation(el, className) {
      if (!el) return;
      el.classList.remove(className);
      void el.offsetWidth;
      el.classList.add(className);
    }

    let bannerTimer = null;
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
          setTimeout(() => showBanner(next, false), 140);
        }
      }, data.tier === "major" ? 1300 : 1000);
    }

    function hideBanner() {
      queuedBanner = null;
      if (bannerTimer) clearTimeout(bannerTimer);
      bannerTimer = null;
      dom.banner.classList.remove("visible");
    }

    function syncMusic() {
      const live = game.status === "playing" || game.status === "countdown";
      if (live && music.enabled && !sound.muted) {
        music.setTempo(game.level, game.mode);
        music.start();
      } else {
        music.stop();
      }
    }

    function syncMusicButton() {
      dom.btnMusic.innerHTML = `音樂<span class="btn-state">：${music.enabled ? "開" : "關"}</span>`;
      dom.btnMusic.classList.toggle("is-off", !music.enabled);
    }

    function syncSoundButton() {
      dom.btnSound.innerHTML = `音效<span class="btn-state">：${sound.muted ? "關" : "開"}</span>`;
      dom.btnSound.classList.toggle("is-off", sound.muted);
    }

    function setSlot(slot, value) {
      dom.slotValues[slot].forEach((el) => {
        if (el.textContent !== value) el.textContent = value;
      });
    }

    function syncClock() {
      if (game.mode !== "sprint") return;
      setSlot("hero", formatTime(game.elapsedMs, 2));
      const pps = game.piecesPerSecond();
      setSlot("b", pps > 0 ? pps.toFixed(2) : "0.00");
    }

    let recordFlashed = false;

    function syncRecords() {
      const endless = formatNumber(game.bestScore);
      const sprint = formatTime(game.bestSprintMs, 3);
      const live = game.status !== "idle";
      if (dom.recEndless.textContent !== endless) {
        dom.recEndless.textContent = endless;
        if (live && game.isNewRecord && !recordFlashed) {
          recordFlashed = true;
          restartAnimation(dom.recEndless, "tick");
        }
      }
      if (dom.recSprint.textContent !== sprint) {
        dom.recSprint.textContent = sprint;
        if (live) restartAnimation(dom.recSprint, "tick");
      }
    }

    function syncStats() {
      const copy = MODE_COPY[game.mode];
      ["hero", "a", "b", "c"].forEach((slot) => {
        dom.slotLabels[slot].forEach((el) => {
          el.textContent = copy.slots[slot];
        });
      });
      dom.levelProgressLabel.textContent = copy.progress;

      if (game.mode === "endless") {
        if (game.score === 0 || game.status !== "playing" || reducedMotion()) shownScore = game.score;
        setSlot("hero", formatNumber(Math.round(shownScore)));
        setSlot("a", String(game.level));
        setSlot("b", String(game.lines));
        setSlot("c", formatNumber(game.bestScore));
        const linesInLevel = game.lines % 10;
        dom.levelProgressFill.style.width = `${linesInLevel * 10}%`;
        dom.levelProgressText.textContent = `${linesInLevel} / 10 行`;
      } else {
        setSlot("a", `${CONFIG.SPRINT_LINES - game.lines}`);
        setSlot("c", formatTime(game.bestSprintMs, 2));
        dom.levelProgressFill.style.width = `${(game.lines / CONFIG.SPRINT_LINES) * 100}%`;
        dom.levelProgressText.textContent = `${game.lines} / ${CONFIG.SPRINT_LINES} 行`;
        syncClock();
      }
    }

    function syncModeSwitch() {
      modeButtons.forEach((btn) => {
        const active = btn.dataset.mode === game.mode;
        btn.setAttribute("aria-checked", active ? "true" : "false");
        btn.tabIndex = active ? 0 : -1;
      });
      dom.modeSwitch.dataset.active = game.mode;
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

    function syncOverlay() {
      const copy = MODE_COPY[game.mode];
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
      const canSwitch = status === "idle" || status === "gameover" || status === "finished";
      dom.modeSwitch.hidden = !canSwitch;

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
      dom.overlayBadge.hidden = true;
      dom.overlayScore.hidden = true;
      dom.overlayMeta.hidden = true;

      if (status === "idle") {
        dom.overlayTitle.textContent = "準備開局";
        dom.overlaySubtitle.textContent = copy.intro;
        const best = game.mode === "endless"
          ? (game.bestScore > 0 ? `最高分 ${formatNumber(game.bestScore)}` : "")
          : (game.bestSprintMs ? `個人最佳 ${formatTime(game.bestSprintMs, 3)}` : "");
        dom.overlayMeta.textContent = best;
        dom.overlayMeta.hidden = !best;
        dom.btnStart.textContent = "開始遊戲";
      } else if (status === "paused") {
        dom.overlayTitle.textContent = "暫停中";
        dom.overlaySubtitle.textContent = "按 P 或下方按鈕繼續。";
        dom.btnStart.textContent = "繼續遊戲";
      } else if (status === "gameover") {
        dom.overlayBadge.hidden = !(game.mode === "endless" && game.isNewRecord);
        if (game.mode === "endless") {
          dom.overlayTitle.textContent = "遊戲結束";
          dom.overlaySubtitle.textContent = "按 R 可以立刻再來一局。";
          dom.overlayScore.textContent = formatNumber(game.score);
          dom.overlayMeta.textContent = `消行 ${game.lines} · 等級 ${game.level}`;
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

    function challengeResult() {
      if (game.status === "finished") return Math.round(game.elapsedMs);
      if (game.status === "gameover" && game.mode === "endless") return game.score;
      return null;
    }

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
      dom.btnShare.hidden = challengeResult() === null;
      if (status !== lastOverlayStatus) {
        dom.shareStatus.hidden = true;
        lastOverlayStatus = status;
      }
    }

    let lastOverlayStatus = "";

    function buildChallengeUrl() {
      const params = new URLSearchParams();
      params.set("c", (game.seed >>> 0).toString(36));
      params.set("m", game.mode === "sprint" ? "s" : "e");
      params.set("r", String(challengeResult()));
      return `${location.origin}${location.pathname}?${params.toString()}`;
    }

    async function shareChallenge() {
      const result = challengeResult();
      if (result === null) return;
      const url = buildChallengeUrl();
      const text = game.mode === "sprint"
        ? `我在落塊 40 行競速跑了 ${formatTime(result, 3)}，用同一組方塊來挑戰我：`
        : `我在落塊經典無盡拿了 ${formatNumber(result)} 分，用同一組方塊來挑戰我：`;
      const say = (msg) => {
        dom.shareStatus.textContent = msg;
        dom.shareStatus.hidden = false;
      };
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        try {
          await navigator.share({ title: "落塊 Blockfall", text, url });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text}${url}`);
        say("連結已複製，貼給朋友就能挑戰。");
      } catch (_err) {
        say(url);
      }
    }

    function readChallengeFromUrl() {
      const params = new URLSearchParams(location.search);
      const c = params.get("c");
      const m = params.get("m");
      const r = params.get("r");
      if (!c || !/^[0-9a-z]{1,7}$/.test(c) || (m !== "s" && m !== "e")) return null;
      const seed = parseInt(c, 36);
      if (!(seed >= 0 && seed <= 0xffffffff)) return null;
      let target = null;
      if (r && /^\d{1,9}$/.test(r)) {
        target = parseInt(r, 10);
        if (m === "s" && target < 1000) target = null;
      }
      return { seed, mode: m === "s" ? "sprint" : "endless", target };
    }

    function syncUI() {
      syncStats();
      syncRecords();
      syncModeSwitch();
      syncOverlay();
      syncMusic();
    }

    function onFeedback(info) {
      if (game.mode === "endless" && info.points > 0) {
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
      if (game.mode === "endless") {
        dom.slotValues.hero.forEach((el) => restartAnimation(el, "tick"));
      }
    }

    const runesShown = new Set();
    let justHardDropped = false;
    let shownScore = 0;
    let dangerOn = false;

    function syncScoreTween(dt) {
      if (game.mode !== "endless") return;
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
        for (let r = CONFIG.HIDDEN_ROWS; r < CONFIG.HIDDEN_ROWS + 4 && !danger; r++) {
          if (game.board[r].some((cell) => cell !== null)) danger = true;
        }
      }
      if (danger !== dangerOn) {
        dangerOn = danger;
        dom.boardWrap.classList.toggle("danger", danger);
      }
    }

    game = new BlockfallGame(sound, {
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
        holdOverlay(game.mode === "endless" && game.isNewRecord ? 1100 : 750);
        if (game.mode === "endless" && game.isNewRecord) renderer.fx.celebrate();
      },
      clearStart: (info) => {
        renderer.fx.burstRows(info.rows, info.cells, info.count >= 4 || info.isTSpin ? 1.6 : 1);
      },
      levelUp: (level) => {
        renderer.fx.flash("#e55b3c", 0.12);
        showBanner({ title: `等級 ${level}`, sub: "速度提升", tier: "level", tone: "neutral" }, true);
        dom.slotValues.a.forEach((el) => restartAnimation(el, "tick"));
        restartAnimation(dom.levelProgress, "flash");
      },
      finish: () => {
        holdOverlay(1100);
        renderer.fx.celebrate();
        dom.boardWrap.style.setProperty("--pulse-color", TONE_COLORS.perfect);
        restartAnimation(dom.boardWrap, "pulse-major");
      },
      runeSpawn: (kind) => {
        if (runesShown.has(kind)) return;
        runesShown.add(kind);
        showBanner({ title: `特殊方塊：${RUNES[kind].name}`, sub: RUNES[kind].hint, tier: "minor", tone: "neutral" }, true);
      },
      runeBlast: (info) => {
        renderer.fx.burstCells(info.cells);
        renderer.fx.flash(TONE_COLORS[RUNES[info.fired[0].kind].tone], 0.24);
        restartAnimation(dom.boardWrap, "shake");
      },
      challengeExit: () => {
        if (location.search && window.history && history.replaceState) {
          history.replaceState(null, "", location.pathname);
        }
      },
      start: () => {
        renderer.fx.reset();
        music.reset();
        runesShown.clear();
        shownScore = 0;
        recordFlashed = false;
        setSlot("hero", game.mode === "endless" ? "0" : formatTime(0, 2));
        justHardDropped = false;
        hideBanner();
        dom.boardWrap.classList.remove("pulse-major", "shake", "drop-bump");
      }
    });

    dom.boardWrap.addEventListener("animationend", (e) => {
      if (e.animationName === "board-shake") dom.boardWrap.classList.remove("shake");
      if (e.animationName === "board-drop-bump") dom.boardWrap.classList.remove("drop-bump");
    });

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
        game.setMode(mode);
        renderer.fx.reset();
      }
    };

    const input = new InputController(game, uiActions);

    dom.btnStart.addEventListener("click", (e) => {
      e.currentTarget.blur();
      if (game.status === "paused") {
        game.togglePause();
      } else {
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

    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => uiActions.setMode(btn.dataset.mode));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          e.stopPropagation();
          const idx = modeButtons.indexOf(btn);
          const next = modeButtons[(idx + (e.key === "ArrowRight" ? 1 : modeButtons.length - 1)) % modeButtons.length];
          uiActions.setMode(next.dataset.mode);
          next.focus();
        }
      });
    });

    const linkChallenge = readChallengeFromUrl();
    if (linkChallenge) {
      game.setMode(linkChallenge.mode);
      game.challenge = linkChallenge;
    }

    dom.btnShare.addEventListener("click", (e) => {
      e.currentTarget.blur();
      shareChallenge();
    });

    const touchQuery = window.matchMedia("(pointer: coarse)");

    function fitLayout() {
      let zoom = 1;
      if (!renderer.compactQuery.matches) {
        const reserved = touchQuery.matches ? 270 : 196;
        const byHeight = (window.innerHeight - reserved) / 616;
        const byWidth = (window.innerWidth - 48) / 760;
        zoom = Math.max(0.7, Math.min(1.8, byHeight, byWidth));
      }
      dom.root.style.setProperty("--layout-zoom", zoom.toFixed(3));
      renderer.resize();
    }

    let fitQueued = false;
    window.addEventListener("resize", () => {
      if (fitQueued) return;
      fitQueued = true;
      requestAnimationFrame(() => {
        fitQueued = false;
        fitLayout();
      });
    });
    fitLayout();

    applyTheme(currentTheme, false);
    syncSoundButton();
    syncMusicButton();
    syncUI();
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
      renderer.render(game, dt);

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.Blockfall = { game, renderer, sound, input, CONFIG };
  });
})();
