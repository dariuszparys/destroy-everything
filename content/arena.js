(() => {
  if (window.__destroyEverythingReady) return;
  window.__destroyEverythingReady = true;

  const CHUNK = 32;
  const GRAVITY = 2200;
  const AIR_DRAG = 0.995;
  const PUMP_ANIM_MS = 180;
  const HUD_EVERY_MS = 100;
  const MAX_DPR = 1.5;
  const CUT_WIDTH = 4;
  const CUT_EDGE_PAD = 10;
  const GRENADE_FLIGHT_S = 0.68;

  /** @typedef {"pump" | "magnum" | "uzi" | "knife" | "grenade"} WeaponId */

  /**
   * @typedef {{
   *  id: WeaponId,
   *  label: string,
   *  kind: "blast" | "knife" | "grenade",
   *  cooldownMs: number,
   *  pelletCount: number,
   *  spreadRadius: number,
   *  pelletRadius: [number, number],
   *  centerRadius: number,
   *  knockback: [number, number],
   *  lift: [number, number],
   *  shake: number,
   *  scorePerChunk: number,
   * }} Weapon
   */

  /** @type {Record<WeaponId, Weapon>} */
  const WEAPONS = {
    pump: {
      id: "pump",
      label: "Pump",
      kind: "blast",
      cooldownMs: 420,
      pelletCount: 9,
      spreadRadius: 110,
      pelletRadius: [8, 18],
      centerRadius: 0,
      knockback: [420, 680],
      lift: [220, 340],
      shake: 0.55,
      scorePerChunk: 12,
    },
    magnum: {
      id: "magnum",
      label: "Magnum .45",
      kind: "blast",
      cooldownMs: 520,
      pelletCount: 1,
      spreadRadius: 0,
      pelletRadius: [22, 28],
      centerRadius: 0,
      knockback: [780, 1100],
      lift: [380, 520],
      shake: 0.75,
      scorePerChunk: 18,
    },
    uzi: {
      id: "uzi",
      label: "Uzi",
      kind: "blast",
      cooldownMs: 80,
      pelletCount: 1,
      spreadRadius: 10,
      pelletRadius: [12, 18],
      centerRadius: 0,
      knockback: [280, 420],
      lift: [120, 200],
      shake: 0.15,
      scorePerChunk: 6,
    },
    knife: {
      id: "knife",
      label: "Knife",
      kind: "knife",
      cooldownMs: 0,
      pelletCount: 0,
      spreadRadius: 0,
      pelletRadius: [0, 0],
      centerRadius: 0,
      knockback: [360, 520],
      lift: [180, 280],
      shake: 0.08,
      scorePerChunk: 15,
    },
    grenade: {
      id: "grenade",
      label: "Grenade",
      kind: "grenade",
      cooldownMs: 1400,
      pelletCount: 0,
      spreadRadius: 0,
      pelletRadius: [0, 0],
      centerRadius: 95,
      knockback: [520, 900],
      lift: [300, 480],
      shake: 0.95,
      scorePerChunk: 14,
    },
  };

  /**
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @param {number} y
   */
  function lineIntersectY(x1, y1, x2, y2, y) {
    if (Math.abs(y2 - y1) < 1e-9) {
      if (Math.abs(y1 - y) > 1e-9) return null;
      return (x1 + x2) / 2;
    }
    const t = (y - y1) / (y2 - y1);
    if (t < 0 || t > 1) return null;
    return x1 + t * (x2 - x1);
  }

  /**
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @param {number} x
   */
  function lineIntersectX(x1, y1, x2, y2, x) {
    if (Math.abs(x2 - x1) < 1e-9) {
      if (Math.abs(x1 - x) > 1e-9) return null;
      return (y1 + y2) / 2;
    }
    const t = (x - x1) / (x2 - x1);
    if (t < 0 || t > 1) return null;
    return y1 + t * (y2 - y1);
  }

  /**
   * @param {number} min
   * @param {number} max
   */
  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  /**
   * @param {number} px
   * @param {number} py
   * @param {number} pr
   * @param {Chunk} chunk
   */
  function pelletHitsChunk(px, py, pr, chunk) {
    const closestX = Math.max(chunk.ox, Math.min(px, chunk.ox + chunk.w));
    const closestY = Math.max(chunk.oy, Math.min(py, chunk.oy + chunk.h));
    const dx = px - closestX;
    const dy = py - closestY;
    return dx * dx + dy * dy <= pr * pr;
  }

  /**
   * @param {number} r
   * @param {number} g
   * @param {number} b
   */
  function relativeLuminance(r, g, b) {
    const channel = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return (
      0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    );
  }

  /** @type {GameSession | null} */
  let session = null;

  class AudioBus {
    constructor() {
      /** @type {AudioContext | null} */
      this.ctx = null;
    }

    ensure() {
      if (!this.ctx) {
        this.ctx = new AudioContext();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    blast() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.18, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.2);
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1800, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.12);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.2);

      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.2, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    }

    pump() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.08);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }

    magnum() {
      const ctx = this.ensure();
      const t = ctx.currentTime;

      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, t);
      filter.Q.setValueAtTime(0.8, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.14);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(62, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.14);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.35, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    uzi() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.5);
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(900, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.06);
    }

    slice() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.06, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3200, t);
      filter.frequency.exponentialRampToValueAtTime(800, t + 0.05);
      filter.Q.setValueAtTime(2, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.07);
    }

    grenadeThrow() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.14, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.6;
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.12);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.15);
    }

    grenadeExplode() {
      const ctx = this.ensure();
      const t = ctx.currentTime;

      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.35, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.6);
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, t);
      filter.frequency.exponentialRampToValueAtTime(80, t + 0.3);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.7, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.36);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(48, t);
      osc.frequency.exponentialRampToValueAtTime(22, t + 0.25);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.5, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    }

    end() {
      const ctx = this.ensure();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(330, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.35);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    }
  }

  /**
   * @typedef {{
   *  sx: number, sy: number, tx: number, ty: number,
   *  t: number, duration: number, spin: number
   * }} Grenade
   */

  /**
   * @typedef {{
   *  x: number, y: number, r: number, life: number, maxLife: number
   * }} ExplosionRing
   */

  /**
   * @param {Grenade} grenade
   */
  function grenadePose(grenade) {
    const u = Math.min(1, grenade.t / grenade.duration);
    const ease = u * (2 - u);
    const dx = grenade.tx - grenade.sx;
    const dy = grenade.ty - grenade.sy;
    const arc = Math.min(200, Math.hypot(dx, dy) * 0.38);
    return {
      x: grenade.sx + dx * ease,
      y: grenade.sy + dy * ease - Math.sin(u * Math.PI) * arc,
      scale: 1 - u * 0.68,
      u,
    };
  }

  /**
   * @typedef {{
   *  sx: number, sy: number, sw: number, sh: number,
   *  ox: number, oy: number, w: number, h: number,
   *  x: number, y: number,
   *  vx: number, vy: number, rot: number, vr: number,
   *  alive: boolean, flying: boolean,
   *  col: number, row: number
   * }} Chunk
   */

  class GameSession {
    /**
     * @param {string} imageDataUrl
     * @param {number} durationMs
     */
    constructor(imageDataUrl, durationMs) {
      this.durationMs = durationMs;
      this.audio = new AudioBus();
      this.score = 0;
      this.destroyed = 0;
      this.totalChunks = 0;
      this.ended = false;
      /** @type {WeaponId} */
      this.weaponId = "pump";
      this.lastFireAt = 0;
      this.shake = 0;
      this.pointer = { x: 0, y: 0, down: false };
      /** @type {Set<string>} */
      this.cutEdges = new Set();
      /** @type {Array<{x1:number,y1:number,x2:number,y2:number,life:number}>} */
      this.cutTrails = [];
      /** @type {Grenade[]} */
      this.grenades = [];
      /** @type {ExplosionRing[]} */
      this.explosions = [];
      this.povFlash = 0;
      this.povPunch = 0;
      this.lastCutX = 0;
      this.lastCutY = 0;
      this.lastSliceSoundAt = 0;
      /** @type {Uint8ClampedArray | null} */
      this.lumaData = null;
      this.lumaW = 0;
      this.lumaH = 0;
      /** @type {Chunk[]} */
      this.chunks = [];
      /** @type {Chunk[]} */
      this.flying = [];
      /** @type {Array<{x:number,y:number,vx:number,vy:number,life:number}>} */
      this.sparks = [];
      this.raf = 0;
      this.lastTs = 0;
      this.startedAt = 0;
      this.lastHudAt = 0;
      this.cols = 0;
      this.rows = 0;

      this.root = document.createElement("div");
      this.root.id = "destroy-everything-root";
      this.root.setAttribute("data-destroy-everything", "1");
      this.root.dataset.weapon = "pump";

      this.canvas = document.createElement("canvas");
      this.canvas.className = "destroy-everything-canvas";
      this.ctx = this.canvas.getContext("2d", {
        alpha: false,
        desynchronized: true,
      });

      this.sheet = document.createElement("canvas");
      this.sheetCtx = this.sheet.getContext("2d", { alpha: true });

      this.aim = document.createElement("div");
      this.aim.className = "de-aim";
      this.aim.innerHTML = `<div class="de-aim-flash"></div><div class="de-aim-ring"></div>`;
      this.aim.style.transform = "translate3d(-100px,-100px,0)";

      this.hud = document.createElement("div");
      this.hud.className = "de-hud";
      this.hud.innerHTML = `
        <div class="de-brand">Destroy Everything</div>
        <div class="de-stats">
          <div><span class="de-label">Time</span><span data-time>45.0</span></div>
          <div><span class="de-label">Score</span><span data-score>0</span></div>
          <div><span class="de-label">Shred</span><span data-shred>0%</span></div>
        </div>
      `;

      this.hint = document.createElement("div");
      this.hint.className = "de-hint";
      this.hint.textContent =
        "1 Pump · 2 Magnum · 3 Knife · 4 Uzi · 5 Grenade · Esc";

      this.povArm = document.createElement("div");
      this.povArm.className = "de-pov-arm";
      this.povArm.innerHTML = `<div class="de-pov-hand"></div>`;

      this.povFlashEl = document.createElement("div");
      this.povFlashEl.className = "de-pov-flash";

      this.weaponRack = document.createElement("div");
      this.weaponRack.className = "de-weapon-rack";
      this.weaponRack.innerHTML = `
        <div class="de-weapon-slot is-active" data-weapon="pump">
          <div class="de-weapon-label">
            <span class="de-weapon-key">1</span>
            <span class="de-weapon-name">Pump</span>
          </div>
          <div class="de-pump-track"><div class="de-pump-slide"></div></div>
        </div>
        <div class="de-weapon-slot" data-weapon="magnum">
          <div class="de-weapon-label">
            <span class="de-weapon-key">2</span>
            <span class="de-weapon-name">Magnum .45</span>
          </div>
        </div>
        <div class="de-weapon-slot" data-weapon="knife">
          <div class="de-weapon-label">
            <span class="de-weapon-key">3</span>
            <span class="de-weapon-name">Knife</span>
          </div>
        </div>
        <div class="de-weapon-slot" data-weapon="uzi">
          <div class="de-weapon-label">
            <span class="de-weapon-key">4</span>
            <span class="de-weapon-name">Uzi</span>
          </div>
        </div>
        <div class="de-weapon-slot" data-weapon="grenade">
          <div class="de-weapon-label">
            <span class="de-weapon-key">5</span>
            <span class="de-weapon-name">Grenade</span>
          </div>
        </div>
      `;

      this.endScreen = document.createElement("div");
      this.endScreen.className = "de-end";
      this.endScreen.innerHTML = `
        <div class="de-end-card">
          <h1>Round over</h1>
          <div class="de-final-score" data-final>0</div>
          <p data-sub>Page shredded.</p>
          <button type="button" data-close>Close arena</button>
        </div>
      `;

      this.root.append(
        this.canvas,
        this.hud,
        this.hint,
        this.povArm,
        this.povFlashEl,
        this.weaponRack,
        this.aim,
        this.endScreen,
      );
      document.documentElement.appendChild(this.root);

      this.timeEl = this.hud.querySelector("[data-time]");
      this.scoreEl = this.hud.querySelector("[data-score]");
      this.shredEl = this.hud.querySelector("[data-shred]");
      this.finalEl = this.endScreen.querySelector("[data-final]");
      this.subEl = this.endScreen.querySelector("[data-sub]");
      this.closeBtn = this.endScreen.querySelector("[data-close]");
      this.pumpSlot = this.weaponRack.querySelector('[data-weapon="pump"]');
      this.weaponSlots = this.weaponRack.querySelectorAll(".de-weapon-slot");

      this.onKeyDown = this.onKeyDown.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerDown = this.onPointerDown.bind(this);
      this.onPointerUp = this.onPointerUp.bind(this);
      this.tick = this.tick.bind(this);
      this.closeBtn.addEventListener("click", () => this.destroy());

      window.addEventListener("keydown", this.onKeyDown, true);
      this.root.addEventListener("pointermove", this.onPointerMove, {
        passive: true,
      });
      this.root.addEventListener("pointerdown", this.onPointerDown);
      window.addEventListener("pointerup", this.onPointerUp);

      this.image = new Image();
      this.image.decoding = "async";
      this.ready = new Promise((resolve, reject) => {
        this.image.onload = () => resolve();
        this.image.onerror = () =>
          reject(new Error("Failed to load viewport freeze"));
      });
      this.image.src = imageDataUrl;
    }

    async start() {
      await this.ready;
      this.layout();
      this.buildLumaMap();
      this.applyUiTheme();
      this.buildChunks();
      this.startedAt = performance.now();
      this.lastTs = this.startedAt;
      this.lastHudAt = this.startedAt;
      this.raf = requestAnimationFrame(this.tick);
    }

    layout() {
      this.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, MAX_DPR));
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;

      this.canvas.width = Math.floor(this.viewW * this.dpr);
      this.canvas.height = Math.floor(this.viewH * this.dpr);
      this.canvas.style.width = `${this.viewW}px`;
      this.canvas.style.height = `${this.viewH}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.sheet.width = Math.floor(this.viewW * this.dpr);
      this.sheet.height = Math.floor(this.viewH * this.dpr);
      this.sheetCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.sheetCtx.clearRect(0, 0, this.viewW, this.viewH);
      this.sheetCtx.drawImage(this.image, 0, 0, this.viewW, this.viewH);

      this.drawW = this.viewW;
      this.drawH = this.viewH;
      this.imgScaleX = this.image.naturalWidth / this.drawW;
      this.imgScaleY = this.image.naturalHeight / this.drawH;
    }

    buildLumaMap() {
      const scale = 4;
      this.lumaW = Math.max(1, Math.ceil(this.viewW / scale));
      this.lumaH = Math.max(1, Math.ceil(this.viewH / scale));
      const canvas = document.createElement("canvas");
      canvas.width = this.lumaW;
      canvas.height = this.lumaH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(this.image, 0, 0, this.lumaW, this.lumaH);
      this.lumaData = ctx.getImageData(0, 0, this.lumaW, this.lumaH).data;
    }

    /**
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     */
    sampleRegionLuminance(x, y, w, h) {
      if (!this.lumaData) return 0;
      const x0 = Math.max(0, Math.floor((x / this.viewW) * this.lumaW));
      const y0 = Math.max(0, Math.floor((y / this.viewH) * this.lumaH));
      const x1 = Math.max(
        x0,
        Math.min(this.lumaW, Math.ceil(((x + w) / this.viewW) * this.lumaW)),
      );
      const y1 = Math.max(
        y0,
        Math.min(this.lumaH, Math.ceil(((y + h) / this.viewH) * this.lumaH)),
      );
      let sum = 0;
      let count = 0;
      for (let row = y0; row < y1; row += 1) {
        for (let col = x0; col < x1; col += 2) {
          const i = (row * this.lumaW + col) * 4;
          sum += relativeLuminance(
            this.lumaData[i],
            this.lumaData[i + 1],
            this.lumaData[i + 2],
          );
          count += 1;
        }
      }
      return count ? sum / count : 0;
    }

    applyUiTheme() {
      const zones = [
        [22, 18, 220, 70],
        [this.viewW - 240, 18, 220, 90],
        [22, this.viewH - 44, 420, 36],
      ];
      let sum = 0;
      for (const [x, y, w, h] of zones) {
        sum += this.sampleRegionLuminance(x, y, w, h);
      }
      const theme = sum / zones.length > 0.52 ? "light" : "dark";
      this.hud.dataset.uiTheme = theme;
      this.hint.dataset.uiTheme = theme;
    }

    buildChunks() {
      this.chunks = [];
      this.flying = [];
      this.cols = Math.ceil(this.drawW / CHUNK);
      this.rows = Math.ceil(this.drawH / CHUNK);
      for (let row = 0; row < this.rows; row += 1) {
        for (let col = 0; col < this.cols; col += 1) {
          const x = col * CHUNK;
          const y = row * CHUNK;
          const w = Math.min(CHUNK, this.drawW - x);
          const h = Math.min(CHUNK, this.drawH - y);
          if (w <= 0 || h <= 0) continue;
          this.chunks.push({
            sx: x * this.imgScaleX,
            sy: y * this.imgScaleY,
            sw: w * this.imgScaleX,
            sh: h * this.imgScaleY,
            ox: x,
            oy: y,
            x,
            y,
            w,
            h,
            vx: 0,
            vy: 0,
            rot: 0,
            vr: 0,
            alive: true,
            flying: false,
            col,
            row,
          });
        }
      }
      this.totalChunks = this.chunks.length;
    }

    /**
     * @param {number} x
     * @param {number} y
     */
    setPointer(x, y) {
      this.pointer.x = x;
      this.pointer.y = y;
    }

    syncAim() {
      this.aim.style.transform = `translate3d(${this.pointer.x}px,${this.pointer.y}px,0)`;
    }

    onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.destroy();
        return;
      }
      if (this.ended) return;
      if (event.key === "1") {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon("pump");
        return;
      }
      if (event.key === "2") {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon("magnum");
        return;
      }
      if (event.key === "3") {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon("knife");
        return;
      }
      if (event.key === "4") {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon("uzi");
        return;
      }
      if (event.key === "5") {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon("grenade");
      }
    }

    /** @param {WeaponId} id */
    setWeapon(id) {
      if (this.weaponId === id) return;
      this.weaponId = id;
      this.root.dataset.weapon = id;
      this.povArm.classList.toggle("is-visible", id === "grenade");
      for (const slot of this.weaponSlots) {
        slot.classList.toggle(
          "is-active",
          slot.getAttribute("data-weapon") === id,
        );
      }
    }

    /** @returns {Weapon} */
    activeWeapon() {
      return WEAPONS[this.weaponId];
    }

    onPointerMove(event) {
      const x = event.clientX;
      const y = event.clientY;
      if (
        this.weaponId === "knife" &&
        this.pointer.down &&
        !this.ended
      ) {
        this.applyCutStroke(this.pointer.x, this.pointer.y, x, y);
      } else if (this.pointer.down && !this.ended && this.weaponId !== "knife") {
        const kind = this.activeWeapon().kind;
        if (kind === "blast") {
          this.tryFire();
        }
      }
      this.setPointer(x, y);
    }

    onPointerDown(event) {
      if (this.ended) return;
      if (event.button !== 0) return;
      this.pointer.down = true;
      this.root.setPointerCapture(event.pointerId);
      this.setPointer(event.clientX, event.clientY);
      this.syncAim();
      if (this.weaponId === "knife") {
        this.lastCutX = this.pointer.x;
        this.lastCutY = this.pointer.y;
        return;
      }
      if (this.weaponId === "grenade") {
        this.throwGrenade(this.pointer.x, this.pointer.y);
        return;
      }
      this.tryFire();
    }

    onPointerUp(event) {
      if (event?.pointerId !== undefined && this.root.hasPointerCapture(event.pointerId)) {
        this.root.releasePointerCapture(event.pointerId);
      }
      if (this.weaponId === "knife" && this.pointer.down) {
        this.checkDetachedRegions();
      }
      this.pointer.down = false;
    }

    flashAim() {
      const rapid = this.activeWeapon().cooldownMs < 200;
      if (!rapid) {
        this.aim.classList.remove("is-flashing");
        // Force reflow so rapid shots retrigger the flash transition.
        void this.aim.offsetWidth;
      }
      this.aim.classList.add("is-flashing");
      window.setTimeout(
        () => this.aim.classList.remove("is-flashing"),
        rapid ? 40 : 90,
      );
    }

    tryFire() {
      if (this.ended) return;
      const weapon = this.activeWeapon();
      if (weapon.kind !== "blast") return;
      const now = performance.now();
      if (now - this.lastFireAt < weapon.cooldownMs) return;
      this.lastFireAt = now;
      this.shake = Math.min(1, this.shake + weapon.shake);
      this.flashAim();

      if (weapon.id === "pump") {
        this.pumpSlot.classList.add("is-pumping");
        window.setTimeout(
          () => this.pumpSlot.classList.remove("is-pumping"),
          PUMP_ANIM_MS,
        );
        this.audio.blast();
        window.setTimeout(() => this.audio.pump(), 90);
      } else if (weapon.id === "magnum") {
        this.audio.magnum();
      } else if (weapon.id === "uzi") {
        this.audio.uzi();
      }

      this.applyBlast(this.pointer.x, this.pointer.y, weapon);
    }

    /**
     * @param {number} tx
     * @param {number} ty
     */
    throwGrenade(tx, ty) {
      if (this.ended) return;
      const weapon = WEAPONS.grenade;
      const now = performance.now();
      if (now - this.lastFireAt < weapon.cooldownMs) return;
      this.lastFireAt = now;

      this.grenades.push({
        sx: this.viewW - 72,
        sy: this.viewH - 52,
        tx,
        ty,
        t: 0,
        duration: GRENADE_FLIGHT_S,
        spin: Math.random() * Math.PI * 2,
      });

      this.audio.grenadeThrow();
      this.povArm.classList.remove("is-throwing");
      void this.povArm.offsetWidth;
      this.povArm.classList.add("is-throwing");
      window.setTimeout(() => this.povArm.classList.remove("is-throwing"), 320);
    }

    /**
     * @param {number} x
     * @param {number} y
     */
    detonateGrenade(x, y) {
      const weapon = WEAPONS.grenade;
      this.audio.grenadeExplode();
      this.povFlash = 1;
      this.povPunch = 1;
      this.povFlashEl.classList.remove("is-active");
      void this.povFlashEl.offsetWidth;
      this.povFlashEl.classList.add("is-active");
      window.setTimeout(() => this.povFlashEl.classList.remove("is-active"), 280);
      this.shake = Math.min(1, this.shake + weapon.shake);
      this.explosions.push({
        x,
        y,
        r: weapon.centerRadius * 1.35,
        life: 0.45,
        maxLife: 0.45,
      });
      this.applyBlast(x, y, weapon);
    }

    /**
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     */
    applyCutStroke(x1, y1, x2, y2) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      if (dist < 2) return;

      this.cutTrails.push({ x1, y1, x2, y2, life: 0.35 });
      this.carveCutLine(x1, y1, x2, y2);
      this.severEdgesAlongLine(x1, y1, x2, y2);

      const now = performance.now();
      if (now - this.lastSliceSoundAt > 70) {
        this.lastSliceSoundAt = now;
        this.audio.slice();
      }

      this.checkDetachedRegions();
    }

    /**
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     */
    carveCutLine(x1, y1, x2, y2) {
      this.sheetCtx.save();
      this.sheetCtx.globalCompositeOperation = "destination-out";
      this.sheetCtx.lineWidth = CUT_WIDTH;
      this.sheetCtx.lineCap = "round";
      this.sheetCtx.lineJoin = "round";
      this.sheetCtx.beginPath();
      this.sheetCtx.moveTo(x1, y1);
      this.sheetCtx.lineTo(x2, y2);
      this.sheetCtx.stroke();
      this.sheetCtx.restore();
    }

    /**
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     */
    severEdgesAlongLine(x1, y1, x2, y2) {
      const minX = Math.min(x1, x2) - CUT_EDGE_PAD;
      const maxX = Math.max(x1, x2) + CUT_EDGE_PAD;
      const minY = Math.min(y1, y2) - CUT_EDGE_PAD;
      const maxY = Math.max(y1, y2) + CUT_EDGE_PAD;

      for (let row = 1; row < this.rows; row += 1) {
        const y = row * CHUNK;
        if (y < minY || y > maxY) continue;
        const ix = lineIntersectY(x1, y1, x2, y2, y);
        if (ix === null || ix < minX - CUT_EDGE_PAD || ix > maxX + CUT_EDGE_PAD) {
          continue;
        }
        const colStart = Math.max(
          0,
          Math.floor((ix - CUT_EDGE_PAD) / CHUNK),
        );
        const colEnd = Math.min(
          this.cols - 1,
          Math.floor((ix + CUT_EDGE_PAD) / CHUNK),
        );
        for (let col = colStart; col <= colEnd; col += 1) {
          this.cutEdges.add(`h:${col}:${row}`);
        }
      }

      for (let col = 1; col < this.cols; col += 1) {
        const x = col * CHUNK;
        if (x < minX || x > maxX) continue;
        const iy = lineIntersectX(x1, y1, x2, y2, x);
        if (iy === null || iy < minY - CUT_EDGE_PAD || iy > maxY + CUT_EDGE_PAD) {
          continue;
        }
        const rowStart = Math.max(
          0,
          Math.floor((iy - CUT_EDGE_PAD) / CHUNK),
        );
        const rowEnd = Math.min(
          this.rows - 1,
          Math.floor((iy + CUT_EDGE_PAD) / CHUNK),
        );
        for (let row = rowStart; row <= rowEnd; row += 1) {
          this.cutEdges.add(`v:${col}:${row}`);
        }
      }
    }

    /** @param {number} col @param {number} row @param {number} dcol @param {number} drow */
    isEdgeCut(col, row, dcol, drow) {
      if (dcol === 1) return this.cutEdges.has(`v:${col + 1}:${row}`);
      if (dcol === -1) return this.cutEdges.has(`v:${col}:${row}`);
      if (drow === 1) return this.cutEdges.has(`h:${col}:${row + 1}`);
      if (drow === -1) return this.cutEdges.has(`h:${col}:${row}`);
      return false;
    }

    checkDetachedRegions() {
      const weapon = WEAPONS.knife;
      const visited = new Uint8Array(this.chunks.length);
      /** @type {number[]} */
      const queue = [];

      for (let i = 0; i < this.chunks.length; i += 1) {
        const chunk = this.chunks[i];
        if (!chunk.alive || chunk.flying) continue;
        const onBorder =
          chunk.col === 0 ||
          chunk.row === 0 ||
          chunk.col === this.cols - 1 ||
          chunk.row === this.rows - 1;
        if (!onBorder) continue;
        visited[i] = 1;
        queue.push(i);
      }

      while (queue.length) {
        const idx = queue.pop();
        const chunk = this.chunks[idx];
        const neighbors = [
          [chunk.col + 1, chunk.row, 1, 0],
          [chunk.col - 1, chunk.row, -1, 0],
          [chunk.col, chunk.row + 1, 0, 1],
          [chunk.col, chunk.row - 1, 0, -1],
        ];
        for (const [ncol, nrow, dcol, drow] of neighbors) {
          if (ncol < 0 || nrow < 0 || ncol >= this.cols || nrow >= this.rows) {
            continue;
          }
          if (this.isEdgeCut(chunk.col, chunk.row, dcol, drow)) continue;
          const nIdx = nrow * this.cols + ncol;
          const neighbor = this.chunks[nIdx];
          if (!neighbor || !neighbor.alive || neighbor.flying || visited[nIdx]) {
            continue;
          }
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      }

      /** @type {Map<number, Chunk[]>} */
      const components = new Map();
      for (let i = 0; i < this.chunks.length; i += 1) {
        const chunk = this.chunks[i];
        if (!chunk.alive || chunk.flying || visited[i]) continue;

        /** @type {Chunk[]} */
        const group = [];
        /** @type {number[]} */
        const compQueue = [i];
        visited[i] = 1;

        while (compQueue.length) {
          const cIdx = compQueue.pop();
          const c = this.chunks[cIdx];
          group.push(c);

          const nbrs = [
            [c.col + 1, c.row, 1, 0],
            [c.col - 1, c.row, -1, 0],
            [c.col, c.row + 1, 0, 1],
            [c.col, c.row - 1, 0, -1],
          ];
          for (const [ncol, nrow, dcol, drow] of nbrs) {
            if (
              ncol < 0 ||
              nrow < 0 ||
              ncol >= this.cols ||
              nrow >= this.rows
            ) {
              continue;
            }
            if (this.isEdgeCut(c.col, c.row, dcol, drow)) continue;
            const nIdx = nrow * this.cols + ncol;
            const neighbor = this.chunks[nIdx];
            if (
              !neighbor ||
              !neighbor.alive ||
              neighbor.flying ||
              visited[nIdx]
            ) {
              continue;
            }
            visited[nIdx] = 1;
            compQueue.push(nIdx);
          }
        }

        if (group.length > 0) {
          components.set(i, group);
        }
      }

      for (const group of components.values()) {
        let cx = 0;
        let cy = 0;
        for (const chunk of group) {
          cx += chunk.ox + chunk.w / 2;
          cy += chunk.oy + chunk.h / 2;
        }
        cx /= group.length;
        cy /= group.length;

        for (const chunk of group) {
          const mx = chunk.ox + chunk.w / 2;
          const my = chunk.oy + chunk.h / 2;
          this.launchChunk(chunk, cx, cy, weapon);
          this.sparks.push({
            x: mx,
            y: my,
            vx: (Math.random() - 0.5) * 320,
            vy: -Math.random() * 260,
            life: 0.2 + Math.random() * 0.2,
          });
        }
        this.shake = Math.min(1, this.shake + Math.min(0.4, group.length * 0.015));
      }
    }

    /**
     * @param {Chunk} chunk
     * @param {number} cx
     * @param {number} cy
     * @param {Weapon} weapon
     */
    launchChunk(chunk, cx, cy, weapon) {
      const mx = chunk.ox + chunk.w / 2;
      const my = chunk.oy + chunk.h / 2;
      chunk.flying = true;
      chunk.x = chunk.ox;
      chunk.y = chunk.oy;
      const angle =
        Math.atan2(my - cy, mx - cx) + (Math.random() - 0.5) * 0.8;
      const [kbMin, kbMax] = weapon.knockback;
      const [liftMin, liftMax] = weapon.lift;
      const speed = randRange(kbMin, kbMax);
      chunk.vx = Math.cos(angle) * speed;
      chunk.vy = Math.sin(angle) * speed - randRange(liftMin, liftMax);
      chunk.vr = (Math.random() - 0.5) * 14;
      this.flying.push(chunk);
      this.sheetCtx.clearRect(chunk.ox, chunk.oy, chunk.w, chunk.h);
      this.destroyed += 1;
      this.score += weapon.scorePerChunk;
    }

    /**
     * @param {number} cx
     * @param {number} cy
     * @param {Weapon} weapon
     */
    applyBlast(cx, cy, weapon) {
      const pellets = [];
      const [prMin, prMax] = weapon.pelletRadius;

      for (let i = 0; i < weapon.pelletCount; i += 1) {
        let px = cx;
        let py = cy;
        if (weapon.spreadRadius > 0) {
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.sqrt(Math.random()) * weapon.spreadRadius;
          px += Math.cos(angle) * dist;
          py += Math.sin(angle) * dist;
        }
        pellets.push({
          x: px,
          y: py,
          r: randRange(prMin, prMax),
        });
      }

      if (weapon.centerRadius > 0) {
        pellets.push({ x: cx, y: cy, r: weapon.centerRadius });
      }

      let maxPelletR = 0;
      for (const p of pellets) {
        if (p.r > maxPelletR) maxPelletR = p.r;
      }
      const pad = weapon.spreadRadius + maxPelletR + 24;
      const minCol = Math.max(0, Math.floor((cx - pad) / CHUNK));
      const maxCol = Math.min(this.cols - 1, Math.floor((cx + pad) / CHUNK));
      const minRow = Math.max(0, Math.floor((cy - pad) / CHUNK));
      const maxRow = Math.min(this.rows - 1, Math.floor((cy + pad) / CHUNK));

      let hits = 0;
      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
          const chunk = this.chunks[row * this.cols + col];
          if (!chunk || !chunk.alive || chunk.flying) continue;

          const mx = chunk.ox + chunk.w / 2;
          const my = chunk.oy + chunk.h / 2;
          let hit = false;
          for (const p of pellets) {
            if (pelletHitsChunk(p.x, p.y, p.r, chunk)) {
              hit = true;
              break;
            }
          }
          if (!hit) continue;

          this.launchChunk(chunk, cx, cy, weapon);

          this.sparks.push({
            x: mx,
            y: my,
            vx: (Math.random() - 0.5) * 520,
            vy: -Math.random() * 420,
            life: 0.25 + Math.random() * 0.3,
          });

          hits += 1;
        }
      }

      if (hits > 0) {
        this.shake = Math.min(1, this.shake + Math.min(0.35, hits * 0.01));
      }
    }

    endRound() {
      if (this.ended) return;
      this.ended = true;
      this.audio.end();
      const shred = this.totalChunks
        ? Math.round((this.destroyed / this.totalChunks) * 100)
        : 0;
      this.finalEl.textContent = String(this.score);
      this.subEl.textContent = `${shred}% shredded · ${this.destroyed} chunks`;
      this.endScreen.classList.add("is-visible");
      this.hint.textContent = "Esc or Close arena";
      this.aim.style.opacity = "0";
    }

    tick(ts) {
      if (!this.root.isConnected) return;
      const dt = Math.min(0.033, (ts - this.lastTs) / 1000);
      this.lastTs = ts;

      this.syncAim();

      const elapsed = ts - this.startedAt;
      const remaining = Math.max(0, this.durationMs - elapsed);
      if (!this.ended && remaining <= 0) {
        this.endRound();
      }

      if (!this.ended && this.pointer.down && this.weaponId !== "knife" && this.weaponId !== "grenade") {
        this.tryFire();
      }

      this.simulate(dt);
      this.draw();

      if (ts - this.lastHudAt >= HUD_EVERY_MS) {
        this.lastHudAt = ts;
        this.updateHud(remaining);
      }

      this.raf = requestAnimationFrame(this.tick);
    }

    simulate(dt) {
      this.shake *= Math.pow(0.04, dt);
      this.povFlash = Math.max(0, this.povFlash - dt * 3.2);
      this.povPunch = Math.max(0, this.povPunch - dt * 4.5);

      for (let i = this.grenades.length - 1; i >= 0; i -= 1) {
        const grenade = this.grenades[i];
        grenade.t += dt;
        grenade.spin += dt * 14;
        if (grenade.t >= grenade.duration) {
          const pose = grenadePose(grenade);
          this.grenades.splice(i, 1);
          this.detonateGrenade(pose.x, pose.y);
        }
      }

      for (let i = this.explosions.length - 1; i >= 0; i -= 1) {
        this.explosions[i].life -= dt;
        if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
      }

      for (let i = this.flying.length - 1; i >= 0; i -= 1) {
        const chunk = this.flying[i];
        if (!chunk.alive) {
          this.flying.splice(i, 1);
          continue;
        }
        chunk.vy += GRAVITY * dt;
        chunk.vx *= AIR_DRAG;
        chunk.x += chunk.vx * dt;
        chunk.y += chunk.vy * dt;
        chunk.rot += chunk.vr * dt;
        if (
          chunk.y > this.viewH + 120 ||
          chunk.x < -160 ||
          chunk.x > this.viewW + 160
        ) {
          chunk.alive = false;
          this.flying.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const spark = this.sparks[i];
        spark.life -= dt;
        spark.vy += 900 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        if (spark.life <= 0) this.sparks.splice(i, 1);
      }

      for (let i = this.cutTrails.length - 1; i >= 0; i -= 1) {
        this.cutTrails[i].life -= dt;
        if (this.cutTrails[i].life <= 0) this.cutTrails.splice(i, 1);
      }
    }

    draw() {
      const ctx = this.ctx;
      const sx = (Math.random() - 0.5) * this.shake * 10;
      const sy = (Math.random() - 0.5) * this.shake * 10;
      const punch = this.povPunch * 0.05;

      ctx.fillStyle = "#0b0c10";
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      if (punch > 0) {
        ctx.translate(this.viewW / 2, this.viewH / 2);
        ctx.scale(1 + punch, 1 + punch);
        ctx.translate(-this.viewW / 2, -this.viewH / 2);
      }
      ctx.translate(sx, sy);

      // One blit for the whole intact page (holes already punched).
      ctx.drawImage(this.sheet, 0, 0, this.viewW, this.viewH);

      for (let i = 0; i < this.flying.length; i += 1) {
        const chunk = this.flying[i];
        ctx.save();
        ctx.translate(chunk.x + chunk.w / 2, chunk.y + chunk.h / 2);
        ctx.rotate(chunk.rot);
        ctx.drawImage(
          this.image,
          chunk.sx,
          chunk.sy,
          chunk.sw,
          chunk.sh,
          -chunk.w / 2,
          -chunk.h / 2,
          chunk.w,
          chunk.h,
        );
        ctx.restore();
      }

      if (this.sparks.length) {
        ctx.fillStyle = "#ff6a3d";
        for (let i = 0; i < this.sparks.length; i += 1) {
          const spark = this.sparks[i];
          ctx.globalAlpha = Math.max(0, spark.life * 2);
          ctx.fillRect(spark.x, spark.y, 2, 2);
        }
        ctx.globalAlpha = 1;
      }

      if (this.cutTrails.length) {
        ctx.strokeStyle = "rgba(244, 240, 230, 0.85)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        for (let i = 0; i < this.cutTrails.length; i += 1) {
          const cut = this.cutTrails[i];
          ctx.globalAlpha = Math.min(1, cut.life * 3);
          ctx.beginPath();
          ctx.moveTo(cut.x1, cut.y1);
          ctx.lineTo(cut.x2, cut.y2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      for (let i = 0; i < this.grenades.length; i += 1) {
        const grenade = this.grenades[i];
        const pose = grenadePose(grenade);
        const r = 14 * pose.scale;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(grenade.spin);
        ctx.fillStyle = "#4a5a32";
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c4a24a";
        ctx.fillRect(-r * 0.35, -r * 1.35, r * 0.7, r * 0.45);
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.explosions.length; i += 1) {
        const ring = this.explosions[i];
        const progress = 1 - ring.life / ring.maxLife;
        const radius = ring.r * progress;
        ctx.strokeStyle = `rgba(255, 120, 50, ${(1 - progress) * 0.85})`;
        ctx.lineWidth = 4 + progress * 10;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 180, 80, ${(1 - progress) * 0.25})`;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (this.povFlash > 0) {
        ctx.fillStyle = `rgba(255, 150, 70, ${this.povFlash * 0.5})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }
    }

    /**
     * @param {number} remainingMs
     */
    updateHud(remainingMs) {
      const secs = (remainingMs / 1000).toFixed(1);
      const shred = this.totalChunks
        ? Math.round((this.destroyed / this.totalChunks) * 100)
        : 0;
      this.timeEl.textContent = this.ended ? "0.0" : secs;
      this.scoreEl.textContent = String(this.score);
      this.shredEl.textContent = `${shred}%`;
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("keydown", this.onKeyDown, true);
      window.removeEventListener("pointerup", this.onPointerUp);
      this.root.remove();
      if (session === this) session = null;
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "DESTROY_EVERYTHING_START") return;
    const { imageDataUrl, durationMs } = message.payload || {};
    if (!imageDataUrl) {
      sendResponse({ ok: false });
      return;
    }

    if (session) {
      session.destroy();
    }

    session = new GameSession(imageDataUrl, durationMs || 45_000);
    session.start().then(
      () => sendResponse({ ok: true }),
      (error) => {
        console.error("[Destroy Everything]", error);
        session?.destroy();
        sendResponse({ ok: false, error: String(error) });
      },
    );
    return true;
  });
})();
