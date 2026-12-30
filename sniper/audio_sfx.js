// Web Audio API procedural sniper SFX & natural environment ambience (zero external audio files needed)

export class SniperAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceNode = null;
    this.ambienceGain = null;
    this.heartbeatTimer = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._createNoiseBuffer();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.muted ? 0 : 0.06, this.ctx.currentTime, 0.15);
    }
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  playShot(suppressed = false, isBoltAction = true) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1) Noise crack
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = suppressed ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(suppressed ? 1600 : 2800, now);
    filter.frequency.exponentialRampToValueAtTime(suppressed ? 340 : 180, now + (suppressed ? 0.11 : 0.36));

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(suppressed ? 0.32 : 0.72, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.14 : 0.42));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.45);

    // 2) Low punchy chest thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(suppressed ? 190 : 145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (suppressed ? 0.08 : 0.22));
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(suppressed ? 0.24 : 0.65, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.1 : 0.26));
    osc.connect(og);
    og.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);

    // 3) Bolt-action rack & brass casing clink
    if (isBoltAction) {
      setTimeout(() => this.playBoltRack(), 240);
    } else {
      setTimeout(() => this.playShellClink(), 180);
    }
  }

  playBoltRack() {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Metallic "철-컥!" two-stage click
    const clicks = [0, 0.13];
    for (const offset of clicks) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = offset === 0 ? 2200 : 3100;
      bp.Q.value = 4.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      src.start(now + offset);
      src.stop(now + offset + 0.08);
    }
    setTimeout(() => this.playShellClink(), 110);
  }

  playShellClink() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [4450, 5820];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.055, now + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.05 + 0.11);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.12);
    });
  }

  playReload() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    // Magazine out -> magazine click in -> bolt rack
    this.playClick(620, 0.12);
    setTimeout(() => this.playClick(920, 0.16), 340);
    setTimeout(() => this.playBoltRack(), 640);
  }

  playHitMarker(isCrit = false, isLegend = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Crisp arcade '탁!' hit tick
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 1950 : 1280, now);
    osc.frequency.exponentialRampToValueAtTime(isCrit ? 880 : 540, now + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    // Bright critical / legend sparkle chord
    if (isCrit || isLegend) {
      const notes = isLegend ? [784, 1046.5, 1318.5, 1568] : [880, 1318.5];
      notes.forEach((n, i) => {
        const o2 = this.ctx.createOscillator();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(n, now + 0.04 + i * 0.055);
        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.14, now + 0.04 + i * 0.055);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.34 + i * 0.055);
        o2.connect(g2);
        g2.connect(this.ctx.destination);
        o2.start(now + 0.04 + i * 0.055);
        o2.stop(now + 0.38 + i * 0.055);
      });
    }
  }

  playZoom(level) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) {
      this.playClick(level > 1 ? 1150 : 720, 0.09);
      return;
    }
    // Mechanical tactile scope-ring detent click + subtle glass focus slide
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = level > 1 ? 2650 : 1750;
    bp.Q.value = 5.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.055);
    this.playClick(level > 1 ? 1240 : 740, 0.075);
  }

  playWaterSplash() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.42);
    lp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.5);
  }

  playClick(freq = 860, vol = 0.08) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + 0.06);
  }

  playFanfare() {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.09);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 0.38);
    });
  }

  setBreathHold(active) {
    if (active) {
      if (this.heartbeatTimer) return;
      this.unlock();
      const beat = () => {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        for (const off of [0, 0.16]) {
          const o = this.ctx.createOscillator();
          o.type = 'sine';
          o.frequency.setValueAtTime(off === 0 ? 64 : 52, now + off);
          o.frequency.exponentialRampToValueAtTime(28, now + off + 0.12);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(off === 0 ? 0.25 : 0.16, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
          o.connect(g);
          g.connect(this.ctx.destination);
          o.start(now + off);
          o.stop(now + off + 0.15);
        }
      };
      beat();
      this.heartbeatTimer = setInterval(beat, 760);
    } else if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  startAmbience(stageId) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.noiseBuffer) return;
    this.stopAmbience();

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = stageId === 'alpine' ? 780 : stageId === 'savanna' ? 420 : stageId === 'night' ? 320 : 540;
    filter.Q.value = stageId === 'alpine' ? 1.8 : 2.6;

    const gain = this.ctx.createGain();
    gain.gain.value = stageId === 'alpine' ? 0.065 : 0.04;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.ambienceNode = src;
    this.ambienceGain = gain;
  }

  stopAmbience() {
    if (this.ambienceNode) {
      try {
        this.ambienceNode.stop();
      } catch (_) {}
      this.ambienceNode = null;
    }
  }
}
