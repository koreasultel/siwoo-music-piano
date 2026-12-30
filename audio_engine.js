/* ==========================================================================
   SIWOO MUSIC PIANO — High-Quality Web Audio Piano & Rhythm Engine
   - Multi-harmonic Concert Grand Piano + Felt Hammer Transient + Hall Reverb
   - 4 Timbres: grand | rhodes | musicbox | synth
   - Synchronized Bass / Drum / Pad Accompaniment + Miss Dissonance
   - Real-time FFT Visualizer + MP3/WAV Onset Auto-Chart Analyzer
   ========================================================================== */
(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function midiToFreq(midi) {
    // Realistic slight piano stretch tuning in upper/lower registers
    const base = 440 * Math.pow(2, (midi - 69) / 12);
    const stretch = (midi - 60) * 0.00028;
    return base * (1 + stretch);
  }

  class PianoAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.analyser = null;
      this.reverbNode = null;
      this.reverbGain = null;
      this.noiseBuffer = null;
      this.timbre = 'grand';
      this.volume = 0.88;
      this.accompanimentVolume = 0.62;
      this.clickLevel = 'strong'; // 'strong' | 'normal' | 'off'
      this.muted = false;

      // Visualizer fallback & smoothing buffers
      this.fftData = new Uint8Array(64);
      this.smoothBands = new Float32Array(32);
      this.energyPulse = 0;

      // Active custom audio playback node
      this.customSource = null;
      this.customGain = null;
    }

    init() {
      if (this.ctx) return this.ctx;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      } catch (_) {
        this.ctx = new AudioCtx();
      }

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4.5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.fftData = new Uint8Array(this.analyser.frequencyBinCount);

      // Procedural stereo concert hall reverb
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createHallImpulse(2.15, 2.7);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.24;

      this.masterGain.connect(this.compressor);
      this.masterGain.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.compressor);

      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(0.35);
      return this.ctx;
    }

    unlock() {
      const ctx = this.init();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Silent 1-sample unlock kick for iOS Safari / mobile Chrome
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_) {
        // Ignore
      }
    }

    setTimbre(timbreId) {
      if (['grand', 'rhodes', 'musicbox', 'synth'].includes(timbreId)) {
        this.timbre = timbreId;
        if (this.reverbGain && this.ctx) {
          const wetMap = { grand: 0.24, rhodes: 0.28, musicbox: 0.42, synth: 0.30 };
          this.reverbGain.gain.setTargetAtTime(wetMap[timbreId], this.ctx.currentTime, 0.05);
        }
      }
    }

    setVolume(v) {
      this.volume = clamp(v, 0, 1);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setClickLevel(level) {
      if (['strong', 'normal', 'off'].includes(level)) {
        this.clickLevel = level;
      }
    }

    _createNoiseBuffer(durationSec) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * durationSec);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _createHallImpulse(durationSec, decayPower) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * durationSec);
      const impulse = this.ctx.createBuffer(2, len, sr);

      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          // Early reflections boost in first 45ms
          const early = i < sr * 0.045 && (i % Math.floor(sr * 0.011 + ch * 17) < 4) ? 0.55 : 0;
          const env = Math.pow(1 - t, decayPower);
          const raw = (Math.random() * 2 - 1) * env + early * (1 - t);
          // Progressive high-frequency air absorption
          const damp = 0.25 + 0.55 * (1 - t);
          lp = lp * (1 - damp) + raw * damp;
          data[i] = lp * 0.72;
        }
      }
      return impulse;
    }

    /**
     * Play a musical piano/instrument note.
     * Returns handle { release(fadeSec) } for sustained notes (long tiles / piano keys).
     */
    playNote(midi, velocity = 0.85, duration = 0.65, sustain = false, timbreOverride = null) {
      const ctx = this.init();
      if (!ctx) return { release() {} };
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime + 0.001;
      const freq = midiToFreq(midi);
      const vel = clamp(velocity, 0.12, 1.0);
      const mode = timbreOverride || this.timbre;

      // Boost visual pulse on note strike
      this.energyPulse = Math.min(1.0, this.energyPulse + 0.28 * vel);

      if (mode === 'rhodes') {
        return this._playRhodes(ctx, now, midi, freq, vel, duration, sustain);
      }
      if (mode === 'musicbox') {
        return this._playMusicBox(ctx, now, midi, freq, vel, duration, sustain);
      }
      if (mode === 'synth') {
        return this._playNeonSynth(ctx, now, midi, freq, vel, duration, sustain);
      }
      return this._playConcertGrand(ctx, now, midi, freq, vel, duration, sustain);
    }

    _playConcertGrand(ctx, now, midi, freq, vel, duration, sustain) {
      // Natural piano decay scales inversely with pitch
      const registerFactor = clamp((88 - midi) / 48, 0.25, 1.35);
      const ringTime = sustain ? Math.max(2.8, duration + 1.8) : Math.max(duration + 0.55, 0.75 * registerFactor + 0.4);

      const voiceGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.9;

      // Bright snappy hammer attack sweeping cleanly into crisp presence + warm string sustain
      const brightPeak = clamp(freq * (5.6 + vel * 6.8), 1650, 14500);
      const warmTail = clamp(freq * (2.15 + vel * 1.25), 540, 5600);
      filter.frequency.setValueAtTime(brightPeak, now);
      filter.frequency.exponentialRampToValueAtTime(warmTail, now + 0.30);

      // Mid-high presence EQ boost (2.6kHz) so every piano keystroke feels crisp and articulate
      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 2650;
      presence.Q.value = 1.1;
      presence.gain.value = 3.2;

      // Stereo subtle panning across keyboard (bass left, treble right)
      let outNode = voiceGain;
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = clamp((midi - 66) / 34, -0.45, 0.45);
        voiceGain.connect(panner);
        panner.connect(this.masterGain);
        outNode = panner;
      } else {
        voiceGain.connect(this.masterGain);
      }
      filter.connect(presence);
      presence.connect(voiceGain);

      // Ultra-low-latency 1.5ms keystrike attack + punchy piano decay
      const peakAmp = 0.34 * vel;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peakAmp, now + 0.0016);
      voiceGain.gain.exponentialRampToValueAtTime(peakAmp * 0.56, now + 0.14);
      if (sustain) {
        voiceGain.gain.exponentialRampToValueAtTime(peakAmp * 0.21, now + ringTime);
      } else {
        voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + ringTime);
      }

      // 1) Warm fundamental body
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      const g1 = ctx.createGain();
      g1.gain.value = 0.68;
      osc1.connect(g1);
      g1.connect(filter);

      // 2) Slightly detuned steel unison string (rich chorus realism)
      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq, now);
      osc2.detune.setValueAtTime(1.8, now);
      const g2 = ctx.createGain();
      g2.gain.value = 0.27;
      osc2.connect(g2);
      g2.connect(filter);

      // 3) 2nd harmonic string shimmer (decays faster than fundamental)
      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 2.001, now);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.30 * vel, now);
      g3.gain.exponentialRampToValueAtTime(0.001, now + Math.min(ringTime * 0.65, 1.05));
      osc3.connect(g3);
      g3.connect(filter);

      // 4) 3rd harmonic sparkle for mid/bass clarity
      const osc4 = ctx.createOscillator();
      osc4.type = 'sine';
      osc4.frequency.setValueAtTime(freq * 3.003, now);
      const g4 = ctx.createGain();
      g4.gain.setValueAtTime((midi < 72 ? 0.14 : 0.07) * vel, now);
      g4.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      osc4.connect(g4);
      g4.connect(filter);

      // 5) High-density Felt/Wood Hammer Attack Transient ("톡!" tactile snap, 12ms)
      let hammerSrc = null;
      if (this.noiseBuffer) {
        hammerSrc = ctx.createBufferSource();
        hammerSrc.buffer = this.noiseBuffer;
        const hFilter = ctx.createBiquadFilter();
        hFilter.type = 'bandpass';
        hFilter.frequency.value = clamp(freq * 3.1, 1350, 5800);
        hFilter.Q.value = 1.9;
        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.20 * vel, now);
        hGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.014);
        hammerSrc.connect(hFilter);
        hFilter.connect(hGain);
        hGain.connect(voiceGain);
        hammerSrc.start(now);
        hammerSrc.stop(now + 0.022);
      }

      // 6) Tight woody keybed knock impulse (240Hz -> 95Hz in 16ms) for crisp physical weight
      const thock = ctx.createOscillator();
      thock.type = 'sine';
      thock.frequency.setValueAtTime(240 + (midi - 60) * 3, now);
      thock.frequency.exponentialRampToValueAtTime(92, now + 0.016);
      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.11 * vel, now);
      tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.019);
      thock.connect(tGain);
      tGain.connect(voiceGain);
      thock.start(now);
      thock.stop(now + 0.024);

      const stopAt = now + ringTime + 0.08;
      osc1.start(now);
      osc2.start(now);
      osc3.start(now);
      osc4.start(now);
      if (!sustain) {
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        osc3.stop(stopAt);
        osc4.stop(stopAt);
      } else {
        // Safety auto-stop after 5.5s
        const maxStop = now + 5.5;
        osc1.stop(maxStop);
        osc2.stop(maxStop);
        osc3.stop(maxStop);
        osc4.stop(maxStop);
      }

      let released = false;
      return {
        release: (fadeSec = 0.22) => {
          if (released || !this.ctx) return;
          released = true;
          const t = this.ctx.currentTime;
          try {
            voiceGain.gain.cancelScheduledValues(t);
            voiceGain.gain.setValueAtTime(Math.max(0.001, voiceGain.gain.value), t);
            voiceGain.gain.exponentialRampToValueAtTime(0.0005, t + fadeSec);
            const end = t + fadeSec + 0.04;
            osc1.stop(end);
            osc2.stop(end);
            osc3.stop(end);
            osc4.stop(end);
          } catch (_) {
            // Already stopped
          }
        },
        _out: outNode
      };
    }

    _playRhodes(ctx, now, midi, freq, vel, duration, sustain) {
      const ringTime = sustain ? 3.5 : Math.max(duration + 0.65, 1.15);
      const voiceGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(clamp(freq * 4.5, 1200, 6200), now);
      filter.frequency.exponentialRampToValueAtTime(clamp(freq * 1.9, 500, 2600), now + 0.5);

      // Warm stereo-like tremolo LFO
      const tremGain = ctx.createGain();
      tremGain.gain.value = 0.92;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 4.6;
      const lfoAmp = ctx.createGain();
      lfoAmp.gain.value = 0.08;
      lfo.connect(lfoAmp);
      lfoAmp.connect(tremGain.gain);

      filter.connect(tremGain);
      tremGain.connect(voiceGain);
      voiceGain.connect(this.masterGain);

      const peak = 0.28 * vel;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 0.008);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.55, now + 0.22);
      if (!sustain) {
        voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + ringTime);
      }

      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.setValueAtTime(freq, now);

      const warm2 = ctx.createOscillator();
      warm2.type = 'triangle';
      warm2.frequency.setValueAtTime(freq * 2, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18 * vel, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      // Iconic Rhodes metallic tine bell attack
      const tine = ctx.createOscillator();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(freq * 7.0, now);
      const gTine = ctx.createGain();
      gTine.gain.setValueAtTime(0.09 * vel, now);
      gTine.gain.exponentialRampToValueAtTime(0.0006, now + 0.09);

      body.connect(filter);
      warm2.connect(g2);
      g2.connect(filter);
      tine.connect(gTine);
      gTine.connect(voiceGain);

      const maxStop = now + (sustain ? 5.2 : ringTime + 0.08);
      lfo.start(now);
      body.start(now);
      warm2.start(now);
      tine.start(now);
      lfo.stop(maxStop);
      body.stop(maxStop);
      warm2.stop(maxStop);
      tine.stop(now + 0.14);

      let released = false;
      return {
        release: (fadeSec = 0.25) => {
          if (released || !this.ctx) return;
          released = true;
          const t = this.ctx.currentTime;
          try {
            voiceGain.gain.cancelScheduledValues(t);
            voiceGain.gain.setValueAtTime(Math.max(0.001, voiceGain.gain.value), t);
            voiceGain.gain.exponentialRampToValueAtTime(0.0005, t + fadeSec);
            body.stop(t + fadeSec + 0.04);
            warm2.stop(t + fadeSec + 0.04);
            lfo.stop(t + fadeSec + 0.04);
          } catch (_) {}
        }
      };
    }

    _playMusicBox(ctx, now, midi, freq, vel, duration, sustain) {
      // Shift low bass notes up 1 octave gently for authentic celesta/music-box sparkle
      const f = midi < 55 ? freq * 2 : freq;
      const ringTime = sustain ? 3.2 : Math.max(duration + 1.1, 1.6);

      const voiceGain = ctx.createGain();
      voiceGain.connect(this.masterGain);

      const peak = 0.24 * vel;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 0.0025);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.38, now + 0.24);
      if (!sustain) {
        voiceGain.gain.exponentialRampToValueAtTime(0.0006, now + ringTime);
      }

      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(f, now);

      // Metallic bell inharmonic overtones
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(f * 2.756, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.24 * vel, now);
      g2.gain.exponentialRampToValueAtTime(0.0006, now + 0.42);

      const o3 = ctx.createOscillator();
      o3.type = 'sine';
      o3.frequency.setValueAtTime(f * 5.404, now);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.09 * vel, now);
      g3.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);

      o1.connect(voiceGain);
      o2.connect(g2);
      g2.connect(voiceGain);
      o3.connect(g3);
      g3.connect(voiceGain);

      const maxStop = now + (sustain ? 4.8 : ringTime + 0.08);
      o1.start(now);
      o2.start(now);
      o3.start(now);
      o1.stop(maxStop);
      o2.stop(Math.min(maxStop, now + 0.5));
      o3.stop(Math.min(maxStop, now + 0.2));

      let released = false;
      return {
        release: (fadeSec = 0.28) => {
          if (released || !this.ctx) return;
          released = true;
          const t = this.ctx.currentTime;
          try {
            voiceGain.gain.cancelScheduledValues(t);
            voiceGain.gain.setValueAtTime(Math.max(0.001, voiceGain.gain.value), t);
            voiceGain.gain.exponentialRampToValueAtTime(0.0005, t + fadeSec);
            o1.stop(t + fadeSec + 0.04);
          } catch (_) {}
        }
      };
    }

    _playNeonSynth(ctx, now, midi, freq, vel, duration, sustain) {
      const ringTime = sustain ? 3.2 : Math.max(duration + 0.42, 0.72);
      const voiceGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 3.8;
      filter.frequency.setValueAtTime(clamp(freq * 7.5, 1800, 11000), now);
      filter.frequency.exponentialRampToValueAtTime(clamp(freq * 2.2, 520, 3200), now + 0.28);

      filter.connect(voiceGain);
      voiceGain.connect(this.masterGain);

      const peak = 0.22 * vel;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + 0.006);
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.62, now + 0.14);
      if (!sustain) {
        voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + ringTime);
      }

      const sawA = ctx.createOscillator();
      sawA.type = 'sawtooth';
      sawA.frequency.setValueAtTime(freq, now);
      sawA.detune.setValueAtTime(-8, now);

      const sawB = ctx.createOscillator();
      sawB.type = 'sawtooth';
      sawB.frequency.setValueAtTime(freq, now);
      sawB.detune.setValueAtTime(8, now);

      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq * 0.5, now);
      const subG = ctx.createGain();
      subG.gain.value = 0.35;

      sawA.connect(filter);
      sawB.connect(filter);
      sub.connect(subG);
      subG.connect(filter);

      const maxStop = now + (sustain ? 5.0 : ringTime + 0.08);
      sawA.start(now);
      sawB.start(now);
      sub.start(now);
      sawA.stop(maxStop);
      sawB.stop(maxStop);
      sub.stop(maxStop);

      let released = false;
      return {
        release: (fadeSec = 0.2) => {
          if (released || !this.ctx) return;
          released = true;
          const t = this.ctx.currentTime;
          try {
            voiceGain.gain.cancelScheduledValues(t);
            voiceGain.gain.setValueAtTime(Math.max(0.001, voiceGain.gain.value), t);
            voiceGain.gain.exponentialRampToValueAtTime(0.0005, t + fadeSec);
            const end = t + fadeSec + 0.04;
            sawA.stop(end);
            sawB.stop(end);
            sub.stop(end);
          } catch (_) {}
        }
      };
    }

    /* ---------------- Rhythm Accompaniment Engine ---------------- */

    playBass(midi, velocity = 0.55, duration = 0.45) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.002;
      const freq = midiToFreq(midi);
      const vol = 0.22 * velocity * this.accompanimentVolume;

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 0.5, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 3.4, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.25);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.12);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + duration + 0.16);
      osc2.stop(now + duration + 0.16);
    }

    playPadChord(midis, velocity = 0.24, duration = 1.1) {
      const ctx = this.init();
      if (!ctx || this.muted || !midis || !midis.length) return;
      const now = ctx.currentTime + 0.002;
      const perVoice = (0.14 * velocity * this.accompanimentVolume) / Math.sqrt(midis.length);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(perVoice, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(perVoice * 0.55, now + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + duration + 0.25);

      filter.connect(gain);
      gain.connect(this.masterGain);

      for (let i = 0; i < midis.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToFreq(midis[i]), now);
        osc.detune.setValueAtTime((i - 1) * 3.5, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.3);
      }
    }

    playDrum(type, velocity = 0.55) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.002;
      const amp = velocity * this.accompanimentVolume;

      if (type === 'kick') {
        this.energyPulse = Math.min(1.0, this.energyPulse + 0.32 * velocity);
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(138, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.38 * amp, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === 'snare' && this.noiseBuffer) {
        this.energyPulse = Math.min(1.0, this.energyPulse + 0.22 * velocity);
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1400;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.20 * amp, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        noise.connect(hp);
        hp.connect(ng);
        ng.connect(this.masterGain);
        noise.start(now);
        noise.stop(now + 0.16);

        const body = ctx.createOscillator();
        body.type = 'triangle';
        body.frequency.setValueAtTime(195, now);
        body.frequency.exponentialRampToValueAtTime(110, now + 0.07);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(0.16 * amp, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        body.connect(bg);
        bg.connect(this.masterGain);
        body.start(now);
        body.stop(now + 0.1);
      } else if (type === 'hat' && this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.08 * amp, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
        noise.connect(hp);
        hp.connect(g);
        g.connect(this.masterGain);
        noise.start(now);
        noise.stop(now + 0.055);
      } else if (type === 'clap' && this.noiseBuffer) {
        for (let k = 0; k < 3; k++) {
          const offset = k * 0.012;
          const noise = ctx.createBufferSource();
          noise.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1800;
          bp.Q.value = 1.2;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.14 * amp, now + offset);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
          noise.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          noise.start(now + offset);
          noise.stop(now + offset + 0.09);
        }
      } else if (type === 'cowbell') {
        // Authentic TR-808 Drift Phonk Cowbell (dual square 545Hz + 815Hz through resonant bandpass)
        this.energyPulse = Math.min(1.0, this.energyPulse + 0.25 * velocity);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2200;
        bp.Q.value = 2.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.24 * amp, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        bp.connect(g);
        g.connect(this.masterGain);
        [545, 815].forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = 'square';
          osc.frequency.setValueAtTime(f, now);
          osc.connect(bp);
          osc.start(now);
          osc.stop(now + 0.18);
        });
      } else if (type === 'bass808') {
        // Punchy distorted 808 sub-bass for Phonk / EDM drops
        this.energyPulse = Math.min(1.0, this.energyPulse + 0.36 * velocity);
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(41, now + 0.14);
        const sat = ctx.createOscillator();
        sat.type = 'triangle';
        sat.frequency.setValueAtTime(82, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.42 * amp, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(g);
        sat.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        sat.start(now);
        osc.stop(now + 0.38);
        sat.stop(now + 0.38);
      }
    }

    playCowbellNote(midi, velocity = 0.72, duration = 0.22) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.002;
      const freq = midiToFreq(midi);
      const amp = velocity * this.accompanimentVolume;
      this.energyPulse = Math.min(1.0, this.energyPulse + 0.26 * velocity);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = clamp(freq * 1.6, 900, 4200);
      bp.Q.value = 2.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24 * amp, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.12);
      bp.connect(g);
      g.connect(this.masterGain);

      [freq, freq * 1.498].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, now);
        osc.connect(bp);
        osc.start(now);
        osc.stop(now + duration + 0.15);
      });
    }

    /* ---------------- Game Feedback SFX & Tactile Key Click Layers ---------------- */

    /**
     * Crisp tactile keystroke layer differentiated by judgement grade & combo:
     * - PERFECT: snappy mechanical felt-hammer knock + delicate crystal sparkle (rises subtly with combo)
     * - GREAT / GOOD: clean mechanical hammer tick (softer/warmer)
     */
    playTactileHitLayer(grade = 'perfect', lane = 0, combo = 1, isCustom = false) {
      if (this.clickLevel === 'off' || this.muted) return;
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime + 0.001;
      const lvl = this.clickLevel === 'strong' ? 1.0 : 0.58;
      const isPerfect = grade === 'perfect';
      const isGreat = grade === 'great';
      const gradeScale = isPerfect ? 1.0 : isGreat ? 0.68 : 0.45;
      const gainMult = lvl * gradeScale * (isCustom ? 1.15 : 1.0);

      // 1) Snappy mechanical keybed thock ("톡!" tight body 260Hz -> 105Hz in 18ms)
      const thock = ctx.createOscillator();
      thock.type = 'triangle';
      const baseF = 245 + lane * 26 + (isPerfect ? 35 : 0);
      thock.frequency.setValueAtTime(baseF, now);
      thock.frequency.exponentialRampToValueAtTime(98, now + 0.022);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, now);
      tg.gain.linearRampToValueAtTime(0.16 * gainMult, now + 0.0015);
      tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
      thock.connect(tg);
      tg.connect(this.masterGain);
      thock.start(now);
      thock.stop(now + 0.032);

      // 2) Crisp keycap/felt transient micro-click (filtered noise 11ms)
      if (this.noiseBuffer) {
        const click = ctx.createBufferSource();
        click.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = (isPerfect ? 3400 : 2300) + lane * 320;
        bp.Q.value = 2.4;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.14 * gainMult, now);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.014);
        click.connect(bp);
        bp.connect(cg);
        cg.connect(this.masterGain);
        click.start(now);
        click.stop(now + 0.018);
      }

      // 3) PERFECT crystal sparkle micro-overtone (brightens gently as combo climbs!)
      if (isPerfect) {
        const sparkle = ctx.createOscillator();
        sparkle.type = 'sine';
        const comboPitch = clamp(combo, 0, 60) * 18;
        const spFreq = 2640 + lane * 220 + comboPitch;
        sparkle.frequency.setValueAtTime(spFreq, now);
        sparkle.frequency.exponentialRampToValueAtTime(spFreq * 1.18, now + 0.045);
        const sg = ctx.createGain();
        const comboBoost = 1 + Math.min(0.45, combo * 0.009);
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.068 * lvl * comboBoost, now + 0.002);
        sg.gain.exponentialRampToValueAtTime(0.0006, now + 0.062);
        sparkle.connect(sg);
        sg.connect(this.masterGain);
        sparkle.start(now);
        sparkle.stop(now + 0.07);
      }
    }

    /** Clean delicate damper-release tick when a Long Note completes */
    playLongReleaseTick(lane = 0) {
      if (this.clickLevel === 'off' || this.muted) return;
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime + 0.001;
      const lvl = this.clickLevel === 'strong' ? 1.0 : 0.6;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const f = 1760 + lane * 180;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.33, now + 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08 * lvl, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.07);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.078);
    }

    playMiss() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.001;
      // Short dull low damper thud + muted minor-2nd clunk so miss is felt immediately
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(118, now);
      thud.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      thud.connect(tg);
      tg.connect(this.masterGain);
      thud.start(now);
      thud.stop(now + 0.14);

      [146.8, 155.6].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.13);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 340;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.13, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.16);
      });
    }

    playUiClick() {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.001;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.035);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    playFeverUp() {
      const notes = [72, 76, 79, 83, 86];
      notes.forEach((m, i) => {
        setTimeout(() => this.playNote(m, 0.42, 0.35, false, 'musicbox'), i * 38);
      });
    }

    playStarFanfare() {
      const notes = [67, 72, 76, 79];
      notes.forEach((m, i) => {
        setTimeout(() => this.playNote(m, 0.55, 0.5, false, 'grand'), i * 55);
      });
    }

    playCrownFanfare() {
      const notes = [60, 64, 67, 72, 76, 79, 84];
      notes.forEach((m, i) => {
        setTimeout(() => this.playNote(m, 0.65, 0.75, false, 'grand'), i * 52);
      });
    }

    /* ---------------- Real-time FFT Visualizer ---------------- */

    getVisualizerBands(count = 24) {
      this.energyPulse *= 0.90;
      const out = new Float32Array(count);

      let hasLiveFft = false;
      if (this.analyser && this.ctx && this.ctx.state === 'running') {
        this.analyser.getByteFrequencyData(this.fftData);
        for (let i = 0; i < Math.min(20, this.fftData.length); i++) {
          if (this.fftData[i] > 2) {
            hasLiveFft = true;
            break;
          }
        }
      }

      const now = performance.now() * 0.004;
      for (let i = 0; i < count; i++) {
        let target = 0;
        if (hasLiveFft) {
          const bin = Math.min(this.fftData.length - 1, Math.floor((i / count) * (this.fftData.length * 0.75)));
          target = (this.fftData[bin] / 255) * 0.9 + this.energyPulse * 0.25;
        } else {
          // Graceful animated wave reactive to internal note hits
          const arch = Math.sin((i / (count - 1)) * Math.PI);
          const wave = 0.5 + 0.5 * Math.sin(now * 1.4 + i * 0.55);
          target = arch * (0.12 + this.energyPulse * 0.72 * (0.55 + 0.45 * wave));
        }
        const prev = this.smoothBands[i] || 0;
        const smoothed = target > prev ? prev * 0.45 + target * 0.55 : prev * 0.82 + target * 0.18;
        this.smoothBands[i] = clamp(smoothed, 0.04, 1.0);
        out[i] = this.smoothBands[i];
      }
      return out;
    }

    /* ---------------- Custom MP3 / M4A / WAV / OGG Auto-Chart Analyzer ---------------- */

    async analyzeAudioFile(file, difficulty = 'normal') {
      const ctx = this.init();
      if (!ctx) throw new Error('Web Audio API not supported');
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const baseTitle = file.name.replace(/\.[^.]+$/, '');
      const analysis = this.analyzeAudioBufferAllDifficulties(audioBuffer, baseTitle);
      return {
        ...analysis,
        rawBuffer: arrayBuffer,
        mimeType: file.type || 'audio/mpeg',
        notes: analysis.charts[difficulty] || analysis.charts.normal,
        audioBuffer
      };
    }

    async decodeRawBuffer(arrayBuffer) {
      const ctx = this.init();
      if (!ctx) throw new Error('Web Audio API not supported');
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      return ctx.decodeAudioData(arrayBuffer.slice(0));
    }

    /**
     * Dual-band onset analyzer (Low-band drum kick + Mid/High-band vocal/melody attack)
     * Produces playable 4-lane charts for easy, normal, and hard in one pass.
     */
    analyzeAudioBufferAllDifficulties(audioBuffer, title = '내 노래') {
      const sr = audioBuffer.sampleRate;
      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
      const totalSamples = audioBuffer.length;
      const duration = Math.min(audioBuffer.duration, 240);

      const hop = Math.max(256, Math.floor(sr * 0.02)); // 20ms resolution
      const frameCount = Math.floor((duration * sr) / hop);
      const rms = new Float32Array(frameCount);
      const lowEnergy = new Float32Array(frameCount);
      const hiEnergy = new Float32Array(frameCount);
      const flux = new Float32Array(frameCount);
      const zcr = new Float32Array(frameCount);

      // Simple one-pole lowpass (~220Hz) splitter for Low (kick/bass) vs Mid-High (vocal/melody)
      const lpAlpha = clamp((2 * Math.PI * 220) / (sr + 2 * Math.PI * 220), 0.01, 0.35);
      let lpState = 0;
      let prevLow = 0;
      let prevHi = 0;

      for (let f = 0; f < frameCount; f++) {
        const start = f * hop;
        const end = Math.min(totalSamples, start + hop);
        let sumSq = 0;
        let lowSq = 0;
        let hiSq = 0;
        let crossings = 0;
        let prevS = 0;

        for (let i = start; i < end; i++) {
          const s = ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i];
          lpState += lpAlpha * (s - lpState);
          const hi = s - lpState;
          sumSq += s * s;
          lowSq += lpState * lpState;
          hiSq += hi * hi;
          if ((hi >= 0 && prevS < 0) || (hi < 0 && prevS >= 0)) crossings++;
          prevS = hi;
        }
        const n = Math.max(1, end - start);
        const eAll = Math.sqrt(sumSq / n);
        const eLow = Math.sqrt(lowSq / n);
        const eHi = Math.sqrt(hiSq / n);

        rms[f] = eAll;
        lowEnergy[f] = eLow;
        hiEnergy[f] = eHi;
        zcr[f] = crossings / n;
        // Weighted dual-band positive spectral flux (kick + melody/vocal onset)
        const lowFlux = Math.max(0, eLow - prevLow);
        const hiFlux = Math.max(0, eHi - prevHi);
        flux[f] = lowFlux * 0.58 + hiFlux * 0.72;
        prevLow = eLow;
        prevHi = eHi;
      }

      let globalMax = 0.001;
      for (let f = 0; f < frameCount; f++) if (rms[f] > globalMax) globalMax = rms[f];
      const silenceFloor = globalMax * 0.065;

      const buildChart = (difficulty) => {
        const minGapSec = difficulty === 'easy' ? 0.40 : difficulty === 'hard' ? 0.145 : 0.235;
        const thresholdMult = difficulty === 'easy' ? 1.52 : difficulty === 'hard' ? 1.18 : 1.33;
        const notes = [];
        const win = 18;
        let lastTime = -1;
        let lastLane = -1;

        for (let f = 2; f < frameCount - 3; f++) {
          const t = (f * hop) / sr;
          if (t < 0.35 || t > duration - 0.5) continue;
          if (t - lastTime < minGapSec) continue;

          let localSum = 0;
          let cnt = 0;
          for (let k = Math.max(0, f - win); k <= Math.min(frameCount - 1, f + win); k++) {
            localSum += flux[k];
            cnt++;
          }
          const localMean = localSum / Math.max(1, cnt);
          const isPeak = flux[f] > flux[f - 1] && flux[f] >= flux[f + 1];

          if (isPeak && rms[f] > silenceFloor && flux[f] > localMean * thresholdMult && flux[f] > globalMax * 0.025) {
            // Map frequency character (bass kick -> lanes 0/1, mid/high melody -> lanes 1/2/3)
            const hiRatio = hiEnergy[f] / (lowEnergy[f] + hiEnergy[f] + 0.0001);
            let lane = clamp(Math.floor(hiRatio * 3.1 + zcr[f] * 3.2), 0, 3);
            if (lane === lastLane) {
              lane = (lane + (f % 2 === 0 ? 1 : 3)) % 4;
            }

            // Detect sustained melodic/vocal hold for Long Notes
            let sustainFrames = 0;
            const holdFloor = rms[f] * 0.60;
            while (f + sustainFrames + 1 < frameCount && rms[f + sustainFrames + 1] > holdFloor && sustainFrames < 46) {
              sustainFrames++;
            }
            const sustainSec = (sustainFrames * hop) / sr;
            const isLong = sustainSec >= 0.42 && (notes.length % 4 === 2);
            const isChorusEnergy = rms[f] > globalMax * 0.66;
            const isStrong = flux[f] > localMean * (thresholdMult + 0.48) && rms[f] > globalMax * 0.46;

            const midi = 60 + lane * 4 + (Math.round(zcr[f] * 12) % 5);
            const noteObj = {
              time: Number(t.toFixed(3)),
              lane,
              midi,
              type: isLong ? 'long' : isChorusEnergy ? 'fever' : 'tap',
              duration: isLong ? Number(clamp(sustainSec * 0.82, 0.36, 0.96).toFixed(3)) : 0.22
            };
            notes.push(noteObj);

            // Simultaneous double tile on strong chorus/drop hits
            if (isStrong && !isLong && difficulty !== 'easy') {
              const lane2 = (lane + 2) % 4;
              notes.push({
                time: noteObj.time,
                lane: lane2,
                midi: midi + 4,
                type: 'double',
                duration: 0.22
              });
              noteObj.type = 'double';
            }

            lastTime = t + (isLong ? noteObj.duration * 0.52 : 0);
            lastLane = lane;
          }
        }

        // Fallback rhythmic grid if audio is quiet/ambient
        if (notes.length < 12) {
          notes.length = 0;
          const step = difficulty === 'easy' ? 0.55 : difficulty === 'hard' ? 0.28 : 0.4;
          const maxLen = Math.min(duration - 0.4, 60);
          for (let t = 0.5; t < maxLen; t += step) {
            const idx = Math.floor(t / step);
            notes.push({
              time: Number(t.toFixed(3)),
              lane: idx % 4,
              midi: [60, 64, 67, 72][idx % 4],
              type: idx % 8 === 6 ? 'long' : idx % 8 === 3 ? 'fever' : 'tap',
              duration: idx % 8 === 6 ? 0.5 : 0.22
            });
          }
        }
        return notes;
      };

      const charts = {
        easy: buildChart('easy'),
        normal: buildChart('normal'),
        hard: buildChart('hard')
      };

      // Estimate BPM from normal chart inter-onset intervals
      let estBpm = 120;
      const refNotes = charts.normal;
      if (refNotes.length > 6) {
        const gaps = [];
        for (let i = 1; i < Math.min(refNotes.length, 70); i++) {
          const g = refNotes[i].time - refNotes[i - 1].time;
          if (g >= 0.22 && g <= 0.88) gaps.push(g);
        }
        if (gaps.length > 3) {
          gaps.sort((a, b) => a - b);
          const med = gaps[Math.floor(gaps.length / 2)];
          estBpm = clamp(Math.round(60 / med), 74, 172);
        }
      }

      return {
        id: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        title: title.slice(0, 32),
        composer: '내 노래 (MP3 자동 채보)',
        genre: 'my_mp3',
        tags: ['my_mp3'],
        difficultyLabel: '내 노래',
        tier: 'normal',
        bpm: estBpm,
        duration: Number(duration.toFixed(2)),
        accent: '#38bdf8',
        badge: 'MY SONG',
        charts,
        notes: charts.normal,
        accompaniment: [],
        isCustom: true
      };
    }

    analyzeAudioBuffer(audioBuffer, title = '내 노래', difficulty = 'normal') {
      const res = this.analyzeAudioBufferAllDifficulties(audioBuffer, title);
      return {
        ...res,
        notes: res.charts[difficulty] || res.charts.normal,
        audioBuffer
      };
    }

    /**
     * Subtle crisp percussive-piano tap feedback when playing custom MP3 tracks
     * so hitting tiles feels tactile without clashing with original vocals.
     */
    playCustomHitTap(lane = 0, isPerfect = true) {
      const ctx = this.init();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime + 0.001;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      const f = freqs[lane % 4];

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * (isPerfect ? 1.0 : 0.96), now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.5, now + 0.055);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isPerfect ? 0.11 : 0.07, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.075);

      if (this.noiseBuffer) {
        const click = ctx.createBufferSource();
        click.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 3400 + lane * 450;
        hp.Q.value = 2.0;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.045, now);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
        click.connect(hp);
        hp.connect(cg);
        cg.connect(this.masterGain);
        click.start(now);
        click.stop(now + 0.022);
      }
      this.energyPulse = Math.min(1.0, this.energyPulse + 0.24);
    }

    startCustomTrack(audioBuffer, offsetSec = 0, playbackRate = 1.0) {
      this.stopCustomTrack();
      const ctx = this.init();
      if (!ctx || !audioBuffer) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.playbackRate.value = playbackRate;
      const g = ctx.createGain();
      g.gain.value = 0.78;
      src.connect(g);
      g.connect(this.masterGain);
      src.start(0, clamp(offsetSec, 0, Math.max(0, audioBuffer.duration - 0.1)));
      this.customSource = src;
      this.customGain = g;
    }

    stopCustomTrack() {
      if (this.customSource) {
        try {
          this.customSource.stop();
          this.customSource.disconnect();
        } catch (_) {}
        this.customSource = null;
      }
      if (this.customGain) {
        try {
          this.customGain.disconnect();
        } catch (_) {}
        this.customGain = null;
      }
    }
  }

  global.PianoAudioEngine = PianoAudioEngine;
  global.midiToFreq = midiToFreq;
})(window);
