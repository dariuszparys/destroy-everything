(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const ARENA_VERSION = "1.0.0";

  if (window.__destroyEverythingVersion === ARENA_VERSION) return;
  if (typeof window.__destroyEverythingCleanup === "function") {
    window.__destroyEverythingCleanup();
  }
  window.__destroyEverythingVersion = ARENA_VERSION;

  const DE = (window.__DE = window.__DE || {});
  const FX = DE.FX;
  const AudioBus = DE.AudioBus;
  const BugDirector = DE.BugDirector;

  const CELL = 16;
  const MAX_DPR = 1.5;
  const PUMP_ANIM_MS = 190;
  const HUD_EVERY_MS = 80;
  const CUT_WIDTH = 4;
  const CUT_EDGE_PAD = 8;
  const GRENADE_FLIGHT_S = 0.64;
  const DYNAMITE_FUSE_S = 2.8;
  const MAX_DYNAMITE = 4;
  const PLAYER_SPEED = 620;
  const PLAYER_HALF_W = 44;
  const PLAYER_BOTTOM = 18;
  const PENGUIN_FEET_OFFSET = 60;
  const MUZZLE_LEN = 56;
  const COMBO_WINDOW_S = 2.8;
  const STORAGE_KEY = "de_stats_v1";

  const PENGUIN_SRC = api.runtime.getURL("content/assets/killer-penguin.png");
  const PENGUIN_LIGHT_SRC = api.runtime.getURL(
    "content/assets/killer-penguin-light.png",
  );

  /** @typedef {"pump" | "magnum" | "knife" | "uzi" | "grenade" | "dynamite"} WeaponId */
  /** @typedef {"destroy" | "defense"} GameMode */

  /** @type {WeaponId[]} */
  const WEAPON_ORDER = ["pump", "magnum", "knife", "uzi", "grenade", "dynamite"];

  const WEAPONS = {
    pump: {
      id: "pump",
      label: "Pump",
      key: "1",
      kind: "blast",
      cooldownMs: 420,
      pelletCount: 9,
      spreadRadius: 96,
      pelletRadius: [12, 22],
      centerRadius: 0,
      damage: 1,
      cracks: 4,
      scorch: 0.45,
      shardsPerBlast: 14,
      tracerColor: "#ff7b3d",
      casing: "hull",
      knockback: [360, 640],
      lift: [200, 340],
      shake: 0.55,
      scorePerCell: 6,
      spreadPx: 32,
    },
    magnum: {
      id: "magnum",
      label: "Magnum .45",
      key: "2",
      kind: "blast",
      cooldownMs: 480,
      pelletCount: 1,
      spreadRadius: 0,
      pelletRadius: [28, 34],
      centerRadius: 0,
      damage: 3,
      cracks: 9,
      scorch: 0.72,
      shardsPerBlast: 16,
      tracerColor: "#fde047",
      casing: "brass",
      knockback: [680, 1020],
      lift: [340, 500],
      shake: 0.78,
      scorePerCell: 9,
      spreadPx: 14,
    },
    knife: {
      id: "knife",
      label: "Katana",
      key: "3",
      kind: "knife",
      cooldownMs: 0,
      pelletCount: 0,
      spreadRadius: 0,
      pelletRadius: [0, 0],
      centerRadius: 0,
      damage: 2,
      cracks: 0,
      scorch: 0,
      shardsPerBlast: 0,
      tracerColor: "#e2e8f0",
      casing: null,
      knockback: [320, 480],
      lift: [160, 260],
      shake: 0.08,
      scorePerCell: 8,
      spreadPx: 12,
    },
    uzi: {
      id: "uzi",
      label: "Uzi",
      key: "4",
      kind: "blast",
      cooldownMs: 78,
      pelletCount: 1,
      spreadRadius: 14,
      pelletRadius: [13, 19],
      centerRadius: 0,
      damage: 1,
      cracks: 2,
      scorch: 0.22,
      shardsPerBlast: 4,
      tracerColor: "#fbbf24",
      casing: "brass",
      knockback: [240, 400],
      lift: [110, 210],
      shake: 0.16,
      scorePerCell: 4,
      spreadPx: 20,
    },
    grenade: {
      id: "grenade",
      label: "Grenade",
      key: "5",
      kind: "grenade",
      cooldownMs: 1200,
      pelletCount: 0,
      spreadRadius: 0,
      pelletRadius: [0, 0],
      centerRadius: 102,
      damage: 5,
      cracks: 11,
      scorch: 1.0,
      shardsPerBlast: 26,
      tracerColor: "#fb923c",
      casing: null,
      knockback: [520, 920],
      lift: [280, 480],
      shake: 0.95,
      scorePerCell: 7,
      spreadPx: 28,
    },
    dynamite: {
      id: "dynamite",
      label: "Dynamite",
      key: "6",
      kind: "dynamite",
      cooldownMs: 360,
      pelletCount: 0,
      spreadRadius: 0,
      pelletRadius: [0, 0],
      centerRadius: 142,
      damage: 8,
      cracks: 14,
      scorch: 1.25,
      shardsPerBlast: 34,
      tracerColor: "#ef4444",
      casing: null,
      knockback: [640, 1120],
      lift: [360, 560],
      shake: 1.15,
      scorePerCell: 8,
      spreadPx: 26,
    },
  };

  const WEAPON_SVGS = {
    pump: `<svg viewBox="0 0 64 20" fill="none" aria-hidden="true"><rect x="2" y="7" width="16" height="6" rx="2" fill="#7c4a2d"/><rect x="17" y="6" width="20" height="6" rx="1" fill="#475569"/><rect x="37" y="7" width="24" height="3.5" rx="1" fill="#94a3b8"/><rect x="34" y="11" width="14" height="4" rx="1.5" fill="#d97706"/><path d="M16 12 L13 18 H19 L21 12 Z" fill="#334155"/></svg>`,
    magnum: `<svg viewBox="0 0 56 22" fill="none" aria-hidden="true"><path d="M8 10 L5 20 H13 L17 10 Z" fill="#78350f"/><rect x="14" y="4" width="16" height="8" rx="1.5" fill="#cbd5e1"/><circle cx="22" cy="8" r="2.8" fill="#64748b"/><rect x="29" y="5" width="23" height="4.5" rx="1" fill="#e2e8f0"/><rect x="49" y="3" width="2.5" height="2.5" fill="#f97316"/></svg>`,
    knife: `<svg viewBox="0 0 56 18" fill="none" aria-hidden="true"><rect x="3" y="7" width="15" height="4.5" rx="1.5" fill="#7c2d12"/><rect x="17" y="4" width="3" height="10.5" rx="1" fill="#f59e0b"/><path d="M20 6 H48 L54 9 L46 12 H20 Z" fill="#f1f5f9"/><path d="M20 9 H53" stroke="#94a3b8" stroke-width="1"/></svg>`,
    uzi: `<svg viewBox="0 0 56 24" fill="none" aria-hidden="true"><rect x="8" y="5" width="28" height="8" rx="1.5" fill="#334155"/><rect x="36" y="7" width="16" height="3.5" rx="1" fill="#94a3b8"/><rect x="19" y="13" width="7" height="10" rx="1" fill="#1e293b"/><rect x="11" y="12" width="5" height="6" rx="1" fill="#475569"/><rect x="12" y="3" width="10" height="2" fill="#64748b"/></svg>`,
    grenade: `<svg viewBox="0 0 36 30" fill="none" aria-hidden="true"><ellipse cx="18" cy="17" rx="10" ry="11" fill="#4d6b3c"/><path d="M10 13 H26 M10 21 H26 M18 6 V28" stroke="#1e2e16" stroke-width="1.4"/><rect x="14" y="3" width="8" height="4" rx="1" fill="#eab308"/><path d="M22 4 L28 9 L26 12" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/></svg>`,
    dynamite: `<svg viewBox="0 0 42 28" fill="none" aria-hidden="true"><rect x="6" y="8" width="9" height="18" rx="2" fill="#b91c1c"/><rect x="16" y="6" width="9" height="20" rx="2" fill="#dc2626"/><rect x="26" y="8" width="9" height="18" rx="2" fill="#991b1b"/><rect x="5" y="14" width="31" height="4" fill="#1e293b"/><path d="M20 6 Q24 1 30 3" stroke="#fde047" stroke-width="2" stroke-linecap="round"/><circle cx="31" cy="3" r="2.2" fill="#fb923c"/></svg>`,
  };

  const RANK_TABLE = [
    { min: 55, label: "SSS", color: "#facc15" },
    { min: 38, label: "SS", color: "#fb923c" },
    { min: 25, label: "S", color: "#f43f5e" },
    { min: 16, label: "A", color: "#38bdf8" },
    { min: 9, label: "B", color: "#34d399" },
    { min: 4, label: "C", color: "#a78bfa" },
    { min: 0, label: "D", color: "#94a3b8" },
  ];

  function getRankInfo(comboOrPeak) {
    for (const r of RANK_TABLE) {
      if (comboOrPeak >= r.min) return r;
    }
    return RANK_TABLE[RANK_TABLE.length - 1];
  }

  function relativeLuminance(r, g, b) {
    const channel = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }

  function grenadePose(grenade) {
    const u = Math.min(1, grenade.t / grenade.duration);
    const ease = u * (2 - u);
    const dx = grenade.tx - grenade.sx;
    const dy = grenade.ty - grenade.sy;
    const arc = Math.min(210, Math.hypot(dx, dy) * 0.36);
    return {
      x: grenade.sx + dx * ease,
      y: grenade.sy + dy * ease - Math.sin(u * Math.PI) * arc,
      scale: 1 - u * 0.55,
      u,
    };
  }

  async function loadStats() {
    const defaults = {
      bestDestroyScore: 0,
      bestDestroyShred: 0,
      bestDefenseScore: 0,
      bestDefenseWave: 0,
      muted: false,
      endless: false,
    };
    try {
      if (!api?.storage?.local) return defaults;
      const res = await api.storage.local.get(STORAGE_KEY);
      return { ...defaults, ...(res?.[STORAGE_KEY] || {}) };
    } catch {
      return defaults;
    }
  }

  async function saveStats(next) {
    try {
      if (!api?.storage?.local) return;
      await api.storage.local.set({ [STORAGE_KEY]: next });
    } catch {
      // Ignore storage failures in restricted test environments.
    }
  }

  /** @type {GameSession | null} */
  let session = null;

  class GameSession {
    /**
     * @param {string} imageDataUrl
     * @param {number} durationMs
     */
    constructor(imageDataUrl, durationMs) {
      this.durationMs = durationMs;
      this.audio = new AudioBus();
      this.fx = new FX.FXManager();
      /** @type {import("./bugs").BugDirector | null} */
      this.bugs = null;

      this.phase = /** @type {"menu"|"playing"|"ended"} */ ("menu");
      this.mode = /** @type {GameMode} */ ("destroy");
      this.endless = false;
      this.reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      )?.matches || false;

      this.stats = {
        bestDestroyScore: 0,
        bestDestroyShred: 0,
        bestDefenseScore: 0,
        bestDefenseWave: 0,
        muted: false,
        endless: false,
      };

      this.score = 0;
      this.combo = 0;
      this.peakCombo = 0;
      this.comboTimer = 0;
      this.weaponId = /** @type {WeaponId} */ ("pump");
      this.lastFireAt = 0;
      this.shake = 0;
      this.crosshairBloom = 0;
      this.hitmarkerTimer = 0;
      this.povFlash = 0;
      this.povPunch = 0;
      this.pointer = { x: 0, y: 0, down: false };
      this.keys = { left: false, right: false, up: false, down: false };
      this.player = {
        x: 0,
        y: PLAYER_BOTTOM,
        vx: 0,
        vy: 0,
        hopVy: 0,
        hovering: false,
        facing: 1,
        aimAngle: -Math.PI / 2,
        manualUntil: 0,
        lean: 0,
      };
      this.lastPenguinThemeAt = 0;

      this.cutEdges = new Set();
      this.cutTrails = [];
      this.grenades = [];
      this.dynamites = [];
      this.lastSliceSoundAt = 0;

      this.lumaData = null;
      this.lumaW = 0;
      this.lumaH = 0;

      /** @type {Uint8Array} */
      this.grid = new Uint8Array(0);
      this.cols = 0;
      this.rows = 0;
      this.totalCells = 0;
      this.destroyedCells = 0;

      this.raf = 0;
      this.lastTs = 0;
      this.startedAt = 0;
      this.lastHudAt = 0;
      this.waveBannerTimer = 0;
      this.snapshotLabelTimer = 0;

      this.buildDom();
      this.bindEvents();

      this.image = new Image();
      this.image.decoding = "async";
      this.ready = new Promise((resolve, reject) => {
        this.image.onload = () => resolve();
        this.image.onerror = () =>
          reject(new Error("Failed to load viewport freeze"));
      });
      this.image.src = imageDataUrl;
    }

    buildDom() {
      this.root = document.createElement("div");
      this.root.id = "destroy-everything-root";
      this.root.setAttribute("data-destroy-everything", "1");
      this.root.dataset.weapon = "pump";
      this.root.dataset.phase = "menu";
      this.root.dataset.mode = "destroy";

      this.canvas = document.createElement("canvas");
      this.canvas.className = "destroy-everything-canvas";
      this.ctx = this.canvas.getContext("2d", {
        alpha: false,
        desynchronized: true,
      });

      this.sheet = document.createElement("canvas");
      this.sheetCtx = this.sheet.getContext("2d", { alpha: true });

      this.decalCanvas = document.createElement("canvas");
      this.decalCtx = this.decalCanvas.getContext("2d", { alpha: true });

      this.backdropCanvas = null;

      this.vignetteEl = document.createElement("div");
      this.vignetteEl.className = "de-danger-vignette";

      this.povFlashEl = document.createElement("div");
      this.povFlashEl.className = "de-pov-flash";

      this.hud = document.createElement("div");
      this.hud.className = "de-hud";
      this.hud.innerHTML = `
        <div class="de-hud-left">
          <div class="de-mode-pill" data-mode-label>CHAOS MODE</div>
          <div class="de-rank-box" data-rank-box>
            <div class="de-rank-badge" data-rank>D</div>
            <div class="de-combo-meta">
              <div class="de-combo-text" data-combo>x1</div>
              <div class="de-combo-bar"><div class="de-combo-fill" data-combo-fill></div></div>
            </div>
          </div>
        </div>
        <div class="de-hud-center">
          <div class="de-stat-pill" data-primary-stat>
            <span class="de-label" data-primary-label>TIME</span>
            <span class="de-val" data-primary-val>45.0</span>
          </div>
          <div class="de-stat-pill de-bugs-pill" data-bugs-stat>
            <span class="de-label">BUGS</span>
            <span class="de-val" data-bugs-val>0</span>
          </div>
          <div class="de-stat-pill de-meter-pill" data-secondary-stat>
            <div class="de-meter-head">
              <span class="de-label" data-secondary-label>SHRED</span>
              <span class="de-val" data-secondary-val>0%</span>
            </div>
            <div class="de-meter-track"><div class="de-meter-fill" data-meter-fill></div></div>
          </div>
        </div>
        <div class="de-hud-right">
          <div class="de-stat-pill">
            <span class="de-label">SCORE</span>
            <span class="de-val" data-score>0</span>
          </div>
          <button type="button" class="de-icon-btn" data-mute data-ui-interactive title="Toggle sound (M)">
            <span data-mute-icon>🔊</span>
          </button>
          <button type="button" class="de-icon-btn" data-exit data-ui-interactive title="Exit (Esc)">✕</button>
        </div>
      `;

      this.waveBanner = document.createElement("div");
      this.waveBanner.className = "de-wave-banner";
      this.waveBanner.innerHTML = `
        <div class="de-wave-title" data-wave-title>WAVE 1</div>
        <div class="de-wave-sub" data-wave-sub>Defend the page!</div>
        <button type="button" class="de-wave-next-btn" data-next-wave data-ui-interactive>Next Wave Now (N) →</button>
      `;

      this.hint = document.createElement("div");
      this.hint.className = "de-hint";
      this.hint.textContent =
        "Mouse Aim (Penguin follows) · WASD/Arrows Move · Space Hop · 1–6 Weapons · M Mute · Esc";

      this.penguin = document.createElement("div");
      this.penguin.className = "de-penguin";
      this.penguin.innerHTML = `
        <div class="de-penguin-inner">
          <img class="de-penguin-body" src="${PENGUIN_SRC}" alt="" draggable="false" />
          <div class="de-penguin-weapon" data-weapon="pump">${WEAPON_SVGS.pump}</div>
        </div>
      `;
      this.penguinInner = this.penguin.querySelector(".de-penguin-inner");
      this.penguinBody = this.penguin.querySelector(".de-penguin-body");
      this.penguinWeapon = this.penguin.querySelector(".de-penguin-weapon");

      this.weaponRack = document.createElement("div");
      this.weaponRack.className = "de-weapon-rack";
      this.weaponRack.innerHTML = WEAPON_ORDER.map((id) => {
        const w = WEAPONS[id];
        const extra =
          id === "pump"
            ? `<div class="de-pump-track"><div class="de-pump-slide"></div></div>`
            : "";
        return `
          <button type="button" class="de-weapon-slot${id === "pump" ? " is-active" : ""}" data-weapon="${id}" data-ui-interactive>
            <div class="de-weapon-top">
              <span class="de-weapon-key">${w.key}</span>
              <span class="de-weapon-svg">${WEAPON_SVGS[id]}</span>
              <span class="de-weapon-name">${w.label}</span>
            </div>
            ${extra}
            <div class="de-weapon-cd"><div class="de-weapon-cd-fill"></div></div>
          </button>
        `;
      }).join("");

      this.aim = document.createElement("div");
      this.aim.className = "de-aim";
      this.aim.innerHTML = `
        <div class="de-aim-flash"></div>
        <div class="de-aim-ring"></div>
        <div class="de-aim-hitmarker"></div>
      `;
      this.aim.style.transform = "translate3d(-100px,-100px,0)";

      this.menuOverlay = document.createElement("div");
      this.menuOverlay.className = "de-menu is-visible";
      this.menuOverlay.innerHTML = `
        <div class="de-menu-panel" data-ui-interactive>
          <div class="de-menu-hero">
            <img class="de-menu-penguin" src="${PENGUIN_LIGHT_SRC}" alt="" draggable="false" />
            <div>
              <div class="de-menu-kicker">ARCADE PAGE SHREDDER</div>
              <h1 class="de-menu-title">DESTROY EVERYTHING</h1>
            </div>
          </div>
          <div class="de-mode-grid">
            <div class="de-mode-card de-mode-destroy" role="button" tabindex="0" data-start-mode="destroy" data-ui-interactive>
              <div class="de-mode-head">
                <span class="de-mode-badge">1</span>
                <span class="de-mode-tag">SANDBOX / ARCADE</span>
              </div>
              <h2>CHAOS MODE</h2>
              <p>Blast, slice, and detonate the frozen webpage with 6 heavy weapons. Shatter glass, launch debris, and rack up SSS combos.</p>
              <div class="de-mode-meta">
                <span data-best-destroy>Best: 0 · 0%</span>
                <button type="button" class="de-pill-toggle" data-toggle-endless data-ui-interactive>⏱ 45s Arcade</button>
              </div>
            </div>
            <div class="de-mode-card de-mode-defense" role="button" tabindex="0" data-start-mode="defense" data-ui-interactive>
              <div class="de-mode-head">
                <span class="de-mode-badge">2</span>
                <span class="de-mode-tag">SWARM SURVIVAL</span>
              </div>
              <h2>BUG DEFENSE</h2>
              <p>Swarms of beetles, armored stags, and Brood Queens are devouring the page! Exterminate them carefully before Integrity hits 0%.</p>
              <div class="de-mode-meta">
                <span data-best-defense>Best: 0 · Wave 0</span>
                <span class="de-mode-tip">Tip: Katana slices bugs cleanly!</span>
              </div>
            </div>
          </div>
          <div class="de-menu-footer">
            <span>Press <strong>1</strong> or <strong>2</strong> to launch · <strong>M</strong> mute · <strong>Esc</strong> exit</span>
            <button type="button" class="de-btn-ghost" data-menu-close data-ui-interactive>Close</button>
          </div>
        </div>
      `;

      this.endScreen = document.createElement("div");
      this.endScreen.className = "de-end";
      this.endScreen.innerHTML = `
        <div class="de-end-card" data-ui-interactive>
          <div class="de-end-kicker" data-end-kicker>ROUND COMPLETE</div>
          <h1 data-end-title>PAGE SHREDDED</h1>
          <div class="de-end-rank-row">
            <div class="de-end-rank" data-end-rank>S</div>
            <div class="de-final-score" data-final>0</div>
          </div>
          <div class="de-new-record" data-new-record>NEW HIGH SCORE!</div>
          <div class="de-end-stats" data-end-stats></div>
          <div class="de-end-actions">
            <button type="button" class="de-btn-primary" data-play-again data-ui-interactive>Play Again (R)</button>
            <button type="button" class="de-btn-secondary" data-switch-mode data-ui-interactive>Switch Mode</button>
            <button type="button" class="de-btn-secondary" data-snapshot data-ui-interactive>Save Snapshot</button>
            <button type="button" class="de-btn-ghost" data-close data-ui-interactive>Close (Esc)</button>
          </div>
        </div>
      `;

      this.root.append(
        this.canvas,
        this.vignetteEl,
        this.hud,
        this.waveBanner,
        this.hint,
        this.penguin,
        this.povFlashEl,
        this.weaponRack,
        this.aim,
        this.menuOverlay,
        this.endScreen,
      );
      document.documentElement.appendChild(this.root);

      // Cache DOM handles.
      this.modeLabelEl = this.hud.querySelector("[data-mode-label]");
      this.rankBadgeEl = this.hud.querySelector("[data-rank]");
      this.comboEl = this.hud.querySelector("[data-combo]");
      this.comboFillEl = this.hud.querySelector("[data-combo-fill]");
      this.primaryLabelEl = this.hud.querySelector("[data-primary-label]");
      this.primaryValEl = this.hud.querySelector("[data-primary-val]");
      this.secondaryLabelEl = this.hud.querySelector("[data-secondary-label]");
      this.secondaryValEl = this.hud.querySelector("[data-secondary-val]");
      this.meterFillEl = this.hud.querySelector("[data-meter-fill]");
      this.scoreEl = this.hud.querySelector("[data-score]");
      this.muteBtn = this.hud.querySelector("[data-mute]");
      this.muteIconEl = this.hud.querySelector("[data-mute-icon]");
      this.exitBtn = this.hud.querySelector("[data-exit]");

      this.waveTitleEl = this.waveBanner.querySelector("[data-wave-title]");
      this.waveSubEl = this.waveBanner.querySelector("[data-wave-sub]");
      this.nextWaveBtn = this.waveBanner.querySelector("[data-next-wave]");
      this.bugsValEl = this.hud.querySelector("[data-bugs-val]");
      this.pumpSlot = this.weaponRack.querySelector('[data-weapon="pump"]');
      this.weaponSlots = this.weaponRack.querySelectorAll(".de-weapon-slot");

      this.bestDestroyEl = this.menuOverlay.querySelector("[data-best-destroy]");
      this.bestDefenseEl = this.menuOverlay.querySelector("[data-best-defense]");
      this.endlessBtn = this.menuOverlay.querySelector("[data-toggle-endless]");
      this.menuCloseBtn = this.menuOverlay.querySelector("[data-menu-close]");

      this.endKickerEl = this.endScreen.querySelector("[data-end-kicker]");
      this.endTitleEl = this.endScreen.querySelector("[data-end-title]");
      this.endRankEl = this.endScreen.querySelector("[data-end-rank]");
      this.finalEl = this.endScreen.querySelector("[data-final]");
      this.newRecordEl = this.endScreen.querySelector("[data-new-record]");
      this.endStatsEl = this.endScreen.querySelector("[data-end-stats]");
      this.playAgainBtn = this.endScreen.querySelector("[data-play-again]");
      this.switchModeBtn = this.endScreen.querySelector("[data-switch-mode]");
      this.snapshotBtn = this.endScreen.querySelector("[data-snapshot]");
      this.closeBtn = this.endScreen.querySelector("[data-close]");
    }

    bindEvents() {
      this.onKeyDown = this.onKeyDown.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerDown = this.onPointerDown.bind(this);
      this.onPointerUp = this.onPointerUp.bind(this);
      this.onWheel = this.onWheel.bind(this);
      this.onResize = this.onResize.bind(this);
      this.tick = this.tick.bind(this);

      window.addEventListener("keydown", this.onKeyDown, true);
      window.addEventListener("keyup", this.onKeyUp, true);
      this.root.addEventListener("pointermove", this.onPointerMove, { passive: true });
      this.root.addEventListener("pointerdown", this.onPointerDown);
      window.addEventListener("pointerup", this.onPointerUp);
      this.root.addEventListener("wheel", this.onWheel, { passive: true });
      window.addEventListener("resize", this.onResize);

      this.muteBtn.addEventListener("click", () => this.toggleMute());
      this.exitBtn.addEventListener("click", () => this.destroy());
      this.menuCloseBtn.addEventListener("click", () => this.destroy());
      this.closeBtn.addEventListener("click", () => this.destroy());
      this.playAgainBtn.addEventListener("click", () => this.startMode(this.mode));
      this.switchModeBtn.addEventListener("click", () => this.showMenu());
      this.snapshotBtn.addEventListener("click", () => this.saveSnapshot());
      this.nextWaveBtn.addEventListener("click", () => this.triggerNextWaveNow());

      this.endlessBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.endless = !this.endless;
        this.stats.endless = this.endless;
        this.syncMenuStats();
        void saveStats(this.stats);
      });

      this.menuOverlay.querySelectorAll("[data-start-mode]").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest("[data-toggle-endless]")) return;
          const m = card.getAttribute("data-start-mode");
          if (m === "destroy" || m === "defense") this.startMode(m);
        });
      });

      this.weaponSlots.forEach((slot) => {
        slot.addEventListener("click", () => {
          const w = slot.getAttribute("data-weapon");
          if (w && WEAPONS[w]) this.setWeapon(/** @type {WeaponId} */ (w));
        });
      });
    }

    async start() {
      const [, loadedStats] = await Promise.all([this.ready, loadStats()]);
      this.stats = loadedStats;
      this.endless = Boolean(this.stats.endless);
      this.audio.setMuted(Boolean(this.stats.muted));
      this.syncMuteUi();
      this.syncMenuStats();

      this.layout();
      this.buildLumaMap();
      this.applyPenguinTheme();
      this.initGrid();
      this.backdropCanvas = FX.buildBackdropCanvas(this.viewW, this.viewH, "destroy");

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

      for (const [el, ctx] of [
        [this.sheet, this.sheetCtx],
        [this.decalCanvas, this.decalCtx],
      ]) {
        el.width = Math.floor(this.viewW * this.dpr);
        el.height = Math.floor(this.viewH * this.dpr);
        el.style.width = `${this.viewW}px`;
        el.style.height = `${this.viewH}px`;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.clearRect(0, 0, this.viewW, this.viewH);
      }

      this.sheetCtx.drawImage(this.image, 0, 0, this.viewW, this.viewH);

      this.imgScaleX = this.image.naturalWidth / this.viewW;
      this.imgScaleY = this.image.naturalHeight / this.viewH;
      this.player.x = this.viewW * 0.5;
      this.player.y = PLAYER_BOTTOM;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.hopVy = 0;
      this.player.hovering = false;
      this.player.lean = 0;
      this.pointer.x = this.viewW * 0.5;
      this.pointer.y = this.viewH * 0.38;
    }

    onResize() {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (!nextW || !nextH || (nextW === this.viewW && nextH === this.viewH)) return;

      const oldCols = this.cols;
      const oldRows = this.rows;
      const oldGrid = this.grid;

      const snapSheet = document.createElement("canvas");
      snapSheet.width = this.sheet.width;
      snapSheet.height = this.sheet.height;
      snapSheet.getContext("2d").drawImage(this.sheet, 0, 0);

      const snapDecal = document.createElement("canvas");
      snapDecal.width = this.decalCanvas.width;
      snapDecal.height = this.decalCanvas.height;
      snapDecal.getContext("2d").drawImage(this.decalCanvas, 0, 0);

      this.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, MAX_DPR));
      this.viewW = nextW;
      this.viewH = nextH;

      this.canvas.width = Math.floor(nextW * this.dpr);
      this.canvas.height = Math.floor(nextH * this.dpr);
      this.canvas.style.width = `${nextW}px`;
      this.canvas.style.height = `${nextH}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      for (const [el, ctx, snap] of [
        [this.sheet, this.sheetCtx, snapSheet],
        [this.decalCanvas, this.decalCtx, snapDecal],
      ]) {
        el.width = Math.floor(nextW * this.dpr);
        el.height = Math.floor(nextH * this.dpr);
        el.style.width = `${nextW}px`;
        el.style.height = `${nextH}px`;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.clearRect(0, 0, nextW, nextH);
        ctx.drawImage(snap, 0, 0, nextW, nextH);
      }

      this.imgScaleX = this.image.naturalWidth / nextW;
      this.imgScaleY = this.image.naturalHeight / nextH;
      this.backdropCanvas = FX.buildBackdropCanvas(nextW, nextH, this.mode);

      this.cols = Math.max(1, Math.ceil(nextW / CELL));
      this.rows = Math.max(1, Math.ceil(nextH / CELL));
      const nextGrid = new Uint8Array(this.cols * this.rows);
      let destroyed = 0;
      for (let r = 0; r < this.rows; r += 1) {
        const srcR = Math.min(oldRows - 1, Math.floor((r / this.rows) * oldRows));
        for (let c = 0; c < this.cols; c += 1) {
          const srcC = Math.min(oldCols - 1, Math.floor((c / this.cols) * oldCols));
          const val = oldGrid[srcR * oldCols + srcC];
          nextGrid[r * this.cols + c] = val;
          if (val === 0) destroyed += 1;
        }
      }
      this.grid = nextGrid;
      this.totalCells = nextGrid.length;
      this.destroyedCells = destroyed;

      if (this.bugs) {
        this.bugs.hooks.viewW = nextW;
        this.bugs.hooks.viewH = nextH;
      }

      this.player.x = Math.max(PLAYER_HALF_W, Math.min(nextW - PLAYER_HALF_W, this.player.x));
      this.player.y = Math.max(
        PLAYER_BOTTOM,
        Math.min(Math.max(PLAYER_BOTTOM, nextH - 190), this.player.y),
      );
      this.pointer.x = Math.max(0, Math.min(nextW, this.pointer.x));
      this.pointer.y = Math.max(0, Math.min(nextH, this.pointer.y));
      this.syncPenguin();
      this.syncAim();
    }

    resetArenaSurface() {
      this.sheetCtx.clearRect(0, 0, this.viewW, this.viewH);
      this.sheetCtx.drawImage(this.image, 0, 0, this.viewW, this.viewH);
      this.decalCtx.clearRect(0, 0, this.viewW, this.viewH);
      this.initGrid();
      this.fx.clear();
      this.cutEdges.clear();
      this.cutTrails.length = 0;
      this.grenades.length = 0;
      this.dynamites.length = 0;
    }

    initGrid() {
      this.cols = Math.max(1, Math.ceil(this.viewW / CELL));
      this.rows = Math.max(1, Math.ceil(this.viewH / CELL));
      this.grid = new Uint8Array(this.cols * this.rows);
      this.grid.fill(1);
      this.totalCells = this.grid.length;
      this.destroyedCells = 0;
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

    sampleRegionLuminance(x, y, w, h) {
      if (!this.lumaData) return 0;
      const x0 = Math.max(0, Math.floor((x / this.viewW) * this.lumaW));
      const y0 = Math.max(0, Math.floor((y / this.viewH) * this.lumaH));
      const x1 = Math.max(x0, Math.min(this.lumaW, Math.ceil(((x + w) / this.viewW) * this.lumaW)));
      const y1 = Math.max(y0, Math.min(this.lumaH, Math.ceil(((y + h) / this.viewH) * this.lumaH)));
      let sum = 0;
      let count = 0;
      for (let row = y0; row < y1; row += 1) {
        for (let col = x0; col < x1; col += 2) {
          const i = (row * this.lumaW + col) * 4;
          sum += relativeLuminance(this.lumaData[i], this.lumaData[i + 1], this.lumaData[i + 2]);
          count += 1;
        }
      }
      return count ? sum / count : 0;
    }

    applyPenguinTheme() {
      const sampleX = Math.max(0, Math.min(this.viewW - 120, this.player.x - 60));
      const sampleY = Math.max(0, Math.min(this.viewH - 120, this.viewH - this.player.y - 110));
      const lum = this.sampleRegionLuminance(sampleX, sampleY, 120, 120);
      const theme = lum > 0.52 ? "light" : "dark";
      this.penguin.dataset.uiTheme = theme;
      this.penguinBody.src = theme === "dark" ? PENGUIN_LIGHT_SRC : PENGUIN_SRC;
    }

    syncMenuStats() {
      this.bestDestroyEl.textContent = `Best: ${this.stats.bestDestroyScore.toLocaleString()} · ${this.stats.bestDestroyShred}%`;
      this.bestDefenseEl.textContent = `Best: ${this.stats.bestDefenseScore.toLocaleString()} · Wave ${this.stats.bestDefenseWave}`;
      this.endlessBtn.textContent = this.endless ? "∞ Endless Mode" : "⏱ 45s Arcade";
      this.endlessBtn.classList.toggle("is-on", this.endless);
    }

    syncMuteUi() {
      this.muteIconEl.textContent = this.audio.muted ? "🔇" : "🔊";
      this.muteBtn.classList.toggle("is-muted", this.audio.muted);
    }

    toggleMute() {
      this.audio.setMuted(!this.audio.muted);
      this.stats.muted = this.audio.muted;
      this.syncMuteUi();
      void saveStats(this.stats);
    }

    showMenu() {
      this.phase = "menu";
      this.root.dataset.phase = "menu";
      this.root.classList.remove("is-low-integrity");
      this.menuOverlay.classList.add("is-visible");
      this.endScreen.classList.remove("is-visible");
      this.waveBanner.classList.remove("is-visible");
      this.bugs = null;
      this.resetArenaSurface();
      this.syncMenuStats();
    }

    /** @param {GameMode} mode */
    startMode(mode) {
      this.audio.ensure();
      this.mode = mode;
      this.phase = "playing";
      this.root.dataset.phase = "playing";
      this.root.dataset.mode = mode;
      this.root.classList.remove("is-low-integrity");
      this.menuOverlay.classList.remove("is-visible");
      this.endScreen.classList.remove("is-visible");
      this.aim.style.opacity = "1";
      this.penguin.style.opacity = "1";

      this.score = 0;
      this.combo = 0;
      this.peakCombo = 0;
      this.comboTimer = 0;
      this.shake = 0;
      this.lastFireAt = 0;
      this.player.x = this.viewW * 0.5;
      this.player.y = PLAYER_BOTTOM;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.hopVy = 0;
      this.player.hovering = false;
      this.player.lean = 0;
      this.player.manualUntil = 0;
      this.waveBanner.classList.remove("is-visible", "is-next-ready");
      this.startedAt = performance.now();
      this.resetArenaSurface();
      this.backdropCanvas = FX.buildBackdropCanvas(this.viewW, this.viewH, mode);

      if (mode === "defense") {
        this.modeLabelEl.textContent = "BUG DEFENSE";
        this.primaryLabelEl.textContent = "WAVE";
        this.secondaryLabelEl.textContent = "INTEGRITY";
        this.bugs = new BugDirector({
          viewW: this.viewW,
          viewH: this.viewH,
          isIntactAt: (x, y) => this.isIntactAt(x, y),
          findIntactTarget: (nx, ny) => this.findIntactTarget(nx, ny),
          onBite: (bx, by, angle, r) => this.handleBugBite(bx, by, angle, r),
          onWaveBanner: (title, sub) => this.showWaveBanner(title, sub),
          onWaveClear: (wave, bonus) => this.handleWaveClear(wave, bonus),
        });
        this.audio.waveStart();
      } else {
        this.modeLabelEl.textContent = this.endless ? "CHAOS · ∞" : "CHAOS MODE";
        this.primaryLabelEl.textContent = "TIME";
        this.secondaryLabelEl.textContent = "SHRED";
        this.bugs = null;
      }

      this.updateHud(this.durationMs);
    }

    /**
     * @param {string} title
     * @param {string} sub
     * @param {boolean} [isNextReady]
     */
    showWaveBanner(title, sub, isNextReady = false) {
      this.waveTitleEl.textContent = title;
      this.waveSubEl.textContent = sub;
      this.waveBanner.classList.toggle("is-next-ready", isNextReady);
      this.waveBanner.classList.remove("is-visible");
      void this.waveBanner.offsetWidth;
      this.waveBanner.classList.add("is-visible");
      this.waveBannerTimer = isNextReady ? 3.5 : 2.4;
    }

    /**
     * @param {number} wave
     * @param {number} bonus
     */
    handleWaveClear(wave, bonus) {
      this.score += bonus;
      this.audio.waveClear();
      this.showWaveBanner(
        `WAVE ${wave} CLEARED!`,
        `Next wave in 4s · +${bonus} Bonus & Page Patched`,
        true,
      );
      const rx = this.viewW * (0.25 + Math.random() * 0.45);
      const ry = this.viewH * (0.25 + Math.random() * 0.45);
      this.restoreCircle(rx, ry, 92);
      this.fx.addRepairWave(rx, ry, 110);
      this.fx.addFloater(rx, ry - 20, `+${bonus} WAVE CLEAR`, "#34d399", 1.25);
    }

    triggerNextWaveNow() {
      if (this.phase !== "playing" || this.mode !== "defense" || !this.bugs) return;
      if (this.bugs.skipWaveCooldown()) {
        this.audio.waveStart();
      }
    }

    /**
     * @param {number} bx
     * @param {number} by
     * @param {number} angle
     * @param {number} r
     */
    handleBugBite(bx, by, angle, r) {
      FX.carveBugBite(this.sheetCtx, this.decalCtx, bx, by, angle, r);
      this.markCircleDestroyed(bx, by, r * 0.92);
      this.audio.bugBite(bx, this.viewW);
      this.fx.spawnSparks(bx, by, 3, "#a3e635", 0.35);
    }

    /**
     * @param {number} x
     * @param {number} y
     */
    isIntactAt(x, y) {
      const col = Math.floor(x / CELL);
      const row = Math.floor(y / CELL);
      if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return false;
      return this.grid[row * this.cols + col] === 1;
    }

    /**
     * @param {number} nearX
     * @param {number} nearY
     */
    findIntactTarget(nearX, nearY) {
      const minCol = 2;
      const maxCol = Math.max(minCol, this.cols - 3);
      const minRow = Math.min(this.rows - 1, Math.ceil(84 / CELL));
      const maxRow = Math.max(minRow, Math.floor((this.viewH - 130) / CELL));

      const isSafeCell = (c, r) => {
        if (this.grid[r * this.cols + c] !== 1) return false;
        const x = c * CELL + CELL * 0.5;
        const y = r * CELL + CELL * 0.5;
        if (x > this.viewW - 195 && y > this.viewH - 360) return false;
        return true;
      };

      const startCol = Math.max(minCol, Math.min(maxCol, Math.floor(nearX / CELL)));
      const startRow = Math.max(minRow, Math.min(maxRow, Math.floor(nearY / CELL)));

      // 1. Local ring search
      for (let rad = 1; rad <= 12; rad += 2) {
        for (let step = 0; step < 8; step += 1) {
          const a = (step / 8) * Math.PI * 2;
          const c = Math.max(minCol, Math.min(maxCol, Math.round(startCol + Math.cos(a) * rad)));
          const r = Math.max(minRow, Math.min(maxRow, Math.round(startRow + Math.sin(a) * rad)));
          if (isSafeCell(c, r)) {
            return { x: c * CELL + CELL * 0.5, y: r * CELL + CELL * 0.5 };
          }
        }
      }

      // 2. Random intact probes across safe viewport
      for (let i = 0; i < 45; i += 1) {
        const c = minCol + Math.floor(Math.random() * (maxCol - minCol + 1));
        const r = minRow + Math.floor(Math.random() * (maxRow - minRow + 1));
        if (isSafeCell(c, r)) {
          return { x: c * CELL + CELL * 0.5, y: r * CELL + CELL * 0.5 };
        }
      }
      return {
        x: Math.max(120, Math.min(this.viewW - 220, this.viewW * 0.5)),
        y: Math.max(120, this.viewH * 0.45),
      };
    }

    /**
     * @param {number} cx
     * @param {number} cy
     * @param {number} r
     * @returns {number} newly destroyed cells
     */
    markCircleDestroyed(cx, cy, r) {
      const minCol = Math.max(0, Math.floor((cx - r) / CELL));
      const maxCol = Math.min(this.cols - 1, Math.floor((cx + r) / CELL));
      const minRow = Math.max(0, Math.floor((cy - r) / CELL));
      const maxRow = Math.min(this.rows - 1, Math.floor((cy + r) / CELL));
      const rSq = r * r;
      let newly = 0;
      for (let row = minRow; row <= maxRow; row += 1) {
        const my = row * CELL + CELL * 0.5;
        for (let col = minCol; col <= maxCol; col += 1) {
          const idx = row * this.cols + col;
          if (this.grid[idx] === 0) continue;
          const mx = col * CELL + CELL * 0.5;
          const dx = mx - cx;
          const dy = my - cy;
          if (dx * dx + dy * dy <= rSq) {
            this.grid[idx] = 0;
            this.destroyedCells += 1;
            newly += 1;
          }
        }
      }
      return newly;
    }

    /**
     * Restores intact webpage pixels inside a circle (for Bug Defense Repair Pulses).
     * @param {number} cx
     * @param {number} cy
     * @param {number} r
     */
    restoreCircle(cx, cy, r) {
      const minCol = Math.max(0, Math.floor((cx - r) / CELL));
      const maxCol = Math.min(this.cols - 1, Math.floor((cx + r) / CELL));
      const minRow = Math.max(0, Math.floor((cy - r) / CELL));
      const maxRow = Math.min(this.rows - 1, Math.floor((cy + r) / CELL));
      const rSq = r * r;

      for (let row = minRow; row <= maxRow; row += 1) {
        const my = row * CELL + CELL * 0.5;
        for (let col = minCol; col <= maxCol; col += 1) {
          const idx = row * this.cols + col;
          const mx = col * CELL + CELL * 0.5;
          const dx = mx - cx;
          const dy = my - cy;
          if (dx * dx + dy * dy <= rSq && this.grid[idx] === 0) {
            this.grid[idx] = 1;
            this.destroyedCells = Math.max(0, this.destroyedCells - 1);
          }
        }
      }

      // Restore clean webpage image inside circular clip and wipe decals.
      this.sheetCtx.save();
      this.sheetCtx.beginPath();
      this.sheetCtx.arc(cx, cy, r, 0, Math.PI * 2);
      this.sheetCtx.clip();
      this.sheetCtx.drawImage(this.image, 0, 0, this.viewW, this.viewH);
      this.sheetCtx.restore();

      this.decalCtx.save();
      this.decalCtx.globalCompositeOperation = "destination-out";
      this.decalCtx.beginPath();
      this.decalCtx.arc(cx, cy, r, 0, Math.PI * 2);
      this.decalCtx.fill();
      this.decalCtx.restore();
    }

    /** @param {number} amount */
    bumpCombo(amount = 1) {
      const prevRank = getRankInfo(this.combo).label;
      this.combo += amount;
      if (this.combo > this.peakCombo) this.peakCombo = this.combo;
      this.comboTimer = COMBO_WINDOW_S;
      const nextRank = getRankInfo(this.combo).label;
      if (nextRank !== prevRank) {
        this.audio.comboUp(this.combo / 6);
        this.rankBadgeEl.classList.remove("is-pop");
        void this.rankBadgeEl.offsetWidth;
        this.rankBadgeEl.classList.add("is-pop");
      }
    }

    comboMultiplier() {
      return 1 + Math.min(3, Math.floor(this.combo / 5) * 0.5);
    }

    /** @param {number} basePoints */
    awardPoints(basePoints) {
      const mult = this.comboMultiplier();
      const gained = Math.round(basePoints * mult);
      this.score += gained;
      return gained;
    }

    triggerHitmarker() {
      this.hitmarkerTimer = 0.14;
      this.aim.classList.add("is-hit");
    }

    playerAnchorY() {
      return this.viewH - this.player.y - PENGUIN_FEET_OFFSET;
    }

    muzzleWorld() {
      const ax = this.player.x;
      const ay = this.playerAnchorY();
      const angle = this.player.aimAngle;
      return {
        x: ax + Math.cos(angle) * MUZZLE_LEN,
        y: ay + Math.sin(angle) * MUZZLE_LEN,
      };
    }

    syncAim() {
      const w = WEAPONS[this.weaponId];
      const spread = w.spreadPx + this.crosshairBloom;
      this.aim.style.setProperty("--de-spread", `${Math.round(spread)}px`);
      this.aim.style.transform = `translate3d(${this.pointer.x}px,${this.pointer.y}px,0)`;
    }

    syncPenguin() {
      const facing = this.player.facing;
      const ax = this.player.x;
      const ay = this.playerAnchorY();
      const dx = (this.pointer.x - ax) * facing;
      const dy = this.pointer.y - ay;
      const localAngle = Math.atan2(dy, dx || 0.0001);
      this.player.aimAngle = Math.atan2(
        this.pointer.y - ay,
        this.pointer.x - ax || 0.0001,
      );

      this.penguin.style.transform = `translate3d(${ax}px,${ay}px,0)`;
      this.penguinInner.style.transform = `scaleX(${facing}) rotate(${this.player.lean * facing}deg)`;
      this.penguinWeapon.style.transform = `rotate(${localAngle}rad)`;
      this.penguin.classList.toggle(
        "is-moving",
        Math.abs(this.player.vx) > 25 || this.keys.up || this.keys.down,
      );
    }

    updatePlayer(dt) {
      if (this.phase !== "playing") return;
      const now = performance.now();

      // Horizontal: keyboard override or smooth mouse-following waddle.
      let dir = 0;
      if (this.keys.left) dir -= 1;
      if (this.keys.right) dir += 1;

      let desiredVx = 0;
      if (dir !== 0) {
        this.player.manualUntil = now + 1800;
        desiredVx = dir * PLAYER_SPEED;
      } else if (now > this.player.manualUntil) {
        const followMaxX = Math.max(PLAYER_HALF_W + 40, this.viewW - 205);
        const targetX = Math.max(PLAYER_HALF_W, Math.min(followMaxX, this.pointer.x));
        const dx = targetX - this.player.x;
        if (Math.abs(dx) > 36) {
          desiredVx = Math.sign(dx) * Math.min(460, Math.abs(dx) * 3.8);
        }
      }

      this.player.vx += (desiredVx - this.player.vx) * Math.min(1, dt * 11);
      if (Math.abs(this.player.vx) < 2 && desiredVx === 0) {
        this.player.vx = 0;
      }
      this.player.x = Math.max(
        PLAYER_HALF_W,
        Math.min(this.viewW - PLAYER_HALF_W, this.player.x + this.player.vx * dt),
      );

      // Vertical: W/S jet-hover + Space arcade hop.
      const maxHoverY = Math.max(PLAYER_BOTTOM, this.viewH - 190);
      if (this.keys.up) {
        this.player.manualUntil = now + 1800;
        this.player.hovering = true;
        this.player.hopVy = 0;
        this.player.y = Math.min(maxHoverY, this.player.y + 420 * dt);
      } else if (this.keys.down) {
        this.player.manualUntil = now + 1800;
        this.player.hopVy = 0;
        this.player.y = Math.max(PLAYER_BOTTOM, this.player.y - 460 * dt);
        if (this.player.y <= PLAYER_BOTTOM + 1) {
          this.player.y = PLAYER_BOTTOM;
          this.player.hovering = false;
        }
      } else if (!this.player.hovering && (this.player.hopVy !== 0 || this.player.y > PLAYER_BOTTOM)) {
        this.player.hopVy -= 1800 * dt;
        this.player.y += this.player.hopVy * dt;
        if (this.player.y <= PLAYER_BOTTOM) {
          this.player.y = PLAYER_BOTTOM;
          this.player.hopVy = 0;
        }
      }

      if (this.player.y > PLAYER_BOTTOM + 8 && Math.random() < 0.35) {
        this.fx.spawnSparks(
          this.player.x,
          this.playerAnchorY() + PENGUIN_FEET_OFFSET - 4,
          1,
          "#38bdf8",
          0.3,
        );
      }

      this.player.lean = Math.max(-10, Math.min(10, this.player.vx * 0.018));
      this.player.facing = this.pointer.x >= this.player.x ? 1 : -1;

      if (now - this.lastPenguinThemeAt > 300) {
        this.lastPenguinThemeAt = now;
        this.applyPenguinTheme();
      }
    }

    /** @param {WeaponId} id */
    setWeapon(id) {
      if (this.weaponId === id || !WEAPONS[id]) return;
      this.weaponId = id;
      this.root.dataset.weapon = id;
      this.penguinWeapon.dataset.weapon = id;
      this.penguinWeapon.innerHTML = WEAPON_SVGS[id];
      for (const slot of this.weaponSlots) {
        slot.classList.toggle("is-active", slot.getAttribute("data-weapon") === id);
      }
    }

    onWheel(event) {
      if (this.phase !== "playing") return;
      const idx = WEAPON_ORDER.indexOf(this.weaponId);
      const step = event.deltaY > 0 ? 1 : -1;
      const next = WEAPON_ORDER[(idx + step + WEAPON_ORDER.length) % WEAPON_ORDER.length];
      this.setWeapon(next);
    }

    onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.destroy();
        return;
      }

      if (event.key === "m" || event.key === "M") {
        event.preventDefault();
        event.stopPropagation();
        this.toggleMute();
        return;
      }

      if (this.phase === "menu") {
        if (event.key === "1") {
          event.preventDefault();
          event.stopPropagation();
          this.startMode("destroy");
        } else if (event.key === "2") {
          event.preventDefault();
          event.stopPropagation();
          this.startMode("defense");
        }
        return;
      }

      if (this.phase === "ended") {
        if (event.key === "r" || event.key === "R") {
          event.preventDefault();
          event.stopPropagation();
          this.startMode(this.mode);
        }
        return;
      }

      const moveLeft = event.key === "a" || event.key === "A" || event.key === "ArrowLeft";
      const moveRight = event.key === "d" || event.key === "D" || event.key === "ArrowRight";
      const moveUp = event.key === "w" || event.key === "W" || event.key === "ArrowUp";
      const moveDown = event.key === "s" || event.key === "S" || event.key === "ArrowDown";
      if (moveLeft || moveRight || moveUp || moveDown) {
        event.preventDefault();
        event.stopPropagation();
        if (moveLeft) this.keys.left = true;
        if (moveRight) this.keys.right = true;
        if (moveUp) this.keys.up = true;
        if (moveDown) this.keys.down = true;
        return;
      }

      if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        if (this.player.y <= PLAYER_BOTTOM + 6) {
          this.player.hovering = false;
          this.player.hopVy = 540;
          this.fx.spawnSparks(
            this.player.x,
            this.playerAnchorY() + PENGUIN_FEET_OFFSET,
            6,
            "#fde047",
            0.45,
          );
        } else if (this.player.hovering) {
          this.player.hovering = false;
          this.player.hopVy = 120;
        }
        return;
      }

      if (
        (event.key === "n" || event.key === "N" || event.key === "Enter") &&
        this.mode === "defense" &&
        this.bugs &&
        this.bugs.waveCooldown > 0
      ) {
        event.preventDefault();
        event.stopPropagation();
        this.triggerNextWaveNow();
        return;
      }

      const weaponIdx = Number(event.key) - 1;
      if (weaponIdx >= 0 && weaponIdx < WEAPON_ORDER.length) {
        event.preventDefault();
        event.stopPropagation();
        this.setWeapon(WEAPON_ORDER[weaponIdx]);
      }
    }

    onKeyUp(event) {
      if (event.key === "a" || event.key === "A" || event.key === "ArrowLeft") {
        this.keys.left = false;
      }
      if (event.key === "d" || event.key === "D" || event.key === "ArrowRight") {
        this.keys.right = false;
      }
      if (event.key === "w" || event.key === "W" || event.key === "ArrowUp") {
        this.keys.up = false;
      }
      if (event.key === "s" || event.key === "S" || event.key === "ArrowDown") {
        this.keys.down = false;
      }
    }

    onPointerMove(event) {
      const x = event.clientX;
      const y = event.clientY;
      if (this.phase === "playing" && this.weaponId === "knife" && this.pointer.down) {
        this.applyCutStroke(this.pointer.x, this.pointer.y, x, y);
      } else if (this.phase === "playing" && this.pointer.down && WEAPONS[this.weaponId].kind === "blast") {
        this.tryFire();
      }
      this.pointer.x = x;
      this.pointer.y = y;
    }

    onPointerDown(event) {
      if (this.phase !== "playing" || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest("[data-ui-interactive]")) {
        return;
      }
      this.audio.ensure();
      this.pointer.down = true;
      this.root.setPointerCapture(event.pointerId);
      this.pointer.x = event.clientX;
      this.pointer.y = event.clientY;
      this.syncAim();

      if (this.weaponId === "knife") return;
      if (this.weaponId === "grenade") {
        this.throwGrenade(this.pointer.x, this.pointer.y);
        return;
      }
      if (this.weaponId === "dynamite") {
        this.placeDynamite(this.pointer.x, this.pointer.y);
        return;
      }
      this.tryFire();
    }

    onPointerUp(event) {
      if (event?.pointerId !== undefined && this.root.hasPointerCapture(event.pointerId)) {
        this.root.releasePointerCapture(event.pointerId);
      }
      if (this.phase === "playing" && this.mode === "destroy" && this.weaponId === "knife" && this.pointer.down) {
        this.checkDetachedRegions();
      }
      this.pointer.down = false;
    }

    flashAim() {
      const rapid = WEAPONS[this.weaponId].cooldownMs < 200;
      if (!rapid) {
        this.aim.classList.remove("is-flashing");
        void this.aim.offsetWidth;
      }
      this.aim.classList.add("is-flashing");
      window.setTimeout(() => this.aim.classList.remove("is-flashing"), rapid ? 40 : 90);
    }

    flashMuzzle() {
      this.penguin.classList.remove("is-recoil");
      void this.penguin.offsetWidth;
      this.penguin.classList.add("is-recoil");
      window.setTimeout(() => {
        this.penguin.classList.remove("is-recoil");
      }, 90);
    }

    addShake(amount) {
      const mult = this.reducedMotion ? 0.25 : 1;
      this.shake = Math.min(1.1, this.shake + amount * mult);
    }

    tryFire() {
      if (this.phase !== "playing") return;
      const weapon = WEAPONS[this.weaponId];
      if (weapon.kind !== "blast") return;
      const now = performance.now();
      if (now - this.lastFireAt < weapon.cooldownMs) return;
      this.lastFireAt = now;

      this.addShake(weapon.shake);
      this.crosshairBloom = Math.min(28, this.crosshairBloom + (weapon.id === "uzi" ? 6 : 16));
      this.flashAim();
      this.flashMuzzle();

      const muzzle = this.muzzleWorld();
      this.fx.addMuzzleFlash(
        muzzle.x,
        muzzle.y,
        this.player.aimAngle,
        weapon.id === "uzi" ? 0.72 : 1.15,
      );
      if (weapon.casing) {
        this.fx.spawnCasing(
          muzzle.x - Math.cos(this.player.aimAngle) * 18,
          muzzle.y - Math.sin(this.player.aimAngle) * 18,
          this.player.facing,
          weapon.casing,
        );
      }

      if (weapon.id === "pump") {
        this.pumpSlot.classList.add("is-pumping");
        window.setTimeout(() => this.pumpSlot.classList.remove("is-pumping"), PUMP_ANIM_MS);
        this.audio.pumpBlast(this.pointer.x, this.viewW);
        window.setTimeout(() => this.audio.pumpRack(this.pointer.x, this.viewW), 100);
      } else if (weapon.id === "magnum") {
        this.audio.magnum(this.pointer.x, this.viewW);
      } else if (weapon.id === "uzi") {
        this.audio.uzi(this.pointer.x, this.viewW);
      }

      this.applyBlast(this.pointer.x, this.pointer.y, weapon, muzzle);
    }

    throwGrenade(tx, ty) {
      if (this.phase !== "playing") return;
      const weapon = WEAPONS.grenade;
      const now = performance.now();
      if (now - this.lastFireAt < weapon.cooldownMs) return;
      this.lastFireAt = now;

      const muzzle = this.muzzleWorld();
      this.grenades.push({
        sx: muzzle.x,
        sy: muzzle.y,
        tx,
        ty,
        t: 0,
        duration: GRENADE_FLIGHT_S,
        spin: Math.random() * Math.PI * 2,
      });

      this.audio.grenadeThrow(this.player.x, this.viewW);
      this.penguin.classList.remove("is-throwing");
      void this.penguin.offsetWidth;
      this.penguin.classList.add("is-throwing");
      window.setTimeout(() => this.penguin.classList.remove("is-throwing"), 320);
    }

    placeDynamite(x, y) {
      if (this.phase !== "playing") return;
      if (this.dynamites.length >= MAX_DYNAMITE) return;
      const weapon = WEAPONS.dynamite;
      const now = performance.now();
      if (now - this.lastFireAt < weapon.cooldownMs) return;
      this.lastFireAt = now;

      this.dynamites.push({ x, y, t: 0, tickStep: 0, duration: DYNAMITE_FUSE_S });
      this.audio.dynamitePlace(x, this.viewW);
    }

    detonateAt(x, y, weapon) {
      if (weapon.id === "dynamite") {
        this.audio.dynamiteExplode(x, this.viewW);
      } else {
        this.audio.grenadeExplode(x, this.viewW);
      }
      this.fx.spawnExplosion(x, y, weapon.centerRadius, weapon.id);

      if (!this.reducedMotion) {
        this.povFlash = 0.85;
        this.povPunch = 0.85;
        this.povFlashEl.classList.remove("is-active");
        void this.povFlashEl.offsetWidth;
        this.povFlashEl.classList.add("is-active");
        window.setTimeout(() => this.povFlashEl.classList.remove("is-active"), 280);
      }
      this.addShake(weapon.shake);
      this.applyBlast(x, y, weapon, null);
    }

    /**
     * Handles bug hits & rewards when a pellet, explosion, or slash lands.
     * @param {Array<object>} killed
     * @param {Array<object>} damaged
     * @param {number} cx
     * @param {number} cy
     * @param {boolean} isExplosion
     */
    processBugHits(killed, damaged, cx, cy, isExplosion = false) {
      if (!killed.length && !damaged.length) return;
      this.triggerHitmarker();

      for (const bug of damaged) {
        this.audio.bugHit(bug.x, this.viewW, bug.armored);
        this.fx.spawnSparks(bug.x, bug.y, 7, bug.armored ? "#fde047" : bug.ichor, 0.75);
        if (bug.armored && !isExplosion) {
          this.fx.addFloater(bug.x, bug.y - 16, "ARMOR!", "#fde047", 0.85);
        }
      }

      for (const bug of killed) {
        const isBoss = bug.kind === "queen";
        this.audio.bugSquash(bug.x, this.viewW, isBoss);
        FX.paintIchorSplat(this.sheetCtx, bug.x, bug.y, bug.ichor, isBoss ? 1.7 : 1.0);
        this.fx.spawnColorShards(bug.x, bug.y, bug.ichor, isBoss ? 22 : 10, isBoss ? 1.4 : 1);
        this.fx.spawnSparks(bug.x, bug.y, isBoss ? 22 : 10, bug.accent, 0.9);
        this.bumpCombo(isBoss ? 5 : 1);
        const pts = this.awardPoints(bug.score);
        this.fx.addFloater(
          bug.x,
          bug.y - 18,
          isBoss ? `+${pts} QUEEN SLAIN!` : `+${pts}`,
          isBoss ? "#facc15" : "#86efac",
          isBoss ? 1.35 : 1.0,
        );

        if (isBoss) {
          this.restoreCircle(bug.x, bug.y, 118);
          this.fx.addRepairWave(bug.x, bug.y, 130);
          this.audio.repairPulse(bug.x, this.viewW);
          this.score += 500;
          this.fx.addFloater(bug.x, bug.y - 42, "+500 PAGE REPAIRED!", "#38bdf8", 1.15);
        }
      }
    }

    /**
     * @param {number} cx
     * @param {number} cy
     * @param {typeof WEAPONS.pump} weapon
     * @param {{x:number,y:number} | null} muzzle
     */
    applyBlast(cx, cy, weapon, muzzle) {
      const pellets = [];
      const [prMin, prMax] = weapon.pelletRadius;

      for (let i = 0; i < weapon.pelletCount; i += 1) {
        let px = cx;
        let py = cy;
        if (weapon.spreadRadius > 0) {
          const a = Math.random() * Math.PI * 2;
          const dist = Math.sqrt(Math.random()) * weapon.spreadRadius;
          px += Math.cos(a) * dist;
          py += Math.sin(a) * dist;
        }
        const r = prMin + Math.random() * (prMax - prMin);
        pellets.push({ x: px, y: py, r });
        if (muzzle) {
          this.fx.addTracer(
            muzzle.x,
            muzzle.y,
            px,
            py,
            weapon.tracerColor,
            weapon.id === "magnum" ? 3.5 : 2.1,
          );
        }
      }

      if (weapon.centerRadius > 0) {
        pellets.push({ x: cx, y: cy, r: weapon.centerRadius });
      }

      const isDefense = this.mode === "defense";
      const isExplosion = weapon.kind === "grenade" || weapon.kind === "dynamite";
      let totalKills = 0;

      for (const p of pellets) {
        let holeRadius = p.r;
        let skipHole = false;

        if (isDefense && this.bugs) {
          const res = this.bugs.hitCircle(p.x, p.y, p.r, weapon.damage, isExplosion);
          this.processBugHits(res.killed, res.damaged, p.x, p.y, isExplosion);
          totalKills += res.killed.length;
          if (res.directHit && !isExplosion) {
            // Direct gunfire hit on a bug spares the webpage underneath!
            skipHole = true;
          } else if (!isExplosion) {
            // Missed gunfire in Defense still chips the page slightly.
            holeRadius = Math.max(5, p.r * 0.48);
          }
        }

        const intactAtImpact = this.isIntactAt(p.x, p.y);
        if (!skipHole) {
          FX.carveOrganicHole(this.sheetCtx, this.decalCtx, p.x, p.y, holeRadius, {
            cracks: isDefense && !isExplosion ? Math.min(2, weapon.cracks) : weapon.cracks,
            scorch: weapon.scorch,
          });

          const newlyDestroyed = this.markCircleDestroyed(p.x, p.y, holeRadius * 0.85);
          if (newlyDestroyed > 0 && !isDefense) {
            this.bumpCombo(1);
            const pts = this.awardPoints(newlyDestroyed * weapon.scorePerCell);
            if (weapon.id === "magnum" || isExplosion || newlyDestroyed >= 6) {
              this.fx.addFloater(p.x, p.y - 16, `+${pts}`, "#fef08a", isExplosion ? 1.2 : 0.95);
            }
          }

          if (intactAtImpact) {
            const shardCount = Math.max(2, Math.round(weapon.shardsPerBlast / pellets.length));
            this.fx.spawnShards(
              this.image,
              this.imgScaleX,
              this.imgScaleY,
              this.viewW,
              this.viewH,
              p.x,
              p.y,
              holeRadius,
              shardCount,
              weapon,
            );
          }
        }
        this.fx.spawnSparks(p.x, p.y, isExplosion ? 24 : 5, weapon.tracerColor, isExplosion ? 1.2 : 0.8);
      }

      if (weapon.cracks >= 4) {
        this.audio.glassCrack(cx, this.viewW);
      }
      if (isDefense && totalKills >= 2) {
        this.fx.addFloater(cx, cy - 38, `MULTI-KILL x${totalKills}!`, "#38bdf8", 1.25);
      }
    }

    applyCutStroke(x1, y1, x2, y2) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      if (dist < 2) return;

      this.cutTrails.push({ x1, y1, x2, y2, life: 0.32 });

      const now = performance.now();
      if (now - this.lastSliceSoundAt > 70) {
        this.lastSliceSoundAt = now;
        this.audio.slice(x2, this.viewW);
      }

      if (this.mode === "defense" && this.bugs) {
        // Surgical Katana swipe: slices bugs cleanly with ZERO page damage!
        const res = this.bugs.hitSegment(x1, y1, x2, y2, WEAPONS.knife.damage);
        this.processBugHits(res.killed, res.damaged, x2, y2, false);
        this.fx.spawnSparks(x2, y2, 3, "#e2e8f0", 0.5);
        return;
      }

      this.carveCutLine(x1, y1, x2, y2);
      this.severEdgesAlongLine(x1, y1, x2, y2);
      this.fx.spawnSparks(x2, y2, 2, "#f8fafc", 0.4);
      this.checkDetachedRegions();
    }

    carveCutLine(x1, y1, x2, y2) {
      for (const ctx of [this.sheetCtx, this.decalCtx]) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = CUT_WIDTH;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    severEdgesAlongLine(x1, y1, x2, y2) {
      const minX = Math.min(x1, x2) - CUT_EDGE_PAD;
      const maxX = Math.max(x1, x2) + CUT_EDGE_PAD;
      const minY = Math.min(y1, y2) - CUT_EDGE_PAD;
      const maxY = Math.max(y1, y2) + CUT_EDGE_PAD;
      const dx = x2 - x1;
      const dy = y2 - y1;

      for (let row = 1; row < this.rows; row += 1) {
        const y = row * CELL;
        if (y < minY || y > maxY) continue;
        let segX0;
        let segX1;
        if (Math.abs(dy) < 1e-6) {
          if (Math.abs(y1 - y) > CUT_EDGE_PAD) continue;
          segX0 = Math.min(x1, x2);
          segX1 = Math.max(x1, x2);
        } else {
          const t0 = Math.max(0, Math.min(1, (y - CUT_EDGE_PAD - y1) / dy));
          const t1 = Math.max(0, Math.min(1, (y + CUT_EDGE_PAD - y1) / dy));
          const xa = x1 + t0 * dx;
          const xb = x1 + t1 * dx;
          segX0 = Math.min(xa, xb);
          segX1 = Math.max(xa, xb);
        }
        const colStart = Math.max(0, Math.floor((segX0 - CUT_EDGE_PAD) / CELL));
        const colEnd = Math.min(this.cols - 1, Math.floor((segX1 + CUT_EDGE_PAD) / CELL));
        for (let col = colStart; col <= colEnd; col += 1) {
          this.cutEdges.add(`h:${col}:${row}`);
        }
      }

      for (let col = 1; col < this.cols; col += 1) {
        const x = col * CELL;
        if (x < minX || x > maxX) continue;
        let segY0;
        let segY1;
        if (Math.abs(dx) < 1e-6) {
          if (Math.abs(x1 - x) > CUT_EDGE_PAD) continue;
          segY0 = Math.min(y1, y2);
          segY1 = Math.max(y1, y2);
        } else {
          const t0 = Math.max(0, Math.min(1, (x - CUT_EDGE_PAD - x1) / dx));
          const t1 = Math.max(0, Math.min(1, (x + CUT_EDGE_PAD - x1) / dx));
          const ya = y1 + t0 * dy;
          const yb = y1 + t1 * dy;
          segY0 = Math.min(ya, yb);
          segY1 = Math.max(ya, yb);
        }
        const rowStart = Math.max(0, Math.floor((segY0 - CUT_EDGE_PAD) / CELL));
        const rowEnd = Math.min(this.rows - 1, Math.floor((segY1 + CUT_EDGE_PAD) / CELL));
        for (let row = rowStart; row <= rowEnd; row += 1) {
          this.cutEdges.add(`v:${col}:${row}`);
        }
      }
    }

    isEdgeCut(col, row, dcol, drow) {
      if (dcol === 1) return this.cutEdges.has(`v:${col + 1}:${row}`);
      if (dcol === -1) return this.cutEdges.has(`v:${col}:${row}`);
      if (drow === 1) return this.cutEdges.has(`h:${col}:${row + 1}`);
      if (drow === -1) return this.cutEdges.has(`h:${col}:${row}`);
      return false;
    }

    checkDetachedRegions() {
      const visited = new Uint8Array(this.totalCells);
      const queue = [];

      for (let row = 0; row < this.rows; row += 1) {
        for (let col = 0; col < this.cols; col += 1) {
          const idx = row * this.cols + col;
          if (this.grid[idx] === 0) continue;
          const onBorder =
            col === 0 || row === 0 || col === this.cols - 1 || row === this.rows - 1;
          if (!onBorder) continue;
          visited[idx] = 1;
          queue.push(idx);
        }
      }

      while (queue.length) {
        const idx = queue.pop();
        const col = idx % this.cols;
        const row = (idx - col) / this.cols;
        const nbrs = [
          [col + 1, row, 1, 0],
          [col - 1, row, -1, 0],
          [col, row + 1, 0, 1],
          [col, row - 1, 0, -1],
        ];
        for (const [nc, nr, dc, dr] of nbrs) {
          if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
          if (this.isEdgeCut(col, row, dc, dr)) continue;
          const nIdx = nr * this.cols + nc;
          if (this.grid[nIdx] === 0 || visited[nIdx]) continue;
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      }

      const components = [];
      for (let i = 0; i < this.totalCells; i += 1) {
        if (this.grid[i] === 0 || visited[i]) continue;
        const group = [];
        const compQ = [i];
        visited[i] = 1;
        while (compQ.length) {
          const cIdx = compQ.pop();
          const col = cIdx % this.cols;
          const row = (cIdx - col) / this.cols;
          const ox = col * CELL;
          const oy = row * CELL;
          group.push({
            idx: cIdx,
            ox,
            oy,
            w: Math.min(CELL, this.viewW - ox),
            h: Math.min(CELL, this.viewH - oy),
          });
          const nbrs = [
            [col + 1, row, 1, 0],
            [col - 1, row, -1, 0],
            [col, row + 1, 0, 1],
            [col, row - 1, 0, -1],
          ];
          for (const [nc, nr, dc, dr] of nbrs) {
            if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
            if (this.isEdgeCut(col, row, dc, dr)) continue;
            const nIdx = nr * this.cols + nc;
            if (this.grid[nIdx] === 0 || visited[nIdx]) continue;
            visited[nIdx] = 1;
            compQ.push(nIdx);
          }
        }
        if (group.length) components.push(group);
      }

      for (const group of components) {
        let cx = 0;
        let cy = 0;
        for (const c of group) {
          this.grid[c.idx] = 0;
          this.destroyedCells += 1;
          cx += c.ox + c.w * 0.5;
          cy += c.oy + c.h * 0.5;
        }
        cx /= group.length;
        cy /= group.length;

        const slab = FX.createSlabFromCells(
          this.sheet,
          this.decalCanvas,
          group,
          this.pointer.x,
          this.pointer.y,
        );
        this.fx.addSlab(slab);
        this.bumpCombo(Math.min(5, Math.ceil(group.length / 8)));
        const pts = this.awardPoints(group.length * WEAPONS.knife.scorePerCell);
        this.fx.addFloater(
          cx,
          cy,
          group.length >= 25 ? `MEGA SLICE +${pts}!` : `SLICE +${pts}`,
          "#38bdf8",
          group.length >= 25 ? 1.3 : 1.05,
        );
        this.addShake(Math.min(0.45, group.length * 0.01));
      }
    }

    integrityPct() {
      if (!this.totalCells) return 100;
      const lossRatio = this.destroyedCells / this.totalCells;
      return Math.max(0, Math.round(100 * (1 - lossRatio / 0.35)));
    }

    shredPct() {
      if (!this.totalCells) return 0;
      return Math.min(100, Math.round((this.destroyedCells / this.totalCells) * 100));
    }

    endRound(victory = true) {
      if (this.phase === "ended") return;
      this.phase = "ended";
      this.root.dataset.phase = "ended";
      this.root.classList.remove("is-low-integrity");
      this.pointer.down = false;
      this.audio.roundEnd(victory);

      const rank = getRankInfo(this.peakCombo);
      this.endRankEl.textContent = rank.label;
      this.endRankEl.style.color = rank.color;
      this.finalEl.textContent = this.score.toLocaleString();

      let isRecord = false;
      if (this.mode === "defense") {
        const wave = this.bugs ? this.bugs.wave : 1;
        const kills = this.bugs ? this.bugs.kills : 0;
        if (this.score > this.stats.bestDefenseScore) {
          this.stats.bestDefenseScore = this.score;
          isRecord = true;
        }
        if (wave > this.stats.bestDefenseWave) {
          this.stats.bestDefenseWave = wave;
        }
        this.endKickerEl.textContent = victory ? "DEFENSE SUMMARY" : "BREACH CRITICAL";
        this.endTitleEl.textContent = victory ? "SECTOR DEFENDED" : "PAGE DEVOURED!";
        this.endStatsEl.innerHTML = `
          <div><span>Wave Reached</span><strong>${wave}</strong></div>
          <div><span>Bugs Squashed</span><strong>${kills}</strong></div>
          <div><span>Peak Combo</span><strong>x${Math.max(1, this.peakCombo)}</strong></div>
        `;
      } else {
        const shred = this.shredPct();
        if (this.score > this.stats.bestDestroyScore) {
          this.stats.bestDestroyScore = this.score;
          isRecord = true;
        }
        if (shred > this.stats.bestDestroyShred) {
          this.stats.bestDestroyShred = shred;
        }
        this.endKickerEl.textContent = "ROUND COMPLETE";
        this.endTitleEl.textContent = shred >= 50 ? "TOTAL ANNIHILATION" : "PAGE SHREDDED";
        this.endStatsEl.innerHTML = `
          <div><span>Shredded</span><strong>${shred}%</strong></div>
          <div><span>Peak Combo</span><strong>x${Math.max(1, this.peakCombo)}</strong></div>
          <div><span>Style Rank</span><strong>${rank.label}</strong></div>
        `;
      }

      this.newRecordEl.classList.toggle("is-visible", isRecord && this.score > 0);
      this.snapshotBtn.textContent = "Save Snapshot";
      void saveStats(this.stats);
      this.endScreen.classList.add("is-visible");
    }

    saveSnapshot() {
      const out = document.createElement("canvas");
      out.width = this.viewW;
      out.height = this.viewH;
      const octx = out.getContext("2d");

      if (this.backdropCanvas) {
        octx.drawImage(
          this.backdropCanvas,
          -FX.BACKDROP_PAD,
          -FX.BACKDROP_PAD,
        );
      } else {
        octx.fillStyle = "#080a10";
        octx.fillRect(0, 0, this.viewW, this.viewH);
      }
      octx.drawImage(this.sheet, 0, 0, this.viewW, this.viewH);
      octx.drawImage(this.decalCanvas, 0, 0, this.viewW, this.viewH);
      if (this.bugs) this.bugs.draw(octx);

      const url = out.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `destroy-everything-${Date.now()}.png`;
      a.click();
      this.snapshotBtn.textContent = "Saved PNG!";
      window.clearTimeout(this.snapshotLabelTimer);
      this.snapshotLabelTimer = window.setTimeout(() => {
        this.snapshotBtn.textContent = "Save Snapshot";
      }, 2000);
    }

    tick(ts) {
      if (!this.root.isConnected) return;
      const dt = Math.min(0.033, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      this.syncAim();

      if (this.phase === "playing") {
        const elapsed = ts - this.startedAt;
        const remaining = Math.max(0, this.durationMs - elapsed);

        if (this.mode === "destroy" && !this.endless && remaining <= 0) {
          this.endRound(true);
        } else if (this.mode === "defense" && this.integrityPct() <= 0) {
          this.endRound(false);
        }

        if (this.pointer.down && WEAPONS[this.weaponId].kind === "blast") {
          this.tryFire();
        }

        this.simulate(dt);
        this.syncPenguin();
        this.draw();

        if (ts - this.lastHudAt >= HUD_EVERY_MS) {
          this.lastHudAt = ts;
          this.updateHud(remaining);
        }
      } else {
        this.simulate(dt);
        this.syncPenguin();
        this.draw();
      }

      this.raf = requestAnimationFrame(this.tick);
    }

    simulate(dt) {
      this.updatePlayer(dt);
      this.shake *= Math.pow(0.035, dt);
      this.crosshairBloom = Math.max(0, this.crosshairBloom - dt * 55);
      this.povFlash = Math.max(0, this.povFlash - dt * 3.4);
      this.povPunch = Math.max(0, this.povPunch - dt * 4.5);

      if (this.hitmarkerTimer > 0) {
        this.hitmarkerTimer -= dt;
        if (this.hitmarkerTimer <= 0) {
          this.aim.classList.remove("is-hit");
        }
      }

      if (this.waveBannerTimer > 0 && !(this.bugs && this.bugs.waveCooldown > 0)) {
        this.waveBannerTimer -= dt;
        if (this.waveBannerTimer <= 0) {
          this.waveBanner.classList.remove("is-visible", "is-next-ready");
        }
      }

      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
          this.comboTimer = 0;
        }
      }

      for (let i = this.grenades.length - 1; i >= 0; i -= 1) {
        const g = this.grenades[i];
        g.t += dt;
        g.spin += dt * 15;
        if (g.t >= g.duration) {
          const pose = grenadePose(g);
          this.grenades.splice(i, 1);
          this.detonateAt(pose.x, pose.y, WEAPONS.grenade);
        }
      }

      for (let i = this.dynamites.length - 1; i >= 0; i -= 1) {
        const d = this.dynamites[i];
        d.t += dt;
        const step = Math.floor(d.t * 2.5);
        if (step > d.tickStep && d.t < d.duration) {
          d.tickStep = step;
          this.audio.fuseTick(d.x, this.viewW);
        }
        if (d.t >= d.duration) {
          this.dynamites.splice(i, 1);
          this.detonateAt(d.x, d.y, WEAPONS.dynamite);
        }
      }

      for (let i = this.cutTrails.length - 1; i >= 0; i -= 1) {
        this.cutTrails[i].life -= dt;
        if (this.cutTrails[i].life <= 0) this.cutTrails.splice(i, 1);
      }

      if (this.phase === "playing" && this.mode === "defense" && this.bugs) {
        this.bugs.update(dt);
      }

      this.fx.update(dt, this.viewW, this.viewH, (x) =>
        this.audio.casingClink(x, this.viewW),
      );
    }

    draw() {
      const ctx = this.ctx;
      const sx = (Math.random() - 0.5) * this.shake * 14;
      const sy = (Math.random() - 0.5) * this.shake * 14;
      const punch = this.reducedMotion ? 0 : this.povPunch * 0.045;

      ctx.fillStyle = "#06080d";
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      ctx.save();
      if (punch > 0) {
        ctx.translate(this.viewW * 0.5, this.viewH * 0.5);
        ctx.scale(1 + punch, 1 + punch);
        ctx.translate(-this.viewW * 0.5, -this.viewH * 0.5);
      }
      ctx.translate(sx, sy);

      // 1. Parallax cyber-chassis backdrop visible through jagged holes.
      if (this.backdropCanvas) {
        const normX = this.viewW ? this.pointer.x / this.viewW - 0.5 : 0;
        const normY = this.viewH ? this.pointer.y / this.viewH - 0.5 : 0;
        const px = -FX.BACKDROP_PAD - normX * 26;
        const py = -FX.BACKDROP_PAD - normY * 26;
        ctx.drawImage(this.backdropCanvas, px, py);
      }

      // 2. Intact frozen webpage + painted ichor splatters.
      ctx.drawImage(this.sheet, 0, 0, this.viewW, this.viewH);

      // 3. Spiderweb fractures, scorch halos, and torn beveled rims.
      ctx.drawImage(this.decalCanvas, 0, 0, this.viewW, this.viewH);

      // 4. Live Bug Swarm (Bug Defense mode).
      if (this.bugs) {
        this.bugs.draw(ctx);
      }

      // 5. Katana / Blade slash trails.
      if (this.cutTrails.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (const cut of this.cutTrails) {
          const a = Math.min(1, cut.life * 3.2);
          ctx.strokeStyle =
            this.mode === "defense"
              ? `rgba(56, 189, 248, ${a * 0.85})`
              : `rgba(248, 250, 252, ${a * 0.9})`;
          ctx.lineWidth = 4 * a + 1;
          ctx.beginPath();
          ctx.moveTo(cut.x1, cut.y1);
          ctx.lineTo(cut.x2, cut.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Active flying grenades & ticking dynamite sticks.
      for (const grenade of this.grenades) {
        const pose = grenadePose(grenade);
        const r = 14 * pose.scale;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(grenade.spin);
        ctx.fillStyle = "#4d6b3c";
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#eab308";
        ctx.fillRect(-r * 0.35, -r * 1.35, r * 0.7, r * 0.45);
        ctx.restore();
      }

      for (const stick of this.dynamites) {
        const burn = Math.min(1, stick.t / stick.duration);
        const fuseLeft = 1 - burn;
        const pulse = 0.65 + Math.sin(stick.t * 22) * 0.35;
        ctx.save();
        ctx.translate(stick.x, stick.y);
        // Warning danger ring
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.25 + burn * 0.45 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#991b1b";
        ctx.fillRect(-11, -3, 7, 17);
        ctx.fillRect(4, -3, 7, 17);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(-5, -5, 10, 20);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-12, 3, 24, 4);
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(6, -12 - fuseLeft * 10, 2, -16 - fuseLeft * 14);
        ctx.stroke();
        if (fuseLeft > 0.02) {
          ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
          ctx.beginPath();
          ctx.arc(2, -16 - fuseLeft * 14, 2.5 + pulse * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. All pooled FX (slabs, polygon shards, casings, tracers, muzzle flash, sparks, explosions, repair waves, floaters).
      this.fx.draw(ctx);

      ctx.restore();

      if (this.povFlash > 0 && !this.reducedMotion) {
        ctx.fillStyle = `rgba(255, 145, 65, ${this.povFlash * 0.38})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }
    }

    updateHud(remainingMs) {
      const rank = getRankInfo(this.combo);
      this.rankBadgeEl.textContent = rank.label;
      this.rankBadgeEl.style.setProperty("--de-rank-color", rank.color);
      this.comboEl.textContent = `x${Math.max(1, this.combo)} · ${this.comboMultiplier().toFixed(1)}×`;
      this.comboFillEl.style.width = `${Math.max(0, Math.min(100, (this.comboTimer / COMBO_WINDOW_S) * 100))}%`;
      this.scoreEl.textContent = this.score.toLocaleString();

      if (this.mode === "defense") {
        const integrity = this.integrityPct();
        const wave = this.bugs ? this.bugs.wave : 1;
        this.primaryValEl.textContent = `${wave}`;
        this.bugsValEl.textContent = `${this.bugs ? this.bugs.remainingCount() : 0}`;
        this.secondaryValEl.textContent = `${integrity}%`;
        this.meterFillEl.style.width = `${integrity}%`;
        this.root.classList.toggle("is-low-integrity", integrity < 30);
        if (this.bugs && this.bugs.waveCooldown > 0) {
          this.waveSubEl.textContent = `Next wave in ${Math.ceil(this.bugs.waveCooldown)}s · Page Patched`;
        }
      } else {
        const shred = this.shredPct();
        this.primaryValEl.textContent = this.endless
          ? "∞"
          : (remainingMs / 1000).toFixed(1);
        this.secondaryValEl.textContent = `${shred}%`;
        this.meterFillEl.style.width = `${shred}%`;
      }

      // Update active weapon cooldown bar in rack.
      const now = performance.now();
      const activeWeapon = WEAPONS[this.weaponId];
      for (const slot of this.weaponSlots) {
        const id = slot.getAttribute("data-weapon");
        const fill = slot.querySelector(".de-weapon-cd-fill");
        if (!fill) continue;
        if (id === this.weaponId && activeWeapon.cooldownMs > 0) {
          const pct = Math.min(100, ((now - this.lastFireAt) / activeWeapon.cooldownMs) * 100);
          fill.style.width = `${pct}%`;
        } else {
          fill.style.width = "100%";
        }
      }
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("keydown", this.onKeyDown, true);
      window.removeEventListener("keyup", this.onKeyUp, true);
      window.removeEventListener("pointerup", this.onPointerUp);
      window.removeEventListener("resize", this.onResize);
      this.root.remove();
      if (session === this) session = null;
    }
  }

  window.__destroyEverythingCleanup = () => {
    if (session) session.destroy();
  };

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "DESTROY_EVERYTHING_START") return;
    (async () => {
      try {
        const { imageDataUrl, durationMs } = message.payload || {};
        if (!imageDataUrl) {
          sendResponse({ ok: false });
          return;
        }
        if (session) {
          session.destroy();
        }
        session = new GameSession(imageDataUrl, durationMs || 45_000);
        await session.start();
        sendResponse({ ok: true });
      } catch (error) {
        console.error("[Destroy Everything]", error);
        session?.destroy();
        sendResponse({ ok: false, error: String(error) });
      }
    })();
    return true;
  });
})();
