/* ==========================================================================
   SIWOO MUSIC PIANO — 24 Built-in Full Arrangements (100% Copyright-Safe)
   - 18 Public-Domain Classic & Magic Tiles Essential Pieces (Authentic Melodies)
   - 6 Original EDM / Pop Ballad / K-POP / Drift Phonk Tracks (Cowbell + 808)
   - Musical Contour 4-Lane Mapper + Exact MIDI Pitches for Both Rhythm & Piano Mode
   ========================================================================== */
(function (global) {
  'use strict';

  const NOTE_MAP = {
    C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
    F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11
  };

  function N(str) {
    if (typeof str === 'number') return str;
    const m = /^([A-G][#b]?)(-?\d)$/.exec(str.trim());
    if (!m) return 60;
    return (parseInt(m[2], 10) + 1) * 12 + NOTE_MAP[m[1]];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /**
   * Song Builder Helper:
   * Events format: [noteSpec, beats, opts?]
   * - noteSpec: 'C5' | ['C5','E5'] (double tile!) | null/'R' (rest)
   * - opts: { long?: boolean, fever?: boolean, bass?: string, chord?: string[], drum?: string, cowbell?: boolean }
   */
  function buildSong(meta, sections, drumStyle = 'pop') {
    const spb = 60 / meta.bpm;
    const notes = [];
    const accompaniment = [];

    // First collect all raw melody notes to find pitch range for musical contour lane mapping
    const rawEvents = [];
    let beat = 1.0; // Lead-in offset so first note arrives cleanly
    let minMidi = 999;
    let maxMidi = -999;

    for (let s = 0; s < sections.length; s++) {
      const sec = sections[s];
      const repeat = sec.repeat || 1;
      for (let r = 0; r < repeat; r++) {
        const seq = sec.events;
        const secStartBeat = beat;
        for (let i = 0; i < seq.length; i++) {
          const item = seq[i];
          const spec = item[0];
          const durBeats = item[1];
          const opts = item[2] || {};
          const t = beat * spb;
          const durSec = durBeats * spb;

          if (opts.bass) {
            accompaniment.push({
              time: Number(t.toFixed(3)),
              kind: drumStyle === 'phonk' ? 'bass808' : 'bass',
              midi: N(opts.bass),
              vel: opts.bassVel || 0.58,
              dur: Math.min(durSec * 1.15, 0.9)
            });
          }
          if (opts.chord && opts.chord.length) {
            accompaniment.push({
              time: Number(t.toFixed(3)),
              kind: 'pad',
              midis: opts.chord.map(N),
              vel: opts.padVel || 0.25,
              dur: Math.max(0.55, durSec * 1.4)
            });
          }
          if (opts.drum) {
            accompaniment.push({
              time: Number(t.toFixed(3)),
              kind: 'drum',
              drumType: opts.drum,
              vel: opts.drumVel || 0.55
            });
          }

          if (spec && spec !== 'R') {
            const midis = Array.isArray(spec) ? spec.map(N) : [N(spec)];
            midis.forEach((m) => {
              if (m < minMidi) minMidi = m;
              if (m > maxMidi) maxMidi = m;
            });
            rawEvents.push({
              time: t,
              beat,
              durBeats,
              durSec,
              midis,
              long: !!opts.long || (durBeats >= 1.5 && !opts.noLong && midis.length === 1),
              fever: !!opts.fever || !!sec.fever,
              cowbell: !!opts.cowbell || !!sec.cowbell
            });
          }

          beat += durBeats;
        }

        // Auto groove drum pattern per section if requested
        if (sec.groove && sec.groove !== 'none') {
          const secEndBeat = beat;
          const step = sec.groove === 'phonk' || sec.groove === 'edm' || sec.groove === 'rock' ? 0.5 : 1.0;
          for (let b = secStartBeat; b < secEndBeat - 0.01; b += step) {
            const local = (b - secStartBeat) % 4;
            const t = Number((b * spb).toFixed(3));
            if (sec.groove === 'waltz') {
              const w = (b - secStartBeat) % 3;
              if (Math.abs(w) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.32 });
              else accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.25 });
            } else if (sec.groove === 'swing') {
              if (Math.abs(local) < 0.05 || Math.abs(local - 2) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.42 });
              } else {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.36 });
              }
              accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.3 });
            } else if (sec.groove === 'rock') {
              if (Math.abs(local) < 0.05 || Math.abs(local - 2) < 0.05 || Math.abs(local - 2.5) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.52 });
              }
              if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.48 });
              }
              accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.34 });
            } else if (sec.groove === 'edm') {
              // Four-on-the-floor festival kick + offbeat hihat + clap on 2 & 4
              if (Math.abs(local % 1) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.64 });
              } else {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.42 });
              }
              if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'clap', vel: 0.54 });
              }
            } else if (sec.groove === 'kpop') {
              if (Math.abs(local) < 0.05 || Math.abs(local - 1.5) < 0.05 || Math.abs(local - 2.5) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.56 });
              }
              if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'clap', vel: 0.52 });
              }
              accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.34 });
            } else if (sec.groove === 'phonk') {
              // Hard 808 + snare on 2/4 + crisp Phonk hi-hat + occasional cowbell accent
              if (Math.abs(local) < 0.05 || Math.abs(local - 1.5) < 0.05 || Math.abs(local - 2.5) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'bass808', vel: 0.68 });
              }
              if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.58 });
              }
              accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.45 });
              if (Math.abs(local - 0.5) < 0.05 || Math.abs(local - 3.5) < 0.05) {
                accompaniment.push({ time: t, kind: 'drum', drumType: 'cowbell', vel: 0.42 });
              }
            } else if (sec.groove === 'ballad') {
              if (Math.abs(local) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.34 });
              if (Math.abs(local - 2) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.28 });
            }
          }
        }
      }
    }

    // Ensure full commercial rhythm-game song length (46s - 76s) by cleanly cycling
    // musical A-B form with climactic lift if initial pass is shorter than 46 seconds
    let passDuration = beat * spb;
    if (passDuration < 46 && sections.length >= 1) {
      const targetSec = 50;
      let cycle = 0;
      while (beat * spb < targetSec && cycle < 3) {
        cycle++;
        for (let s = 0; s < sections.length && beat * spb < targetSec + 6; s++) {
          const sec = sections[s];
          const seq = sec.events;
          const secStartBeat = beat;
          for (let i = 0; i < seq.length; i++) {
            const item = seq[i];
            const spec = item[0];
            const durBeats = item[1];
            const opts = item[2] || {};
            const t = beat * spb;
            const durSec = durBeats * spb;

            if (opts.bass) {
              accompaniment.push({
                time: Number(t.toFixed(3)),
                kind: drumStyle === 'phonk' ? 'bass808' : 'bass',
                midi: N(opts.bass),
                vel: opts.bassVel || 0.58,
                dur: Math.min(durSec * 1.15, 0.9)
              });
            }
            if (opts.chord && opts.chord.length) {
              accompaniment.push({
                time: Number(t.toFixed(3)),
                kind: 'pad',
                midis: opts.chord.map(N),
                vel: opts.padVel || 0.25,
                dur: Math.max(0.55, durSec * 1.4)
              });
            }
            if (spec && spec !== 'R') {
              const midis = Array.isArray(spec) ? spec.map(N) : [N(spec)];
              midis.forEach((m) => {
                if (m < minMidi) minMidi = m;
                if (m > maxMidi) maxMidi = m;
              });
              const isPhraseEndLong = i === seq.length - 1 && midis.length === 1 && durBeats >= 1.0;
              rawEvents.push({
                time: t,
                beat,
                durBeats,
                durSec,
                midis,
                long: !!opts.long || isPhraseEndLong || (durBeats >= 1.5 && !opts.noLong && midis.length === 1),
                fever: !!opts.fever || !!sec.fever || cycle >= 2,
                cowbell: !!opts.cowbell || !!sec.cowbell
              });
            }
            beat += durBeats;
          }

          if (sec.groove && sec.groove !== 'none') {
            const secEndBeat = beat;
            const step = sec.groove === 'phonk' || sec.groove === 'edm' || sec.groove === 'rock' ? 0.5 : 1.0;
            for (let b = secStartBeat; b < secEndBeat - 0.01; b += step) {
              const local = (b - secStartBeat) % 4;
              const t = Number((b * spb).toFixed(3));
              if (sec.groove === 'waltz') {
                const w = (b - secStartBeat) % 3;
                if (Math.abs(w) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.34 });
                else accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.26 });
              } else if (sec.groove === 'swing') {
                if (Math.abs(local) < 0.05 || Math.abs(local - 2) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.44 });
                else accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.38 });
                accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.3 });
              } else if (sec.groove === 'rock') {
                if (Math.abs(local) < 0.05 || Math.abs(local - 2) < 0.05 || Math.abs(local - 2.5) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.54 });
                if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.5 });
                accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.35 });
              } else if (sec.groove === 'edm') {
                if (Math.abs(local % 1) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.65 });
                else accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.42 });
                if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'clap', vel: 0.55 });
              } else if (sec.groove === 'kpop') {
                if (Math.abs(local) < 0.05 || Math.abs(local - 1.5) < 0.05 || Math.abs(local - 2.5) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.58 });
                if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'clap', vel: 0.52 });
                accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.36 });
              } else if (sec.groove === 'phonk') {
                if (Math.abs(local) < 0.05 || Math.abs(local - 1.5) < 0.05 || Math.abs(local - 2.5) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'bass808', vel: 0.7 });
                if (Math.abs(local - 1) < 0.05 || Math.abs(local - 3) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.6 });
                accompaniment.push({ time: t, kind: 'drum', drumType: 'hat', vel: 0.46 });
                if (Math.abs(local - 0.5) < 0.05 || Math.abs(local - 3.5) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'cowbell', vel: 0.44 });
              } else if (sec.groove === 'ballad') {
                if (Math.abs(local) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'kick', vel: 0.36 });
                if (Math.abs(local - 2) < 0.05) accompaniment.push({ time: t, kind: 'drum', drumType: 'snare', vel: 0.3 });
              }
            }
          }
        }
      }
    }

    // Map MIDI pitches musically onto lanes 0..3 while preventing awkward same-lane jackhammers
    const span = Math.max(8, maxMidi - minMidi);
    let lastLane = -1;
    let lastMidi = -1;
    const laneBusyUntil = [0, 0, 0, 0];

    for (let i = 0; i < rawEvents.length; i++) {
      const ev = rawEvents[i];
      const t = Number(ev.time.toFixed(3));

      if (ev.midis.length >= 2) {
        // Double simultaneous note tile!
        const mLow = Math.min(ev.midis[0], ev.midis[1]);
        const mHigh = Math.max(ev.midis[0], ev.midis[1]);
        let l1 = clamp(Math.floor(((mLow - minMidi) / span) * 2.4), 0, 1);
        let l2 = clamp(2 + Math.floor(((mHigh - minMidi) / span) * 1.9), 2, 3);
        if (laneBusyUntil[l1] > t - 0.04) l1 = l1 === 0 ? 1 : 0;
        if (laneBusyUntil[l2] > t - 0.04) l2 = l2 === 3 ? 2 : 3;

        notes.push({
          time: t,
          lane: l1,
          midi: mLow,
          type: 'double',
          duration: Number(clamp(ev.durSec * 0.85, 0.16, 0.65).toFixed(3)),
          cowbell: ev.cowbell
        });
        notes.push({
          time: t,
          lane: l2,
          midi: mHigh,
          type: 'double',
          duration: Number(clamp(ev.durSec * 0.85, 0.16, 0.65).toFixed(3)),
          cowbell: ev.cowbell
        });
        laneBusyUntil[l1] = t + 0.12;
        laneBusyUntil[l2] = t + 0.12;
        lastLane = l2;
        lastMidi = mHigh;
      } else {
        const m = ev.midis[0];
        let targetLane = clamp(Math.floor(((m - minMidi) / (span + 0.01)) * 4), 0, 3);

        // Musical contour adjustment: higher note moves right, lower moves left, repeated note alternates nicely
        if (lastLane >= 0) {
          if (m > lastMidi && targetLane <= lastLane) {
            targetLane = Math.min(3, lastLane + 1);
          } else if (m < lastMidi && targetLane >= lastLane) {
            targetLane = Math.max(0, lastLane - 1);
          } else if (m === lastMidi && targetLane === lastLane) {
            // Alternate smoothly on repeated pitches so fast rhythms feel great on mobile
            targetLane = lastLane <= 1 ? lastLane + 1 : lastLane - 1;
          }
        }

        // Avoid colliding with an active long note in the same lane
        if (laneBusyUntil[targetLane] > t - 0.03) {
          for (let offset = 1; offset <= 3; offset++) {
            const cand = (targetLane + offset) % 4;
            if (laneBusyUntil[cand] <= t - 0.03) {
              targetLane = cand;
              break;
            }
          }
        }

        const isLong = ev.long && ev.durSec >= 0.42;
        const holdDur = isLong ? Number(clamp(ev.durSec * 0.82, 0.36, 1.35).toFixed(3)) : Number(clamp(ev.durSec * 0.9, 0.16, 0.55).toFixed(3));
        notes.push({
          time: t,
          lane: targetLane,
          midi: m,
          type: isLong ? 'long' : ev.fever ? 'fever' : 'tap',
          duration: holdDur,
          cowbell: ev.cowbell
        });

        laneBusyUntil[targetLane] = isLong ? t + holdDur + 0.06 : t + 0.08;
        lastLane = targetLane;
        lastMidi = m;
      }
    }

    accompaniment.sort((a, b) => a.time - b.time);
    const totalDuration = Number((beat * spb + 1.2).toFixed(2));

    return {
      ...meta,
      duration: totalDuration,
      notes,
      accompaniment
    };
  }

  /* ========================================================================
     18 CLASSIC & MAGIC TILES ESSENTIAL SONGS (Public Domain, Authentic)
     ======================================================================== */

  // 1. 작은 별 변주곡 (모차르트 · 입문)
  const songTwinkle = buildSong(
    {
      id: 'twinkle',
      title: '작은 별 변주곡',
      composer: '모차르트',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '입문',
      tier: 'easy',
      bpm: 112,
      accent: '#38bdf8',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'ballad',
        events: [
          ['C5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['C5', 1], ['G5', 1, { bass: 'C3' }], ['G5', 1],
          ['A5', 1, { bass: 'F3', chord: ['F4', 'A4', 'C5'] }], ['A5', 1], ['G5', 2, { bass: 'C3', long: true }],
          ['F5', 1, { bass: 'F3', chord: ['F4', 'A4', 'C5'] }], ['F5', 1], ['E5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['E5', 1],
          ['D5', 1, { bass: 'G3', chord: ['G4', 'B4', 'D5'] }], ['D5', 1], ['C5', 2, { bass: 'C3', long: true }],
          ['G5', 1, { bass: 'C3' }], ['G5', 1], ['F5', 1, { bass: 'F3' }], ['F5', 1],
          ['E5', 1, { bass: 'C3' }], ['E5', 1], ['D5', 2, { bass: 'G3', long: true }],
          ['G5', 1, { bass: 'C3' }], ['G5', 1], ['F5', 1, { bass: 'F3' }], ['F5', 1],
          ['E5', 1, { bass: 'C3' }], ['E5', 1], ['D5', 2, { bass: 'G3', long: true }],
          ['C5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['C5', 1], ['G5', 1], ['G5', 1],
          ['A5', 1, { bass: 'F3' }], ['A5', 1], ['G5', 2, { bass: 'C3', long: true }],
          ['F5', 1, { bass: 'F3' }], ['F5', 1], ['E5', 1, { bass: 'C3' }], ['E5', 1],
          ['D5', 1, { bass: 'G3' }], ['D5', 1], [['C5', 'G5'], 2, { bass: 'C3' }]
        ]
      },
      // Mozart Variation I (Lively 8th-note sparkle!)
      {
        groove: 'swing',
        fever: true,
        events: [
          ['C5', 0.5, { bass: 'C3' }], ['D5', 0.5], ['E5', 0.5], ['C5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['G5', 0.5],
          ['A5', 0.5, { bass: 'F3' }], ['G5', 0.5], ['F5', 0.5], ['A5', 0.5], ['G5', 2, { bass: 'C3', long: true }],
          ['F5', 0.5, { bass: 'F3' }], ['E5', 0.5], ['D5', 0.5], ['F5', 0.5], ['E5', 0.5, { bass: 'C3' }], ['D5', 0.5], ['C5', 0.5], ['E5', 0.5],
          ['D5', 0.5, { bass: 'G3' }], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['C5', 2, { bass: 'C3', long: true }],
          ['G5', 0.5, { bass: 'C3' }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5], ['F5', 0.5, { bass: 'F3' }], ['G5', 0.5], ['F5', 0.5], ['D5', 0.5],
          ['E5', 0.5, { bass: 'C3' }], ['F5', 0.5], ['E5', 0.5], ['C5', 0.5], ['D5', 2, { bass: 'G3', long: true }],
          ['C5', 0.5, { bass: 'C3' }], ['E5', 0.5], ['G5', 0.5], ['C5', 0.5], ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          ['A5', 0.5, { bass: 'F3' }], ['B5', 0.5], ['A5', 0.5], ['F5', 0.5], ['G5', 2, { bass: 'C3', long: true }],
          ['F5', 1, { bass: 'F3' }], ['F5', 1], ['E5', 1, { bass: 'C3' }], ['E5', 1],
          ['D5', 1, { bass: 'G3' }], ['D5', 1], [['C5', 'C6'], 2, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }]
        ]
      }
    ]
  );

  // 2. 고양이 춤 리듬 편곡 (전통 · 쉬움)
  const songCatDance = buildSong(
    {
      id: 'cat_dance',
      title: '고양이 춤 리듬 편곡',
      composer: '전통 피아노 명곡',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '쉬움',
      tier: 'easy',
      bpm: 124,
      accent: '#f472b6',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'swing',
        repeat: 2,
        events: [
          ['D#5', 0.5, { bass: 'F#3', chord: ['F#4', 'A#4', 'C#5'] }], ['C#5', 0.5], ['F#4', 0.5], ['F#4', 0.5],
          ['D#5', 0.5, { bass: 'C#3' }], ['C#5', 0.5], ['F#4', 0.5], ['F#4', 0.5],
          ['D#5', 0.5, { bass: 'F#3' }], ['C#5', 0.5], ['F#4', 0.5], ['G#4', 0.5], ['A#4', 0.5, { bass: 'C#3' }], ['B4', 0.5], ['C#5', 1],
          ['C#5', 0.5, { bass: 'C#3', chord: ['C#4', 'F4', 'G#4'] }], ['B4', 0.5], ['F4', 0.5], ['F4', 0.5],
          ['C#5', 0.5, { bass: 'G#3' }], ['B4', 0.5], ['F4', 0.5], ['F4', 0.5],
          ['C#5', 0.5, { bass: 'C#3' }], ['B4', 0.5], ['A#4', 0.5], ['G#4', 0.5], ['F#4', 1.5, { bass: 'F#3', long: true }], ['R', 0.5],
          // High playful jump
          ['F#5', 0.5, { bass: 'F#3' }], ['D#5', 0.5], ['C#5', 0.5], ['A#4', 0.5],
          ['F#5', 0.5, { bass: 'B3' }], ['D#5', 0.5], ['B4', 1],
          ['F5', 0.5, { bass: 'C#3' }], ['C#5', 0.5], ['G#4', 0.5], ['A#4', 0.5],
          [['F#4', 'F#5'], 2, { bass: 'F#3', chord: ['F#4', 'A#4', 'C#5'] }]
        ]
      },
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          ['D#5', 0.5, { bass: 'F#3' }], ['C#5', 0.5], ['A#4', 0.5], ['F#4', 0.5],
          ['D#5', 0.5, { bass: 'C#3' }], ['C#5', 0.5], ['A#4', 0.5], ['F#4', 0.5],
          ['F#5', 0.5, { bass: 'F#3' }], ['F5', 0.5], ['D#5', 0.5], ['C#5', 0.5],
          ['B4', 0.5, { bass: 'B3' }], ['C#5', 0.5], ['D#5', 1],
          ['C#5', 0.5, { bass: 'C#3' }], ['B4', 0.5], ['G#4', 0.5], ['F4', 0.5],
          ['C#5', 0.5, { bass: 'G#3' }], ['D#5', 0.5], ['F5', 0.5], ['F#5', 0.5],
          [['A#4', 'F#5'], 1, { bass: 'F#3' }], [['C#5', 'F#5'], 1], [['F#4', 'F#5'], 2, { bass: 'F#3' }]
        ]
      }
    ]
  );

  // 3. 징글벨 락 피아노 (피어폰트 · 쉬움)
  const songJingleRock = buildSong(
    {
      id: 'jingle_rock',
      title: '징글벨 락 피아노',
      composer: '제임스 피어폰트',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '쉬움',
      tier: 'easy',
      bpm: 132,
      accent: '#22d3ee',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['E5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['E5', 1], ['E5', 2, { long: true }],
          ['E5', 1, { bass: 'C3' }], ['E5', 1], ['E5', 2, { long: true }],
          ['E5', 1, { bass: 'C3' }], ['G5', 1], ['C5', 1.5, { long: true }], ['D5', 0.5],
          ['E5', 3, { bass: 'C3', long: true }], ['R', 1],
          ['F5', 1, { bass: 'F3', chord: ['F4', 'A4', 'C5'] }], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
          ['F5', 1, { bass: 'C3' }], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
          ['E5', 1, { bass: 'D3' }], ['D5', 1], ['D5', 1], ['E5', 1],
          ['D5', 2, { bass: 'G3', long: true }], [['G5', 'B5'], 2, { bass: 'G3' }]
        ]
      },
      // Verse & Boogie Chorus Finale
      {
        groove: 'rock',
        fever: true,
        events: [
          ['G4', 1, { bass: 'C3' }], ['E5', 1], ['D5', 1], ['C5', 1],
          ['G4', 2, { long: true }], ['R', 1], ['G4', 0.5], ['G4', 0.5],
          ['G4', 1, { bass: 'C3' }], ['E5', 1], ['D5', 1], ['C5', 1],
          ['A4', 3, { bass: 'F3', long: true }], ['R', 1],
          ['A4', 1, { bass: 'F3' }], ['F5', 1], ['E5', 1], ['D5', 1],
          ['B4', 2, { bass: 'G3', long: true }], ['G5', 1], ['G5', 1],
          ['F5', 1, { bass: 'G3' }], ['D5', 1], ['E5', 2, { bass: 'C3', long: true }],
          // Big Double-Note Chorus
          [['C5', 'E5'], 1, { bass: 'C3' }], ['E5', 1], [['C5', 'E5'], 2],
          [['C5', 'E5'], 1, { bass: 'C3' }], ['E5', 1], [['C5', 'E5'], 2],
          ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 2, { long: true }], ['R', 2],
          ['F5', 1, { bass: 'F3' }], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
          ['F5', 1, { bass: 'C3' }], ['E5', 1], ['E5', 1], ['E5', 1],
          ['G5', 1, { bass: 'G3' }], ['G5', 1], ['F5', 1], ['D5', 1],
          [['C5', 'C6'], 3, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }]
        ]
      }
    ]
  );

  // 4. 환희의 송가 스윙 (베토벤 · 쉬움)
  const songOdeToJoy = buildSong(
    {
      id: 'ode_to_joy',
      title: '환희의 송가 스윙',
      composer: '베토벤',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '쉬움',
      tier: 'easy',
      bpm: 118,
      accent: '#fbbf24',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'swing',
        events: [
          ['E5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['E5', 1], ['F5', 1], ['G5', 1],
          ['G5', 1, { bass: 'G3', chord: ['G4', 'B4', 'D5'] }], ['F5', 1], ['E5', 1], ['D5', 1],
          ['C5', 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['C5', 1], ['D5', 1], ['E5', 1],
          ['E5', 1.5, { bass: 'G3', long: true }], ['D5', 0.5], ['D5', 2, { long: true }],
          ['E5', 1, { bass: 'C3' }], ['E5', 1], ['F5', 1], ['G5', 1],
          ['G5', 1, { bass: 'G3' }], ['F5', 1], ['E5', 1], ['D5', 1],
          ['C5', 1, { bass: 'C3' }], ['C5', 1], ['D5', 1], ['E5', 1],
          ['D5', 1.5, { bass: 'G3', long: true }], ['C5', 0.5], ['C5', 2, { bass: 'C3', long: true }]
        ]
      },
      {
        groove: 'swing',
        events: [
          ['D5', 1, { bass: 'G3', chord: ['G4', 'B4', 'D5'] }], ['D5', 1], ['E5', 1], ['C5', 1],
          ['D5', 1, { bass: 'G3' }], ['E5', 0.5], ['F5', 0.5], ['E5', 1], ['C5', 1],
          ['D5', 1, { bass: 'G3' }], ['E5', 0.5], ['F5', 0.5], ['E5', 1], ['D5', 1],
          ['C5', 1, { bass: 'C3' }], ['D5', 1], ['G4', 2, { bass: 'G3', long: true }]
        ]
      },
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          [['C5', 'E5'], 1, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['E5', 1], ['F5', 1], [['E5', 'G5'], 1],
          ['G5', 1, { bass: 'G3' }], ['F5', 1], ['E5', 1], ['D5', 1],
          [['C5', 'G5'], 1, { bass: 'C3' }], ['C5', 1], ['D5', 1], ['E5', 1],
          ['D5', 1.5, { bass: 'G3', long: true }], ['C5', 0.5], [['C5', 'C6'], 2, { bass: 'C3' }]
        ]
      }
    ]
  );

  // 5. 엘리제를 위하여 (베토벤 · 쉬움)
  const songFurElise = buildSong(
    {
      id: 'fur_elise',
      title: '엘리제를 위하여',
      composer: '베토벤',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '쉬움',
      tier: 'easy',
      bpm: 124,
      accent: '#a78bfa',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'waltz',
        repeat: 2,
        events: [
          ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['B4', 0.5], ['D5', 0.5], ['C5', 0.5],
          ['A4', 1.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'], long: true }], ['C4', 0.5], ['E4', 0.5], ['A4', 0.5],
          ['B4', 1.5, { bass: 'E3', chord: ['E4', 'G#4', 'B4'], long: true }], ['E4', 0.5], ['G#4', 0.5], ['B4', 0.5],
          ['C5', 1.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'], long: true }], ['E4', 0.5],
          ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['B4', 0.5], ['D5', 0.5], ['C5', 0.5],
          ['A4', 1.5, { bass: 'A2', long: true }], ['C4', 0.5], ['E4', 0.5], ['A4', 0.5],
          ['B4', 1.5, { bass: 'E3', long: true }], ['E4', 0.5], ['C5', 0.5], ['B4', 0.5],
          ['A4', 2, { bass: 'A2', long: true }]
        ]
      },
      // Bright C-Major B Section
      {
        groove: 'waltz',
        fever: true,
        events: [
          ['B4', 0.5], ['C5', 0.5], ['D5', 0.5],
          ['E5', 1.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'], long: true }], ['G4', 0.5], ['F5', 0.5], ['E5', 0.5],
          ['D5', 1.5, { bass: 'G3', chord: ['G4', 'B4', 'D5'], long: true }], ['F4', 0.5], ['E5', 0.5], ['D5', 0.5],
          ['C5', 1.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'], long: true }], ['E4', 0.5], ['D5', 0.5], ['C5', 0.5],
          ['B4', 1.5, { bass: 'E3', long: true }], ['E4', 0.5], ['E5', 0.5], ['E4', 0.5],
          ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5], ['B4', 0.5], ['D5', 0.5], ['C5', 0.5],
          ['A4', 1.5, { bass: 'A2', long: true }], ['C4', 0.5], ['E4', 0.5], ['A4', 0.5],
          ['B4', 1.5, { bass: 'E3', long: true }], ['E4', 0.5], ['C5', 0.5], ['B4', 0.5],
          [['A4', 'A5'], 2.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'] }]
        ]
      }
    ]
  );

  // 6. 바흐 프렐류드 C장조 BWV 846 (바흐 · 쉬움)
  const songBachPrelude = buildSong(
    {
      id: 'bach_prelude',
      title: '프렐류드 C장조 (BWV 846)',
      composer: '요한 제바스티안 바흐',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '쉬움',
      tier: 'easy',
      bpm: 102,
      accent: '#60a5fa',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'none',
        events: [
          // C major
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5],
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5],
          // Dm7/C
          ['C4', 0.5, { bass: 'C3' }], ['D4', 0.5], ['A4', 0.5], ['D5', 0.5], ['F5', 0.5], ['A4', 0.5], ['D5', 0.5], ['F5', 0.5],
          ['C4', 0.5, { bass: 'C3' }], ['D4', 0.5], ['A4', 0.5], ['D5', 0.5], ['F5', 0.5], ['A4', 0.5], ['D5', 0.5], ['F5', 0.5],
          // G7/B
          ['B4', 0.5, { bass: 'B2' }], ['D4', 0.5], ['G4', 0.5], ['D5', 0.5], ['F5', 0.5], ['G4', 0.5], ['D5', 0.5], ['F5', 0.5],
          ['B4', 0.5, { bass: 'B2' }], ['D4', 0.5], ['G4', 0.5], ['D5', 0.5], ['F5', 0.5], ['G4', 0.5], ['D5', 0.5], ['F5', 0.5],
          // C major
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5],
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G4', 0.5], ['C5', 0.5], ['E5', 0.5],
          // Am/C
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['A4', 0.5], ['E5', 0.5], ['A5', 0.5], ['A4', 0.5], ['E5', 0.5], ['A5', 0.5],
          ['C4', 0.5, { bass: 'C3' }], ['E4', 0.5], ['A4', 0.5], ['E5', 0.5], ['A5', 0.5], ['A4', 0.5], ['E5', 0.5], ['A5', 0.5],
          // D7/C
          ['C4', 0.5, { bass: 'C3' }], ['D4', 0.5], ['F#4', 0.5], ['A4', 0.5], ['D5', 0.5], ['F#4', 0.5], ['A4', 0.5], ['D5', 0.5],
          ['C4', 0.5, { bass: 'C3' }], ['D4', 0.5], ['F#4', 0.5], ['A4', 0.5], ['D5', 0.5], ['F#4', 0.5], ['A4', 0.5], ['D5', 0.5]
        ]
      },
      {
        groove: 'ballad',
        fever: true,
        events: [
          // G/B -> Cmaj7 -> Am7 -> D7 -> G -> Fmaj7 -> G7 -> C cadence
          ['B4', 0.5, { bass: 'B2' }], ['D4', 0.5], ['G4', 0.5], ['D5', 0.5], ['G5', 1.5, { long: true }], ['D5', 0.5],
          ['C5', 0.5, { bass: 'C3' }], ['E4', 0.5], ['G4', 0.5], ['B4', 0.5], ['E5', 1.5, { long: true }], ['C5', 0.5],
          ['A4', 0.5, { bass: 'A2' }], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['F5', 0.5, { bass: 'F3' }], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
          ['B4', 0.5, { bass: 'G2' }], ['D5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
          ['C5', 0.5, { bass: 'C3' }], ['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5], ['E5', 0.5], ['C5', 0.5], ['G4', 0.5],
          [['C5', 'G5'], 1.5, { bass: 'C3' }], ['E5', 0.5], [['C5', 'C6'], 3, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }]
        ]
      }
    ]
  );

  // 7. 캐논 변주곡 락 피아노 (파헬벨 · 보통)
  const songCanonRock = buildSong(
    {
      id: 'canon_rock',
      title: '캐논 변주곡 락 피아노',
      composer: '파헬벨',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통',
      tier: 'normal',
      bpm: 114,
      accent: '#38bdf8',
      badge: 'CLASSIC'
    },
    [
      // Serene Classic Theme
      {
        groove: 'ballad',
        events: [
          ['F#5', 2, { bass: 'D3', chord: ['D4', 'F#4', 'A4'], long: true }], ['E5', 2, { bass: 'A2', chord: ['A3', 'C#4', 'E4'], long: true }],
          ['D5', 2, { bass: 'B2', chord: ['B3', 'D4', 'F#4'], long: true }], ['C#5', 2, { bass: 'F#2', chord: ['F#3', 'A3', 'C#4'], long: true }],
          ['B4', 2, { bass: 'G2', chord: ['G3', 'B3', 'D4'], long: true }], ['A4', 2, { bass: 'D3', chord: ['D4', 'F#4', 'A4'], long: true }],
          ['B4', 2, { bass: 'G2', chord: ['G3', 'B3', 'D4'], long: true }], ['C#5', 2, { bass: 'A2', chord: ['A3', 'C#4', 'E4'], long: true }]
        ]
      },
      // Iconic Flowing Canon Melody
      {
        groove: 'rock',
        events: [
          ['D5', 1, { bass: 'D3' }], ['F#5', 1], ['A5', 1, { bass: 'A2' }], ['G5', 1],
          ['F#5', 1, { bass: 'B2' }], ['D5', 1], ['F#5', 1, { bass: 'F#2' }], ['E5', 1],
          ['D5', 1, { bass: 'G2' }], ['B4', 1], ['D5', 1, { bass: 'D3' }], ['A5', 1],
          ['G5', 1, { bass: 'G2' }], ['B5', 1], ['A5', 1, { bass: 'A2' }], ['G5', 1],
          // Variation 2 (8th-note cascade)
          ['F#5', 0.5, { bass: 'D3' }], ['E5', 0.5], ['F#5', 0.5], ['D5', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['C#5', 0.5], ['E5', 0.5], ['A4', 0.5],
          ['B4', 0.5, { bass: 'B2' }], ['D5', 0.5], ['F#5', 0.5], ['B5', 0.5],
          ['A5', 0.5, { bass: 'F#2' }], ['F#5', 0.5], ['A5', 0.5], ['C#5', 0.5],
          ['D5', 0.5, { bass: 'G2' }], ['B4', 0.5], ['G4', 0.5], ['B4', 0.5],
          ['A4', 0.5, { bass: 'D3' }], ['D5', 0.5], ['F#5', 0.5], ['A5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['F#5', 0.5], ['G5', 0.5], ['E5', 0.5]
        ]
      },
      // Canon Rock Climax!
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          [['D5', 'F#5'], 0.5, { bass: 'D3' }], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          [['C#5', 'E5'], 0.5, { bass: 'A2' }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          [['B4', 'D5'], 0.5, { bass: 'B2' }], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5],
          [['A4', 'C#5'], 0.5, { bass: 'F#2' }], ['F#5', 0.5], ['E5', 0.5], ['C#5', 0.5],
          [['G4', 'B4'], 0.5, { bass: 'G2' }], ['D5', 0.5], ['G5', 0.5], ['B5', 0.5],
          [['F#4', 'A4'], 0.5, { bass: 'D3' }], ['D5', 0.5], ['F#5', 0.5], ['A5', 0.5],
          [['G4', 'B4'], 0.5, { bass: 'G2' }], ['G5', 0.5], ['F#5', 0.5], ['E5', 0.5],
          [['A4', 'E5'], 0.5, { bass: 'A2' }], ['F#5', 0.5], ['G5', 0.5], ['A5', 0.5]
        ]
      },
      {
        groove: 'none',
        events: [[['D5', 'A5'], 3, { bass: 'D3', chord: ['D4', 'F#4', 'A4'] }]]
      }
    ]
  );

  // 8. 터키 행진곡 (모차르트 · 보통)
  const songTurkishMarch = buildSong(
    {
      id: 'turkish_march',
      title: '터키 행진곡 (Alla Turca)',
      composer: '모차르트',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통',
      tier: 'normal',
      bpm: 132,
      accent: '#f59e0b',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['B4', 0.5], ['A4', 0.5], ['G#4', 0.5], ['A4', 0.5],
          ['C5', 1.5, { bass: 'A2', long: true }], ['R', 0.5],
          ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['C5', 0.5],
          ['E5', 1.5, { bass: 'A2', long: true }], ['R', 0.5],
          ['F5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['E5', 0.5],
          ['B5', 0.5, { bass: 'E3' }], ['A5', 0.5], ['G#5', 0.5], ['A5', 0.5],
          ['B5', 0.5, { bass: 'E3' }], ['A5', 0.5], ['G#5', 0.5], ['A5', 0.5],
          ['C6', 1.5, { bass: 'A2', long: true }], ['R', 0.5],
          ['A5', 0.5, { bass: 'A2' }], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5],
          ['G5', 0.5, { bass: 'E3' }], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5],
          ['G5', 0.5, { bass: 'E3' }], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5],
          ['G5', 0.5, { bass: 'B2' }], ['F#5', 0.5], ['E5', 1.5, { bass: 'E3', long: true }], ['R', 0.5]
        ]
      },
      // Heroic A-Major Chorus!
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          [['A4', 'A5'], 1, { bass: 'A2' }], [['B4', 'B5'], 1],
          [['C#5', 'A5'], 1, { bass: 'A2' }], [['C#5', 'A5'], 1],
          ['D5', 0.5, { bass: 'D3' }], ['C#5', 0.5], ['B4', 0.5], ['A4', 0.5],
          ['G#4', 1, { bass: 'E3' }], ['E5', 1],
          [['A4', 'A5'], 1, { bass: 'A2' }], [['B4', 'B5'], 1],
          [['C#5', 'A5'], 1, { bass: 'A2' }], [['C#5', 'A5'], 1],
          ['D5', 0.5, { bass: 'D3' }], ['E5', 0.5], ['F#5', 0.5], ['G#5', 0.5],
          [['A5', 'C6'], 2, { bass: 'A2', chord: ['A3', 'C#4', 'E4'] }]
        ]
      }
    ]
  );

  // 9. 캉캉 (오펜바흐 · 보통)
  const songCancan = buildSong(
    {
      id: 'cancan',
      title: '캉캉 (천국과 지옥)',
      composer: '자크 오펜바흐',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통',
      tier: 'normal',
      bpm: 146,
      accent: '#fb7185',
      badge: 'CLASSIC'
    },
    [
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['D4', 1, { bass: 'D3', chord: ['D4', 'F#4', 'A4'] }], ['D4', 1],
          ['E4', 0.5], ['G4', 0.5], ['F#4', 0.5], ['E4', 0.5],
          ['A4', 1, { bass: 'A2' }], ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['F#4', 0.5], ['G4', 0.5],
          ['E4', 1, { bass: 'A2' }], ['E4', 1], ['E4', 0.5], ['G4', 0.5], ['F#4', 0.5], ['E4', 0.5],
          ['D4', 0.5, { bass: 'D3' }], ['D5', 0.5], ['C#5', 0.5], ['B4', 0.5],
          ['A4', 0.5], ['G4', 0.5], ['F#4', 0.5], ['E4', 0.5],
          ['D4', 1, { bass: 'D3' }], ['D4', 1],
          ['E4', 0.5], ['G4', 0.5], ['F#4', 0.5], ['E4', 0.5],
          ['A4', 1, { bass: 'A2' }], ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['F#4', 0.5], ['G4', 0.5],
          ['E4', 0.5, { bass: 'A2' }], ['F#4', 0.5], ['G4', 0.5], ['E4', 0.5],
          [['D4', 'D5'], 2, { bass: 'D3' }]
        ]
      },
      // High-Energy Dance Climax!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['F#5', 1, { bass: 'D3' }], ['D5', 0.5], ['E5', 0.5], ['F#5', 1], ['D5', 1],
          ['G5', 0.5, { bass: 'G2' }], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C#5', 0.5, { bass: 'A2' }], ['B4', 0.5], ['A4', 1],
          ['D5', 0.5, { bass: 'D3' }], ['E5', 0.5], ['F#5', 0.5], ['G5', 0.5],
          ['A5', 1, { bass: 'A2' }], ['A5', 1],
          ['B5', 0.5, { bass: 'G2' }], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['F#5', 0.5], ['G5', 0.5], ['E5', 0.5],
          [['D5', 'F#5'], 1, { bass: 'D3' }], [['A5', 'D5'], 1], [['D5', 'A5'], 2, { bass: 'D3' }]
        ]
      }
    ]
  );

  // 10. 헝가리 무곡 5번 (브람스 · 보통)
  const songHungarian5 = buildSong(
    {
      id: 'hungarian_5',
      title: '헝가리 무곡 5번',
      composer: '요하네스 브람스',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통',
      tier: 'normal',
      bpm: 126,
      accent: '#f97316',
      badge: 'CLASSIC'
    },
    [
      // Dramatic Gypsy Theme in G Minor
      {
        groove: 'ballad',
        repeat: 2,
        events: [
          ['D4', 1.5, { bass: 'G2', chord: ['G3', 'Bb3', 'D4'], long: true }], ['G4', 0.5],
          ['Bb4', 1.5, { bass: 'G2', long: true }], ['G4', 0.5],
          ['F#4', 0.75, { bass: 'D3' }], ['G4', 0.25], ['A4', 1], ['G4', 1.5, { bass: 'G2', long: true }], ['R', 0.5],
          ['Eb4', 1, { bass: 'C3', chord: ['C4', 'Eb4', 'G4'] }], ['F4', 0.5], ['Eb4', 0.5],
          ['D4', 1, { bass: 'D3' }], ['G4', 1],
          ['F#4', 0.5, { bass: 'D3' }], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5],
          ['G4', 2, { bass: 'G2', long: true }]
        ]
      },
      // Vivace Fast Gypsy Dance Section!
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          ['D5', 0.5, { bass: 'G2' }], ['D5', 0.5], ['Eb5', 0.5], ['D5', 0.5],
          ['C5', 0.5, { bass: 'C3' }], ['Bb4', 0.5], ['A4', 0.5], ['G4', 0.5],
          ['F#4', 0.5, { bass: 'D3' }], ['G4', 0.5], ['A4', 0.5], ['Bb4', 0.5],
          ['C5', 0.5, { bass: 'D3' }], ['A4', 0.5], ['G4', 1],
          ['Bb5', 0.5, { bass: 'G2' }], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          ['G5', 0.5, { bass: 'C3' }], ['F5', 0.5], ['Eb5', 0.5], ['D5', 0.5],
          [['C5', 'Eb5'], 1, { bass: 'D3' }], [['A4', 'F#5'], 1], [['G4', 'G5'], 2, { bass: 'G2' }]
        ]
      }
    ]
  );

  // 11. 녹턴 Op.9 No.2 (쇼팽 · 보통 · 롱노트 특화)
  const songNocturne = buildSong(
    {
      id: 'nocturne',
      title: '녹턴 Op.9 No.2',
      composer: '프레데리크 쇼팽',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통 · 롱노트',
      tier: 'normal',
      bpm: 88,
      accent: '#c084fc',
      badge: 'LONG NOTE'
    },
    [
      {
        groove: 'waltz',
        events: [
          ['Bb4', 1, { bass: 'Eb3', chord: ['Eb4', 'G4', 'Bb4'] }],
          ['G5', 2, { bass: 'Eb3', long: true }], ['F5', 0.5], ['G5', 0.5], ['F5', 0.5], ['Eb5', 0.5],
          ['Bb4', 1.5, { bass: 'Bb2', chord: ['Bb3', 'D4', 'F4'], long: true }], ['G5', 0.5],
          ['C5', 1.5, { bass: 'C3', long: true }], ['A5', 0.5],
          ['Bb5', 2, { bass: 'Bb2', long: true }], ['G5', 1],
          ['F5', 1.5, { bass: 'F2', chord: ['F3', 'A3', 'C4'], long: true }], ['G5', 0.5], ['F5', 0.5], ['Eb5', 0.5],
          ['D5', 1.5, { bass: 'Bb2', long: true }], ['Eb5', 0.5], ['F5', 1],
          ['Eb5', 2.5, { bass: 'Eb3', chord: ['Eb4', 'G4', 'Bb4'], long: true }], ['Bb4', 0.5],
          // Second lyrical phrase with expressive ornaments
          ['G5', 1.5, { bass: 'Eb3', long: true }], ['F5', 0.5], ['G5', 0.5], ['Ab5', 0.5],
          ['G5', 1, { bass: 'C3' }], ['F5', 0.5], ['Eb5', 0.5], ['D5', 1],
          ['C5', 1.5, { bass: 'Ab2', chord: ['Ab3', 'C4', 'Eb4'], long: true }], ['Eb5', 0.5], ['Ab5', 1],
          ['G5', 1.5, { bass: 'Eb3', long: true }], ['F5', 0.5], ['Eb5', 1],
          ['D5', 1.5, { bass: 'Bb2', long: true }], ['F5', 0.5], ['Bb5', 1],
          ['G5', 2, { bass: 'Eb3', long: true }], ['Eb5', 1]
        ]
      },
      {
        groove: 'waltz',
        fever: true,
        events: [
          ['Bb4', 1, { bass: 'Bb2' }], ['G5', 1.5, { bass: 'Eb3', long: true }], ['F5', 0.5],
          ['Eb5', 1, { bass: 'C3' }], ['D5', 0.5], ['C5', 0.5], ['Bb4', 1],
          ['C5', 1.5, { bass: 'F2', long: true }], ['D5', 0.5], ['Eb5', 0.5], ['F5', 0.5],
          ['G5', 2, { bass: 'Bb2', long: true }], ['Ab5', 1],
          ['Bb5', 1.5, { bass: 'Eb3', long: true }], ['Ab5', 0.5], ['G5', 0.5], ['F5', 0.5],
          ['Eb5', 1.5, { bass: 'Ab2', long: true }], ['D5', 0.5], ['C5', 1],
          ['D5', 1.5, { bass: 'Bb2', long: true }], ['F5', 0.5], ['Ab5', 1],
          [['Eb5', 'G5'], 2, { bass: 'Eb3' }], [['Eb5', 'Bb5'], 3, { bass: 'Eb3', chord: ['Eb4', 'G4', 'Bb4'] }]
        ]
      }
    ]
  );

  // 12. 카르멘 서곡 — 투우사의 노래 (비제 · 보통)
  const songCarmen = buildSong(
    {
      id: 'carmen',
      title: '카르멘 서곡 (투우사의 노래)',
      composer: '조르주 비제',
      genre: 'classic',
      tags: ['classic'],
      difficultyLabel: '보통',
      tier: 'normal',
      bpm: 128,
      accent: '#ef4444',
      badge: 'CLASSIC'
    },
    [
      // Festive Carmen Overture Motif
      {
        groove: 'rock',
        events: [
          ['G5', 0.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          ['C5', 1], ['C5', 0.5], ['C5', 0.5],
          ['D5', 0.5, { bass: 'G2' }], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5],
          ['B4', 1], ['G4', 1],
          ['G5', 0.5, { bass: 'C3' }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          ['C5', 1], ['E5', 1],
          ['D5', 0.5, { bass: 'G2' }], ['E5', 0.5], ['D5', 0.5], ['B4', 0.5],
          [['C5', 'G5'], 2, { bass: 'C3' }]
        ]
      },
      // Iconic Toreador March!
      {
        groove: 'rock',
        fever: true,
        repeat: 2,
        events: [
          ['G5', 1.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'], long: true }], ['A5', 0.5],
          ['G5', 1], ['E5', 1],
          ['E5', 1.5, { bass: 'C3', long: true }], ['F5', 0.5],
          ['E5', 1], ['F5', 0.5], ['D5', 0.5],
          ['E5', 2, { bass: 'C3', long: true }], ['C5', 1], ['A4', 1],
          ['D5', 1.5, { bass: 'D3', long: true }], ['B4', 0.5], ['G4', 2, { bass: 'G2', long: true }],
          ['G5', 1.5, { bass: 'C3', long: true }], ['A5', 0.5],
          ['G5', 1], ['E5', 1],
          ['C6', 1, { bass: 'F3' }], ['B5', 0.5], ['A5', 0.5],
          ['G5', 1, { bass: 'G2' }], ['F5', 0.5], ['D5', 0.5],
          [['C5', 'E5'], 1, { bass: 'C3' }], [['E5', 'G5'], 1], [['C5', 'C6'], 2, { bass: 'C3' }]
        ]
      }
    ]
  );

  // 13. 윌리엄 텔 서곡 피날레 (로시니 · 어려움 · 보스)
  const songWilliamTell = buildSong(
    {
      id: 'william_tell',
      title: '윌리엄 텔 서곡 피날레',
      composer: '조아키노 로시니',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '어려움',
      tier: 'hard',
      bpm: 148,
      accent: '#f97316',
      badge: 'BOSS'
    },
    [
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['B4', 0.5, { bass: 'E3' }], ['B4', 0.5], ['B4', 1], ['B4', 0.5], ['B4', 0.5], ['B4', 1],
          ['B4', 0.5, { bass: 'E3' }], ['E5', 0.5], ['F#5', 0.5], ['G#5', 0.5],
          ['B4', 0.5], ['B4', 0.5], ['B4', 1],
          ['B4', 0.5, { bass: 'B2' }], ['E5', 0.5], ['F#5', 0.5], ['G#5', 0.5],
          ['E5', 0.5], ['G#5', 0.5], ['B5', 1],
          ['A5', 0.5, { bass: 'A2' }], ['G#5', 0.5], ['F#5', 0.5], ['E5', 0.5],
          ['D#5', 0.5, { bass: 'B2' }], ['E5', 0.5], ['F#5', 0.5], ['D#5', 0.5],
          ['B4', 0.5], ['B4', 0.5], ['B4', 1]
        ]
      },
      // Galloping Turbo Finale!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['E5', 0.5, { bass: 'E3' }], ['E5', 0.5], ['G#5', 0.5], ['B5', 0.5],
          ['A5', 0.5, { bass: 'A2' }], ['G#5', 0.5], ['F#5', 0.5], ['E5', 0.5],
          ['D#5', 0.5, { bass: 'B2' }], ['F#5', 0.5], ['A5', 0.5], ['G#5', 0.5],
          ['F#5', 0.5], ['E5', 0.5], ['D#5', 0.5], ['B4', 0.5],
          [['E5', 'G#5'], 0.5, { bass: 'E3' }], ['B5', 0.5], ['G#5', 0.5], ['E5', 0.5],
          [['F#5', 'A5'], 0.5, { bass: 'B2' }], ['B5', 0.5], ['A5', 0.5], ['F#5', 0.5],
          [['E5', 'B5'], 1, { bass: 'E3' }], [['G#5', 'B5'], 1], [['E5', 'G#5'], 2, { bass: 'E3' }]
        ]
      }
    ]
  );

  // 14. 비발디 사계 '여름' 프레스토 (비발디 · 어려움 · 보스)
  const songSummerPresto = buildSong(
    {
      id: 'summer_presto',
      title: "사계 '여름' 프레스토",
      composer: '안토니오 비발디',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '어려움',
      tier: 'hard',
      bpm: 152,
      accent: '#38bdf8',
      badge: 'BOSS'
    },
    [
      // Furious Baroque Storm Descending Motif in G Minor
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['G5', 0.5, { bass: 'G2', chord: ['G3', 'Bb3', 'D4'] }], ['F5', 0.5], ['Eb5', 0.5], ['D5', 0.5],
          ['C5', 0.5], ['Bb4', 0.5], ['A4', 0.5], ['G4', 0.5],
          ['F#4', 0.5, { bass: 'D3' }], ['G4', 0.5], ['A4', 0.5], ['Bb4', 0.5],
          ['C5', 0.5], ['D5', 0.5], ['Eb5', 0.5], ['F#5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['D5', 0.5], ['Bb4', 0.5], ['D5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['D5', 0.5], ['Bb4', 0.5], ['D5', 0.5],
          ['A5', 0.5, { bass: 'D3' }], ['F#5', 0.5], ['D5', 0.5], ['F#5', 0.5],
          [['G4', 'G5'], 1, { bass: 'G2' }], [['Bb4', 'D5'], 1]
        ]
      },
      // Lightning Storm Arpeggio Climax!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['Bb5', 0.5, { bass: 'G2' }], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5],
          ['Eb5', 0.5, { bass: 'C3' }], ['D5', 0.5], ['C5', 0.5], ['Bb4', 0.5],
          ['A4', 0.5, { bass: 'D3' }], ['C5', 0.5], ['Eb5', 0.5], ['G5', 0.5],
          ['F#5', 0.5, { bass: 'D3' }], ['D5', 0.5], ['A4', 0.5], ['D5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['Bb5', 0.5], ['A5', 0.5], ['G5', 0.5],
          ['F#5', 0.5, { bass: 'D3' }], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          [['G4', 'D5'], 1, { bass: 'G2' }], [['D5', 'G5'], 1], [['G4', 'G5'], 2, { bass: 'G2' }]
        ]
      }
    ]
  );

  // 15. 운명 교향곡 네온 리믹스 (베토벤 · 어려움 · 보스)
  const songFateRemix = buildSong(
    {
      id: 'fate_remix',
      title: '운명 교향곡 네온 리믹스',
      composer: '베토벤 (네온 리믹스)',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '어려움',
      tier: 'hard',
      bpm: 136,
      accent: '#e879f9',
      badge: 'REMIX'
    },
    [
      // Iconic Fate Knocking Motif
      {
        groove: 'edm',
        events: [
          ['G5', 0.5, { bass: 'C3' }], ['G5', 0.5], ['G5', 0.5], ['Eb5', 2.5, { bass: 'C3', chord: ['C4', 'Eb4', 'G4'], long: true }],
          ['F5', 0.5, { bass: 'G2' }], ['F5', 0.5], ['F5', 0.5], ['D5', 2.5, { bass: 'G2', chord: ['G3', 'B3', 'D4'], long: true }],
          ['G5', 0.5, { bass: 'C3' }], ['G5', 0.5], ['G5', 0.5], ['Eb5', 0.5],
          ['Ab5', 0.5, { bass: 'Ab2' }], ['Ab5', 0.5], ['Ab5', 0.5], ['G5', 0.5],
          ['Eb5', 0.5, { bass: 'C3' }], ['Eb5', 0.5], ['Eb5', 0.5], ['C5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['F5', 0.5], ['Eb5', 0.5], ['D5', 0.5],
          [['C5', 'G5'], 2, { bass: 'C3' }], [['D5', 'G5'], 2, { bass: 'G2' }]
        ]
      },
      // Neon Electronic Beethoven Drop!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['G5', 0.5, { bass: 'C3' }], ['G5', 0.5], ['G5', 0.5], ['Eb5', 0.5],
          ['F5', 0.5, { bass: 'Ab2' }], ['F5', 0.5], ['F5', 0.5], ['D5', 0.5],
          ['Eb5', 0.5, { bass: 'Bb2' }], ['F5', 0.5], ['G5', 0.5], ['Ab5', 0.5],
          ['G5', 0.5, { bass: 'G2' }], ['F5', 0.5], ['Eb5', 0.5], ['D5', 0.5],
          [['C5', 'Eb5'], 0.5, { bass: 'C3' }], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5],
          [['D5', 'F5'], 0.5, { bass: 'G2' }], ['B5', 0.5], ['G5', 0.5], ['D5', 0.5],
          [['C5', 'G5'], 0.5, { bass: 'C3' }], ['G5', 0.5], ['G5', 0.5], [['Eb5', 'C6'], 1.5, { bass: 'C3' }], ['R', 1]
        ]
      }
    ]
  );

  // 16. 월광 소나타 3악장 (베토벤 · 어려움 · 보스)
  const songMoonlight3 = buildSong(
    {
      id: 'moonlight_3',
      title: '월광 소나타 3악장',
      composer: '베토벤',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '어려움',
      tier: 'hard',
      bpm: 148,
      accent: '#818cf8',
      badge: 'BOSS'
    },
    [
      // Iconic Blazing Ascending C# Minor Arpeggios + Staccato Double Apex!
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['G#4', 0.5, { bass: 'C#3' }], ['C#5', 0.5], ['E5', 0.5], ['G#5', 0.5],
          ['C#5', 0.5], ['E5', 0.5], ['G#5', 0.5], ['C#6', 0.5],
          [['E5', 'G#5'], 1, { bass: 'C#3' }], [['C#5', 'G#5'], 1],
          ['A4', 0.5, { bass: 'A2' }], ['C#5', 0.5], ['F#5', 0.5], ['A5', 0.5],
          ['C#5', 0.5], ['F#5', 0.5], ['A5', 0.5], ['C#6', 0.5],
          [['F#5', 'A5'], 1, { bass: 'F#2' }], [['C#5', 'A5'], 1],
          ['G#4', 0.5, { bass: 'G#2' }], ['B4', 0.5], ['D#5', 0.5], ['G#5', 0.5],
          ['B4', 0.5], ['D#5', 0.5], ['F#5', 0.5], ['B5', 0.5],
          [['D#5', 'G#5'], 1, { bass: 'G#2' }], [['C#5', 'E5'], 1, { bass: 'C#3' }]
        ]
      },
      // Dramatic Storm Theme!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['G#5', 0.5, { bass: 'C#3' }], ['A5', 0.5], ['G#5', 0.5], ['F#5', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['D#5', 0.5], ['C#5', 0.5], ['B4', 0.5],
          ['A4', 0.5, { bass: 'F#2' }], ['C#5', 0.5], ['E5', 0.5], ['G#5', 0.5],
          ['F#5', 0.5, { bass: 'G#2' }], ['D#5', 0.5], ['C5', 0.5], ['G#4', 0.5],
          ['C#5', 0.5, { bass: 'C#3' }], ['E5', 0.5], ['G#5', 0.5], ['C#6', 0.5],
          [['E5', 'C#6'], 1, { bass: 'C#3' }], [['G#5', 'C#6'], 1],
          [['C#5', 'G#5'], 2, { bass: 'C#3', chord: ['C#4', 'E4', 'G#4'] }]
        ]
      }
    ]
  );

  // 17. 왕벌의 비행 (림스키코르사코프 · 마스터 보스)
  const songBumblebee = buildSong(
    {
      id: 'bumblebee',
      title: '왕벌의 비행',
      composer: '림스키코르사코프',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '마스터',
      tier: 'hard',
      bpm: 158,
      accent: '#facc15',
      badge: 'MASTER'
    },
    [
      // Rapid Iconic Chromatic Buzzing Runs in A Minor!
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['E5', 0.5, { bass: 'A2' }], ['D#5', 0.5], ['D5', 0.5], ['C#5', 0.5],
          ['C5', 0.5, { bass: 'A2' }], ['B4', 0.5], ['A#4', 0.5], ['A4', 0.5],
          ['A#4', 0.5, { bass: 'E3' }], ['B4', 0.5], ['C5', 0.5], ['C#5', 0.5],
          ['D5', 0.5, { bass: 'E3' }], ['C#5', 0.5], ['C5', 0.5], ['B4', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['D#5', 0.5], ['D5', 0.5], ['C#5', 0.5],
          ['C5', 0.5, { bass: 'D3' }], ['B4', 0.5], ['A#4', 0.5], ['A4', 0.5],
          ['G#4', 0.5, { bass: 'E3' }], ['A4', 0.5], ['A#4', 0.5], ['B4', 0.5],
          [['A4', 'E5'], 1, { bass: 'A2' }], [['C5', 'A5'], 1]
        ]
      },
      // High Register Chromatic Swarm Finale!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['A5', 0.5, { bass: 'A2' }], ['G#5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          ['F5', 0.5, { bass: 'D3' }], ['E5', 0.5], ['D#5', 0.5], ['D5', 0.5],
          ['C#5', 0.5, { bass: 'E3' }], ['D5', 0.5], ['D#5', 0.5], ['E5', 0.5],
          ['F5', 0.5, { bass: 'E3' }], ['F#5', 0.5], ['G5', 0.5], ['G#5', 0.5],
          ['A5', 0.5, { bass: 'A2' }], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5],
          ['A5', 0.5, { bass: 'E3' }], ['G#5', 0.5], ['F#5', 0.5], ['E5', 0.5],
          [['A4', 'A5'], 1, { bass: 'A2' }], [['E5', 'A5'], 1], [['A4', 'C6'], 2, { bass: 'A2' }]
        ]
      }
    ]
  );

  // 18. 라 캄파넬라 (리스트 · 마스터 최종 보스)
  const songCampanella = buildSong(
    {
      id: 'campanella',
      title: '라 캄파넬라 (La Campanella)',
      composer: '프란츠 리스트',
      genre: 'classic',
      tags: ['classic', 'phonkboss'],
      difficultyLabel: '마스터 보스',
      tier: 'hard',
      bpm: 146,
      accent: '#f43f5e',
      badge: 'FINAL BOSS'
    },
    [
      // Iconic Sparkling Bell Leaps in G# Minor
      {
        groove: 'rock',
        repeat: 2,
        events: [
          ['D#5', 0.5, { bass: 'G#2' }], ['B5', 0.5], ['D#5', 0.5], ['B5', 0.5],
          ['D#5', 0.5, { bass: 'D#3' }], ['A#5', 0.5], ['D#5', 0.5], ['G#5', 0.5],
          ['D#5', 0.5, { bass: 'G#2' }], ['F#5', 0.5], ['D#5', 0.5], ['G#5', 0.5],
          ['D#5', 0.5, { bass: 'C#3' }], ['E5', 0.5], ['D#5', 1],
          ['D#5', 0.5, { bass: 'G#2' }], ['B5', 0.5], ['D#5', 0.5], ['B5', 0.5],
          ['D#5', 0.5, { bass: 'D#3' }], ['A#5', 0.5], ['G#5', 0.5], ['F#5', 0.5],
          ['E5', 0.5, { bass: 'C#3' }], ['D#5', 0.5], ['C#5', 0.5], ['B4', 0.5],
          [['G#4', 'D#5'], 1, { bass: 'G#2' }], [['B4', 'G#5'], 1]
        ]
      },
      // Virtuoso Chromatic Bell Cascade & Final Boss Double Leaps!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          ['B5', 0.5, { bass: 'G#2' }], ['A#5', 0.5], ['G#5', 0.5], ['F#5', 0.5],
          ['E5', 0.5, { bass: 'C#3' }], ['D#5', 0.5], ['C#5', 0.5], ['B4', 0.5],
          ['C#5', 0.5, { bass: 'D#3' }], ['D#5', 0.5], ['E5', 0.5], ['F#5', 0.5],
          ['G#5', 0.5, { bass: 'D#3' }], ['A#5', 0.5], ['B5', 0.5], ['C6', 0.5],
          [['D#5', 'B5'], 0.5, { bass: 'G#2' }], ['A#5', 0.5], [['D#5', 'G#5'], 0.5], ['F#5', 0.5],
          [['C#5', 'E5'], 0.5, { bass: 'C#3' }], ['D#5', 0.5], [['D#5', 'G#5'], 0.5, { bass: 'D#3' }], ['A#5', 0.5],
          [['G#4', 'B5'], 1, { bass: 'G#2' }], [['D#5', 'B5'], 1], [['G#4', 'G#5'], 2, { bass: 'G#2', chord: ['G#3', 'B3', 'D#4'] }]
        ]
      }
    ]
  );

  /* ========================================================================
     6 ORIGINAL EDM / POP BALLAD / K-POP / DRIFT PHONK TRACKS (100% Safe)
     ======================================================================== */

  // 19. 네온 스카이 페스티벌 (EDM 업리프팅 피아노 · 보통)
  const songNeonSkyEdm = buildSong(
    {
      id: 'neon_sky_edm',
      title: '네온 스카이 페스티벌',
      composer: '시우 오리지널 · EDM',
      genre: 'edmpop',
      tags: ['edmpop'],
      difficultyLabel: '보통 · EDM',
      tier: 'normal',
      bpm: 128,
      accent: '#22d3ee',
      badge: 'EDM'
    },
    [
      // Emotional Uplifting Piano Intro (Am - F - C - G)
      {
        groove: 'ballad',
        events: [
          ['E5', 1.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'], long: true }], ['C5', 0.5], ['A4', 1], ['E5', 1],
          ['F5', 1.5, { bass: 'F2', chord: ['F3', 'A3', 'C4'], long: true }], ['E5', 0.5], ['C5', 2, { long: true }],
          ['G5', 1.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'], long: true }], ['E5', 0.5], ['C5', 1], ['D5', 1],
          ['D5', 1.5, { bass: 'G2', chord: ['G3', 'B3', 'D4'], long: true }], ['E5', 0.5], ['G5', 2, { long: true }]
        ]
      },
      // Festival Snare Build-up
      {
        groove: 'edm',
        events: [
          ['A5', 0.5, { bass: 'A2' }], ['G5', 0.5], ['E5', 0.5], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['A5', 1],
          ['F5', 0.5, { bass: 'F2' }], ['E5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 0.5], ['F5', 0.5], ['G5', 1],
          ['E5', 0.5, { bass: 'C3' }], ['G5', 0.5], ['C6', 0.5], ['G5', 0.5], ['E5', 0.5], ['G5', 0.5], ['C6', 1],
          ['B5', 0.5, { bass: 'G2' }], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5], ['G5', 0.5], ['A5', 0.5], ['B5', 1]
        ]
      },
      // Euphoric Sky Festival Drop!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          [['A4', 'E5'], 0.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'] }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          ['C5', 0.5], ['E5', 0.5], ['A5', 1],
          [['F4', 'C5'], 0.5, { bass: 'F2', chord: ['F3', 'A3', 'C4'] }], ['F5', 0.5], ['E5', 0.5], ['C5', 0.5],
          ['A4', 0.5], ['C5', 0.5], ['G5', 1],
          [['C5', 'G5'], 0.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['C6', 0.5], ['B5', 0.5], ['G5', 0.5],
          ['E5', 0.5], ['G5', 0.5], ['C6', 1],
          [['G4', 'D5'], 0.5, { bass: 'G2', chord: ['G3', 'B3', 'D4'] }], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5],
          ['E5', 0.5], ['D5', 0.5], [['C5', 'G5'], 1]
        ]
      }
    ]
  );

  // 20. 호라이즌 펄스 2026 (EDM 빅룸 피아노 드롭 · 어려움)
  const songHorizonPulseEdm = buildSong(
    {
      id: 'horizon_pulse_edm',
      title: '호라이즌 펄스 2026',
      composer: '시우 오리지널 · EDM',
      genre: 'edmpop',
      tags: ['edmpop'],
      difficultyLabel: '어려움 · EDM',
      tier: 'hard',
      bpm: 134,
      accent: '#38bdf8',
      badge: 'EDM DROP'
    },
    [
      // Driving House Piano Chords (Gm - Eb - Bb - F)
      {
        groove: 'edm',
        events: [
          ['G5', 0.5, { bass: 'G2', chord: ['G3', 'Bb3', 'D4'] }], ['D5', 0.5], ['Bb4', 0.5], ['G5', 0.5],
          ['F5', 0.5], ['D5', 0.5], ['G5', 1],
          ['Eb5', 0.5, { bass: 'Eb2', chord: ['Eb3', 'G3', 'Bb3'] }], ['G5', 0.5], ['Bb5', 0.5], ['G5', 0.5],
          ['F5', 0.5], ['Eb5', 0.5], ['D5', 1],
          ['F5', 0.5, { bass: 'Bb2', chord: ['Bb3', 'D4', 'F4'] }], ['Bb5', 0.5], ['A5', 0.5], ['F5', 0.5],
          ['D5', 0.5], ['F5', 0.5], ['Bb5', 1],
          ['A5', 0.5, { bass: 'F2', chord: ['F3', 'A3', 'C4'] }], ['G5', 0.5], ['F5', 0.5], ['C5', 0.5],
          ['D5', 0.5], ['F5', 0.5], ['A5', 1]
        ]
      },
      // Big Room Peak Drop!
      {
        groove: 'edm',
        fever: true,
        repeat: 2,
        events: [
          [['G4', 'G5'], 0.5, { bass: 'G2' }], ['A5', 0.5], ['Bb5', 0.5], ['A5', 0.5],
          ['G5', 0.5], ['F5', 0.5], ['D5', 0.5], ['G5', 0.5],
          [['Eb5', 'Bb5'], 0.5, { bass: 'Eb2' }], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5],
          ['Eb5', 0.5], ['F5', 0.5], ['G5', 1],
          [['D5', 'Bb5'], 0.5, { bass: 'Bb2' }], ['C6', 0.5], ['Bb5', 0.5], ['A5', 0.5],
          ['F5', 0.5], ['G5', 0.5], ['A5', 1],
          [['C5', 'A5'], 0.5, { bass: 'F2' }], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5],
          ['F5', 0.5], ['A5', 0.5], [['G4', 'G5'], 1, { bass: 'G2' }]
        ]
      }
    ]
  );

  // 21. 별빛 서울 세레나데 (감성 피아노 팝 발라드 · 보통)
  const songSeoulSerenade = buildSong(
    {
      id: 'seoul_serenade',
      title: '별빛 서울 세레나데',
      composer: '시우 오리지널 · 팝 발라드',
      genre: 'edmpop',
      tags: ['edmpop'],
      difficultyLabel: '보통 · 팝',
      tier: 'normal',
      bpm: 104,
      accent: '#f472b6',
      badge: 'POP BALLAD'
    },
    [
      // Warm Verse (F - G - Em - Am)
      {
        groove: 'ballad',
        events: [
          ['C5', 0.5, { bass: 'F2', chord: ['F3', 'A3', 'C4'] }], ['D5', 0.5], ['E5', 1.5, { long: true }], ['C5', 0.5], ['A4', 1],
          ['B4', 0.5, { bass: 'G2', chord: ['G3', 'B3', 'D4'] }], ['C5', 0.5], ['D5', 1.5, { long: true }], ['G5', 0.5], ['D5', 1],
          ['E5', 0.5, { bass: 'E2', chord: ['E3', 'G3', 'B3'] }], ['F5', 0.5], ['G5', 1.5, { long: true }], ['E5', 0.5], ['B4', 1],
          ['C5', 0.5, { bass: 'A2', chord: ['A3', 'C4', 'E4'] }], ['B4', 0.5], ['A4', 2, { long: true }], ['E5', 1],
          ['F5', 1, { bass: 'F2' }], ['E5', 0.5], ['D5', 0.5], ['C5', 1.5, { long: true }], ['A4', 0.5],
          ['B4', 1, { bass: 'G2' }], ['C5', 0.5], ['D5', 0.5], ['E5', 2, { long: true }]
        ]
      },
      // Soaring Emotional Chorus!
      {
        groove: 'kpop',
        fever: true,
        repeat: 2,
        events: [
          [['C5', 'A5'], 1, { bass: 'F2', chord: ['F3', 'A3', 'C4'] }], ['G5', 0.5], ['F5', 0.5], ['E5', 1.5, { long: true }], ['C5', 0.5],
          [['B4', 'G5'], 1, { bass: 'G2', chord: ['G3', 'B3', 'D4'] }], ['F5', 0.5], ['E5', 0.5], ['D5', 1.5, { long: true }], ['G5', 0.5],
          [['E5', 'B5'], 1, { bass: 'E2', chord: ['E3', 'G3', 'B3'] }], ['A5', 0.5], ['G5', 0.5], ['E5', 1], ['G5', 1],
          [['C5', 'A5'], 1, { bass: 'A2', chord: ['A3', 'C4', 'E4'] }], ['G5', 0.5], ['E5', 0.5], ['C5', 2, { long: true }],
          ['F5', 0.5, { bass: 'F2' }], ['G5', 0.5], ['A5', 1], ['G5', 0.5, { bass: 'G2' }], ['F5', 0.5], ['D5', 1],
          [['C5', 'C6'], 2.5, { bass: 'C3', chord: ['C4', 'E4', 'G4'] }], ['R', 1.5]
        ]
      }
    ]
  );

  // 22. 체리 네온 크러시 (K-POP 업템포 신스 피아노 · 보통)
  const songCherryKpop = buildSong(
    {
      id: 'cherry_neon_kpop',
      title: '체리 네온 크러시',
      composer: '시우 오리지널 · K-POP',
      genre: 'edmpop',
      tags: ['edmpop'],
      difficultyLabel: '보통 · K-POP',
      tier: 'normal',
      bpm: 124,
      accent: '#ec4899',
      badge: 'K-POP'
    },
    [
      // Bouncy K-POP Synth Piano Hook (D - A - Bm - G)
      {
        groove: 'kpop',
        events: [
          ['F#5', 0.5, { bass: 'D3', chord: ['D4', 'F#4', 'A4'] }], ['A5', 0.5], ['F#5', 0.5], ['D5', 0.5],
          ['E5', 1], ['F#5', 0.5], ['D5', 0.5],
          ['E5', 0.5, { bass: 'A2', chord: ['A3', 'C#4', 'E4'] }], ['A5', 0.5], ['G5', 0.5], ['E5', 0.5],
          ['C#5', 1], ['E5', 1],
          ['D5', 0.5, { bass: 'B2', chord: ['B3', 'D4', 'F#4'] }], ['F#5', 0.5], ['B5', 0.5], ['A5', 0.5],
          ['F#5', 1], ['D5', 0.5], ['E5', 0.5],
          ['G5', 0.5, { bass: 'G2', chord: ['G3', 'B3', 'D4'] }], ['F#5', 0.5], ['E5', 0.5], ['D5', 0.5],
          ['E5', 1.5, { bass: 'A2', long: true }], ['R', 0.5]
        ]
      },
      // Catchy K-POP Dance Chorus!
      {
        groove: 'kpop',
        fever: true,
        repeat: 2,
        events: [
          [['D5', 'A5'], 0.5, { bass: 'D3' }], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5],
          ['F#5', 0.5], ['D5', 0.5], ['F#5', 1],
          [['C#5', 'E5'], 0.5, { bass: 'A2' }], ['E5', 0.5], ['F#5', 0.5], ['G5', 0.5],
          ['A5', 1], ['E5', 1],
          [['B4', 'F#5'], 0.5, { bass: 'B2' }], ['F#5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          ['D5', 0.5], ['B4', 0.5], ['D5', 1],
          [['G4', 'B5'], 0.5, { bass: 'G2' }], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5],
          ['E5', 0.5, { bass: 'A2' }], ['F#5', 0.5], [['D5', 'A5'], 1, { bass: 'D3' }]
        ]
      }
    ]
  );

  // 23. 미드나잇 드리프트 폰크 (스피드 Phonk 카우벨·808 · 어려움)
  const songMidnightPhonk = buildSong(
    {
      id: 'midnight_drift_phonk',
      title: '미드나잇 드리프트 폰크',
      composer: '시우 오리지널 · PHONK',
      genre: 'phonkboss',
      tags: ['phonkboss'],
      difficultyLabel: '어려움 · PHONK',
      tier: 'hard',
      bpm: 146,
      accent: '#f43f5e',
      badge: 'PHONK 808'
    },
    [
      // Hypnotic Drift Phonk Cowbell Riff in F Minor!
      {
        groove: 'phonk',
        cowbell: true,
        repeat: 2,
        events: [
          ['F5', 0.5, { bass: 'F2' }], ['Ab5', 0.5], ['C6', 0.5], ['Ab5', 0.5],
          ['G5', 0.5, { bass: 'F2' }], ['F5', 0.5], ['Eb5', 0.5], ['C5', 0.5],
          ['Db5', 0.5, { bass: 'Db2' }], ['F5', 0.5], ['Ab5', 0.5], ['F5', 0.5],
          ['Eb5', 0.5, { bass: 'Eb2' }], ['G5', 0.5], ['Bb5', 0.5], ['G5', 0.5],
          ['F5', 0.5, { bass: 'F2' }], ['F5', 0.5], ['Ab5', 0.5], ['C6', 0.5],
          ['Bb5', 0.5, { bass: 'Eb2' }], ['Ab5', 0.5], ['G5', 0.5], ['F5', 0.5],
          ['Eb5', 0.5, { bass: 'C2' }], ['C5', 0.5], ['E5', 0.5], ['G5', 0.5],
          [['F4', 'F5'], 1, { bass: 'F2' }], [['Ab4', 'C5'], 1]
        ]
      },
      // Phonk 808 Overdrive Fever Drop!
      {
        groove: 'phonk',
        cowbell: true,
        fever: true,
        repeat: 2,
        events: [
          [['F5', 'C6'], 0.5, { bass: 'F2' }], ['Ab5', 0.5], ['F5', 0.5], ['Ab5', 0.5],
          ['Bb5', 0.5, { bass: 'F2' }], ['Ab5', 0.5], ['G5', 0.5], ['F5', 0.5],
          [['Db5', 'Ab5'], 0.5, { bass: 'Db2' }], ['F5', 0.5], ['Ab5', 0.5], ['Bb5', 0.5],
          [['Eb5', 'Bb5'], 0.5, { bass: 'Eb2' }], ['Ab5', 0.5], ['G5', 0.5], ['Eb5', 0.5],
          ['C6', 0.5, { bass: 'F2' }], ['Bb5', 0.5], ['Ab5', 0.5], ['G5', 0.5],
          ['F5', 0.5, { bass: 'C2' }], ['Eb5', 0.5], ['C5', 0.5], ['G5', 0.5],
          [['F4', 'C6'], 1, { bass: 'F2' }], [['Ab4', 'Ab5'], 1], [['F4', 'F5'], 2, { bass: 'F2' }]
        ]
      }
    ],
    'phonk'
  );

  // 24. 하이퍼 터보 폰크 (808 OVERDRIVE · 마스터)
  const songHyperPhonk = buildSong(
    {
      id: 'hyper_turbo_phonk',
      title: '하이퍼 터보 폰크 808',
      composer: '시우 오리지널 · PHONK',
      genre: 'phonkboss',
      tags: ['phonkboss'],
      difficultyLabel: '마스터 · PHONK',
      tier: 'hard',
      bpm: 158,
      accent: '#a855f7',
      badge: 'PHONK MAX'
    },
    [
      // High-BPM Viral Phonk Cowbell Cascade in D Minor!
      {
        groove: 'phonk',
        cowbell: true,
        repeat: 2,
        events: [
          ['D5', 0.5, { bass: 'D2' }], ['F5', 0.5], ['A5', 0.5], ['D5', 0.5],
          ['Bb5', 0.5, { bass: 'Bb1' }], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5],
          ['E5', 0.5, { bass: 'A1' }], ['G5', 0.5], ['A5', 0.5], ['C#6', 0.5],
          ['A5', 0.5, { bass: 'D2' }], ['F5', 0.5], ['D5', 1],
          ['D5', 0.5, { bass: 'D2' }], ['E5', 0.5], ['F5', 0.5], ['G5', 0.5],
          ['A5', 0.5, { bass: 'Bb1' }], ['Bb5', 0.5], ['A5', 0.5], ['G5', 0.5],
          ['F5', 0.5, { bass: 'A1' }], ['E5', 0.5], ['C#5', 0.5], ['E5', 0.5],
          [['D5', 'A5'], 1, { bass: 'D2' }], [['F5', 'D5'], 1]
        ]
      },
      // Turbo 808 Master Fever!
      {
        groove: 'phonk',
        cowbell: true,
        fever: true,
        repeat: 2,
        events: [
          [['D5', 'A5'], 0.5, { bass: 'D2' }], ['Bb5', 0.5], ['A5', 0.5], ['F5', 0.5],
          [['D5', 'G5'], 0.5, { bass: 'G2' }], ['A5', 0.5], ['Bb5', 0.5], ['G5', 0.5],
          [['C#5', 'A5'], 0.5, { bass: 'A1' }], ['G5', 0.5], ['F5', 0.5], ['E5', 0.5],
          ['F5', 0.5, { bass: 'D2' }], ['G5', 0.5], ['A5', 0.5], ['Bb5', 0.5],
          ['C6', 0.5, { bass: 'C2' }], ['Bb5', 0.5], ['A5', 0.5], ['G5', 0.5],
          ['F5', 0.5, { bass: 'A1' }], ['E5', 0.5], ['F5', 0.5], ['G5', 0.5],
          [['D5', 'A5'], 0.5, { bass: 'D2' }], ['A5', 0.5], [['F5', 'C6'], 1], [['D5', 'A5'], 2, { bass: 'D2' }]
        ]
      }
    ],
    'phonk'
  );

  const BUILTIN_SONGS = [
    // Classic Easy (6)
    songTwinkle,
    songCatDance,
    songJingleRock,
    songOdeToJoy,
    songFurElise,
    songBachPrelude,
    // Classic Normal (6)
    songCanonRock,
    songTurkishMarch,
    songCancan,
    songHungarian5,
    songNocturne,
    songCarmen,
    // Classic Hard / Master Boss (6)
    songWilliamTell,
    songSummerPresto,
    songFateRemix,
    songMoonlight3,
    songBumblebee,
    songCampanella,
    // Original EDM / Pop Ballad / K-POP / Phonk (6)
    songNeonSkyEdm,
    songHorizonPulseEdm,
    songSeoulSerenade,
    songCherryKpop,
    songMidnightPhonk,
    songHyperPhonk
  ];

  global.BUILTIN_SONGS = BUILTIN_SONGS;
})(window);
