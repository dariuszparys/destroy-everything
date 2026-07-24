(() => {
  if (window.__destroyEverythingReady) return;
  window.__destroyEverythingReady = true;

  const CHUNK = 32;
  const GRAVITY = 2200;
  const AIR_DRAG = 0.995;
  const BLAST_RADIUS = 72;
  const PELLET_SPREAD = 0.28;
  const PELLET_COUNT = 9;
  const FIRE_COOLDOWN_MS = 420;
  const PUMP_ANIM_MS = 180;
  const SCORE_PER_CHUNK = 12;
  const HUD_EVERY_MS = 100;
  const MAX_DPR = 1.5;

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
      this.lastFireAt = 0;
      this.shake = 0;
      this.pointer = { x: 0, y: 0, down: false };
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
      this.hint.textContent = "Click to blast · Esc to bail";

      this.pump = document.createElement("div");
      this.pump.className = "de-pump";
      this.pump.innerHTML = `<div class="de-pump-track"><div class="de-pump-slide"></div></div>`;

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
        this.pump,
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
      this.aim.style.transform = `translate3d(${x}px,${y}px,0)`;
    }

    onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.destroy();
      }
    }

    onPointerMove(event) {
      this.setPointer(event.clientX, event.clientY);
    }

    onPointerDown(event) {
      if (this.ended) return;
      if (event.button !== 0) return;
      this.pointer.down = true;
      this.setPointer(event.clientX, event.clientY);
      this.tryFire();
    }

    onPointerUp() {
      this.pointer.down = false;
    }

    flashAim() {
      this.aim.classList.remove("is-flashing");
      // Force reflow so rapid shots retrigger the flash transition.
      void this.aim.offsetWidth;
      this.aim.classList.add("is-flashing");
      window.setTimeout(() => this.aim.classList.remove("is-flashing"), 90);
    }

    tryFire() {
      if (this.ended) return;
      const now = performance.now();
      if (now - this.lastFireAt < FIRE_COOLDOWN_MS) return;
      this.lastFireAt = now;
      this.shake = Math.min(1, this.shake + 0.55);
      this.pump.classList.add("is-pumping");
      window.setTimeout(() => this.pump.classList.remove("is-pumping"), PUMP_ANIM_MS);
      this.flashAim();
      this.audio.blast();
      window.setTimeout(() => this.audio.pump(), 90);
      this.applyBlast(this.pointer.x, this.pointer.y);
    }

    applyBlast(cx, cy) {
      const pellets = [];
      for (let i = 0; i < PELLET_COUNT; i += 1) {
        const angle = (Math.random() - 0.5) * PELLET_SPREAD * Math.PI;
        const dist = Math.random() * BLAST_RADIUS;
        pellets.push({
          x:
            cx +
            Math.cos(angle - Math.PI / 2) * dist * 0.15 +
            (Math.random() - 0.5) * 18,
          y:
            cy +
            Math.sin(angle + Math.PI / 2) * dist * 0.05 +
            (Math.random() - 0.5) * 18,
          r: 10 + Math.random() * 16,
        });
      }
      pellets.push({ x: cx, y: cy, r: BLAST_RADIUS * 0.55 });

      // Only test chunks near the blast instead of scanning the whole grid.
      const pad = BLAST_RADIUS + 24;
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
            const dx = mx - p.x;
            const dy = my - p.y;
            if (dx * dx + dy * dy <= p.r * p.r) {
              hit = true;
              break;
            }
          }
          if (!hit) continue;

          chunk.flying = true;
          chunk.x = chunk.ox;
          chunk.y = chunk.oy;
          const angle =
            Math.atan2(my - cy, mx - cx) + (Math.random() - 0.5) * 0.8;
          const speed = 420 + Math.random() * 680;
          chunk.vx = Math.cos(angle) * speed;
          chunk.vy = Math.sin(angle) * speed - (220 + Math.random() * 340);
          chunk.vr = (Math.random() - 0.5) * 14;
          this.flying.push(chunk);

          // Punch a hole in the intact sheet once — not every frame.
          this.sheetCtx.clearRect(chunk.ox, chunk.oy, chunk.w, chunk.h);

          hits += 1;
          this.destroyed += 1;
          this.score += SCORE_PER_CHUNK;

          this.sparks.push({
            x: mx,
            y: my,
            vx: (Math.random() - 0.5) * 520,
            vy: -Math.random() * 420,
            life: 0.25 + Math.random() * 0.3,
          });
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

      const elapsed = ts - this.startedAt;
      const remaining = Math.max(0, this.durationMs - elapsed);
      if (!this.ended && remaining <= 0) {
        this.endRound();
      }

      if (!this.ended && this.pointer.down) {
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
    }

    draw() {
      const ctx = this.ctx;
      const sx = (Math.random() - 0.5) * this.shake * 10;
      const sy = (Math.random() - 0.5) * this.shake * 10;

      ctx.fillStyle = "#0b0c10";
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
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

      ctx.restore();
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
