/* ==========================================================================
   SIWOO MUSIC PIANO — 60fps Perspective 3D 4-Lane Rhythm Game Engine
   - Magic Tiles 3 Style "Tap First Tile to Start" UX
   - 4 Note Types: Tap, Long (Hold Gauge + Sustain), Double (Tethered), Fever
   - 5 Live Canvas Themes (Aurora, Cyber, Sakura, Galaxy, Seoul Hangang Night)
   - Millisecond Judgements, Fever 2x-4x Overdrive, 3D Bottom Piano Deck
   - Stars (1-3) + Endless Accelerated Encore Crowns (1-3)
   - 4-Finger Multitouch (pointerdown 0ms) + Desktop Keyboard (D/F/J/K)
   ========================================================================== */
(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const DIFF_CONFIG = {
    easy: {
      hearts: 3,
      travelSec: 1.85,
      perfect: 0.082,
      great: 0.145,
      good: 0.215,
      missAfter: 0.225,
      label: '쉬움'
    },
    normal: {
      hearts: 3,
      travelSec: 1.52,
      perfect: 0.068,
      great: 0.125,
      good: 0.185,
      missAfter: 0.198,
      label: '보통'
    },
    hard: {
      hearts: 2,
      travelSec: 1.24,
      perfect: 0.055,
      great: 0.105,
      good: 0.158,
      missAfter: 0.172,
      label: '어려움'
    }
  };

  const ENCORE_SPEEDS = [1.0, 1.18, 1.34, 1.50];

  class RhythmGameEngine {
    constructor(canvas, audio, store, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.audio = audio;
      this.store = store;
      this.callbacks = callbacks;

      this.width = 390;
      this.height = 844;
      this.dpr = 1;

      this.rafId = null;
      this.lastTs = 0;
      this.running = false;
      this.paused = false;

      // Song & play state
      this.song = null;
      this.difficulty = 'normal';
      this.phase = 'idle'; // 'idle' | 'waiting_start' | 'playing' | 'ended'
      this.songTime = 0;
      this.encoreLevel = 0; // 0 = main song, 1..3 = accelerated encore crowns
      this.speedMult = 1.0;

      // Gameplay notes & accompaniment instances
      this.notes = [];
      this.accEvents = [];
      this.accCursor = 0;

      // Stats
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.feverLevel = 1; // 1, 2, 3, 4
      this.hearts = 3;
      this.maxHearts = 3;
      this.stars = 0;
      this.crowns = 0;
      this.counts = { perfect: 0, great: 0, good: 0, miss: 0 };

      // Visual juice & tactile spring physics
      this.lanePressed = [false, false, false, false];
      this.laneFlash = [0, 0, 0, 0];
      this.laneHitGlow = [0, 0, 0, 0];
      this.laneBeam = [0, 0, 0, 0];
      this.receptorPulse = [0, 0, 0, 0];
      this.keySpringPos = [0, 0, 0, 0]; // 0 = rest, 1.0 = full deep press (10px), <0 = spring overshoot
      this.keySpringVel = [0, 0, 0, 0];
      this.particles = [];
      this.shockwaves = [];
      this.shatterTiles = [];
      this.floatingPoints = [];
      this.judgements = [];
      this.banner = null;
      this.screenPunch = 0;
      this.stagePunchY = 0;
      this.stagePunchVel = 0;
      this.missFlash = 0;
      this.bgTime = 0;

      // Cached canvas rect for zero-reflow 0ms pointerdown response
      this.canvasRect = { left: 0, top: 0, width: 390, height: 844 };

      // Ambient theme particles (stars, petals, meteors)
      this.ambient = this._createAmbientEntities();

      // Active multi-touch pointers & sustained voices
      this.activePointers = new Map(); // pointerId -> lane
      this.activeKeys = new Set();
      this.holdingNotes = [null, null, null, null]; // per-lane active long note

      // Geometry cache (recomputed on resize)
      this.geom = {};

      this._bindEvents();
      this.resize();
    }

    _createAmbientEntities() {
      const stars = [];
      for (let i = 0; i < 64; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random() * 0.65,
          r: 0.7 + Math.random() * 1.9,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 2.2
        });
      }
      const petals = [];
      for (let i = 0; i < 28; i++) {
        petals.push({
          x: Math.random(),
          y: Math.random(),
          vx: -0.02 - Math.random() * 0.03,
          vy: 0.035 + Math.random() * 0.045,
          size: 5 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 2.4
        });
      }
      return { stars, petals, meteors: [] };
    }

    resize() {
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: global.innerWidth, height: global.innerHeight };
      this.width = Math.max(300, Math.round(rect.width || global.innerWidth));
      this.height = Math.max(400, Math.round(rect.height || global.innerHeight));
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const isLandscape = this.width >= this.height * 1.05;
      const topY = isLandscape ? this.height * 0.145 : this.height * 0.145;
      const hitY = isLandscape ? this.height * 0.785 : this.height * 0.775;
      const deckBottomY = isLandscape ? this.height * 0.965 : this.height * 0.955;

      const bottomW = isLandscape
        ? Math.min(this.width * 0.52, 620)
        : Math.min(this.width * 0.95, 440);
      const topW = bottomW * (isLandscape ? 0.48 : 0.56);

      const cx = this.width * 0.5;
      this.geom = {
        isLandscape,
        cx,
        topY,
        hitY,
        deckBottomY,
        topW,
        bottomW,
        topLeft: cx - topW * 0.5,
        bottomLeft: cx - bottomW * 0.5
      };
      this.canvasRect = this.canvas.getBoundingClientRect();
    }

    _vibrate(pattern) {
      if (!this.store || !this.store.state || !this.store.state.settings || this.store.state.settings.haptics === false) {
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(pattern);
        } catch (_) {}
      }
    }

    _bindEvents() {
      this._onResize = () => this.resize();
      global.addEventListener('resize', this._onResize);

      this._onPointerDown = (e) => {
        if (!this.running || this.paused || this.phase === 'ended' || this.phase === 'idle') return;
        e.preventDefault();
        this.audio.unlock();
        const lane = this._clientXToLane(e.clientX);
        if (lane < 0) return;
        this.activePointers.set(e.pointerId, lane);
        this.triggerLaneDown(lane);
      };

      this._onPointerUp = (e) => {
        if (!this.activePointers.has(e.pointerId)) return;
        const lane = this.activePointers.get(e.pointerId);
        this.activePointers.delete(e.pointerId);
        // Only release lane if no other finger/key holds it
        let stillHeld = false;
        for (const l of this.activePointers.values()) if (l === lane) stillHeld = true;
        if (!stillHeld) this.triggerLaneUp(lane);
      };

      this.canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
      global.addEventListener('pointerup', this._onPointerUp);
      global.addEventListener('pointercancel', this._onPointerUp);

      const KEY_TO_LANE = {
        KeyD: 0, Digit1: 0, ArrowLeft: 0,
        KeyF: 1, Digit2: 1, ArrowDown: 1,
        KeyJ: 2, Digit3: 2, ArrowUp: 2,
        KeyK: 3, Digit4: 3, ArrowRight: 3
      };

      this._onKeyDown = (e) => {
        if (!this.running || this.paused || this.phase === 'ended' || this.phase === 'idle') return;
        if (e.repeat) return;
        if (e.code === 'Space') {
          e.preventDefault();
          this.audio.unlock();
          if (this.phase === 'waiting_start' && this.notes.length > 0) {
            this.triggerLaneDown(this.notes[0].lane);
          } else {
            // Hit closest upcoming unhit note on spacebar (helpful accessibility/bonus)
            const next = this._findClosestActiveNote();
            if (next) this.triggerLaneDown(next.lane);
          }
          return;
        }
        const lane = KEY_TO_LANE[e.code];
        if (lane !== undefined) {
          e.preventDefault();
          this.audio.unlock();
          this.activeKeys.add(e.code);
          this.triggerLaneDown(lane);
        }
      };

      this._onKeyUp = (e) => {
        if (e.code === 'Space') {
          for (let l = 0; l < 4; l++) {
            if (this.holdingNotes[l]) this.triggerLaneUp(l);
          }
          return;
        }
        const lane = KEY_TO_LANE[e.code];
        if (lane !== undefined) {
          this.activeKeys.delete(e.code);
          this.triggerLaneUp(lane);
        }
      };

      global.addEventListener('keydown', this._onKeyDown);
      global.addEventListener('keyup', this._onKeyUp);
    }

    _clientXToLane(clientX) {
      // Zero DOM reflow: use cached canvasRect updated on resize
      const left = this.canvasRect ? this.canvasRect.left : 0;
      const x = clientX - left;
      const g = this.geom;
      // On mobile portrait, span the entire screen width with zero dead edge gutters so rapid thumb taps never drop!
      if (!g.isLandscape) {
        const norm = clamp(x / Math.max(1, this.width), 0, 0.9999);
        return Math.floor(norm * 4);
      }
      const pad = 42;
      if (x < g.bottomLeft - pad || x > g.bottomLeft + g.bottomW + pad) return -1;
      const norm = clamp((x - g.bottomLeft) / g.bottomW, 0, 0.9999);
      return Math.floor(norm * 4);
    }

    _findClosestActiveNote() {
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.hit || n.missed) continue;
        const d = Math.abs(n.time - this.songTime);
        if (d < bestDist && d <= 0.24) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    }

    /* ---------------- Song Lifecycle ---------------- */

    startSong(song, difficulty = 'normal') {
      this.stop();
      this.song = song;
      this.difficulty = DIFF_CONFIG[difficulty] ? difficulty : 'normal';
      const cfg = DIFF_CONFIG[this.difficulty];

      this.encoreLevel = 0;
      this.speedMult = ENCORE_SPEEDS[0];
      this.score = 0;
      this.combo = 0;
      this.maxCombo = 0;
      this.feverLevel = 1;
      this.hearts = cfg.hearts;
      this.maxHearts = cfg.hearts;
      this.stars = 0;
      this.crowns = 0;
      this.counts = { perfect: 0, great: 0, good: 0, miss: 0 };

      this.particles = [];
      this.shockwaves = [];
      this.shatterTiles = [];
      this.floatingPoints = [];
      this.judgements = [];
      this.banner = null;
      this.screenPunch = 0;
      this.stagePunchY = 0;
      this.stagePunchVel = 0;
      this.missFlash = 0;
      this.lanePressed = [false, false, false, false];
      this.laneFlash = [0, 0, 0, 0];
      this.laneHitGlow = [0, 0, 0, 0];
      this.laneBeam = [0, 0, 0, 0];
      this.receptorPulse = [0, 0, 0, 0];
      this.keySpringPos = [0, 0, 0, 0];
      this.keySpringVel = [0, 0, 0, 0];
      this.holdingNotes = [null, null, null, null];

      this._preparePassNotes(0);

      // Magic Tiles UX: first note rests right on the hit line waiting for the player's tap!
      const firstTime = this.notes.length ? this.notes[0].time : 0.6;
      this.songTime = firstTime;
      this.phase = 'waiting_start';
      this.paused = false;
      this.running = true;
      this.lastTs = performance.now();

      this._emitHud();
      this._loop(this.lastTs);
    }

    _preparePassNotes(encoreLevel) {
      const srcNotes = this.song.isCustom && this.song.charts
        ? (this.song.charts[this.difficulty] || this.song.notes || [])
        : (this.song.notes || []);

      // Sort notes chronologically
      const sorted = [...srcNotes].sort((a, b) => a.time - b.time);

      // Pre-compute double pairs (same timestamp within 15ms)
      this.notes = sorted.map((n, idx) => ({
        id: idx,
        time: n.time,
        lane: clamp(n.lane, 0, 3),
        midi: n.midi || 60 + n.lane * 4,
        type: n.type || 'tap',
        duration: n.duration || 0.22,
        cowbell: !!n.cowbell,
        hit: false,
        holding: false,
        holdCompleted: false,
        holdProgress: 0,
        holdTickTimer: 0,
        missed: false,
        voice: null,
        encoreLevel
      }));

      this.accEvents = (this.song.accompaniment || []).map((e) => ({ ...e }));
      this.accCursor = 0;
    }

    setPaused(p) {
      if (!this.running || this.phase === 'ended') return;
      this.paused = !!p;
      if (this.paused) {
        this._releaseAllHoldingVoices();
        if (this.song && this.song.isCustom) {
          this.audio.stopCustomTrack();
        }
      } else {
        this.lastTs = performance.now();
        if (this.song && this.song.isCustom && this.phase === 'playing' && this.song.audioBuffer) {
          this.audio.startCustomTrack(this.song.audioBuffer, this.songTime, this.speedMult);
        }
      }
    }

    finishNow() {
      if (!this.running || this.phase === 'ended') return;
      this._endGame(this.stars > 0 || this.encoreLevel > 0);
    }

    stop() {
      this.running = false;
      this.paused = false;
      this.phase = 'idle';
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this._releaseAllHoldingVoices();
      this.audio.stopCustomTrack();
      this.activePointers.clear();
      this.activeKeys.clear();
    }

    _releaseAllHoldingVoices() {
      for (let l = 0; l < 4; l++) {
        const hn = this.holdingNotes[l];
        if (hn && hn.voice) {
          hn.voice.release(0.16);
          hn.voice = null;
        }
        this.holdingNotes[l] = null;
      }
    }

    /* ---------------- Input & Hit Judgement ---------------- */

    triggerLaneDown(lane) {
      if (lane < 0 || lane > 3) return;
      this.lanePressed[lane] = true;
      this.laneFlash[lane] = 1.0;
      // Instant deep spring impulse on the physical 3D piano key (0ms tactile visual snap!)
      this.keySpringPos[lane] = Math.max(this.keySpringPos[lane], 0.92);
      this.keySpringVel[lane] = 9.5;
      this.receptorPulse[lane] = Math.max(this.receptorPulse[lane], 0.6);

      // 1) Waiting on first tile! (Magic Tiles start UX)
      if (this.phase === 'waiting_start') {
        const firstNote = this.notes[0];
        if (!firstNote) {
          this.phase = 'playing';
          return;
        }
        // Check if this lane matches the first tile (or simultaneous first pair)
        const starterCandidates = this.notes.filter((n) => Math.abs(n.time - firstNote.time) < 0.025 && !n.hit);
        const match = starterCandidates.find((n) => n.lane === lane);
        if (match) {
          this.phase = 'playing';
          // Advance accompaniment cursor right to firstNote.time so lead-in doesn't fire late
          while (this.accCursor < this.accEvents.length && this.accEvents[this.accCursor].time < firstNote.time - 0.02) {
            this.accCursor++;
          }
          // Start original audio synced if Custom MP3 song!
          if (this.song.isCustom && this.song.audioBuffer) {
            this.audio.startCustomTrack(this.song.audioBuffer, firstNote.time, this.speedMult);
          }
          this._registerHit(match, 0);
          // If it was a double starter, give the player a small grace window for the second note
        }
        return;
      }

      if (this.phase !== 'playing') return;

      const cfg = DIFF_CONFIG[this.difficulty];
      // Find earliest unhit note in this lane within hit window
      let candidate = null;
      let bestDelta = Infinity;
      const maxWin = cfg.good + 0.025;

      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.lane !== lane || n.hit || n.missed) continue;
        const delta = Math.abs(n.time - this.songTime);
        if (delta <= maxWin && delta < bestDelta) {
          bestDelta = delta;
          candidate = n;
        }
        if (n.time - this.songTime > maxWin + 0.2) break;
      }

      if (candidate) {
        this._registerHit(candidate, bestDelta);
      } else {
        // Light mechanical keybed touch even on empty lane tap so keys feel physically alive
        this.screenPunch = Math.max(this.screenPunch, 0.14);
        this.stagePunchVel += 22;
      }
    }

    triggerLaneUp(lane) {
      if (lane < 0 || lane > 3) return;
      this.lanePressed[lane] = false;
      // Spring rebound impulse upward when lifting finger
      this.keySpringVel[lane] = -12.5;

      const hn = this.holdingNotes[lane];
      if (hn) {
        hn.holding = false;
        if (hn.voice) {
          hn.voice.release(0.2);
          hn.voice = null;
        }
        // If held at least 65% of long duration, award completion bonus + clean damper release tick!
        if (!hn.holdCompleted && hn.holdProgress >= 0.65) {
          hn.holdCompleted = true;
          this.score += 60 * this.feverLevel;
          this.audio.playLongReleaseTick(lane);
          this._vibrate(10);
          this._spawnBurst(lane, 'perfect', true);
          this._spawnFloatingPoint(lane, `+${60 * this.feverLevel}`, '#fde047');
        }
        this.holdingNotes[lane] = null;
      }
    }

    _registerHit(note, absDelta) {
      const cfg = DIFF_CONFIG[this.difficulty];
      let grade = 'good';
      let basePoints = 45;
      let label = 'GOOD';
      let color = '#fbbf24';

      if (absDelta <= cfg.perfect) {
        grade = 'perfect';
        basePoints = 100;
        label = 'PERFECT!';
        color = '#38bdf8';
      } else if (absDelta <= cfg.great) {
        grade = 'great';
        basePoints = 75;
        label = 'GREAT';
        color = '#4ade80';
      }

      if (note.type === 'fever') {
        basePoints = Math.round(basePoints * 1.5);
        if (grade === 'perfect') label = 'FEVER PERFECT!';
      } else if (note.type === 'double') {
        basePoints = Math.round(basePoints * 1.25);
      }

      note.hit = true;
      this.counts[grade]++;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      // Update Fever multiplier (10 -> x2, 30 -> x3, 50 -> x4, 100 -> LEGEND x4)
      const prevFever = this.feverLevel;
      if (this.combo >= 50) this.feverLevel = 4;
      else if (this.combo >= 30) this.feverLevel = 3;
      else if (this.combo >= 10) this.feverLevel = 2;
      else this.feverLevel = 1;

      if (this.feverLevel > prevFever) {
        this.audio.playFeverUp();
        this._showBanner(
          this.feverLevel === 4 ? 'ULTRA FEVER x4!' : `FEVER x${this.feverLevel}!`,
          this.feverLevel === 4 ? '#fde047' : '#38bdf8'
        );
      } else if (this.combo === 100) {
        this.audio.playFeverUp();
        this._showBanner('100 COMBO LEGEND!', '#f472b6');
      }

      const gained = Math.round(basePoints * this.feverLevel * (1 + this.encoreLevel * 0.25));
      this.score += gained;

      // Play real musical sound + crisp tactile keystroke layer (both built-in 24 songs & Custom MP3!)
      const isLong = note.type === 'long';
      const vel = grade === 'perfect' ? 0.96 : grade === 'great' ? 0.80 : 0.66;
      if (this.song.isCustom) {
        if (this.store.state.settings.customHitSfx !== false) {
          this.audio.playCustomHitTap(note.lane, grade === 'perfect');
          this.audio.playTactileHitLayer(grade, note.lane, this.combo, true);
        }
        if (isLong) {
          note.holding = true;
          this.holdingNotes[note.lane] = note;
        }
      } else {
        const voice = this.audio.playNote(note.midi, vel, note.duration, isLong);
        this.audio.playTactileHitLayer(grade, note.lane, this.combo, false);
        if (note.cowbell) {
          this.audio.playCowbellNote(note.midi, 0.54, Math.min(note.duration, 0.22));
        }
        if (isLong) {
          note.holding = true;
          note.voice = voice;
          this.holdingNotes[note.lane] = note;
        }
      }

      // Mobile tactile haptic pulse
      const isBig = note.type === 'fever' || note.type === 'double';
      if (isLong) {
        this._vibrate(12);
      } else if (grade === 'perfect') {
        this._vibrate(this.feverLevel >= 2 || isBig ? 16 : 12);
      } else {
        this._vibrate(7);
      }

      // Visual tactile juice: deep key plunge, laser beam, receptor flare, tile shatter, micro stage recoil!
      this.laneHitGlow[note.lane] = 1.0;
      this.laneBeam[note.lane] = 1.0;
      this.receptorPulse[note.lane] = 1.0;
      this.keySpringPos[note.lane] = 1.05;
      this.keySpringVel[note.lane] = 12.0;

      const punchAmp = isBig ? 3.5 : grade === 'perfect' ? 2.5 : 1.6;
      this.stagePunchY = Math.max(this.stagePunchY, punchAmp);
      this.stagePunchVel = punchAmp * 14;
      this.screenPunch = Math.min(1.0, this.screenPunch + (isBig ? 0.72 : 0.42));

      if (!isLong) {
        this._spawnShatterTile(note.lane, note.type, grade);
      }
      this._spawnBurst(note.lane, grade, isBig);
      this._spawnJudgement(label, color, note.lane);
      this._updateStarMilestones();
      this._emitHud();
    }

    _registerMiss(note) {
      note.missed = true;
      this.counts.miss++;
      this.combo = 0;
      this.feverLevel = 1;
      this.hearts = Math.max(0, this.hearts - 1);
      this.missFlash = 1.0;

      this._vibrate([22, 24, 22]);
      this.audio.playMiss();
      this._spawnJudgement('MISS', '#f43f5e', note.lane);
      this._emitHud();

      if (this.hearts <= 0) {
        // If already cleared main song (Encore mode), still a Victory with earned stars/crowns!
        this._endGame(this.encoreLevel > 0 || this.stars >= 1);
      }
    }

    _updateStarMilestones() {
      if (this.encoreLevel > 0) {
        this.stars = 3;
        return;
      }
      const total = Math.max(1, this.notes.length);
      const handled = this.counts.perfect + this.counts.great + this.counts.good;
      const ratio = handled / total;
      const prev = this.stars;

      if (ratio >= 0.88 && this.stars < 3) this.stars = 3;
      else if (ratio >= 0.56 && this.stars < 2) this.stars = 2;
      else if (ratio >= 0.26 && this.stars < 1) this.stars = 1;

      if (this.stars > prev) {
        this.audio.playStarFanfare();
        this._showBanner(`★ ${this.stars}성 달성!`, '#fde047');
      }
    }

    _advanceEncoreOrFinish() {
      // Completed a pass!
      if (this.encoreLevel === 0) {
        // Ensure at least 1-3 stars based on accuracy upon finishing main song
        const acc = this._calcAccuracy();
        if (acc >= 82) this.stars = 3;
        else if (acc >= 62) this.stars = Math.max(this.stars, 2);
        else this.stars = Math.max(this.stars, 1);
      } else {
        this.crowns = Math.min(3, this.encoreLevel);
        this.audio.playCrownFanfare();
      }

      if (this.encoreLevel >= 3) {
        // Master 3-Crown Clear!
        this.crowns = 3;
        this._showBanner('👑 3크라운 마스터 클리어!', '#fde047');
        this._endGame(true);
        return;
      }

      // Launch Next Accelerated Encore Loop!
      this.encoreLevel++;
      this.speedMult = ENCORE_SPEEDS[this.encoreLevel];
      // Restore 1 heart as Encore bonus (up to maxHearts)
      this.hearts = Math.min(this.maxHearts, this.hearts + 1);

      this._preparePassNotes(this.encoreLevel);
      this.songTime = 0;

      if (this.song.isCustom && this.song.audioBuffer) {
        this.audio.startCustomTrack(this.song.audioBuffer, 0, this.speedMult);
      }

      this.audio.playCrownFanfare();
      this._showBanner(
        `👑 앙코르 ${this.encoreLevel}단계! (${this.speedMult.toFixed(2)}x 가속)`,
        '#fde047'
      );
      this._emitHud();
    }

    _calcAccuracy() {
      const total = this.counts.perfect + this.counts.great + this.counts.good + this.counts.miss;
      if (total === 0) return 100;
      const weighted = this.counts.perfect * 100 + this.counts.great * 80 + this.counts.good * 50;
      return Math.round((weighted / (total * 100)) * 100);
    }

    _endGame(cleared) {
      this.phase = 'ended';
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this._releaseAllHoldingVoices();
      this.audio.stopCustomTrack();

      const accuracy = this._calcAccuracy();
      let rank = 'C';
      if (accuracy >= 96 && this.counts.miss === 0) rank = 'SSS';
      else if (accuracy >= 92) rank = 'SS';
      else if (accuracy >= 85) rank = 'S';
      else if (accuracy >= 74) rank = 'A';
      else if (accuracy >= 60) rank = 'B';

      const result = {
        songId: this.song.id,
        songTitle: this.song.title,
        composer: this.song.composer,
        difficulty: this.difficulty,
        cleared: !!cleared,
        score: this.score,
        maxCombo: this.maxCombo,
        accuracy,
        rank,
        stars: this.stars,
        crowns: this.crowns,
        perfect: this.counts.perfect,
        great: this.counts.great,
        good: this.counts.good,
        miss: this.counts.miss
      };

      const saveInfo = this.store.recordSongResult(this.song.id, result);
      result.earnedCoins = saveInfo.earnedCoins;
      result.isNewBest = saveInfo.isNewBest;

      if (cleared) this.audio.playCrownFanfare();
      if (this.callbacks.onGameEnd) this.callbacks.onGameEnd(result);
    }

    _emitHud() {
      if (!this.callbacks.onHudUpdate) return;
      const dur = Math.max(1, this.song ? this.song.duration : 1);
      this.callbacks.onHudUpdate({
        score: this.score,
        combo: this.combo,
        feverLevel: this.feverLevel,
        hearts: this.hearts,
        maxHearts: this.maxHearts,
        stars: this.stars,
        crowns: this.crowns,
        encoreLevel: this.encoreLevel,
        speedMult: this.speedMult,
        progress: clamp(this.songTime / dur, 0, 1),
        phase: this.phase
      });
    }

    /* ---------------- Main 60fps Loop ---------------- */

    _loop(ts) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused) {
        this._update(dt);
      }
      this._render();

      if (this.running) {
        this.rafId = requestAnimationFrame((t) => this._loop(t));
      }
    }

    _update(dt) {
      this.bgTime += dt;
      this.screenPunch = Math.max(0, this.screenPunch - dt * 3.8);
      this.missFlash = Math.max(0, this.missFlash - dt * 2.8);

      // Micro vertical stage recoil spring (fast snappy return to 0, zero dizziness)
      const stageForce = -420 * this.stagePunchY - 34 * this.stagePunchVel;
      this.stagePunchVel += stageForce * dt;
      this.stagePunchY = clamp(this.stagePunchY + this.stagePunchVel * dt, -1.2, 4.0);
      if (Math.abs(this.stagePunchY) < 0.04 && Math.abs(this.stagePunchVel) < 0.4) {
        this.stagePunchY = 0;
        this.stagePunchVel = 0;
      }

      // 3D Bottom Piano Keys physical spring-damper animation (deep plunge + springy overshoot!)
      for (let i = 0; i < 4; i++) {
        this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 4.4);
        this.laneHitGlow[i] = Math.max(0, this.laneHitGlow[i] - dt * 3.2);
        this.laneBeam[i] = Math.max(0, this.laneBeam[i] - dt * 4.8);
        this.receptorPulse[i] = Math.max(0, this.receptorPulse[i] - dt * 5.2);

        const target = this.lanePressed[i] ? 1.0 : 0.0;
        const stiffness = this.lanePressed[i] ? 640 : 480;
        const damping = this.lanePressed[i] ? 28 : 19;
        const acc = (target - this.keySpringPos[i]) * stiffness - this.keySpringVel[i] * damping;
        this.keySpringVel[i] += acc * dt;
        this.keySpringPos[i] = clamp(this.keySpringPos[i] + this.keySpringVel[i] * dt, -0.26, 1.25);
      }

      if (this.phase === 'playing') {
        this.songTime += dt * this.speedMult;
        const cfg = DIFF_CONFIG[this.difficulty];

        // 1) Fire synchronized backing accompaniment (Bass, Pad, Drums)
        if (!this.song.isCustom) {
          while (this.accCursor < this.accEvents.length && this.accEvents[this.accCursor].time <= this.songTime) {
            const ev = this.accEvents[this.accCursor++];
            if (ev.kind === 'bass') {
              this.audio.playBass(ev.midi, ev.vel, ev.dur / this.speedMult);
            } else if (ev.kind === 'bass808') {
              this.audio.playDrum('bass808', ev.vel);
            } else if (ev.kind === 'pad') {
              this.audio.playPadChord(ev.midis, ev.vel, ev.dur / this.speedMult);
            } else if (ev.kind === 'drum') {
              this.audio.playDrum(ev.drumType, ev.vel);
            }
          }
        }

        // 2) Update held Long Notes (sustain gauge + 0.15s tick +15 popups + continuous sparks + 4ms haptic)
        for (let l = 0; l < 4; l++) {
          const hn = this.holdingNotes[l];
          if (!hn) continue;
          const elapsed = this.songTime - hn.time;
          hn.holdProgress = clamp(elapsed / Math.max(0.15, hn.duration), 0, 1);
          hn.holdTickTimer += dt;
          this.laneHitGlow[l] = 0.92;
          this.laneBeam[l] = Math.max(this.laneBeam[l], 0.65);
          this.keySpringPos[l] = Math.max(this.keySpringPos[l], 0.96);

          if (Math.random() < dt * 28) {
            this._spawnHoldSpark(l);
          }

          if (hn.holdTickTimer >= 0.15) {
            hn.holdTickTimer = 0;
            const tickPts = 15 * this.feverLevel;
            this.score += tickPts;
            this._vibrate(4);
            this._spawnHoldSpark(l);
            this._spawnFloatingPoint(l, `+${tickPts}`, '#fde047');
            this._emitHud();
          }
          if (hn.holdProgress >= 1.0) {
            hn.holding = false;
            hn.holdCompleted = true;
            if (hn.voice) {
              hn.voice.release(0.18);
              hn.voice = null;
            }
            const endPts = 75 * this.feverLevel;
            this.score += endPts;
            this.audio.playLongReleaseTick(l);
            this._vibrate(10);
            this._spawnBurst(l, 'perfect', true);
            this._spawnFloatingPoint(l, `+${endPts}`, '#ffffff');
            this.holdingNotes[l] = null;
            this._emitHud();
          }
        }

        // 3) Check missed notes
        for (let i = 0; i < this.notes.length; i++) {
          const n = this.notes[i];
          if (n.hit || n.missed) continue;
          if (this.songTime - n.time > cfg.missAfter) {
            this._registerMiss(n);
            if (!this.running) return;
          }
          if (n.time > this.songTime + 0.3) break;
        }

        // 4) Check song pass completion -> Encore!
        const lastNoteEnd = this.notes.length
          ? Math.max(this.song.duration - 0.3, this.notes[this.notes.length - 1].time + 0.85)
          : this.song.duration;

        if (this.songTime >= lastNoteEnd) {
          this._advanceEncoreOrFinish();
          return;
        }

        // Periodic HUD progress refresh
        this._emitHud();
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.rot += p.vrot * dt;
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.shatterTiles.length - 1; i >= 0; i--) {
        const st = this.shatterTiles[i];
        st.life -= dt;
        if (st.life <= 0) this.shatterTiles.splice(i, 1);
      }

      for (let i = this.floatingPoints.length - 1; i >= 0; i--) {
        const fp = this.floatingPoints[i];
        fp.life -= dt;
        fp.y -= dt * 68;
        if (fp.life <= 0) this.floatingPoints.splice(i, 1);
      }

      for (let i = this.judgements.length - 1; i >= 0; i--) {
        const j = this.judgements[i];
        j.life -= dt;
        j.y -= dt * 44;
        if (j.life <= 0) this.judgements.splice(i, 1);
      }

      if (this.banner) {
        this.banner.life -= dt;
        if (this.banner.life <= 0) this.banner = null;
      }

      // Update ambient petals & meteors
      this.ambient.petals.forEach((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;
        if (pt.y > 1.05) { pt.y = -0.05; pt.x = Math.random(); }
        if (pt.x < -0.05) pt.x = 1.05;
      });
      if (this.feverLevel >= 2 && Math.random() < dt * (1.2 + this.feverLevel)) {
        this.ambient.meteors.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.28,
          vx: 320 + Math.random() * 240,
          vy: 140 + Math.random() * 120,
          life: 0.55
        });
      }
      for (let i = this.ambient.meteors.length - 1; i >= 0; i--) {
        const m = this.ambient.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt;
        if (m.life <= 0) this.ambient.meteors.splice(i, 1);
      }
    }

    /* ---------------- Visual FX Spawners ---------------- */

    _laneCenterAtHit(lane) {
      const g = this.geom;
      return g.bottomLeft + ((lane + 0.5) / 4) * g.bottomW;
    }

    _spawnBurst(lane, grade, big = false) {
      const theme = this.store.getTheme();
      const effectId = this.store.state.equippedEffect || 'spark';
      const x = this._laneCenterAtHit(lane);
      const y = this.geom.hitY;
      const count = big ? 28 : grade === 'perfect' ? 20 : 12;
      const palette = grade === 'perfect'
        ? [theme.accent1, '#ffffff', '#fde047', theme.accent2]
        : grade === 'great'
          ? ['#4ade80', '#38bdf8', '#ffffff']
          : ['#fbbf24', '#ffffff'];

      for (let i = 0; i < count; i++) {
        const ang = -Math.PI + Math.random() * Math.PI * 1.18 - 0.09;
        const spd = (big ? 240 : 165) + Math.random() * 270;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 34,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          gravity: effectId === 'petal' ? 140 : 440,
          size: (big ? 6 : 4.2) + Math.random() * 4.8,
          color: palette[i % palette.length],
          kind: i % 3 === 0 ? 'shard' : effectId,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          life: 0.44 + Math.random() * 0.28,
          maxLife: 0.72
        });
      }

      // Dual concentric Shockwave Rings (inner hot white-gold + outer neon blast!)
      this.shockwaves.push({
        x,
        y,
        color: '#ffffff',
        radius: big ? 68 : 50,
        lineWidth: 4.5,
        life: 0.24,
        maxLife: 0.24,
        kind: 'inner'
      });
      this.shockwaves.push({
        x,
        y,
        color: grade === 'perfect' ? theme.hitBar : palette[0],
        radius: big ? 102 : 76,
        lineWidth: 3.2,
        life: 0.36,
        maxLife: 0.36,
        kind: effectId
      });
    }

    _spawnShatterTile(lane, type, grade) {
      const theme = this.store.getTheme();
      const color = type === 'fever' ? '#fde047' : type === 'double' ? theme.doubleTop : theme.tileTop;
      this.shatterTiles.push({
        lane,
        color,
        isPerfect: grade === 'perfect',
        life: 0.14,
        maxLife: 0.14
      });
    }

    _spawnFloatingPoint(lane, text, color = '#fde047') {
      const x = this._laneCenterAtHit(lane) + (Math.random() - 0.5) * 16;
      const y = this.geom.hitY - 26;
      this.floatingPoints.push({
        x,
        y,
        text,
        color,
        life: 0.55,
        maxLife: 0.55
      });
    }

    _spawnHoldSpark(lane) {
      const theme = this.store.getTheme();
      const x = this._laneCenterAtHit(lane);
      const y = this.geom.hitY;
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 26,
          y,
          vx: (Math.random() - 0.5) * 160,
          vy: -130 - Math.random() * 140,
          gravity: 280,
          size: 3 + Math.random() * 3,
          color: i % 2 === 0 ? '#fde047' : theme.longTop,
          kind: this.store.state.equippedEffect || 'spark',
          rot: Math.random() * 6,
          vrot: 6,
          life: 0.32,
          maxLife: 0.32
        });
      }
    }

    _spawnJudgement(text, color, lane) {
      // Single razor-sharp judgement popup so rapid combos never stack/blur
      this.judgements = [{
        text,
        color,
        x: lerp(this.geom.cx, this._laneCenterAtHit(lane), 0.32),
        y: this.geom.hitY - 78,
        life: 0.58,
        maxLife: 0.58
      }];
    }

    _showBanner(text, color = '#fde047') {
      this.banner = { text, color, life: 1.65, maxLife: 1.65 };
    }

    /* ---------------- Perspective Projection Helpers ---------------- */

    _project(progress) {
      // progress 0 = horizon topY, 1 = hitY, >1 passes slightly into piano deck
      const g = this.geom;
      const clamped = clamp(progress, -0.05, 1.32);
      const curved = clamped <= 0 ? 0 : Math.pow(clamped, 1.48);
      const y = lerp(g.topY, g.hitY, curved);
      const w = lerp(g.topW, g.bottomW, curved);
      const left = g.cx - w * 0.5;
      return { y, w, left, scale: w / g.bottomW };
    }

    /* ---------------- Full 60fps Canvas Render ---------------- */

    _render() {
      const ctx = this.ctx;
      const g = this.geom;
      const theme = this.store.getTheme();
      const bands = this.audio.getVisualizerBands(28);
      const bassEnergy = (bands[1] + bands[2] + bands[3]) / 3;

      ctx.save();
      // Snappy tactile micro-recoil vertical stage punch (1.5 - 3.5px, crisp and zero-dizzy)
      if (Math.abs(this.stagePunchY) > 0.05) {
        ctx.translate(0, this.stagePunchY);
      }

      // 1) Theme Sky & Live Animated Concert Scenery
      this._renderThemeBackdrop(ctx, theme, bands, bassEnergy);

      // 2) Horizon Audio Visualizer Bars
      this._renderVisualizer(ctx, theme, bands);

      // 3) 3D Perspective 4-Lane Highway + Floor Reflections
      this._renderHighway(ctx, theme, bassEnergy);

      // 4) Falling Notes (Double Tether -> Long Ribbons -> Tap/Fever Tiles)
      this._renderNotes(ctx, theme);

      // 5) Glowing Judgement Hit Line
      this._renderHitBar(ctx, theme, bassEnergy);

      // 6) Glossy 3D Interactive Bottom Piano Keyboard Deck
      this._renderBottomPianoDeck(ctx, theme);

      // 7) Shockwaves, Particles, Judgements & Combo/Fever Center Callout
      this._renderFxOverlay(ctx, theme);

      // 8) Miss Red Edge Vignette
      if (this.missFlash > 0.01) {
        const grad = ctx.createRadialGradient(g.cx, this.height * 0.5, this.width * 0.2, g.cx, this.height * 0.5, this.width * 0.85);
        grad.addColorStop(0, 'rgba(244,63,94,0)');
        grad.addColorStop(1, `rgba(244,63,94,${(this.missFlash * 0.42).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      ctx.restore();
    }

    _renderThemeBackdrop(ctx, theme, bands, bassEnergy) {
      const w = this.width;
      const h = this.height;
      const g = this.geom;
      const t = this.bgTime;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, theme.skyTop);
      sky.addColorStop(0.52, theme.skyMid);
      sky.addColorStop(1, theme.skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Fever radial overdrive aura behind stage
      if (this.feverLevel >= 2) {
        const fAlpha = 0.14 + (this.feverLevel - 1) * 0.08 + bassEnergy * 0.12;
        const rg = ctx.createRadialGradient(g.cx, g.topY + 40, 10, g.cx, g.topY + 80, Math.max(w, h) * 0.65);
        rg.addColorStop(0, this.feverLevel >= 4 ? `rgba(253,224,71,${fAlpha})` : `rgba(56,189,248,${fAlpha})`);
        rg.addColorStop(0.5, `rgba(168,85,247,${fAlpha * 0.55})`);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      }

      // Twinkling Stars (shared subtle depth)
      this.ambient.stars.forEach((s) => {
        const a = 0.25 + 0.65 * Math.abs(Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (theme.id === 'aurora') {
        // Sweeping Northern Lights Aurora Curtains
        for (let layer = 0; layer < 3; layer++) {
          ctx.save();
          ctx.beginPath();
          const baseY = g.topY * (0.55 + layer * 0.28);
          ctx.moveTo(0, baseY);
          for (let x = 0; x <= w; x += 18) {
            const wave = Math.sin(x * 0.008 + t * (0.9 + layer * 0.25) + layer * 2) * (24 + bassEnergy * 28);
            ctx.lineTo(x, baseY + wave);
          }
          ctx.lineTo(w, baseY + 110);
          ctx.lineTo(0, baseY + 110);
          ctx.closePath();
          const ag = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 110);
          const col = layer === 0 ? '45,212,191' : layer === 1 ? '56,189,248' : '168,85,247';
          ag.addColorStop(0, `rgba(${col}, 0)`);
          ag.addColorStop(0.45, `rgba(${col}, ${(0.22 + bassEnergy * 0.14).toFixed(2)})`);
          ag.addColorStop(1, `rgba(${col}, 0)`);
          ctx.fillStyle = ag;
          ctx.fill();
          ctx.restore();
        }
      } else if (theme.id === 'cyber') {
        // Synthwave Glowing Retro Sun + Perspective Grid
        const sunR = Math.min(w, h) * 0.16 + bassEnergy * 10;
        const sunY = g.topY + 16;
        const sg = ctx.createLinearGradient(g.cx, sunY - sunR, g.cx, sunY + sunR);
        sg.addColorStop(0, '#fde047');
        sg.addColorStop(0.55, '#f43f5e');
        sg.addColorStop(1, '#9333ea');
        ctx.save();
        ctx.beginPath();
        ctx.arc(g.cx, sunY, sunR, 0, Math.PI * 2);
        ctx.fillStyle = sg;
        ctx.fill();
        // Horizontal synthwave cutouts
        ctx.fillStyle = theme.skyMid;
        for (let k = 0; k < 5; k++) {
          ctx.fillRect(g.cx - sunR - 2, sunY + k * (sunR * 0.18), sunR * 2 + 4, 2 + k * 1.1);
        }
        ctx.restore();

        // Side perspective laser floor grid
        ctx.strokeStyle = 'rgba(236,72,153,0.22)';
        ctx.lineWidth = 1;
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(g.cx + i * 24, g.topY);
          ctx.lineTo(g.cx + i * 150, h);
          ctx.stroke();
        }
      } else if (theme.id === 'sakura') {
        // Soft Moon + Floating 3D Cherry Blossom Petals
        const moonX = w * 0.80;
        const moonY = h * 0.13;
        const mg = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 72);
        mg.addColorStop(0, 'rgba(255,241,242,0.92)');
        mg.addColorStop(0.35, 'rgba(249,168,212,0.35)');
        mg.addColorStop(1, 'rgba(249,168,212,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
        ctx.fill();

        this.ambient.petals.forEach((pt) => {
          ctx.save();
          ctx.translate(pt.x * w, pt.y * h);
          ctx.rotate(pt.rot);
          ctx.fillStyle = 'rgba(251,207,232,0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size, pt.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      } else if (theme.id === 'galaxy') {
        // Swirling Nebula Glow Clouds + Shooting Meteors
        const n1 = ctx.createRadialGradient(w * 0.25, h * 0.22, 10, w * 0.25, h * 0.22, w * 0.45);
        n1.addColorStop(0, 'rgba(129,140,248,0.28)');
        n1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = n1;
        ctx.fillRect(0, 0, w, h * 0.65);

        const n2 = ctx.createRadialGradient(w * 0.78, h * 0.28, 10, w * 0.78, h * 0.28, w * 0.42);
        n2.addColorStop(0, 'rgba(56,189,248,0.24)');
        n2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = n2;
        ctx.fillRect(0, 0, w, h * 0.65);
      } else if (theme.id === 'seoul') {
        // Seoul Night Skyline (N Seoul Tower + Lotte World Tower + Hangang Bridge!)
        const horY = g.topY + 34;
        ctx.save();
        ctx.fillStyle = '#071024';
        // City skyline buildings
        const bldgs = [
          [0.02, 0.06, 46], [0.09, 0.05, 68], [0.15, 0.07, 52],
          [0.24, 0.04, 74], [0.72, 0.05, 62], [0.79, 0.06, 78], [0.87, 0.05, 58], [0.93, 0.06, 48]
        ];
        bldgs.forEach(([bx, bw, bh]) => {
          const x = bx * w;
          const rw = bw * w;
          ctx.fillStyle = '#09152e';
          ctx.fillRect(x, horY - bh, rw, bh);
          // Warm amber/cyan office lights
          ctx.fillStyle = 'rgba(251,191,36,0.55)';
          for (let wy = horY - bh + 8; wy < horY - 6; wy += 9) {
            for (let wx = x + 4; wx < x + rw - 5; wx += 7) {
              if (((wx + wy) | 0) % 3 !== 0) ctx.fillRect(wx, wy, 3, 4);
            }
          }
        });

        // N Seoul Tower (left-center skyline)
        const ntx = w * 0.21;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ntx, horY);
        ctx.lineTo(ntx, horY - 92);
        ctx.stroke();
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(ntx - 10, horY - 78, 20, 14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ntx - 9, horY - 74, 18, 4);
        // Blinking red top beacon
        ctx.fillStyle = `rgba(244,63,94,${0.55 + 0.45 * Math.sin(t * 5)})`;
        ctx.beginPath();
        ctx.arc(ntx, horY - 95, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Lotte World Tower (right skyline)
        const ltx = w * 0.84;
        ctx.beginPath();
        ctx.moveTo(ltx - 13, horY);
        ctx.lineTo(ltx - 4, horY - 122);
        ctx.lineTo(ltx + 4, horY - 122);
        ctx.lineTo(ltx + 13, horY);
        ctx.closePath();
        const lg = ctx.createLinearGradient(ltx, horY - 122, ltx, horY);
        lg.addColorStop(0, '#93c5fd');
        lg.addColorStop(0.5, '#1e3a8a');
        lg.addColorStop(1, '#0b1736');
        ctx.fillStyle = lg;
        ctx.fill();

        // Illuminated Hangang Bridge Arches + River Shimmer
        ctx.strokeStyle = 'rgba(251,191,36,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, horY + 2);
        ctx.lineTo(w, horY + 2);
        ctx.stroke();
        for (let a = 0; a < 6; a++) {
          const ax = (a + 0.5) * (w / 6);
          ctx.beginPath();
          ctx.arc(ax, horY + 2, w / 14, Math.PI, 0);
          ctx.stroke();
        }
        // Shimmering Han River Reflections
        for (let r = 0; r < 14; r++) {
          const ry = horY + 10 + r * 8;
          const shimmer = 0.14 + 0.14 * Math.sin(t * 3 + r);
          ctx.fillStyle = r % 2 === 0 ? `rgba(251,191,36,${shimmer.toFixed(2)})` : `rgba(56,189,248,${shimmer.toFixed(2)})`;
          ctx.fillRect(w * 0.05 + ((r * 37) % 40), ry, w * 0.18, 2);
          ctx.fillRect(w * 0.74 + ((r * 29) % 30), ry, w * 0.18, 2);
        }
        ctx.restore();
      }

      // Shooting meteors (during Fever / Galaxy)
      this.ambient.meteors.forEach((m) => {
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${(m.life / 0.55).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 0.09, m.y - m.vy * 0.09);
        ctx.stroke();
        ctx.restore();
      });
    }

    _renderVisualizer(ctx, theme, bands) {
      const g = this.geom;
      const count = bands.length;
      const spanW = g.isLandscape ? Math.min(this.width * 0.88, 980) : this.width * 0.94;
      const startX = g.cx - spanW * 0.5;
      const barW = spanW / count - 3;
      const baseY = g.topY + 4;

      ctx.save();
      for (let i = 0; i < count; i++) {
        const val = bands[i];
        const bh = 6 + val * (g.isLandscape ? 58 : 48) * (1 + (this.feverLevel - 1) * 0.16);
        const x = startX + i * (barW + 3);
        const grad = ctx.createLinearGradient(x, baseY - bh, x, baseY);
        grad.addColorStop(0, this.feverLevel >= 3 ? '#fde047' : theme.accent1);
        grad.addColorStop(0.55, theme.accent2);
        grad.addColorStop(1, 'rgba(255,255,255,0.06)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, baseY - bh, Math.max(2, barW), bh);
      }
      ctx.restore();
    }

    _renderHighway(ctx, theme, bassEnergy) {
      const g = this.geom;

      // Perspective trapezoid surface
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(g.topLeft, g.topY);
      ctx.lineTo(g.topLeft + g.topW, g.topY);
      ctx.lineTo(g.bottomLeft + g.bottomW, g.hitY + 12);
      ctx.lineTo(g.bottomLeft, g.hitY + 12);
      ctx.closePath();

      const surf = ctx.createLinearGradient(0, g.topY, 0, g.hitY);
      surf.addColorStop(0, 'rgba(6, 11, 28, 0.55)');
      surf.addColorStop(0.35, theme.laneBg);
      surf.addColorStop(1, 'rgba(10, 18, 42, 0.94)');
      ctx.fillStyle = surf;
      ctx.fill();

      // Subtle scrolling beat grid lines for speed sensation
      if (this.song) {
        const spb = 60 / Math.max(60, this.song.bpm || 120);
        const cfg = DIFF_CONFIG[this.difficulty];
        const travel = cfg.travelSec / this.speedMult;
        const firstBeat = Math.floor(this.songTime / spb);
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        for (let b = firstBeat; b < firstBeat + 12; b++) {
          const bt = b * spb;
          const p = 1 - (bt - this.songTime) / travel;
          if (p <= 0.02 || p >= 1.02) continue;
          const pr = this._project(p);
          ctx.beginPath();
          ctx.moveTo(pr.left, pr.y);
          ctx.lineTo(pr.left + pr.w, pr.y);
          ctx.stroke();
        }
      }

      // Per-lane vertical press & high-intensity neon laser beam on hit
      for (let l = 0; l < 4; l++) {
        const beam = this.laneBeam[l];
        const intensity = Math.max(this.lanePressed[l] ? 0.55 : 0, this.laneFlash[l] * 0.5, this.laneHitGlow[l] * 0.85, beam);
        if (intensity > 0.02) {
          const tl1 = g.topLeft + (l / 4) * g.topW;
          const tl2 = g.topLeft + ((l + 1) / 4) * g.topW;
          const bl1 = g.bottomLeft + (l / 4) * g.bottomW;
          const bl2 = g.bottomLeft + ((l + 1) / 4) * g.bottomW;

          ctx.beginPath();
          ctx.moveTo(tl1, g.topY);
          ctx.lineTo(tl2, g.topY);
          ctx.lineTo(bl2, g.hitY);
          ctx.lineTo(bl1, g.hitY);
          ctx.closePath();

          const bg = ctx.createLinearGradient(0, g.topY, 0, g.hitY);
          bg.addColorStop(0, 'rgba(255,255,255,0)');
          bg.addColorStop(0.45, this._hexToRgba(theme.accent1, intensity * 0.34));
          bg.addColorStop(1, this._hexToRgba(this.feverLevel >= 3 ? '#fde047' : theme.hitBar, intensity * 0.72));
          ctx.fillStyle = bg;
          ctx.fill();

          // Focused bright white-cyan center laser beam shooting up on hit!
          if (beam > 0.06) {
            const topCx = (tl1 + tl2) * 0.5;
            const botCx = (bl1 + bl2) * 0.5;
            const lg = ctx.createLinearGradient(0, g.topY, 0, g.hitY);
            lg.addColorStop(0, 'rgba(255,255,255,0)');
            lg.addColorStop(0.4, `rgba(255,255,255,${(beam * 0.45).toFixed(2)})`);
            lg.addColorStop(1, `rgba(255,255,255,${(beam * 0.92).toFixed(2)})`);
            ctx.strokeStyle = lg;
            ctx.lineWidth = 3 + beam * 7;
            ctx.beginPath();
            ctx.moveTo(topCx, g.topY);
            ctx.lineTo(botCx, g.hitY);
            ctx.stroke();
          }
        }
      }

      // Lane dividers (perspective converging lines)
      for (let i = 0; i <= 4; i++) {
        const tx = g.topLeft + (i / 4) * g.topW;
        const bx = g.bottomLeft + (i / 4) * g.bottomW;
        const isOuter = i === 0 || i === 4;
        ctx.beginPath();
        ctx.moveTo(tx, g.topY);
        ctx.lineTo(bx, g.hitY + 12);
        ctx.lineWidth = isOuter ? (this.feverLevel >= 2 ? 3.2 : 2.2) : 1.2;
        if (isOuter) {
          const railCol = this.feverLevel >= 4 ? '#fde047' : this.feverLevel >= 2 ? theme.accent2 : theme.accent1;
          ctx.strokeStyle = railCol;
          ctx.shadowColor = railCol;
          ctx.shadowBlur = 10 + bassEnergy * 12;
        } else {
          ctx.strokeStyle = theme.laneLine;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    _renderNotes(ctx, theme) {
      if (!this.notes.length) return;
      const cfg = DIFF_CONFIG[this.difficulty];
      const travel = cfg.travelSec / this.speedMult;

      // 1) Draw glowing horizontal double-note laser tethers first
      for (let i = 0; i < this.notes.length - 1; i++) {
        const a = this.notes[i];
        const b = this.notes[i + 1];
        if (a.type !== 'double' || b.type !== 'double') continue;
        if (Math.abs(a.time - b.time) > 0.025) continue;
        if ((a.hit && b.hit) || (a.missed && b.missed)) continue;

        const p = 1 - (a.time - this.songTime) / travel;
        if (p < 0.02 || p > 1.06) continue;
        const pr = this._project(p);
        const x1 = pr.left + ((a.lane + 0.5) / 4) * pr.w;
        const x2 = pr.left + ((b.lane + 0.5) / 4) * pr.w;

        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
        ctx.lineWidth = 2.5 + pr.scale * 2.5;
        ctx.shadowColor = '#f472b6';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(x1, pr.y);
        ctx.lineTo(x2, pr.y);
        ctx.stroke();
        ctx.restore();
      }

      // 2) Draw individual notes (back to front)
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.missed) continue;
        if (n.hit && n.type !== 'long') continue;
        if (n.hit && n.type === 'long' && !n.holding) continue;

        const headP = 1 - (n.time - this.songTime) / travel;
        const tailTime = n.time + (n.type === 'long' ? n.duration : 0.14);
        const tailP = 1 - (tailTime - this.songTime) / travel;

        if (tailP > 1.15 || headP < -0.02) continue;

        if (n.type === 'long') {
          this._drawLongTile(ctx, theme, n, headP, tailP);
        } else {
          this._drawStandardTile(ctx, theme, n, headP);
        }
      }

      // 3) Waiting-for-first-tile invitation beacon!
      if (this.phase === 'waiting_start' && this.notes.length > 0) {
        const first = this.notes[0];
        const pr = this._project(1.0);
        const cx = pr.left + ((first.lane + 0.5) / 4) * pr.w;
        const pulse = 0.5 + 0.5 * Math.sin(this.bgTime * 7);

        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, pr.y - 16, 26 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp pill badge above first tile
        const label = this.geom.isLandscape
          ? `START · ${['D', 'F', 'J', 'K'][first.lane]} 키 또는 터치!`
          : 'START · 첫 타일 터치!';
        ctx.font = '800 14px Pretendard, "Malgun Gothic", sans-serif';
        const tw = ctx.measureText(label).width + 28;
        const bx = clamp(cx - tw * 0.5, 14, this.width - tw - 14);
        const by = pr.y - 98;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        this._roundRect(ctx, bx, by, tw, 34, 17);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + tw * 0.5, by + 17);
        ctx.restore();
      }
    }

    _drawStandardTile(ctx, theme, n, headP) {
      const pTop = clamp(headP - 0.115, 0, 1.12);
      const pBot = clamp(headP + 0.015, 0.02, 1.15);
      if (pBot <= pTop) return;

      const prTop = this._project(pTop);
      const prBot = this._project(pBot);
      const padFrac = 0.07;

      const tx1 = prTop.left + ((n.lane + padFrac) / 4) * prTop.w;
      const tx2 = prTop.left + ((n.lane + 1 - padFrac) / 4) * prTop.w;
      const bx1 = prBot.left + ((n.lane + padFrac) / 4) * prBot.w;
      const bx2 = prBot.left + ((n.lane + 1 - padFrac) / 4) * prBot.w;

      let cTop = theme.tileTop;
      let cBot = theme.tileBot;
      if (n.type === 'double') {
        cTop = theme.doubleTop;
        cBot = theme.doubleBot;
      } else if (n.type === 'fever') {
        cTop = theme.feverTop;
        cBot = theme.feverBot;
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tx1, prTop.y);
      ctx.lineTo(tx2, prTop.y);
      ctx.lineTo(bx2, prBot.y);
      ctx.lineTo(bx1, prBot.y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, prTop.y, 0, prBot.y);
      grad.addColorStop(0, cTop);
      grad.addColorStop(1, cBot);
      ctx.fillStyle = grad;
      ctx.shadowColor = cTop;
      ctx.shadowBlur = n.type === 'fever' ? 18 : 11;
      ctx.fill();

      // Glossy top rim bevel + white sheen
      ctx.shadowBlur = 0;
      ctx.strokeStyle = n.type === 'fever' ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.58)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner crystal highlight stripe
      const midY = lerp(prTop.y, prBot.y, 0.28);
      const mx1 = lerp(tx1, bx1, 0.28) + 4;
      const mx2 = lerp(tx2, bx2, 0.28) - 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(mx1, midY);
      ctx.lineTo(mx2, midY);
      ctx.stroke();

      // Star emblem for Fever / Double tiles
      if (n.type === 'fever' || n.type === 'double') {
        const cx = (tx1 + tx2 + bx1 + bx2) * 0.25;
        const cy = (prTop.y + prBot.y) * 0.5;
        const r = 4.5 + prBot.scale * 4.5;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.72, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.72, cy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawLongTile(ctx, theme, n, headP, tailP) {
      const clampedBot = n.holding ? 1.0 : clamp(headP, 0.02, 1.08);
      const clampedTop = clamp(tailP, 0, clampedBot - 0.02);
      if (clampedBot <= clampedTop) return;

      const prTop = this._project(clampedTop);
      const prBot = this._project(clampedBot);
      const padFrac = 0.13;

      const tx1 = prTop.left + ((n.lane + padFrac) / 4) * prTop.w;
      const tx2 = prTop.left + ((n.lane + 1 - padFrac) / 4) * prTop.w;
      const bx1 = prBot.left + ((n.lane + padFrac) / 4) * prBot.w;
      const bx2 = prBot.left + ((n.lane + 1 - padFrac) / 4) * prBot.w;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(tx1, prTop.y);
      ctx.lineTo(tx2, prTop.y);
      ctx.lineTo(bx2, prBot.y);
      ctx.lineTo(bx1, prBot.y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, prTop.y, 0, prBot.y);
      if (n.holding) {
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(0.5, theme.longTop);
        grad.addColorStop(1, '#ffffff');
      } else {
        grad.addColorStop(0, theme.longTop);
        grad.addColorStop(1, theme.longBot);
      }
      ctx.fillStyle = grad;
      ctx.shadowColor = n.holding ? '#fde047' : theme.longTop;
      ctx.shadowBlur = n.holding ? 22 : 12;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Center sustain core spine (lights up brightly while holding)
      const topCx = (tx1 + tx2) * 0.5;
      const botCx = (bx1 + bx2) * 0.5;
      ctx.strokeStyle = n.holding ? '#fef08a' : 'rgba(255,255,255,0.68)';
      ctx.lineWidth = n.holding ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(topCx, prTop.y + 4);
      ctx.lineTo(botCx, prBot.y - 4);
      ctx.stroke();

      // Head anchor orb + HOLD hint
      const orbR = 7 + prBot.scale * 6;
      ctx.fillStyle = n.holding ? '#fef08a' : '#ffffff';
      ctx.beginPath();
      ctx.arc(botCx, prBot.y - orbR * 0.7, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Live hold percentage gauge ring when holding
      if (n.holding) {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(botCx, prBot.y - orbR * 0.7, orbR + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * n.holdProgress);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderHitBar(ctx, theme, bassEnergy) {
      const g = this.geom;
      ctx.save();
      const barCol = this.feverLevel >= 4 ? '#fde047' : theme.hitBar;
      ctx.shadowColor = barCol;
      ctx.shadowBlur = 16 + bassEnergy * 14;
      ctx.fillStyle = barCol;
      ctx.fillRect(g.bottomLeft - 6, g.hitY - 3, g.bottomW + 12, 6);

      // Crisp white laser core
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(g.bottomLeft - 4, g.hitY - 1.2, g.bottomW + 8, 2.4);

      // 4 Circular Target Receptors on the Hit Line with elastic impact flare
      for (let l = 0; l < 4; l++) {
        const cx = this._laneCenterAtHit(l);
        const pulse = this.receptorPulse[l];
        const active = this.lanePressed[l] || this.laneHitGlow[l] > 0.2 || pulse > 0.1;
        const r = 9 + (this.lanePressed[l] ? 3 : 0) + pulse * 7;
        ctx.beginPath();
        ctx.arc(cx, g.hitY, r, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#ffffff' : 'rgba(15,23,42,0.85)';
        if (pulse > 0.15) {
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 18 * pulse;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = active ? '#fde047' : barCol;
        ctx.lineWidth = active ? 3.2 : 2.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderBottomPianoDeck(ctx, theme) {
      const g = this.geom;
      const deckTop = g.hitY + 8;
      const deckH = Math.max(82, g.deckBottomY - deckTop);
      const laneW = g.bottomW / 4;

      ctx.save();
      // Glossy piano rail casing + dark recessed keybed underneath keys
      ctx.fillStyle = '#050814';
      this._roundRect(ctx, g.bottomLeft - 8, deckTop - 4, g.bottomW + 16, deckH + 12, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 16 Glossy 3D White Keys (4 per lane) with deep 10px spring-damper depression & 3D side shadows!
      const whiteCount = 16;
      const keyW = g.bottomW / whiteCount;
      const keyLabels = ['D', 'F', 'J', 'K'];

      for (let i = 0; i < whiteCount; i++) {
        const lane = Math.floor(i / 4);
        const spring = this.keySpringPos[lane]; // -0.26 (rebound) .. 1.0+ (deep 10px plunge)
        const pressOffset = clamp(spring * 10.5, -2.5, 11.5);
        const glow = Math.max(this.lanePressed[lane] ? 0.92 : 0, this.laneHitGlow[lane], clamp(spring * 0.85, 0, 1));
        const kx = g.bottomLeft + i * keyW + 1;
        const kw = keyW - 2;
        const lipH = Math.max(2, 10 - Math.max(0, pressOffset * 0.72));

        // Recessed shadow well behind plunging key top
        if (pressOffset > 0.5) {
          ctx.fillStyle = 'rgba(2, 6, 23, 0.95)';
          ctx.fillRect(kx, deckTop, kw, pressOffset + 4);
        }

        const grad = ctx.createLinearGradient(kx, deckTop + pressOffset, kx, deckTop + deckH);
        if (glow > 0.12) {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.28, this.feverLevel >= 3 ? '#fef08a' : theme.hitBar);
          grad.addColorStop(0.72, theme.accent1);
          grad.addColorStop(1, theme.accent2);
        } else {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.80, '#e2e8f0');
          grad.addColorStop(1, '#cbd5e1');
        }

        ctx.fillStyle = grad;
        this._roundRect(ctx, kx, deckTop + pressOffset, kw, deckH - lipH - pressOffset, 5);
        ctx.fill();

        // 3D front face bevel (compresses visibly as key is hammered down!)
        ctx.fillStyle = glow > 0.12 ? '#fde047' : '#64748b';
        ctx.fillRect(kx + 1, deckTop + deckH - lipH - 2, kw - 2, lipH + 1);

        // Crisp side shadow depth along plunged key edges
        if (pressOffset > 1.5) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          ctx.fillRect(kx, deckTop + pressOffset, 2.2, deckH - lipH - pressOffset);
          ctx.fillRect(kx + kw - 2.2, deckTop + pressOffset, 2.2, deckH - lipH - pressOffset);
        }
      }

      // 3D Black Keys with matching spring plunge
      const blackSkip = new Set([2, 6, 9, 13, 15]);
      for (let i = 0; i < whiteCount - 1; i++) {
        if (blackSkip.has(i)) continue;
        const lane = Math.floor((i + 0.5) / 4);
        const spring = this.keySpringPos[lane];
        const bOffset = clamp(spring * 7.0, -1.5, 8.0);
        const lit = this.lanePressed[lane] || this.laneHitGlow[lane] > 0.25;
        const bx = g.bottomLeft + (i + 1) * keyW - keyW * 0.34;
        const bw = keyW * 0.68;
        const bh = deckH * 0.55;

        // Drop shadow under raised black key
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        this._roundRect(ctx, bx + 2, deckTop + bOffset + 4, bw, bh, 4);
        ctx.fill();

        const bg = ctx.createLinearGradient(bx, deckTop + bOffset, bx, deckTop + bOffset + bh);
        bg.addColorStop(0, lit ? theme.accent2 : '#273549');
        bg.addColorStop(0.75, lit ? theme.tileBot : '#0f172a');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        this._roundRect(ctx, bx, deckTop + bOffset, bw, bh, 4);
        ctx.fill();
        ctx.fillStyle = lit ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(bx + 2, deckTop + bOffset + 3, bw - 4, 3);
      }

      // 4-Lane Keycap Badges that physically travel down with the key spring!
      for (let l = 0; l < 4; l++) {
        const spring = this.keySpringPos[l];
        const offset = clamp(spring * 9.0, -2, 10);
        const cx = g.bottomLeft + (l + 0.5) * laneW;
        const cy = deckTop + deckH - 24 + offset * 0.45;
        const pressed = this.lanePressed[l] || this.laneHitGlow[l] > 0.3;

        ctx.fillStyle = pressed ? theme.accent1 : 'rgba(15, 23, 42, 0.82)';
        this._roundRect(ctx, cx - 16, cy - 12, 32, 23, 7);
        ctx.fill();
        ctx.strokeStyle = pressed ? '#ffffff' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = pressed ? 1.8 : 1.2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(keyLabels[l], cx, cy - 0.5);
      }
      ctx.restore();
    }

    _renderFxOverlay(ctx, theme) {
      const g = this.geom;

      // Hit Tile Shatter Flashes (bright expanding crystal shatter at hit zone!)
      this.shatterTiles.forEach((st) => {
        const t = 1 - st.life / st.maxLife;
        const prTop = this._project(0.89 - t * 0.04);
        const prBot = this._project(1.01 + t * 0.02);
        const expand = t * 10;
        const tx1 = prTop.left + ((st.lane + 0.05) / 4) * prTop.w - expand;
        const tx2 = prTop.left + ((st.lane + 0.95) / 4) * prTop.w + expand;
        const bx1 = prBot.left + ((st.lane + 0.05) / 4) * prBot.w - expand;
        const bx2 = prBot.left + ((st.lane + 0.95) / 4) * prBot.w + expand;

        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.92);
        ctx.beginPath();
        ctx.moveTo(tx1, prTop.y);
        ctx.lineTo(tx2, prTop.y);
        ctx.lineTo(bx2, prBot.y);
        ctx.lineTo(bx1, prBot.y);
        ctx.closePath();
        ctx.fillStyle = st.isPerfect ? '#ffffff' : st.color;
        ctx.shadowColor = st.color;
        ctx.shadowBlur = 22;
        ctx.fill();
        ctx.restore();
      });

      // Dual Concentric Shockwave Rings & Lightning Arcs
      this.shockwaves.forEach((sw) => {
        const t = 1 - sw.life / sw.maxLife;
        const r = 12 + t * sw.radius;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.92);
        ctx.strokeStyle = sw.color;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = sw.kind === 'inner' ? 14 : 10;
        ctx.lineWidth = (sw.lineWidth || 3.5) * (1 - t * 0.7) + 0.8;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
        ctx.stroke();

        if (sw.kind === 'lightning') {
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + t * 2;
            ctx.moveTo(sw.x, sw.y);
            ctx.lineTo(sw.x + Math.cos(a) * r * 0.65 + (Math.random() - 0.5) * 14, sw.y + Math.sin(a) * r * 0.65);
            ctx.lineTo(sw.x + Math.cos(a) * r * 1.15, sw.y + Math.sin(a) * r * 1.15);
          }
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      });

      // Burst Particles + Shatter Shards
      this.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'shard') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.3);
          ctx.lineTo(p.size * 0.85, p.size * 0.6);
          ctx.lineTo(-p.size * 0.7, p.size * 0.9);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.2, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'lightning') {
          ctx.fillRect(-p.size * 0.4, -p.size * 1.4, p.size * 0.8, p.size * 2.8);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.72, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      });

      // Floating Long-Note Tick Score Micro-Popups (+15, +30, etc.)
      this.floatingPoints.forEach((fp) => {
        const a = clamp(fp.life / fp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 14px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = fp.color;
        ctx.shadowColor = fp.color;
        ctx.shadowBlur = 10;
        ctx.fillText(fp.text, fp.x, fp.y);
        ctx.restore();
      });

      // Center Live Combo + Fever Badge!
      if (this.combo >= 3 && this.phase === 'playing') {
        const cy = lerp(g.topY, g.hitY, 0.34);
        const pop = 1 + Math.min(0.18, this.screenPunch * 0.16);
        ctx.save();
        ctx.translate(g.cx, cy);
        ctx.scale(pop, pop);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const comboColor = this.feverLevel >= 4 ? '#fde047' : this.feverLevel >= 2 ? theme.accent1 : '#ffffff';
        ctx.font = '900 48px Pretendard, system-ui, sans-serif';
        ctx.shadowColor = comboColor;
        ctx.shadowBlur = 20;
        ctx.fillStyle = comboColor;
        ctx.fillText(String(this.combo), 0, 0);

        ctx.shadowBlur = 0;
        ctx.font = '800 12px Pretendard, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        const sub = this.feverLevel >= 2 ? `COMBO · FEVER x${this.feverLevel}` : 'COMBO';
        ctx.fillText(sub, 0, 30);
        ctx.restore();
      }

      // Floating Judgement Popups (PERFECT / GREAT / GOOD / MISS)
      this.judgements.forEach((j) => {
        const alpha = clamp(j.life / (j.maxLife * 0.65), 0, 1);
        const scale = 0.85 + 0.25 * (1 - j.life / j.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(j.x, j.y);
        ctx.scale(scale, scale);
        ctx.font = '900 22px Pretendard, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = j.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15,23,42,0.85)';
        ctx.strokeText(j.text, 0, 0);
        ctx.fillStyle = j.color;
        ctx.fillText(j.text, 0, 0);
        ctx.restore();
      });

      // Milestone / Encore / Fever Center Banner
      if (this.banner) {
        const a = clamp(this.banner.life / 0.35, 0, 1);
        const y = lerp(g.topY, g.hitY, 0.20);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 18px Pretendard, "Malgun Gothic", sans-serif';
        const tw = ctx.measureText(this.banner.text).width + 38;
        const bx = g.cx - tw * 0.5;
        ctx.fillStyle = 'rgba(9, 14, 32, 0.88)';
        this._roundRect(ctx, bx, y - 20, tw, 40, 20);
        ctx.fill();
        ctx.strokeStyle = this.banner.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = this.banner.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.banner.text, g.cx, y);
        ctx.restore();
      }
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

    _hexToRgba(hex, alpha) {
      const clean = String(hex || '#38bdf8').replace('#', '');
      const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
    }

    getDebugState() {
      const nextNote = this.notes.find((n) => !n.hit && !n.missed) || null;
      return {
        phase: this.phase,
        songTime: Number(this.songTime.toFixed(3)),
        score: this.score,
        combo: this.combo,
        maxCombo: this.maxCombo,
        feverLevel: this.feverLevel,
        hearts: this.hearts,
        stars: this.stars,
        crowns: this.crowns,
        encoreLevel: this.encoreLevel,
        counts: { ...this.counts },
        nextNote: nextNote ? { time: nextNote.time, lane: nextNote.lane, type: nextNote.type } : null
      };
    }
  }

  global.RhythmGameEngine = RhythmGameEngine;
})(window);
