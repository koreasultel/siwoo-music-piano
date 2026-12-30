/* ==========================================================================
   SIWOO MUSIC PIANO — Real 2-Octave Synthesia Follow-Along & Free-Play Mode
   - 2 Full Octaves (C4..C6 = 15 White Keys + 10 Black Keys)
   - Toggleable Solfege ('도레미') Labels + Multitouch & PC Keyboard Support
   - Synthesia Falling Notes for All 24 Songs + Wait-for-Note Practice Mode
   - Free Play with Upward Neon Ribbons + Record & Playback
   ========================================================================== */
(function (global) {
  'use strict';

  const SOLFEGE_KO = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

  // PC keyboard mapping across C4..E5 (17 keys)
  const PC_KEY_TO_MIDI = {
    KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64,
    KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71,
    KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76
  };
  const MIDI_TO_PC_LABEL = {};
  Object.entries(PC_KEY_TO_MIDI).forEach(([code, midi]) => {
    MIDI_TO_PC_LABEL[midi] = code === 'Semicolon' ? ';' : code.replace('Key', '');
  });

  function wrapToKeyboardRange(midi) {
    let m = midi;
    while (m < 60) m += 12;
    while (m > 84) m -= 12;
    return m;
  }

  class PianoPlayMode {
    constructor(canvas, audio, store, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.audio = audio;
      this.store = store;
      this.callbacks = callbacks;

      this.width = 390;
      this.height = 600;
      this.dpr = 1;
      this.running = false;
      this.rafId = null;
      this.lastTs = 0;

      // Mode settings
      this.subMode = 'follow'; // 'follow' (Synthesia) | 'free'
      this.showSolfege = store.state.settings.solfege !== false;
      this.waitMode = store.state.settings.waitMode !== false;
      this.speed = store.state.settings.pianoSpeed || 0.85;

      // Keyboard layout geometry (C4=60 .. C6=84)
      this.keys = [];
      this.keyByMidi = new Map();
      this.keyboardTopY = 360;
      this.whiteKeyH = 190;
      this.blackKeyH = 116;

      // Active presses & voices
      this.pressedMidis = new Set();
      this.activeVoices = new Map(); // midi -> voice handle
      this.pointerToMidi = new Map(); // pointerId -> midi

      // Follow-along (Synthesia) state
      this.song = null;
      this.followNotes = [];
      this.followTime = 0;
      this.followPlaying = false;
      this.waitingForMidis = new Set();
      this.followHits = 0;
      this.followTotal = 0;

      // Free-play upward ribbons + tactile spring physics + light pillars + shockwaves
      this.freeRibbons = [];
      this.particles = [];
      this.keyRipples = [];
      this.keySpring = new Map(); // midi -> { pos, vel, pillar }
      this.canvasRect = { left: 0, top: 0, width: 390, height: 600 };
      this.isRecording = false;
      this.recordStartTs = 0;
      this.recordedEvents = []; // [{ midi, start, duration }]
      this.activeRecNotes = new Map(); // midi -> eventObj
      this.isReplaying = false;
      this.replayTimers = [];

      this._bindEvents();
      this.resize();
    }

    resize() {
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: global.innerWidth, height: global.innerHeight - 120 };
      this.width = Math.max(300, Math.round(rect.width || global.innerWidth));
      this.height = Math.max(360, Math.round(rect.height || global.innerHeight - 120));
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this._buildKeyboardGeometry();
      this.canvasRect = this.canvas.getBoundingClientRect();
    }

    _vibrate(pattern) {
      if (!this.store || !this.store.state || !this.store.state.settings || this.store.state.settings.haptics === false) {
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(pattern); } catch (_) {}
      }
    }

    _getKeySpring(midi) {
      let s = this.keySpring.get(midi);
      if (!s) {
        s = { pos: 0, vel: 0, pillar: 0 };
        this.keySpring.set(midi, s);
      }
      return s;
    }

    _buildKeyboardGeometry() {
      this.keys = [];
      this.keyByMidi.clear();

      const isLandscape = this.width >= this.height * 1.05;
      const padX = isLandscape ? Math.max(24, (this.width - 960) * 0.5) : 6;
      const kbWidth = this.width - padX * 2;
      this.whiteKeyH = isLandscape ? Math.min(205, this.height * 0.37) : Math.min(210, this.height * 0.34);
      this.blackKeyH = this.whiteKeyH * 0.61;
      this.keyboardTopY = this.height - this.whiteKeyH - 12;

      // 15 white keys: C4(60) to C6(84)
      const whiteMidis = [];
      for (let m = 60; m <= 84; m++) {
        if (!IS_BLACK[m % 12]) whiteMidis.push(m);
      }
      const whiteW = kbWidth / whiteMidis.length;

      // Place white keys first
      const whiteXMap = new Map();
      whiteMidis.forEach((m, idx) => {
        const x = padX + idx * whiteW;
        const k = {
          midi: m,
          isBlack: false,
          x,
          y: this.keyboardTopY,
          w: whiteW,
          h: this.whiteKeyH,
          cx: x + whiteW * 0.5,
          solfege: SOLFEGE_KO[m % 12],
          name: NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1)
        };
        this.keys.push(k);
        this.keyByMidi.set(m, k);
        whiteXMap.set(m, x);
      });

      // Place black keys cleanly between adjacent white keys
      const blackW = whiteW * 0.64;
      for (let m = 60; m <= 84; m++) {
        if (!IS_BLACK[m % 12]) continue;
        const leftWhiteX = whiteXMap.get(m - 1);
        const x = leftWhiteX + whiteW - blackW * 0.5;
        const k = {
          midi: m,
          isBlack: true,
          x,
          y: this.keyboardTopY,
          w: blackW,
          h: this.blackKeyH,
          cx: x + blackW * 0.5,
          solfege: SOLFEGE_KO[m % 12],
          name: NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1)
        };
        this.keys.push(k);
        this.keyByMidi.set(m, k);
      }
    }

    _hitTestKey(clientX, clientY) {
      const rect = this.canvasRect || this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (y < this.keyboardTopY - 14) return null;

      // Check black keys first (they sit on top of white keys)
      for (let i = 0; i < this.keys.length; i++) {
        const k = this.keys[i];
        if (!k.isBlack) continue;
        if (x >= k.x - 2 && x <= k.x + k.w + 2 && y >= k.y - 6 && y <= k.y + k.h + 4) {
          return k.midi;
        }
      }
      // Then white keys
      for (let i = 0; i < this.keys.length; i++) {
        const k = this.keys[i];
        if (k.isBlack) continue;
        if (x >= k.x && x <= k.x + k.w && y >= k.y - 10 && y <= k.y + k.h + 12) {
          return k.midi;
        }
      }
      return null;
    }

    _bindEvents() {
      this._onResize = () => { if (this.running) this.resize(); };
      global.addEventListener('resize', this._onResize);

      this._onPointerDown = (e) => {
        if (!this.running) return;
        e.preventDefault();
        this.audio.unlock();
        const midi = this._hitTestKey(e.clientX, e.clientY);
        if (midi !== null) {
          this.pointerToMidi.set(e.pointerId, midi);
          this.pressKey(midi);
        }
      };

      this._onPointerMove = (e) => {
        if (!this.running || !this.pointerToMidi.has(e.pointerId)) return;
        e.preventDefault();
        const prevMidi = this.pointerToMidi.get(e.pointerId);
        const nextMidi = this._hitTestKey(e.clientX, e.clientY);
        if (nextMidi !== prevMidi) {
          if (prevMidi !== null) this.releaseKey(prevMidi);
          if (nextMidi !== null) {
            this.pointerToMidi.set(e.pointerId, nextMidi);
            this.pressKey(nextMidi);
          } else {
            this.pointerToMidi.delete(e.pointerId);
          }
        }
      };

      this._onPointerUp = (e) => {
        if (!this.pointerToMidi.has(e.pointerId)) return;
        const midi = this.pointerToMidi.get(e.pointerId);
        this.pointerToMidi.delete(e.pointerId);
        if (midi !== null) this.releaseKey(midi);
      };

      this.canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
      this.canvas.addEventListener('pointermove', this._onPointerMove, { passive: false });
      global.addEventListener('pointerup', this._onPointerUp);
      global.addEventListener('pointercancel', this._onPointerUp);

      this._onKeyDown = (e) => {
        if (!this.running || e.repeat) return;
        const midi = PC_KEY_TO_MIDI[e.code];
        if (midi !== undefined) {
          e.preventDefault();
          this.audio.unlock();
          this.pressKey(midi);
        }
      };
      this._onKeyUp = (e) => {
        if (!this.running) return;
        const midi = PC_KEY_TO_MIDI[e.code];
        if (midi !== undefined) {
          this.releaseKey(midi);
        }
      };
      global.addEventListener('keydown', this._onKeyDown);
      global.addEventListener('keyup', this._onKeyUp);
    }

    /* ---------------- Lifecycle & Controls ---------------- */

    open(song = null) {
      this.running = true;
      this.resize();
      if (song) this.loadFollowSong(song, false);
      this.lastTs = performance.now();
      this._emitStatus();
      this._loop(this.lastTs);
    }

    close() {
      this.running = false;
      this.followPlaying = false;
      this.stopReplay();
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.activeVoices.forEach((v) => v.release(0.12));
      this.activeVoices.clear();
      this.pressedMidis.clear();
      this.pointerToMidi.clear();
    }

    setSubMode(mode) {
      this.subMode = mode === 'free' ? 'free' : 'follow';
      if (this.subMode === 'free') {
        this.followPlaying = false;
        this.waitingForMidis.clear();
      }
      this._emitStatus();
    }

    setSolfege(on) {
      this.showSolfege = !!on;
      this.store.state.settings.solfege = this.showSolfege;
      this.store.save();
    }

    setWaitMode(on) {
      this.waitMode = !!on;
      this.store.state.settings.waitMode = this.waitMode;
      this.store.save();
      if (!this.waitMode) this.waitingForMidis.clear();
    }

    setSpeed(spd) {
      this.speed = spd;
      this.store.state.settings.pianoSpeed = spd;
      this.store.save();
    }

    loadFollowSong(song, autoPlay = true) {
      this.song = song;
      this.subMode = 'follow';
      this.followNotes = (song.notes || []).map((n, idx) => ({
        id: idx,
        time: n.time,
        duration: Math.max(0.24, n.duration || 0.28),
        midi: wrapToKeyboardRange(n.midi || 60),
        hit: false,
        missed: false
      }));
      this.followTotal = this.followNotes.length;
      this.followHits = 0;
      // Start 1.1s before first note so the player immediately sees colorful falling notes!
      const firstT = this.followNotes.length ? this.followNotes[0].time : 0.8;
      this.followTime = Math.max(0, firstT - 1.05);
      this.followPlaying = autoPlay;
      this.waitingForMidis.clear();
      this._emitStatus();
    }

    toggleFollowPlay() {
      if (!this.song) return;
      this.audio.unlock();
      if (!this.followPlaying) {
        // Restart if at end
        const lastEnd = this.followNotes.length
          ? this.followNotes[this.followNotes.length - 1].time + 1.2
          : 1;
        if (this.followTime >= lastEnd) {
          this.loadFollowSong(this.song, true);
          return;
        }
      }
      this.followPlaying = !this.followPlaying;
      this._emitStatus();
    }

    /* ---------------- Key Press / Free Recording ---------------- */

    pressKey(midi, isReplay = false) {
      if (this.pressedMidis.has(midi) && !isReplay) return;
      this.pressedMidis.add(midi);

      // Physical deep spring plunge + upward light pillar + 8ms haptic + tactile hammer click!
      const sp = this._getKeySpring(midi);
      sp.pos = 1.04;
      sp.vel = 11.5;
      sp.pillar = 1.0;

      if (!isReplay) {
        this._vibrate(8);
        this.audio.playTactileHitLayer('perfect', midi % 4, 1, false);
      }

      const voice = this.audio.playNote(midi, 0.92, 0.9, true);
      if (this.activeVoices.has(midi)) {
        this.activeVoices.get(midi).release(0.08);
      }
      this.activeVoices.set(midi, voice);

      const key = this.keyByMidi.get(midi);
      if (key) {
        const col = key.isBlack ? '#e879f9' : '#38bdf8';
        this._spawnKeySparks(key.cx, this.keyboardTopY, col);
        this.keyRipples.push({
          x: key.cx,
          y: this.keyboardTopY,
          color: col,
          life: 0.30,
          maxLife: 0.30
        });
        // Add upward glowing ribbon in Free mode (or replay)
        if (this.subMode === 'free' || isReplay) {
          this.freeRibbons.push({
            midi,
            x: key.x + 2,
            w: key.w - 4,
            yBottom: this.keyboardTopY,
            yTop: this.keyboardTopY - 8,
            holding: true,
            color: col
          });
        }
      }

      // Recording capture
      if (this.isRecording && !isReplay) {
        const t = (performance.now() - this.recordStartTs) / 1000;
        const ev = { midi, start: t, duration: 0.3 };
        this.recordedEvents.push(ev);
        this.activeRecNotes.set(midi, ev);
      }

      // Follow-along Synthesia Hit Matching!
      if (this.subMode === 'follow' && this.followNotes.length) {
        // Check if waiting for this exact key
        if (this.waitingForMidis.has(midi)) {
          this.waitingForMidis.delete(midi);
          // Mark matching waiting notes as hit
          for (let i = 0; i < this.followNotes.length; i++) {
            const n = this.followNotes[i];
            if (!n.hit && n.midi === midi && Math.abs(n.time - this.followTime) <= 0.24) {
              n.hit = true;
              this.followHits++;
              break;
            }
          }
          this._emitStatus();
        } else if (this.followPlaying) {
          for (let i = 0; i < this.followNotes.length; i++) {
            const n = this.followNotes[i];
            if (n.hit || n.missed) continue;
            if (n.midi === midi && Math.abs(n.time - this.followTime) <= 0.28) {
              n.hit = true;
              this.followHits++;
              this._emitStatus();
              break;
            }
          }
        }
      }
    }

    releaseKey(midi) {
      this.pressedMidis.delete(midi);
      const sp = this._getKeySpring(midi);
      sp.vel = -12.0;
      const voice = this.activeVoices.get(midi);
      if (voice) {
        voice.release(0.24);
        this.activeVoices.delete(midi);
      }
      // Close upward ribbon
      for (let i = this.freeRibbons.length - 1; i >= 0; i--) {
        if (this.freeRibbons[i].midi === midi && this.freeRibbons[i].holding) {
          this.freeRibbons[i].holding = false;
          break;
        }
      }
      // Finalize recording note duration
      if (this.isRecording && this.activeRecNotes.has(midi)) {
        const ev = this.activeRecNotes.get(midi);
        const nowSec = (performance.now() - this.recordStartTs) / 1000;
        ev.duration = Math.max(0.14, nowSec - ev.start);
        this.activeRecNotes.delete(midi);
      }
    }

    toggleRecord() {
      this.audio.unlock();
      if (this.isRecording) {
        this.isRecording = false;
        this.activeRecNotes.clear();
      } else {
        this.stopReplay();
        this.subMode = 'free';
        this.followPlaying = false;
        this.recordedEvents = [];
        this.activeRecNotes.clear();
        this.recordStartTs = performance.now();
        this.isRecording = true;
      }
      this._emitStatus();
    }

    playRecording() {
      if (!this.recordedEvents.length) return;
      this.audio.unlock();
      this.stopReplay();
      this.isRecording = false;
      this.subMode = 'free';
      this.isReplaying = true;
      this._emitStatus();

      let maxEnd = 0;
      this.recordedEvents.forEach((ev) => {
        const tStart = Math.round(ev.start * 1000);
        const tEnd = Math.round((ev.start + ev.duration) * 1000);
        if (tEnd > maxEnd) maxEnd = tEnd;
        this.replayTimers.push(setTimeout(() => this.pressKey(ev.midi, true), tStart));
        this.replayTimers.push(setTimeout(() => this.releaseKey(ev.midi), tEnd));
      });
      this.replayTimers.push(setTimeout(() => {
        this.isReplaying = false;
        this._emitStatus();
      }, maxEnd + 350));
    }

    stopReplay() {
      this.replayTimers.forEach((id) => clearTimeout(id));
      this.replayTimers = [];
      this.isReplaying = false;
      this._emitStatus();
    }

    _spawnKeySparks(x, y, color) {
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 14,
          y,
          vx: (Math.random() - 0.5) * 130,
          vy: -80 - Math.random() * 140,
          size: 2.5 + Math.random() * 3,
          color: i % 2 === 0 ? '#ffffff' : color,
          life: 0.4 + Math.random() * 0.25,
          maxLife: 0.65
        });
      }
    }

    _emitStatus() {
      if (!this.callbacks.onStatus) return;
      this.callbacks.onStatus({
        subMode: this.subMode,
        followPlaying: this.followPlaying,
        waiting: this.waitingForMidis.size > 0,
        followHits: this.followHits,
        followTotal: this.followTotal,
        isRecording: this.isRecording,
        isReplaying: this.isReplaying,
        recordedCount: this.recordedEvents.length,
        songTitle: this.song ? this.song.title : ''
      });
    }

    /* ---------------- 60fps Loop & Rendering ---------------- */

    _loop(ts) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this._update(dt);
      this._render();
      this.rafId = requestAnimationFrame((t) => this._loop(t));
    }

    _update(dt) {
      // Update Synthesia Follow-Along clock
      if (this.subMode === 'follow' && this.followPlaying) {
        if (this.waitMode) {
          // Check if any unhit note has reached the keyboard line!
          this.waitingForMidis.clear();
          for (let i = 0; i < this.followNotes.length; i++) {
            const n = this.followNotes[i];
            if (n.hit) continue;
            if (n.time <= this.followTime + 0.015) {
              this.waitingForMidis.add(n.midi);
            }
            if (n.time > this.followTime + 0.06) break;
          }
          if (this.waitingForMidis.size === 0) {
            this.followTime += dt * this.speed;
          }
        } else {
          this.followTime += dt * this.speed;
          for (let i = 0; i < this.followNotes.length; i++) {
            const n = this.followNotes[i];
            if (!n.hit && !n.missed && this.followTime - n.time > 0.25) {
              n.missed = true;
            }
          }
        }

        const lastEnd = this.followNotes.length
          ? this.followNotes[this.followNotes.length - 1].time + 1.4
          : 1;
        if (this.followTime >= lastEnd) {
          this.followPlaying = false;
          this._emitStatus();
        }
      }

      // Update free-play rising ribbons
      const riseSpeed = 210;
      for (let i = this.freeRibbons.length - 1; i >= 0; i--) {
        const rb = this.freeRibbons[i];
        rb.yTop -= riseSpeed * dt;
        if (!rb.holding) rb.yBottom -= riseSpeed * dt;
        if (rb.yBottom < -20) this.freeRibbons.splice(i, 1);
      }

      // Update per-key spring physics + light pillars + shockwave ripples
      this.keySpring.forEach((sp, midi) => {
        const pressed = this.pressedMidis.has(midi);
        const target = pressed ? 1.0 : 0.0;
        const stiffness = pressed ? 620 : 460;
        const damping = pressed ? 27 : 18;
        const acc = (target - sp.pos) * stiffness - sp.vel * damping;
        sp.vel += acc * dt;
        sp.pos = Math.max(-0.24, Math.min(1.22, sp.pos + sp.vel * dt));
        sp.pillar = pressed ? Math.min(1.0, sp.pillar + dt * 6) : Math.max(0, sp.pillar - dt * 3.8);
      });

      for (let i = this.keyRipples.length - 1; i >= 0; i--) {
        const rp = this.keyRipples[i];
        rp.life -= dt;
        if (rp.life <= 0) this.keyRipples.splice(i, 1);
      }

      // Update sparks
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 280 * dt;
      }
    }

    _render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const theme = this.store.getTheme();

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, theme.skyTop);
      bg.addColorStop(0.65, theme.skyMid);
      bg.addColorStop(1, '#050814');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle vertical octave guide lines behind falling waterfall
      ctx.save();
      this.keys.forEach((k) => {
        if (k.isBlack) return;
        const isC = k.midi % 12 === 0;
        ctx.strokeStyle = isC ? 'rgba(125,211,252,0.22)' : 'rgba(255,255,255,0.05)';
        ctx.lineWidth = isC ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(k.x, 0);
        ctx.lineTo(k.x, this.keyboardTopY);
        ctx.stroke();
      });
      ctx.restore();

      // Render Vertical Neon Light Pillars rising from struck piano keys!
      this.keys.forEach((k) => {
        const sp = this.keySpring.get(k.midi);
        if (!sp || sp.pillar < 0.03) return;
        ctx.save();
        const pillarH = Math.min(this.keyboardTopY, 160 + sp.pillar * 180);
        const grad = ctx.createLinearGradient(0, this.keyboardTopY - pillarH, 0, this.keyboardTopY);
        const col = k.isBlack ? '232,121,249' : '56,189,248';
        grad.addColorStop(0, `rgba(${col}, 0)`);
        grad.addColorStop(0.65, `rgba(${col}, ${(sp.pillar * 0.34).toFixed(2)})`);
        grad.addColorStop(1, `rgba(255,255,255, ${(sp.pillar * 0.78).toFixed(2)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(k.x + 1, this.keyboardTopY - pillarH, k.w - 2, pillarH);
        ctx.restore();
      });

      // Render Synthesia Falling Notes OR Free-Play Upward Ribbons
      if (this.subMode === 'follow') {
        this._renderFollowWaterfall(ctx, theme);
      } else {
        this._renderFreeRibbons(ctx);
      }

      // Glowing rail above keys
      ctx.save();
      ctx.fillStyle = theme.hitBar;
      ctx.shadowColor = theme.hitBar;
      ctx.shadowBlur = 12;
      ctx.fillRect(0, this.keyboardTopY - 3, w, 3);
      ctx.restore();

      // Render Real 2-Octave White & Black Piano Keys
      this._renderPianoKeyboard(ctx, theme);

      // Key Strike Shockwave Ripples
      this.keyRipples.forEach((rp) => {
        const t = 1 - rp.life / rp.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 3 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 10 + t * 42, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Sparks
      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _renderFollowWaterfall(ctx, theme) {
      const pxPerSec = 175;
      const kbY = this.keyboardTopY;

      for (let i = 0; i < this.followNotes.length; i++) {
        const n = this.followNotes[i];
        const key = this.keyByMidi.get(n.midi);
        if (!key) continue;

        const dt = n.time - this.followTime;
        const yBot = kbY - dt * pxPerSec;
        const barH = Math.max(22, n.duration * pxPerSec - 4);
        const yTop = yBot - barH;

        if (yBot < -10 || yTop > kbY + 12) continue;

        const clampedBot = Math.min(yBot, kbY);
        const hDraw = clampedBot - yTop;
        if (hDraw <= 2) continue;

        const isWaiting = this.waitingForMidis.has(n.midi) && !n.hit && dt <= 0.04;

        ctx.save();
        const pad = key.isBlack ? 1.5 : 3;
        const rx = key.x + pad;
        const rw = Math.max(6, key.w - pad * 2);

        const grad = ctx.createLinearGradient(rx, yTop, rx, clampedBot);
        if (n.hit) {
          grad.addColorStop(0, 'rgba(74,222,128,0.45)');
          grad.addColorStop(1, 'rgba(56,189,248,0.2)');
        } else if (isWaiting) {
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(1, '#f59e0b');
        } else if (key.isBlack) {
          grad.addColorStop(0, '#f472b6');
          grad.addColorStop(1, '#9333ea');
        } else {
          grad.addColorStop(0, theme.tileTop);
          grad.addColorStop(1, theme.tileBot);
        }

        ctx.fillStyle = grad;
        if (isWaiting) {
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 16;
        }
        this._roundRect(ctx, rx, yTop, rw, hDraw, 6);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = isWaiting ? '#ffffff' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Solfege label inside bar when tall enough
        if (this.showSolfege && hDraw >= 22 && rw >= 16) {
          ctx.fillStyle = isWaiting ? '#0f172a' : '#ffffff';
          ctx.font = '800 10px Pretendard, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(key.solfege, rx + rw * 0.5, clampedBot - 11);
        }
        ctx.restore();
      }

      // Prompt pill when waiting for player to press highlighted key(s)
      if (this.waitingForMidis.size > 0) {
        const names = Array.from(this.waitingForMidis).map((m) => {
          const k = this.keyByMidi.get(m);
          return k ? `${k.solfege}(${k.name})` : '';
        }).join(' + ');
        const msg = `건반을 눌러보세요: ${names}`;
        ctx.save();
        ctx.font = '800 13px Pretendard, "Malgun Gothic", sans-serif';
        const tw = ctx.measureText(msg).width + 28;
        const bx = (this.width - tw) * 0.5;
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        this._roundRect(ctx, bx, 16, tw, 32, 16);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(msg, this.width * 0.5, 32);
        ctx.restore();
      }
    }

    _renderFreeRibbons(ctx) {
      this.freeRibbons.forEach((rb) => {
        ctx.save();
        const grad = ctx.createLinearGradient(0, rb.yTop, 0, rb.yBottom);
        grad.addColorStop(0, 'rgba(255,255,255,0.2)');
        grad.addColorStop(0.5, rb.color);
        grad.addColorStop(1, '#ffffff');
        ctx.fillStyle = grad;
        ctx.shadowColor = rb.color;
        ctx.shadowBlur = 12;
        this._roundRect(ctx, rb.x, rb.yTop, rb.w, Math.max(8, rb.yBottom - rb.yTop), 6);
        ctx.fill();
        ctx.restore();
      });
    }

    _renderPianoKeyboard(ctx, theme) {
      const isDesktop = this.width >= 760;

      // 1) White Keys with physical spring plunge (0..10px) + shrinking 3D front lip
      this.keys.forEach((k) => {
        if (k.isBlack) return;
        const sp = this.keySpring.get(k.midi);
        const spring = sp ? sp.pos : 0;
        const offset = Math.max(-2.2, Math.min(10.5, spring * 9.5));
        const pressed = this.pressedMidis.has(k.midi) || spring > 0.35;
        const target = this.waitingForMidis.has(k.midi);
        const lipH = Math.max(2, 9 - Math.max(0, offset * 0.72));

        ctx.save();
        if (offset > 0.6) {
          ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
          ctx.fillRect(k.x + 1, k.y, k.w - 2, offset + 4);
        }

        const grad = ctx.createLinearGradient(k.x, k.y + offset, k.x, k.y + k.h);
        if (pressed) {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.32, theme.hitBar);
          grad.addColorStop(1, theme.accent1);
        } else if (target) {
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.6, '#fde047');
          grad.addColorStop(1, '#f59e0b');
        } else {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.84, '#f1f5f9');
          grad.addColorStop(1, '#cbd5e1');
        }

        ctx.fillStyle = grad;
        this._roundRect(ctx, k.x + 1, k.y + offset, k.w - 2, k.h - lipH - offset, 6);
        ctx.fill();
        ctx.strokeStyle = target ? '#f59e0b' : pressed ? '#ffffff' : '#334155';
        ctx.lineWidth = target || pressed ? 1.8 : 1;
        ctx.stroke();

        // 3D front lip
        ctx.fillStyle = pressed ? '#fde047' : '#94a3b8';
        ctx.fillRect(k.x + 2, k.y + k.h - lipH - 1, k.w - 4, lipH);

        // Solfege label ('도레미') moves with the key
        if (this.showSolfege) {
          ctx.fillStyle = pressed ? '#041024' : target ? '#0f172a' : (k.midi % 12 === 0 ? '#0284c7' : '#334155');
          ctx.font = k.w >= 26 ? '900 12px Pretendard, sans-serif' : '900 10px Pretendard, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(k.solfege, k.cx, k.y + k.h - 24 + offset * 0.35);
        }
        if (isDesktop && MIDI_TO_PC_LABEL[k.midi]) {
          ctx.fillStyle = pressed ? '#0f172a' : '#64748b';
          ctx.font = '700 10px Pretendard, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(MIDI_TO_PC_LABEL[k.midi], k.cx, k.y + k.h - 44 + offset * 0.35);
        }
        ctx.restore();
      });

      // 2) Black Keys with spring plunge + drop shadow
      this.keys.forEach((k) => {
        if (!k.isBlack) return;
        const sp = this.keySpring.get(k.midi);
        const spring = sp ? sp.pos : 0;
        const offset = Math.max(-1.5, Math.min(7.5, spring * 7.0));
        const pressed = this.pressedMidis.has(k.midi) || spring > 0.35;
        const target = this.waitingForMidis.has(k.midi);

        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        this._roundRect(ctx, k.x + 2, k.y + offset + 3, k.w, k.h, 5);
        ctx.fill();

        const grad = ctx.createLinearGradient(k.x, k.y + offset, k.x, k.y + offset + k.h);
        if (pressed) {
          grad.addColorStop(0, '#f472b6');
          grad.addColorStop(1, '#7e22ce');
        } else if (target) {
          grad.addColorStop(0, '#fde047');
          grad.addColorStop(1, '#ea580c');
        } else {
          grad.addColorStop(0, '#273549');
          grad.addColorStop(1, '#020617');
        }

        ctx.fillStyle = grad;
        this._roundRect(ctx, k.x, k.y + offset, k.w, k.h - offset * 0.4, 5);
        ctx.fill();
        ctx.strokeStyle = target ? '#fef08a' : pressed ? '#ffffff' : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = target || pressed ? 1.8 : 1;
        ctx.stroke();

        ctx.fillStyle = pressed ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)';
        ctx.fillRect(k.x + 2, k.y + offset + 3, k.w - 4, 4);

        if (this.showSolfege && k.w >= 15) {
          ctx.fillStyle = target ? '#0f172a' : '#f8fafc';
          ctx.font = '800 8px Pretendard, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(k.solfege, k.cx, k.y + k.h - 14 + offset * 0.3);
        }
        ctx.restore();
      });
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  global.PianoPlayMode = PianoPlayMode;
})(window);
