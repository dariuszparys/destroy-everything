(() => {
  const DE = (window.__DE = window.__DE || {});

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-6) {
      const dx = px - x1;
      const dy = py - y1;
      return dx * dx + dy * dy;
    }
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
    const cx = x1 + t * vx;
    const cy = y1 + t * vy;
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy;
  }

  const BUG_DEFS = {
    mite: {
      kind: "mite",
      label: "Chomp Beetle",
      r: 14,
      hp: 1,
      armored: false,
      speedMin: 115,
      speedMax: 148,
      biteR: 12,
      biteInterval: 0.65,
      score: 100,
      ichor: "#4ade80",
      carapaceA: "#65a30d",
      carapaceB: "#14532d",
      accent: "#bef264",
    },
    scarab: {
      kind: "scarab",
      label: "Dash Scarab",
      r: 13,
      hp: 1,
      armored: false,
      speedMin: 145,
      speedMax: 185,
      biteR: 11,
      biteInterval: 0.55,
      score: 140,
      ichor: "#c084fc",
      carapaceA: "#9333ea",
      carapaceB: "#1e1b4b",
      accent: "#38bdf8",
    },
    goliath: {
      kind: "goliath",
      label: "Armored Stag",
      r: 24,
      hp: 5,
      armored: true,
      speedMin: 62,
      speedMax: 78,
      biteR: 20,
      biteInterval: 0.85,
      score: 350,
      ichor: "#fb7185",
      carapaceA: "#b45309",
      carapaceB: "#450a0a",
      accent: "#fbbf24",
    },
    queen: {
      kind: "queen",
      label: "Brood Queen",
      r: 30,
      hp: 12,
      armored: true,
      speedMin: 48,
      speedMax: 60,
      biteR: 25,
      biteInterval: 0.9,
      score: 800,
      ichor: "#facc15",
      carapaceA: "#334155",
      carapaceB: "#090d16",
      accent: "#facc15",
    },
  };

  class BugDirector {
    /**
     * @param {{
     *  viewW: number,
     *  viewH: number,
     *  isIntactAt: (x:number,y:number)=>boolean,
     *  findIntactTarget: (nearX:number,nearY:number)=>{x:number,y:number}|null,
     *  onBite: (x:number,y:number,angle:number,r:number)=>void,
     *  onWaveBanner: (title:string, sub:string)=>void,
     *  onWaveClear: (wave:number, bonus:number)=>void,
     * }} hooks
     */
    constructor(hooks) {
      this.hooks = hooks;
      this.wave = 0;
      this.waveTotal = 0;
      this.bugs = [];
      this.spawnQueue = [];
      this.spawnTimer = 0;
      this.waveCooldown = 0;
      this.kills = 0;
      this.nextId = 1;
      this.startWave(1);
    }

    /** @param {number} x @param {number} y */
    isInWeaponDock(x, y) {
      return x > this.hooks.viewW - 195 && y > this.hooks.viewH - 360;
    }

    remainingCount() {
      return this.spawnQueue.length + this.bugs.length;
    }

    skipWaveCooldown() {
      if (this.waveCooldown <= 0) return false;
      this.waveCooldown = 0;
      this.startWave(this.wave + 1);
      return true;
    }

    /** @param {number} waveNum */
    startWave(waveNum) {
      this.wave = waveNum;
      this.spawnQueue.length = 0;

      const mites = 10 + waveNum * 4;
      const scarabs = waveNum >= 2 ? 4 + waveNum * 3 : 0;
      const goliaths = waveNum >= 3 ? Math.min(8, Math.floor((waveNum - 1) * 1.4)) : 0;
      const queens = waveNum >= 3 ? Math.min(3, Math.floor((waveNum - 1) / 2)) : 0;

      for (let i = 0; i < mites; i += 1) this.spawnQueue.push("mite");
      for (let i = 0; i < scarabs; i += 1) this.spawnQueue.push("scarab");
      for (let i = 0; i < goliaths; i += 1) this.spawnQueue.push("goliath");
      for (let i = 0; i < queens; i += 1) this.spawnQueue.push("queen");

      // Shuffle spawn queue while keeping a boss near the final third.
      for (let i = this.spawnQueue.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = this.spawnQueue[i];
        this.spawnQueue[i] = this.spawnQueue[j];
        this.spawnQueue[j] = tmp;
      }

      this.waveTotal = this.spawnQueue.length;
      this.spawnTimer = 0.45;
      this.waveCooldown = 0;
      const sub =
        queens > 0
          ? `BOSS ALERT: ${queens} Brood Queen${queens > 1 ? "s" : ""} incoming!`
          : goliaths > 0
            ? "Armored Stags approaching — use Magnum or Explosives!"
            : waveNum === 2
              ? "Dash Scarabs incoming!"
              : "Defend the webpage before they devour it!";
      this.hooks.onWaveBanner(`WAVE ${waveNum}`, sub);
    }

    /**
     * @param {"mite"|"scarab"|"goliath"|"queen"} kind
     * @param {number} [overrideX]
     * @param {number} [overrideY]
     */
    spawnBug(kind, overrideX, overrideY) {
      const def = BUG_DEFS[kind] || BUG_DEFS.mite;
      const w = this.hooks.viewW;
      const h = this.hooks.viewH;
      let x = overrideX;
      let y = overrideY;

      if (x === undefined || y === undefined) {
        const edge = Math.random();
        if (edge < 0.45) {
          // Top edge
          x = randRange(50, Math.max(120, w - 50));
          y = -def.r - 12;
        } else if (edge < 0.725) {
          // Left edge
          x = -def.r - 12;
          y = randRange(95, Math.max(140, h - 175));
        } else {
          // Right edge (keep above weapon dock)
          x = w + def.r + 12;
          y = randRange(95, Math.max(140, h - 380));
        }
      }

      const safeMaxX = Math.max(150, w - 210);
      const safeMaxY = Math.max(150, h - 160);
      const target = this.hooks.findIntactTarget(
        Math.max(90, Math.min(safeMaxX, x)),
        Math.max(100, Math.min(safeMaxY, y)),
      ) || {
        x: randRange(90, safeMaxX),
        y: randRange(100, safeMaxY),
      };

      this.bugs.push({
        id: this.nextId++,
        ...def,
        maxHp: def.hp,
        x,
        y,
        tx: target.x,
        ty: target.y,
        angle: Math.atan2(target.y - y, target.x - x),
        speed: randRange(def.speedMin, def.speedMax),
        walkPhase: Math.random() * Math.PI * 2,
        biteTimer: randRange(0.15, def.biteInterval),
        dashTimer: Math.random() * 1.1,
        broodTimer: 3.2,
        hitFlash: 0,
        lastSlashedAt: 0,
        chewing: false,
      });
    }

    /** @param {number} dt */
    update(dt) {
      if (this.waveCooldown > 0) {
        this.waveCooldown -= dt;
        if (this.waveCooldown <= 0) {
          this.startWave(this.wave + 1);
        }
      } else if (this.spawnQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const nextKind = this.spawnQueue.shift();
          this.spawnBug(nextKind);
          const waveScale = Math.max(0.28, 0.92 - this.wave * 0.08);
          this.spawnTimer = randRange(waveScale * 0.65, waveScale * 1.2);
        }
      } else if (this.bugs.length === 0) {
        const bonus = 300 * this.wave;
        this.waveCooldown = 3.2;
        this.hooks.onWaveClear(this.wave, bonus);
      }

      const w = this.hooks.viewW;
      const h = this.hooks.viewH;

      for (let i = 0; i < this.bugs.length; i += 1) {
        const bug = this.bugs[i];
        bug.hitFlash = Math.max(0, bug.hitFlash - dt * 6.5);

        // Queen periodically spawns Mites.
        if (bug.kind === "queen" && bug.x > 26 && bug.x < w - 26 && bug.y > 82) {
          bug.broodTimer -= dt;
          if (bug.broodTimer <= 0 && this.bugs.length < 48) {
            bug.broodTimer = 4.6;
            for (let m = 0; m < 2; m += 1) {
              const a = bug.angle + Math.PI + (m === 0 ? -0.55 : 0.55);
              this.spawnBug(
                "mite",
                bug.x + Math.cos(a) * 22,
                bug.y + Math.sin(a) * 22,
              );
            }
          }
        }

        const insideViewport =
          bug.x >= 26 &&
          bug.x <= w - 26 &&
          bug.y >= 82 &&
          bug.y <= h - 125 &&
          !this.isInWeaponDock(bug.x, bug.y);
        const onIntact = insideViewport && this.hooks.isIntactAt(bug.x, bug.y);

        if (onIntact) {
          bug.chewing = true;
          bug.biteTimer -= dt;
          if (bug.biteTimer <= 0) {
            bug.biteTimer = bug.biteInterval;
            const bx = bug.x + Math.cos(bug.angle) * (bug.r * 0.72);
            const by = bug.y + Math.sin(bug.angle) * (bug.r * 0.72);
            this.hooks.onBite(bx, by, bug.angle, bug.biteR);
            // Step forward slightly as they chew through the webpage.
            bug.x += Math.cos(bug.angle) * (bug.biteR * 0.48);
            bug.y += Math.sin(bug.angle) * (bug.biteR * 0.48);
          }
          bug.walkPhase += dt * 10;
        } else {
          bug.chewing = false;
          const distTarget = Math.hypot(bug.tx - bug.x, bug.ty - bug.y);
          const targetOutOfBounds =
            bug.ty < 82 || bug.ty > h - 125 || this.isInWeaponDock(bug.tx, bug.ty);
          if (distTarget < 18 || targetOutOfBounds || !this.hooks.isIntactAt(bug.tx, bug.ty)) {
            const next = this.hooks.findIntactTarget(bug.x, bug.y);
            if (next) {
              bug.tx = next.x;
              bug.ty = next.y;
            } else {
              bug.tx = w * 0.5;
              bug.ty = h * 0.45;
            }
          }

          const desired = Math.atan2(bug.ty - bug.y, bug.tx - bug.x);
          let diff = desired - bug.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          bug.angle += diff * Math.min(1, dt * 6.5);

          let moveSpeed = bug.speed;
          if (bug.kind === "scarab") {
            bug.dashTimer = (bug.dashTimer + dt) % 1.15;
            moveSpeed = bug.dashTimer < 0.45 ? bug.speed * 1.48 : bug.speed * 0.52;
          }

          // Subtle sinusoidal scuttle weave.
          const weave = Math.sin(bug.walkPhase * 0.5) * 0.14;
          bug.x += Math.cos(bug.angle + weave) * moveSpeed * dt;
          bug.y += Math.sin(bug.angle + weave) * moveSpeed * dt;
          bug.walkPhase += dt * (moveSpeed * 0.14);
        }
      }
    }

    /**
     * Hit tests a circle (pellet or explosion) against active bugs.
     * @param {number} cx
     * @param {number} cy
     * @param {number} r
     * @param {number} damage
     * @param {boolean} [multiTarget]
     * @returns {{killed:Array<object>,damaged:Array<object>,directHit:boolean}}
     */
    hitCircle(cx, cy, r, damage = 1, multiTarget = false) {
      const killed = [];
      const damaged = [];
      for (let i = this.bugs.length - 1; i >= 0; i -= 1) {
        const bug = this.bugs[i];
        const hitR = r + bug.r * 1.38;
        const dx = bug.x - cx;
        const dy = bug.y - cy;
        if (dx * dx + dy * dy > hitR * hitR) continue;

        bug.hp -= damage;
        bug.hitFlash = 1;
        if (bug.hp <= 0) {
          this.bugs.splice(i, 1);
          this.kills += 1;
          killed.push(bug);
        } else {
          damaged.push(bug);
        }
        if (!multiTarget) break;
      }
      return {
        killed,
        damaged,
        directHit: killed.length > 0 || damaged.length > 0,
      };
    }

    /**
     * Hit tests a knife/blade slash segment against active bugs.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @param {number} damage
     * @returns {{killed:Array<object>,damaged:Array<object>}}
     */
    hitSegment(x1, y1, x2, y2, damage = 2) {
      const now = performance.now();
      const killed = [];
      const damaged = [];
      for (let i = this.bugs.length - 1; i >= 0; i -= 1) {
        const bug = this.bugs[i];
        if (now - bug.lastSlashedAt < 140) continue;
        const hitR = bug.r * 1.5 + 8;
        if (pointToSegmentDistSq(bug.x, bug.y, x1, y1, x2, y2) > hitR * hitR) {
          continue;
        }
        bug.lastSlashedAt = now;
        bug.hp -= damage;
        bug.hitFlash = 1;
        if (bug.hp <= 0) {
          this.bugs.splice(i, 1);
          this.kills += 1;
          killed.push(bug);
        } else {
          damaged.push(bug);
        }
      }
      return { killed, damaged };
    }

    /** @param {CanvasRenderingContext2D} ctx */
    draw(ctx) {
      const showLocator =
        this.spawnQueue.length === 0 &&
        this.bugs.length > 0 &&
        this.bugs.length <= 3;
      const pulse = showLocator ? 0.5 + 0.5 * Math.sin(performance.now() * 0.01) : 0;

      for (let i = 0; i < this.bugs.length; i += 1) {
        const bug = this.bugs[i];
        if (showLocator) {
          const ringR = bug.r + 14 + pulse * 8;
          ctx.save();
          ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + pulse * 0.45})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(bug.x, bug.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        this.drawBug(ctx, bug);
      }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {object} bug
     */
    drawBug(ctx, bug) {
      const r = bug.r;
      ctx.save();
      ctx.translate(bug.x, bug.y);

      // Soft cast shadow.
      ctx.save();
      ctx.translate(2, 5);
      ctx.rotate(bug.angle);
      ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(bug.angle);

      // 6 animated scuttling legs.
      ctx.strokeStyle = bug.hitFlash > 0.2 ? "#ffffff" : "#111827";
      ctx.lineWidth = Math.max(1.8, r * 0.14);
      ctx.lineCap = "round";
      const legXs = [-r * 0.45, 0, r * 0.42];
      for (let side = -1; side <= 1; side += 2) {
        for (let l = 0; l < 3; l += 1) {
          const swing = Math.sin(bug.walkPhase + l * 2.1 + (side > 0 ? 0 : Math.PI)) * 0.32;
          const bx = legXs[l];
          const by = side * r * 0.55;
          const kneeX = bx + Math.sin(swing) * r * 0.42;
          const kneeY = by + side * r * 0.48;
          const tipX = kneeX - r * 0.18 + Math.cos(swing) * r * 0.15;
          const tipY = kneeY + side * r * 0.28;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(kneeX, kneeY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
        }
      }

      // Mandibles / stag horns.
      const chomp = bug.chewing ? Math.abs(Math.sin(bug.walkPhase * 1.6)) * 0.45 : 0.15;
      ctx.strokeStyle = bug.kind === "goliath" ? "#fbbf24" : "#e2e8f0";
      ctx.lineWidth = bug.kind === "goliath" ? 3.5 : 2.2;
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(r * 0.78, side * r * 0.26);
        ctx.rotate(side * (-0.35 + chomp));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(r * 0.45, side * r * 0.1, r * (bug.kind === "goliath" ? 0.65 : 0.38), -side * r * 0.18);
        ctx.stroke();
        ctx.restore();
      }

      // Queen pulsing glowing abdomen.
      if (bug.kind === "queen") {
        const pulse = 0.75 + Math.sin(bug.walkPhase * 0.7) * 0.25;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.28 * pulse})`;
        ctx.beginPath();
        ctx.ellipse(-r * 0.55, 0, r * 0.85, r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carapace body.
      const bodyGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 1.15);
      if (bug.hitFlash > 0.25) {
        bodyGrad.addColorStop(0, "#ffffff");
        bodyGrad.addColorStop(1, "#fef08a");
      } else {
        bodyGrad.addColorStop(0, bug.accent);
        bodyGrad.addColorStop(0.45, bug.carapaceA);
        bodyGrad.addColorStop(1, bug.carapaceB);
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, 0, r * 0.96, r * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Wing-casing center seam + glossy specular highlight.
      ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, 0);
      ctx.lineTo(r * 0.35, 0);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.15, -r * 0.26, r * 0.48, r * 0.16, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Head shield + glowing eyes.
      ctx.fillStyle = bug.hitFlash > 0.25 ? "#ffffff" : "#0f172a";
      ctx.beginPath();
      ctx.arc(r * 0.56, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bug.kind === "queen" ? "#facc15" : "#ff4d4d";
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.arc(r * 0.72, side * r * 0.22, Math.max(2, r * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }

      // Armor cracks on damaged multi-HP bugs.
      if (bug.armored && bug.hp < bug.maxHp) {
        const dmgRatio = 1 - bug.hp / bug.maxHp;
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.45 + dmgRatio * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.3, -r * 0.35);
        ctx.lineTo(0, -r * 0.1);
        ctx.lineTo(-r * 0.15, r * 0.28);
        if (dmgRatio > 0.45) {
          ctx.moveTo(0, -r * 0.1);
          ctx.lineTo(r * 0.28, r * 0.18);
        }
        ctx.stroke();
      }

      ctx.restore();

      // Compact HP bar above damaged multi-HP bugs.
      if (bug.maxHp > 1 && bug.hp < bug.maxHp) {
        const bw = Math.max(28, r * 1.4);
        const bh = 4;
        const bx = -bw / 2;
        const by = -r - 12;
        ctx.fillStyle = "rgba(8, 10, 16, 0.82)";
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = bug.kind === "queen" ? "#facc15" : "#fb7185";
        ctx.fillRect(bx, by, bw * Math.max(0, bug.hp / bug.maxHp), bh);
      }

      ctx.restore();
    }
  }

  DE.BugDirector = BugDirector;
})();
