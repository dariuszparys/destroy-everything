(() => {
  const DE = (window.__DE = window.__DE || {});

  const BACKDROP_PAD = 48;

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  /**
   * Generates an irregular jagged polygon around (cx, cy).
   * @param {number} cx
   * @param {number} cy
   * @param {number} radius
   * @param {number} vertexCount
   * @param {number} roughness
   * @returns {Array<{x:number, y:number}>}
   */
  function createJaggedPolygon(cx, cy, radius, vertexCount = 14, roughness = 0.42) {
    const pts = [];
    const step = (Math.PI * 2) / vertexCount;
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < vertexCount; i += 1) {
      const a = baseAngle + i * step + (Math.random() - 0.5) * step * 0.45;
      // Alternate subtle spikes and inward notches for shattered/torn edges.
      const spike = i % 2 === 0 ? 1 + Math.random() * roughness : 1 - Math.random() * roughness * 0.85;
      const r = Math.max(3, radius * spike);
      pts.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
      });
    }
    return pts;
  }

  /**
   * Builds a pre-rendered parallax cyber-chassis backdrop canvas.
   * @param {number} viewW
   * @param {number} viewH
   * @param {"destroy" | "defense"} mode
   * @returns {HTMLCanvasElement}
   */
  function buildBackdropCanvas(viewW, viewH, mode = "destroy") {
    const w = viewW + BACKDROP_PAD * 2;
    const h = viewH + BACKDROP_PAD * 2;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    const isDefense = mode === "defense";
    const accentPrimary = isDefense ? "#10b981" : "#ff6a3d";
    const accentSecondary = isDefense ? "#38bdf8" : "#38bdf8";

    // Base obsidian depth gradient.
    const bg = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      40,
      w * 0.5,
      h * 0.5,
      Math.hypot(w, h) * 0.6,
    );
    bg.addColorStop(0, isDefense ? "#0d171c" : "#12151f");
    bg.addColorStop(0.6, "#090b11");
    bg.addColorStop(1, "#040508");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle 32px micro-grid.
    ctx.strokeStyle = "rgba(148, 163, 184, 0.095)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // 128px major structural grid + intersection "+" ticks.
    ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ctx.beginPath();
    for (let x = 0; x <= w; x += 128) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += 128) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = isDefense ? "rgba(16, 185, 129, 0.4)" : "rgba(56, 189, 248, 0.36)";
    ctx.beginPath();
    for (let x = 128; x < w; x += 128) {
      for (let y = 128; y < h; y += 128) {
        ctx.moveTo(x - 6, y + 0.5);
        ctx.lineTo(x + 6, y + 0.5);
        ctx.moveTo(x + 0.5, y - 6);
        ctx.lineTo(x + 0.5, y + 6);
      }
    }
    ctx.stroke();

    // Procedural PCB / chassis conduits & glowing nodes.
    const traceCount = Math.max(18, Math.floor((w * h) / 55000));
    for (let i = 0; i < traceCount; i += 1) {
      let x = Math.floor(randRange(40, w - 40) / 32) * 32;
      let y = Math.floor(randRange(40, h - 40) / 32) * 32;
      const isWarm = i % 3 === 0;
      ctx.strokeStyle = isWarm
        ? isDefense
          ? "rgba(16, 185, 129, 0.28)"
          : "rgba(255, 106, 61, 0.28)"
        : "rgba(56, 189, 248, 0.24)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);

      const segs = 3 + Math.floor(Math.random() * 4);
      for (let s = 0; s < segs; s += 1) {
        const dir = Math.floor(Math.random() * 4);
        const len = (1 + Math.floor(Math.random() * 3)) * 32;
        if (dir === 0) x += len;
        else if (dir === 1) x -= len;
        else if (dir === 2) {
          x += len * 0.5;
          y += len * 0.5;
        } else {
          y += len;
        }
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = isWarm ? accentPrimary : accentSecondary;
      ctx.globalAlpha = 0.58;
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Subtle diagonal structural chassis ribs.
    ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
    ctx.lineWidth = 12;
    for (let d = -h; d < w + h; d += 280) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d - h * 0.5, h);
      ctx.stroke();
    }

    return canvas;
  }

  /**
   * Traces a closed polygon path on a 2D context.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<{x:number,y:number}>} pts
   */
  function tracePolygon(ctx, pts) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
  }

  /**
   * Draws radiating spiderweb glass fractures around (cx, cy) onto decalCtx.
   * @param {CanvasRenderingContext2D} decalCtx
   * @param {number} cx
   * @param {number} cy
   * @param {number} radius
   * @param {number} count
   */
  function drawSpiderwebCracks(decalCtx, cx, cy, radius, count) {
    const rays = [];
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i += 1) {
      const a = baseAngle + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const maxLen = radius * randRange(1.85, 3.6);
      const pts = [{ x: cx + Math.cos(a) * radius * 0.55, y: cy + Math.sin(a) * radius * 0.55 }];
      const steps = 3 + Math.floor(Math.random() * 3);
      let curA = a;
      for (let s = 1; s <= steps; s += 1) {
        curA += (Math.random() - 0.5) * 0.36;
        const dist = radius * 0.55 + (maxLen - radius * 0.55) * (s / steps);
        pts.push({
          x: cx + Math.cos(curA) * dist,
          y: cy + Math.sin(curA) * dist,
        });
      }
      rays.push({ pts, angle: curA });

      // Occasional forked sub-crack.
      if (Math.random() < 0.65 && pts.length >= 3) {
        const forkStart = pts[1 + Math.floor(Math.random() * (pts.length - 2))];
        const forkA = curA + (Math.random() < 0.5 ? 1 : -1) * randRange(0.35, 0.78);
        const forkLen = radius * randRange(0.7, 1.45);
        rays.push({
          pts: [
            forkStart,
            {
              x: forkStart.x + Math.cos(forkA) * forkLen * 0.5,
              y: forkStart.y + Math.sin(forkA) * forkLen * 0.5,
            },
            {
              x: forkStart.x + Math.cos(forkA + (Math.random() - 0.5) * 0.25) * forkLen,
              y: forkStart.y + Math.sin(forkA + (Math.random() - 0.5) * 0.25) * forkLen,
            },
          ],
          angle: forkA,
        });
      }
    }

    // Concentric spiderweb rings connecting adjacent rays near the impact.
    if (count >= 5) {
      const ringCount = count >= 8 ? 2 : 1;
      for (let rIdx = 0; rIdx < ringCount; rIdx += 1) {
        const ringR = radius * (1.28 + rIdx * 0.52);
        decalCtx.save();
        decalCtx.strokeStyle = "rgba(10, 14, 22, 0.45)";
        decalCtx.lineWidth = 1;
        decalCtx.beginPath();
        for (let i = 0; i < count; i += 1) {
          const a = baseAngle + (i / count) * Math.PI * 2;
          const x = cx + Math.cos(a) * ringR;
          const y = cy + Math.sin(a) * ringR;
          if (i === 0) decalCtx.moveTo(x, y);
          else decalCtx.lineTo(x, y);
        }
        decalCtx.closePath();
        decalCtx.stroke();
        decalCtx.restore();
      }
    }

    // Two-pass fractures: dark shadow crack + offset bright glass specular edge.
    decalCtx.save();
    decalCtx.lineCap = "round";
    decalCtx.lineJoin = "round";

    decalCtx.strokeStyle = "rgba(6, 10, 18, 0.72)";
    decalCtx.lineWidth = 1.45;
    for (const ray of rays) {
      decalCtx.beginPath();
      decalCtx.moveTo(ray.pts[0].x, ray.pts[0].y);
      for (let i = 1; i < ray.pts.length; i += 1) {
        decalCtx.lineTo(ray.pts[i].x, ray.pts[i].y);
      }
      decalCtx.stroke();
    }

    decalCtx.strokeStyle = "rgba(225, 244, 255, 0.62)";
    decalCtx.lineWidth = 0.85;
    for (const ray of rays) {
      decalCtx.beginPath();
      decalCtx.moveTo(ray.pts[0].x + 0.8, ray.pts[0].y + 0.8);
      for (let i = 1; i < ray.pts.length; i += 1) {
        decalCtx.lineTo(ray.pts[i].x + 0.8, ray.pts[i].y + 0.8);
      }
      decalCtx.stroke();
    }
    decalCtx.restore();
  }

  /**
   * Carves an organic jagged hole out of sheetCtx and decalCtx, leaving scorch,
   * spiderweb cracks, and a torn physical rim around the perimeter.
   * @param {CanvasRenderingContext2D} sheetCtx
   * @param {CanvasRenderingContext2D} decalCtx
   * @param {number} cx
   * @param {number} cy
   * @param {number} radius
   * @param {{cracks?:number,scorch?:number,vertices?:number,roughness?:number,rimColor?:string,highlight?:string}} [opts]
   */
  function carveOrganicHole(sheetCtx, decalCtx, cx, cy, radius, opts = {}) {
    const cracks = opts.cracks ?? 5;
    const scorch = opts.scorch ?? 0.55;
    const vertices = opts.vertices ?? Math.max(10, Math.min(24, Math.round(radius * 0.45 + 7)));
    const roughness = opts.roughness ?? 0.42;
    const poly = createJaggedPolygon(cx, cy, radius, vertices, roughness);

    // 1. Scorch / soot halo on decal layer.
    if (scorch > 0) {
      const scorchR = radius * (1.85 + scorch * 0.85);
      decalCtx.save();
      const grad = decalCtx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, scorchR);
      grad.addColorStop(0, `rgba(10, 8, 8, ${Math.min(0.88, 0.58 * scorch)})`);
      grad.addColorStop(0.55, `rgba(28, 18, 12, ${Math.min(0.55, 0.34 * scorch)})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      decalCtx.fillStyle = grad;
      decalCtx.beginPath();
      decalCtx.arc(cx, cy, scorchR, 0, Math.PI * 2);
      decalCtx.fill();
      decalCtx.restore();
    }

    // 2. Spiderweb glass cracks radiating out from the hole.
    if (cracks > 0) {
      drawSpiderwebCracks(decalCtx, cx, cy, radius, cracks);
    }

    // 3. Torn beveled rim around the jagged cutout.
    decalCtx.save();
    tracePolygon(decalCtx, poly);
    decalCtx.lineJoin = "miter";
    decalCtx.strokeStyle = opts.rimColor || "rgba(12, 14, 20, 0.88)";
    decalCtx.lineWidth = Math.max(2.5, Math.min(6, radius * 0.14));
    decalCtx.stroke();

    decalCtx.translate(1.2, 1.2);
    tracePolygon(decalCtx, poly);
    decalCtx.strokeStyle = opts.highlight || "rgba(235, 245, 255, 0.38)";
    decalCtx.lineWidth = 1.2;
    decalCtx.stroke();
    decalCtx.restore();

    // 4. Cut the jagged interior out of BOTH the frozen webpage and decal layers.
    for (const ctx of [sheetCtx, decalCtx]) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      tracePolygon(ctx, poly);
      ctx.fillStyle = "#000";
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Carves an organic serrated bug bite mark out of sheetCtx and decalCtx.
   * @param {CanvasRenderingContext2D} sheetCtx
   * @param {CanvasRenderingContext2D} decalCtx
   * @param {number} cx
   * @param {number} cy
   * @param {number} angle
   * @param {number} radius
   */
  function carveBugBite(sheetCtx, decalCtx, cx, cy, angle, radius) {
    const pts = [];
    const count = 12;
    for (let i = 0; i < count; i += 1) {
      const a = angle + (i / count) * Math.PI * 2;
      const tooth = i % 2 === 0 ? 1.15 : 0.72;
      const elongate = Math.abs(Math.cos(a - angle)) * 0.25 + 0.85;
      const r = Math.max(2.5, radius * tooth * elongate);
      pts.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
      });
    }

    decalCtx.save();
    tracePolygon(decalCtx, pts);
    decalCtx.strokeStyle = "rgba(18, 28, 12, 0.72)";
    decalCtx.lineWidth = 2.2;
    decalCtx.stroke();
    decalCtx.restore();

    for (const ctx of [sheetCtx, decalCtx]) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      tracePolygon(ctx, pts);
      ctx.fillStyle = "#000";
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Paints organic neon ichor splatter directly onto intact webpage pixels (source-atop).
   * @param {CanvasRenderingContext2D} sheetCtx
   * @param {number} cx
   * @param {number} cy
   * @param {string} color
   * @param {number} scale
   */
  function paintIchorSplat(sheetCtx, cx, cy, color = "#39ff14", scale = 1) {
    sheetCtx.save();
    sheetCtx.globalCompositeOperation = "source-atop";
    sheetCtx.fillStyle = color;

    // Central irregular splat.
    sheetCtx.globalAlpha = 0.72;
    const core = createJaggedPolygon(cx, cy, 12 * scale, 9, 0.48);
    tracePolygon(sheetCtx, core);
    sheetCtx.fill();

    // Directional splatter droplets.
    const drops = Math.min(12, Math.round(7 * scale));
    for (let i = 0; i < drops; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const d = randRange(10, 32) * scale;
      const r = randRange(1.8, 5.2) * scale;
      sheetCtx.globalAlpha = randRange(0.42, 0.78);
      sheetCtx.beginPath();
      sheetCtx.ellipse(
        cx + Math.cos(a) * d,
        cy + Math.sin(a) * d,
        r * 1.35,
        r * 0.85,
        a,
        0,
        Math.PI * 2,
      );
      sheetCtx.fill();
    }
    sheetCtx.restore();
  }

  /**
   * Builds a detached tumbling webpage slab from an arbitrary connected set of cells.
   * @param {HTMLCanvasElement} sheetCanvas
   * @param {HTMLCanvasElement} decalCanvas
   * @param {Array<{ox:number,oy:number,w:number,h:number}>} cells
   * @param {number} cx
   * @param {number} cy
   * @returns {object | null}
   */
  function createSlabFromCells(sheetCanvas, decalCanvas, cells, cx, cy) {
    if (!cells.length) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of cells) {
      if (c.ox < minX) minX = c.ox;
      if (c.oy < minY) minY = c.oy;
      if (c.ox + c.w > maxX) maxX = c.ox + c.w;
      if (c.oy + c.h > maxY) maxY = c.oy + c.h;
    }

    const w = Math.max(1, Math.ceil(maxX - minX));
    const h = Math.max(1, Math.ceil(maxY - minY));
    const slabCanvas = document.createElement("canvas");
    slabCanvas.width = w;
    slabCanvas.height = h;
    const sctx = slabCanvas.getContext("2d");

    const sheetCtx = sheetCanvas.getContext("2d");
    const decalCtx = decalCanvas.getContext("2d");
    const dprX = sheetCanvas.width / (sheetCanvas.clientWidth || parseFloat(sheetCanvas.style.width) || sheetCanvas.width);
    const dprY = sheetCanvas.height / (sheetCanvas.clientHeight || parseFloat(sheetCanvas.style.height) || sheetCanvas.height);

    // Clip strictly to the detached cells and copy both intact pixels and scorched decals.
    sctx.save();
    sctx.beginPath();
    for (const c of cells) {
      sctx.rect(c.ox - minX, c.oy - minY, c.w + 0.5, c.h + 0.5);
    }
    sctx.clip();
    sctx.drawImage(
      sheetCanvas,
      minX * dprX,
      minY * dprY,
      w * dprX,
      h * dprY,
      0,
      0,
      w,
      h,
    );
    sctx.drawImage(
      decalCanvas,
      minX * dprX,
      minY * dprY,
      w * dprX,
      h * dprY,
      0,
      0,
      w,
      h,
    );
    sctx.restore();

    // Clear those exact cells out of sheet & decal canvases.
    for (const ctx of [sheetCtx, decalCtx]) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      for (const c of cells) {
        ctx.rect(c.ox, c.oy, c.w + 0.5, c.h + 0.5);
      }
      ctx.fill();
      ctx.restore();
    }

    const midX = minX + w / 2;
    const midY = minY + h / 2;
    const angle = Math.atan2(midY - cy, midX - cx) + (Math.random() - 0.5) * 0.5;
    const speed = randRange(180, 380);
    return {
      canvas: slabCanvas,
      x: midX,
      y: midY,
      w,
      h,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - randRange(140, 260),
      rot: 0,
      vr: (Math.random() - 0.5) * 6,
      flip: 0,
      vflip: randRange(2, 4.5),
    };
  }

  class FXManager {
    constructor() {
      /** @type {Array<object>} */
      this.shards = [];
      /** @type {Array<object>} */
      this.slabs = [];
      /** @type {Array<object>} */
      this.tracers = [];
      /** @type {Array<object>} */
      this.casings = [];
      /** @type {Array<object>} */
      this.muzzleFlashes = [];
      /** @type {Array<object>} */
      this.sparks = [];
      /** @type {Array<object>} */
      this.explosions = [];
      /** @type {Array<object>} */
      this.craterGlows = [];
      /** @type {Array<object>} */
      this.repairWaves = [];
      /** @type {Array<object>} */
      this.floaters = [];
    }

    clear() {
      this.shards.length = 0;
      this.slabs.length = 0;
      this.tracers.length = 0;
      this.casings.length = 0;
      this.muzzleFlashes.length = 0;
      this.sparks.length = 0;
      this.explosions.length = 0;
      this.craterGlows.length = 0;
      this.repairWaves.length = 0;
      this.floaters.length = 0;
    }

    /**
     * Spawns jagged polygon webpage shards from an impact point.
     * @param {HTMLImageElement} image
     * @param {number} imgScaleX
     * @param {number} imgScaleY
     * @param {number} viewW
     * @param {number} viewH
     * @param {number} cx
     * @param {number} cy
     * @param {number} radius
     * @param {number} count
     * @param {{knockback:[number,number],lift:[number,number]}} weapon
     */
    spawnShards(image, imgScaleX, imgScaleY, viewW, viewH, cx, cy, radius, count, weapon) {
      for (let i = 0; i < count; i += 1) {
        if (this.shards.length >= 260) {
          this.shards.shift();
        }
        const a = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * radius * 0.9;
        const ox = Math.max(0, Math.min(viewW - 4, cx + Math.cos(a) * dist));
        const oy = Math.max(0, Math.min(viewH - 4, cy + Math.sin(a) * dist));

        const size = randRange(9, Math.max(18, Math.min(34, radius * 0.55)));
        const verts = Math.random() < 0.55 ? 3 : 4;
        const pts = [];
        const baseA = Math.random() * Math.PI * 2;
        for (let v = 0; v < verts; v += 1) {
          const va = baseA + (v / verts) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
          const vr = size * randRange(0.55, 1.15);
          pts.push({ x: Math.cos(va) * vr, y: Math.sin(va) * vr });
        }

        const outAngle = Math.atan2(oy - cy, ox - cx) + (Math.random() - 0.5) * 0.9;
        const speed = randRange(weapon.knockback[0], weapon.knockback[1]);
        const lift = randRange(weapon.lift[0], weapon.lift[1]);

        this.shards.push({
          image,
          sx: Math.max(0, (ox - size) * imgScaleX),
          sy: Math.max(0, (oy - size) * imgScaleY),
          sw: Math.max(4, size * 2 * imgScaleX),
          sh: Math.max(4, size * 2 * imgScaleY),
          size,
          pts,
          x: ox,
          y: oy,
          vx: Math.cos(outAngle) * speed,
          vy: Math.sin(outAngle) * speed - lift,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 18,
          flip: Math.random() * Math.PI,
          vflip: randRange(5, 14),
          bounced: false,
          life: randRange(1.2, 2.2),
        });
      }
    }

    /**
     * Spawns non-webpage debris shards (e.g., chitin/carapace fragments for bugs).
     * @param {number} cx
     * @param {number} cy
     * @param {string} color
     * @param {number} count
     * @param {number} scale
     */
    spawnColorShards(cx, cy, color, count = 10, scale = 1) {
      for (let i = 0; i < count; i += 1) {
        if (this.shards.length >= 260) this.shards.shift();
        const size = randRange(4, 9) * scale;
        const pts = [
          { x: -size, y: -size * 0.5 },
          { x: size * 0.9, y: -size * 0.3 },
          { x: size * 0.2, y: size },
        ];
        const a = Math.random() * Math.PI * 2;
        const sp = randRange(180, 520) * scale;
        this.shards.push({
          color,
          size,
          pts,
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - randRange(140, 320),
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 22,
          flip: Math.random() * Math.PI,
          vflip: randRange(6, 16),
          bounced: false,
          life: randRange(0.7, 1.3),
        });
      }
    }

    /** @param {object} slab */
    addSlab(slab) {
      if (!slab) return;
      if (this.slabs.length >= 24) this.slabs.shift();
      this.slabs.push(slab);
    }

    addTracer(x1, y1, x2, y2, color = "#ff9b54", width = 2.6) {
      if (this.tracers.length >= 48) this.tracers.shift();
      this.tracers.push({ x1, y1, x2, y2, color, width, life: 0.09, maxLife: 0.09 });
    }

    addMuzzleFlash(x, y, angle, scale = 1) {
      if (this.muzzleFlashes.length >= 16) this.muzzleFlashes.shift();
      this.muzzleFlashes.push({ x, y, angle, scale, life: 0.07, maxLife: 0.07 });
    }

    /**
     * @param {number} x
     * @param {number} y
     * @param {number} facing
     * @param {"brass" | "hull"} kind
     */
    spawnCasing(x, y, facing, kind = "brass") {
      if (this.casings.length >= 80) this.casings.shift();
      const ejectDir = -facing;
      this.casings.push({
        x,
        y,
        vx: ejectDir * randRange(130, 250) + (Math.random() - 0.5) * 60,
        vy: -randRange(260, 440),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 26,
        kind,
        bounces: 0,
        life: 1.6,
      });
    }

    /**
     * @param {number} x
     * @param {number} y
     * @param {number} count
     * @param {string} [color]
     * @param {number} [speedScale]
     */
    spawnSparks(x, y, count = 12, color = "#ffae42", speedScale = 1) {
      for (let i = 0; i < count; i += 1) {
        if (this.sparks.length >= 200) this.sparks.shift();
        const a = Math.random() * Math.PI * 2;
        const speed = randRange(180, 620) * speedScale;
        const life = randRange(0.18, 0.45);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - randRange(60, 200),
          color,
          life,
          maxLife: life,
        });
      }
    }

    /**
     * @param {number} x
     * @param {number} y
     * @param {number} radius
     * @param {"grenade" | "dynamite"} kind
     */
    spawnExplosion(x, y, radius, kind = "grenade") {
      const isBig = kind === "dynamite";
      const fireCount = isBig ? 48 : 32;
      const smokeCount = isBig ? 22 : 14;

      this.explosions.push({
        kind: "ring",
        x,
        y,
        r: radius * 1.55,
        life: isBig ? 0.58 : 0.42,
        maxLife: isBig ? 0.58 : 0.42,
      });
      this.explosions.push({
        kind: "ring",
        x,
        y,
        r: radius * 1.1,
        life: isBig ? 0.36 : 0.26,
        maxLife: isBig ? 0.36 : 0.26,
      });

      for (let i = 0; i < fireCount; i += 1) {
        if (this.explosions.length >= 160) break;
        const a = Math.random() * Math.PI * 2;
        const sp = randRange(50, isBig ? 290 : 210);
        const life = randRange(0.28, isBig ? 0.72 : 0.52);
        this.explosions.push({
          kind: "fire",
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 24,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - randRange(40, 140),
          size: randRange(10, isBig ? 34 : 24),
          life,
          maxLife: life,
        });
      }

      for (let i = 0; i < smokeCount; i += 1) {
        if (this.explosions.length >= 180) break;
        const a = Math.random() * Math.PI * 2;
        const sp = randRange(25, 110);
        const life = randRange(0.65, 1.25);
        this.explosions.push({
          kind: "smoke",
          x: x + (Math.random() - 0.5) * 36,
          y: y + (Math.random() - 0.5) * 30,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.5 - randRange(25, 65),
          size: randRange(18, 42),
          life,
          maxLife: life,
        });
      }

      if (this.craterGlows.length >= 16) this.craterGlows.shift();
      this.craterGlows.push({
        x,
        y,
        r: radius * 0.92,
        life: isBig ? 1.6 : 1.1,
        maxLife: isBig ? 1.6 : 1.1,
      });
    }

    addRepairWave(x, y, maxR = 130) {
      this.repairWaves.push({ x, y, maxR, life: 0.55, maxLife: 0.55 });
    }

    /**
     * @param {number} x
     * @param {number} y
     * @param {string} text
     * @param {string} [color]
     * @param {number} [scale]
     */
    addFloater(x, y, text, color = "#fef08a", scale = 1) {
      if (this.floaters.length >= 24) this.floaters.shift();
      this.floaters.push({
        x,
        y,
        vy: -72,
        text,
        color,
        scale,
        life: 0.9,
        maxLife: 0.9,
      });
    }

    /**
     * Updates all active FX particles.
     * @param {number} dt
     * @param {number} viewW
     * @param {number} viewH
     * @param {((x:number) => void)} [onCasingBounce]
     */
    update(dt, viewW, viewH, onCasingBounce) {
      const gravity = 2200;

      for (let i = this.shards.length - 1; i >= 0; i -= 1) {
        const s = this.shards[i];
        s.life -= dt;
        s.vy += gravity * dt;
        s.vx *= 0.995;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;
        s.flip += s.vflip * dt;
        if (!s.bounced && s.y > viewH - 10 && s.vy > 80) {
          s.y = viewH - 10;
          s.vy = -s.vy * 0.36;
          s.vx *= 0.72;
          s.bounced = true;
        }
        if (s.life <= 0 || s.y > viewH + 140 || s.x < -180 || s.x > viewW + 180) {
          this.shards.splice(i, 1);
        }
      }

      for (let i = this.slabs.length - 1; i >= 0; i -= 1) {
        const b = this.slabs[i];
        b.vy += gravity * 0.85 * dt;
        b.vx *= 0.995;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vr * dt;
        b.flip += b.vflip * dt;
        if (b.y - b.h > viewH + 160) {
          this.slabs.splice(i, 1);
        }
      }

      for (let i = this.tracers.length - 1; i >= 0; i -= 1) {
        this.tracers[i].life -= dt;
        if (this.tracers[i].life <= 0) this.tracers.splice(i, 1);
      }

      for (let i = this.muzzleFlashes.length - 1; i >= 0; i -= 1) {
        this.muzzleFlashes[i].life -= dt;
        if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
      }

      for (let i = this.casings.length - 1; i >= 0; i -= 1) {
        const c = this.casings[i];
        c.life -= dt;
        c.vy += 1750 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vr * dt;
        if (c.y >= viewH - 8 && c.vy > 0) {
          c.y = viewH - 8;
          c.vy = -c.vy * 0.45;
          c.vx *= 0.7;
          c.vr *= 0.75;
          c.bounces += 1;
          if (c.bounces === 1 && onCasingBounce) {
            onCasingBounce(c.x);
          }
        }
        if (c.life <= 0 || c.x < -80 || c.x > viewW + 80) {
          this.casings.splice(i, 1);
        }
      }

      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const sp = this.sparks[i];
        sp.life -= dt;
        sp.vy += 980 * dt;
        sp.vx *= Math.pow(0.92, dt * 60);
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }

      for (let i = this.explosions.length - 1; i >= 0; i -= 1) {
        const ex = this.explosions[i];
        ex.life -= dt;
        if (ex.kind === "fire") {
          ex.vy -= 180 * dt;
          ex.vx *= Math.pow(0.91, dt * 60);
          ex.x += ex.vx * dt;
          ex.y += ex.vy * dt;
        } else if (ex.kind === "smoke") {
          ex.vy -= 45 * dt;
          ex.vx *= Math.pow(0.95, dt * 60);
          ex.size += 22 * dt;
          ex.x += ex.vx * dt;
          ex.y += ex.vy * dt;
        }
        if (ex.life <= 0) this.explosions.splice(i, 1);
      }

      for (let i = this.craterGlows.length - 1; i >= 0; i -= 1) {
        this.craterGlows[i].life -= dt;
        if (this.craterGlows[i].life <= 0) this.craterGlows.splice(i, 1);
      }

      for (let i = this.repairWaves.length - 1; i >= 0; i -= 1) {
        this.repairWaves[i].life -= dt;
        if (this.repairWaves[i].life <= 0) this.repairWaves.splice(i, 1);
      }

      for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
        const f = this.floaters[i];
        f.life -= dt;
        f.y += f.vy * dt;
        f.vy *= 0.94;
        if (f.life <= 0) this.floaters.splice(i, 1);
      }
    }

    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx) {
      // Lingering hot crater rim embers.
      for (const glow of this.craterGlows) {
        const a = Math.max(0, glow.life / glow.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(glow.x, glow.y, glow.r * 0.45, glow.x, glow.y, glow.r * 1.15);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.65, `rgba(255, 110, 30, ${a * 0.35})`);
        g.addColorStop(0.85, `rgba(255, 65, 15, ${a * 0.22})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(glow.x, glow.y, glow.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Detached knife-cut webpage slabs.
      for (const b of this.slabs) {
        const flutter = 0.4 + 0.6 * Math.abs(Math.cos(b.flip));
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.scale(1, flutter);
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 12;
        ctx.drawImage(b.canvas, -b.w / 2, -b.h / 2);
        ctx.restore();
      }

      // Irregular polygonal shards (webpage & bug chitin).
      for (const s of this.shards) {
        const flutter = 0.35 + 0.65 * Math.abs(Math.cos(s.flip));
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.scale(1, flutter);
        ctx.globalAlpha = Math.min(1, s.life * 1.8);

        tracePolygon(ctx, s.pts);
        ctx.save();
        ctx.clip();
        if (s.image) {
          ctx.drawImage(
            s.image,
            s.sx,
            s.sy,
            s.sw,
            s.sh,
            -s.size,
            -s.size,
            s.size * 2,
            s.size * 2,
          );
        } else {
          ctx.fillStyle = s.color || "#39ff14";
          ctx.fillRect(-s.size, -s.size, s.size * 2, s.size * 2);
        }
        ctx.restore();

        // Crisp torn edge + specular edge glint when tumbling.
        ctx.strokeStyle = flutter < 0.5 ? "rgba(255, 255, 255, 0.55)" : "rgba(10, 12, 18, 0.68)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // Ejected brass casings & shotgun hulls.
      for (const c of this.casings) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = Math.min(1, c.life * 2);
        if (c.kind === "hull") {
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(-4.5, -2.1, 6.5, 4.2);
          ctx.fillStyle = "#facc15";
          ctx.fillRect(2, -2.1, 2.5, 4.2);
        } else {
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(-3.5, -1.3, 7, 2.6);
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(-2, -1, 3, 0.9);
        }
        ctx.restore();
      }

      // Bullet tracer streaks.
      for (const t of this.tracers) {
        const a = Math.max(0, t.life / t.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        ctx.strokeStyle = t.color;
        ctx.globalAlpha = a * 0.7;
        ctx.lineWidth = t.width * 2.2;
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = a;
        ctx.lineWidth = Math.max(1, t.width * 0.75);
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Muzzle starbursts.
      for (const mf of this.muzzleFlashes) {
        const a = Math.max(0, mf.life / mf.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(mf.x, mf.y);
        ctx.rotate(mf.angle);
        ctx.scale(mf.scale * (0.7 + a * 0.5), mf.scale * (0.7 + a * 0.5));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#ffedd5";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(26, -6);
        ctx.lineTo(14, 0);
        ctx.lineTo(26, 6);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(255, 130, 45, 0.85)";
        ctx.beginPath();
        ctx.arc(4, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Velocity-aligned glowing sparks.
      if (this.sparks.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (const sp of this.sparks) {
          const a = Math.max(0, sp.life / sp.maxLife);
          ctx.globalAlpha = a;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - sp.vx * 0.025, sp.y - sp.vy * 0.025);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Explosions: smoke first, then additive fire + shockwave rings.
      for (const ex of this.explosions) {
        if (ex.kind !== "smoke") continue;
        const a = Math.max(0, ex.life / ex.maxLife);
        ctx.save();
        ctx.fillStyle = `rgba(60, 56, 52, ${a * 0.34})`;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const ex of this.explosions) {
        if (ex.kind === "smoke") continue;
        const a = Math.max(0, ex.life / ex.maxLife);
        if (ex.kind === "ring") {
          const progress = 1 - a;
          const r = ex.r * (0.15 + progress * 0.85);
          ctx.strokeStyle = `rgba(255, 155, 70, ${a * 0.85})`;
          ctx.lineWidth = 2 + (1 - progress) * 10;
          ctx.beginPath();
          ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ex.kind === "fire") {
          const r = ex.size * (0.45 + a * 0.65);
          ctx.fillStyle = `rgba(255, ${Math.floor(75 + a * 140)}, 25, ${a * 0.78})`;
          ctx.beginPath();
          ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Repair pulse holographic waves.
      for (const rw of this.repairWaves) {
        const progress = 1 - rw.life / rw.maxLife;
        const r = rw.maxR * progress;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(16, 185, 129, ${(1 - progress) * 0.9})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(rw.x, rw.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(56, 189, 248, ${(1 - progress) * 0.18})`;
        ctx.fill();
        ctx.restore();
      }

      // Floating score/status callouts.
      if (this.floaters.length) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const f of this.floaters) {
          const a = Math.min(1, (f.life / f.maxLife) * 1.6);
          const pop = 1 + Math.max(0, 1 - (f.maxLife - f.life) * 8) * 0.35;
          ctx.globalAlpha = a;
          ctx.font = `800 ${Math.round(14 * f.scale * pop)}px "IBM Plex Mono", "SF Mono", monospace`;
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(8, 10, 16, 0.88)";
          ctx.strokeText(f.text, f.x, f.y);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
        }
        ctx.restore();
      }
    }
  }

  DE.FX = {
    BACKDROP_PAD,
    buildBackdropCanvas,
    createJaggedPolygon,
    carveOrganicHole,
    carveBugBite,
    paintIchorSplat,
    createSlabFromCells,
    FXManager,
  };
})();
