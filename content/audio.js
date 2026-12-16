(() => {
  const DE = (window.__DE = window.__DE || {});

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function jitter(min = 0.92, max = 1.08) {
    return min + Math.random() * (max - min);
  }

  class AudioBus {
    constructor() {
      /** @type {AudioContext | null} */
      this.ctx = null;
      /** @type {DynamicsCompressorNode | null} */
      this.comp = null;
      /** @type {GainNode | null} */
      this.master = null;
      /** @type {AudioBuffer | null} */
      this.noiseBuffer = null;
      this.muted = false;
      this.lastBiteAt = 0;
      this.lastCrackAt = 0;
      this.lastClinkAt = 0;
    }

    /** @param {boolean} muted */
    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(
          this.muted ? 0 : 0.85,
          this.ctx.currentTime,
          0.015,
        );
      }
    }

    ensure() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new Ctx();
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -14;
        this.comp.knee.value = 18;
        this.comp.ratio.value = 6;
        this.comp.attack.value = 0.002;
        this.comp.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;

        this.comp.connect(this.master);
        this.master.connect(this.ctx.destination);

        // Reusable 1.2s white noise buffer for zero-GC SFX playback.
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    /**
     * @param {number} x
     * @param {number} viewW
     * @returns {AudioNode}
     */
    panNode(x, viewW) {
      const ctx = this.ensure();
      const target = this.comp || ctx.destination;
      if (typeof ctx.createStereoPanner !== "function" || !viewW) {
        return target;
      }
      const panner = ctx.createStereoPanner();
      const norm = clamp((x / viewW) * 2 - 1, -1, 1);
      panner.pan.value = norm * 0.75;
      panner.connect(target);
      return panner;
    }

    /**
     * Play filtered noise burst.
     * @param {AudioNode} dest
     * @param {{dur:number,gain:number,freq:number,endFreq?:number,type?:BiquadFilterType,q?:number,rate?:number,delay?:number}} opts
     */
    playNoise(dest, opts) {
      const ctx = this.ensure();
      const t = ctx.currentTime + (opts.delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.playbackRate.value = opts.rate || jitter(0.94, 1.06);

      const filter = ctx.createBiquadFilter();
      filter.type = opts.type || "lowpass";
      filter.frequency.setValueAtTime(opts.freq, t);
      if (opts.endFreq) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(25, opts.endFreq),
          t + opts.dur,
        );
      }
      if (opts.q) filter.Q.value = opts.q;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.001, opts.gain), t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + opts.dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      const offset = Math.random() * 0.4;
      src.start(t, offset, opts.dur + 0.02);
      src.stop(t + opts.dur + 0.03);
    }

    /**
     * Play pitched oscillator sweep.
     * @param {AudioNode} dest
     * @param {{type?:OscillatorType,f0:number,f1:number,dur:number,gain:number,delay?:number}} opts
     */
    playTone(dest, opts) {
      const ctx = this.ensure();
      const t = ctx.currentTime + (opts.delay || 0);
      const osc = ctx.createOscillator();
      osc.type = opts.type || "sine";
      osc.frequency.setValueAtTime(Math.max(20, opts.f0), t);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, opts.f1),
        t + opts.dur,
      );

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.001, opts.gain), t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + opts.dur);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + opts.dur + 0.02);
    }

    pumpBlast(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.22,
        gain: 0.62,
        freq: 2600 * jitter(),
        endFreq: 180,
        type: "lowpass",
      });
      this.playNoise(dest, {
        dur: 0.07,
        gain: 0.35,
        freq: 3400,
        endFreq: 900,
        type: "bandpass",
        q: 1.1,
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 118 * jitter(0.95, 1.05),
        f1: 34,
        dur: 0.14,
        gain: 0.36,
      });
    }

    pumpRack(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playTone(dest, {
        type: "square",
        f0: 240,
        f1: 125,
        dur: 0.045,
        gain: 0.06,
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 320,
        f1: 190,
        dur: 0.055,
        gain: 0.07,
        delay: 0.07,
      });
      this.playNoise(dest, {
        dur: 0.035,
        gain: 0.1,
        freq: 2800,
        type: "bandpass",
        q: 2.2,
        delay: 0.065,
      });
    }

    magnum(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.18,
        gain: 0.58,
        freq: 3200 * jitter(),
        endFreq: 420,
        type: "bandpass",
        q: 0.75,
      });
      this.playTone(dest, {
        type: "sine",
        f0: 155 * jitter(),
        f1: 28,
        dur: 0.2,
        gain: 0.48,
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 1450 * jitter(0.96, 1.04),
        f1: 680,
        dur: 0.09,
        gain: 0.08,
      });
    }

    uzi(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.055,
        gain: 0.26,
        freq: 1400 * jitter(0.88, 1.14),
        type: "highpass",
        rate: jitter(0.9, 1.12),
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 260 * jitter(0.9, 1.12),
        f1: 75,
        dur: 0.045,
        gain: 0.14,
      });
    }

    slice(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.08,
        gain: 0.16,
        freq: 4200 * jitter(),
        endFreq: 950,
        type: "bandpass",
        q: 2.4,
      });
      this.playTone(dest, {
        type: "sine",
        f0: 2100 * jitter(),
        f1: 1180,
        dur: 0.075,
        gain: 0.05,
      });
    }

    grenadeThrow(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.14,
        gain: 0.2,
        freq: 1100,
        endFreq: 240,
        type: "lowpass",
      });
      this.playTone(dest, {
        type: "sine",
        f0: 320,
        f1: 540,
        dur: 0.09,
        gain: 0.07,
      });
    }

    grenadeBounce(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playTone(dest, {
        type: "triangle",
        f0: 440,
        f1: 190,
        dur: 0.04,
        gain: 0.09,
      });
    }

    grenadeExplode(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.45,
        gain: 0.78,
        freq: 1700,
        endFreq: 75,
        type: "lowpass",
      });
      this.playTone(dest, {
        type: "sine",
        f0: 76,
        f1: 20,
        dur: 0.36,
        gain: 0.62,
      });
      this.playNoise(dest, {
        dur: 0.28,
        gain: 0.24,
        freq: 2600,
        endFreq: 480,
        type: "bandpass",
        q: 0.9,
        delay: 0.06,
      });
    }

    dynamitePlace(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.08,
        gain: 0.22,
        freq: 520,
        endFreq: 110,
        type: "lowpass",
      });
      this.playTone(dest, {
        type: "square",
        f0: 760,
        f1: 520,
        dur: 0.035,
        gain: 0.05,
      });
    }

    fuseTick(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playTone(dest, {
        type: "sine",
        f0: 1480,
        f1: 1220,
        dur: 0.03,
        gain: 0.05,
      });
    }

    dynamiteExplode(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.62,
        gain: 0.9,
        freq: 1400,
        endFreq: 52,
        type: "lowpass",
      });
      this.playTone(dest, {
        type: "sine",
        f0: 58,
        f1: 16,
        dur: 0.48,
        gain: 0.72,
      });
      this.playNoise(dest, {
        dur: 0.35,
        gain: 0.26,
        freq: 2200,
        endFreq: 350,
        type: "bandpass",
        q: 0.8,
        delay: 0.08,
      });
    }

    glassCrack(x = 640, w = 1280) {
      if (this.muted) return;
      const now = performance.now();
      if (now - this.lastCrackAt < 45) return;
      this.lastCrackAt = now;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.045,
        gain: 0.14,
        freq: 5200 * jitter(),
        endFreq: 1800,
        type: "highpass",
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 2900 * jitter(0.85, 1.15),
        f1: 1400,
        dur: 0.04,
        gain: 0.06,
      });
    }

    casingClink(x = 640, w = 1280) {
      if (this.muted) return;
      const now = performance.now();
      if (now - this.lastClinkAt < 45) return;
      this.lastClinkAt = now;
      const dest = this.panNode(x, w);
      const base = 3600 * jitter(0.92, 1.08);
      this.playTone(dest, {
        type: "sine",
        f0: base,
        f1: base * 0.94,
        dur: 0.045,
        gain: 0.032,
      });
    }

    /**
     * @param {number} x
     * @param {number} w
     * @param {boolean} armored
     */
    bugHit(x = 640, w = 1280, armored = false) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      if (armored) {
        this.playTone(dest, {
          type: "triangle",
          f0: 1950 * jitter(),
          f1: 880,
          dur: 0.075,
          gain: 0.15,
        });
        this.playNoise(dest, {
          dur: 0.04,
          gain: 0.12,
          freq: 3600,
          type: "bandpass",
          q: 3,
        });
      } else {
        this.playTone(dest, {
          type: "sine",
          f0: 520 * jitter(),
          f1: 180,
          dur: 0.055,
          gain: 0.16,
        });
      }
    }

    /**
     * @param {number} x
     * @param {number} w
     * @param {boolean} isBoss
     */
    bugSquash(x = 640, w = 1280, isBoss = false) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: isBoss ? 0.18 : 0.09,
        gain: isBoss ? 0.34 : 0.22,
        freq: 1900,
        endFreq: 260,
        type: "bandpass",
        q: 1.4,
      });
      this.playTone(dest, {
        type: "sine",
        f0: isBoss ? 480 : 620 * jitter(),
        f1: isBoss ? 90 : 160,
        dur: isBoss ? 0.24 : 0.1,
        gain: isBoss ? 0.28 : 0.18,
      });
      if (isBoss) {
        this.playTone(dest, {
          type: "triangle",
          f0: 523.25,
          f1: 783.99,
          dur: 0.22,
          gain: 0.14,
          delay: 0.05,
        });
      }
    }

    bugBite(x = 640, w = 1280) {
      if (this.muted) return;
      const now = performance.now();
      if (now - this.lastBiteAt < 140) return;
      this.lastBiteAt = now;
      const dest = this.panNode(x, w);
      this.playNoise(dest, {
        dur: 0.04,
        gain: 0.09,
        freq: 2400 * jitter(),
        endFreq: 650,
        type: "bandpass",
        q: 1.8,
      });
    }

    comboUp(level = 1) {
      if (this.muted) return;
      const ctx = this.ensure();
      const target = this.comp || ctx.destination;
      const f = 440 * Math.pow(1.09, Math.min(10, level));
      this.playTone(target, {
        type: "triangle",
        f0: f,
        f1: f * 1.25,
        dur: 0.11,
        gain: 0.09,
      });
    }

    waveStart() {
      if (this.muted) return;
      const ctx = this.ensure();
      const target = this.comp || ctx.destination;
      this.playTone(target, { type: "sawtooth", f0: 220, f1: 330, dur: 0.14, gain: 0.08 });
      this.playTone(target, { type: "triangle", f0: 440, f1: 660, dur: 0.2, gain: 0.1, delay: 0.09 });
    }

    waveClear() {
      if (this.muted) return;
      const ctx = this.ensure();
      const target = this.comp || ctx.destination;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        this.playTone(target, {
          type: "triangle",
          f0: freq,
          f1: freq,
          dur: 0.18,
          gain: 0.09,
          delay: idx * 0.07,
        });
      });
    }

    repairPulse(x = 640, w = 1280) {
      if (this.muted) return;
      const dest = this.panNode(x, w);
      this.playTone(dest, {
        type: "sine",
        f0: 380,
        f1: 980,
        dur: 0.34,
        gain: 0.14,
      });
      this.playTone(dest, {
        type: "triangle",
        f0: 570,
        f1: 1420,
        dur: 0.3,
        gain: 0.08,
        delay: 0.06,
      });
    }

    roundEnd(victory = true) {
      if (this.muted) return;
      const ctx = this.ensure();
      const target = this.comp || ctx.destination;
      const notes = victory ? [392, 523.25, 659.25, 783.99] : [349.23, 293.66, 220];
      notes.forEach((freq, idx) => {
        this.playTone(target, {
          type: "triangle",
          f0: freq,
          f1: freq * (victory ? 1.02 : 0.92),
          dur: 0.24,
          gain: 0.11,
          delay: idx * 0.09,
        });
      });
    }
  }

  DE.AudioBus = AudioBus;
})();
