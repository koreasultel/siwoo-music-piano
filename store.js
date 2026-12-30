/* ==========================================================================
   SIWOO MUSIC PIANO — Progression Store, Themes, Shop, Daily Missions &
   IndexedDB Permanent Custom Song Library ('내 노래' 보관함)
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'siwoo_music_piano_save_v1';
  const IDB_NAME = 'SiwooMusicPianoMySongsDB';
  const IDB_VERSION = 1;
  const IDB_STORE = 'my_songs';

  const THEMES = {
    aurora: {
      id: 'aurora',
      name: '오로라 콘서트',
      desc: '깊은 밤하늘 위로 흐르는 신비로운 오로라와 얼음빛 반사 무대',
      price: 0,
      preview: 'linear-gradient(135deg, #071226 0%, #163058 45%, #2dd4bf 100%)',
      skyTop: '#050919',
      skyMid: '#0d1b3e',
      skyBot: '#132a4f',
      horizonGlow: '#38bdf8',
      accent1: '#38bdf8',
      accent2: '#a855f7',
      accent3: '#2dd4bf',
      laneBg: 'rgba(9, 17, 38, 0.78)',
      laneLine: 'rgba(125, 211, 252, 0.24)',
      tileTop: '#38bdf8',
      tileBot: '#4f46e5',
      longTop: '#2dd4bf',
      longBot: '#0284c7',
      doubleTop: '#f472b6',
      doubleBot: '#9333ea',
      feverTop: '#fde047',
      feverBot: '#f97316',
      hitBar: '#7dd3fc',
      uiAccent: '#38bdf8'
    },
    cyber: {
      id: 'cyber',
      name: '네온 사이버',
      desc: '신스웨이브 격자 지평선과 강렬한 핫핑크·일렉트릭 시안 네온',
      price: 300,
      preview: 'linear-gradient(135deg, #0d0521 0%, #3b0764 48%, #ec4899 100%)',
      skyTop: '#080316',
      skyMid: '#1f0638',
      skyBot: '#350a4d',
      horizonGlow: '#f43f5e',
      accent1: '#f43f5e',
      accent2: '#22d3ee',
      accent3: '#e879f9',
      laneBg: 'rgba(16, 4, 30, 0.84)',
      laneLine: 'rgba(244, 114, 182, 0.30)',
      tileTop: '#ec4899',
      tileBot: '#6d28d9',
      longTop: '#22d3ee',
      longBot: '#2563eb',
      doubleTop: '#fb7185',
      doubleBot: '#db2777',
      feverTop: '#fde047',
      feverBot: '#ef4444',
      hitBar: '#22d3ee',
      uiAccent: '#ec4899'
    },
    sakura: {
      id: 'sakura',
      name: '벚꽃 피아노',
      desc: '봄밤 흩날리는 벚꽃잎과 로즈골드 빛깔의 감성 콘서트 홀',
      price: 400,
      preview: 'linear-gradient(135deg, #1b0c1e 0%, #4c1d45 50%, #f9a8d4 100%)',
      skyTop: '#16091b',
      skyMid: '#311334',
      skyBot: '#4a1d44',
      horizonGlow: '#f9a8d4',
      accent1: '#f472b6',
      accent2: '#fbbf24',
      accent3: '#fbcfe8',
      laneBg: 'rgba(28, 11, 32, 0.80)',
      laneLine: 'rgba(249, 168, 212, 0.28)',
      tileTop: '#f9a8d4',
      tileBot: '#be185d',
      longTop: '#fda4af',
      longBot: '#9d174d',
      doubleTop: '#fde68a',
      doubleBot: '#ec4899',
      feverTop: '#fef08a',
      feverBot: '#f43f5e',
      hitBar: '#fbcfe8',
      uiAccent: '#f472b6'
    },
    galaxy: {
      id: 'galaxy',
      name: '우주 은하',
      desc: '성운과 유성우가 쏟아지는 무한 우주 스타라이트 피아노 무대',
      price: 500,
      preview: 'linear-gradient(135deg, #030712 0%, #1e1b4b 48%, #818cf8 100%)',
      skyTop: '#030510',
      skyMid: '#0f1035',
      skyBot: '#1d1852',
      horizonGlow: '#a78bfa',
      accent1: '#818cf8',
      accent2: '#38bdf8',
      accent3: '#facc15',
      laneBg: 'rgba(7, 8, 28, 0.82)',
      laneLine: 'rgba(167, 139, 250, 0.28)',
      tileTop: '#818cf8',
      tileBot: '#312e81',
      longTop: '#38bdf8',
      longBot: '#4338ca',
      doubleTop: '#fde047',
      doubleBot: '#7c3aed',
      feverTop: '#fef08a',
      feverBot: '#f59e0b',
      hitBar: '#c4b5fd',
      uiAccent: '#818cf8'
    },
    seoul: {
      id: 'seoul',
      name: '서울 야경 (한강 네온)',
      desc: '남산타워·롯데월드타워와 한강 대교 불빛이 일렁이는 서울 나이트 스테이지',
      price: 600,
      preview: 'linear-gradient(135deg, #061326 0%, #172554 48%, #f59e0b 100%)',
      skyTop: '#040a18',
      skyMid: '#0f1f42',
      skyBot: '#1d325c',
      horizonGlow: '#fbbf24',
      accent1: '#38bdf8',
      accent2: '#fbbf24',
      accent3: '#fb7185',
      laneBg: 'rgba(7, 15, 34, 0.82)',
      laneLine: 'rgba(251, 191, 36, 0.26)',
      tileTop: '#60a5fa',
      tileBot: '#1d4ed8',
      longTop: '#fbbf24',
      longBot: '#d97706',
      doubleTop: '#fb7185',
      doubleBot: '#7c3aed',
      feverTop: '#fef08a',
      feverBot: '#f97316',
      hitBar: '#fcd34d',
      uiAccent: '#fbbf24'
    }
  };

  const TIMBRES = {
    grand: {
      id: 'grand',
      name: '콘서트 그랜드',
      desc: '풍부한 배음·해머 타격감·콘서트홀 울림의 정통 피아노',
      price: 0,
      icon: '🎹'
    },
    rhodes: {
      id: 'rhodes',
      name: '일렉트릭 로즈',
      desc: '따뜻한 재즈·시티팝 감성의 벨 타인 & 트레몰로',
      price: 250,
      icon: '✨'
    },
    musicbox: {
      id: 'musicbox',
      name: '크리스탈 오르골',
      desc: '맑고 영롱하게 반짝이는 오르골 멜로디 음색',
      price: 300,
      icon: '❄️'
    },
    synth: {
      id: 'synth',
      name: '사이버 네온 신스',
      desc: 'EDM·폰크에 찰떡인 강렬한 슈퍼소우 네온 리드',
      price: 350,
      icon: '⚡'
    }
  };

  const EFFECTS = {
    spark: {
      id: 'spark',
      name: '스타 버스트',
      desc: '선명한 다이아몬드 불꽃과 충격파 링',
      price: 0,
      icon: '💫'
    },
    petal: {
      id: 'petal',
      name: '블라썸 플레어',
      desc: '회전하며 퍼지는 로즈골드 빛의 꽃잎 폭발',
      price: 250,
      icon: '🌸'
    },
    lightning: {
      id: 'lightning',
      name: '썬더 볼트',
      desc: '강렬한 플라즈마 번개 아크와 프리즘 파편',
      price: 400,
      icon: '⚡'
    }
  };

  const DAILY_MISSIONS_TEMPLATE = [
    { id: 'play_2', title: '오늘의 연주 2회 완료', target: 2, reward: 150, type: 'plays' },
    { id: 'perfect_30', title: 'PERFECT 판정 30회 달성', target: 30, reward: 200, type: 'perfects' },
    { id: 'combo_25', title: '단일 곡 25 콤보 돌파', target: 25, reward: 250, type: 'maxCombo' }
  ];

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function createDefaultSave() {
    return {
      coins: 550, // Starter coins so player can immediately enjoy shop unlocks
      totalStars: 0,
      totalCrowns: 0,
      ownedThemes: ['aurora'],
      equippedTheme: 'aurora',
      ownedTimbres: ['grand'],
      equippedTimbre: 'grand',
      ownedEffects: ['spark'],
      equippedEffect: 'spark',
      settings: {
        difficulty: 'normal',
        customHitSfx: true,
        haptics: true,
        clickLevel: 'strong', // 'strong' | 'normal' | 'off'
        solfege: true,
        waitMode: true,
        pianoSpeed: 0.85,
        muted: false
      },
      records: {}, // songId -> { bestScore, bestAccuracy, maxCombo, stars, crowns }
      dailyDate: getTodayKey(),
      dailyProgress: { plays: 0, perfects: 0, maxCombo: 0 },
      dailyClaimed: {}
    };
  }

  class GameStore {
    constructor() {
      this.state = this.load();
      this._ensureDailyReset();
    }

    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultSave();
        const parsed = JSON.parse(raw);
        const def = createDefaultSave();
        return {
          ...def,
          ...parsed,
          settings: { ...def.settings, ...(parsed.settings || {}) },
          records: parsed.records || {},
          dailyProgress: { ...def.dailyProgress, ...(parsed.dailyProgress || {}) },
          dailyClaimed: parsed.dailyClaimed || {}
        };
      } catch (_) {
        return createDefaultSave();
      }
    }

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (_) {
        // Storage full or restricted
      }
    }

    _ensureDailyReset() {
      const today = getTodayKey();
      if (this.state.dailyDate !== today) {
        this.state.dailyDate = today;
        this.state.dailyProgress = { plays: 0, perfects: 0, maxCombo: 0 };
        this.state.dailyClaimed = {};
        this.save();
      }
    }

    getTheme() {
      return THEMES[this.state.equippedTheme] || THEMES.aurora;
    }

    getTimbre() {
      return TIMBRES[this.state.equippedTimbre] || TIMBRES.grand;
    }

    getEffect() {
      return EFFECTS[this.state.equippedEffect] || EFFECTS.spark;
    }

    buyOrEquip(category, id) {
      if (category === 'theme') {
        const item = THEMES[id];
        if (!item) return { ok: false, reason: 'not_found' };
        if (!this.state.ownedThemes.includes(id)) {
          if (this.state.coins < item.price) return { ok: false, reason: 'no_coins' };
          this.state.coins -= item.price;
          this.state.ownedThemes.push(id);
        }
        this.state.equippedTheme = id;
        this.save();
        return { ok: true, bought: true };
      }
      if (category === 'timbre') {
        const item = TIMBRES[id];
        if (!item) return { ok: false, reason: 'not_found' };
        if (!this.state.ownedTimbres.includes(id)) {
          if (this.state.coins < item.price) return { ok: false, reason: 'no_coins' };
          this.state.coins -= item.price;
          this.state.ownedTimbres.push(id);
        }
        this.state.equippedTimbre = id;
        this.save();
        return { ok: true, bought: true };
      }
      if (category === 'effect') {
        const item = EFFECTS[id];
        if (!item) return { ok: false, reason: 'not_found' };
        if (!this.state.ownedEffects.includes(id)) {
          if (this.state.coins < item.price) return { ok: false, reason: 'no_coins' };
          this.state.coins -= item.price;
          this.state.ownedEffects.push(id);
        }
        this.state.equippedEffect = id;
        this.save();
        return { ok: true, bought: true };
      }
      return { ok: false, reason: 'invalid_category' };
    }

    recordSongResult(songId, result) {
      this._ensureDailyReset();
      const prev = this.state.records[songId] || {
        bestScore: 0,
        bestAccuracy: 0,
        maxCombo: 0,
        stars: 0,
        crowns: 0
      };

      const isNewBest = result.score > prev.bestScore;
      const newStars = Math.max(prev.stars, result.stars || 0);
      const newCrowns = Math.max(prev.crowns, result.crowns || 0);

      this.state.records[songId] = {
        bestScore: Math.max(prev.bestScore, result.score || 0),
        bestAccuracy: Math.max(prev.bestAccuracy, result.accuracy || 0),
        maxCombo: Math.max(prev.maxCombo, result.maxCombo || 0),
        stars: newStars,
        crowns: newCrowns
      };

      // Recompute total stars & crowns
      let sumStars = 0;
      let sumCrowns = 0;
      Object.values(this.state.records).forEach((rec) => {
        sumStars += rec.stars || 0;
        sumCrowns += rec.crowns || 0;
      });
      this.state.totalStars = sumStars;
      this.state.totalCrowns = sumCrowns;

      // Coin rewards
      const earnedCoins = Math.max(
        25,
        Math.round((result.score || 0) / 140) + (result.stars || 0) * 35 + (result.crowns || 0) * 75
      );
      this.state.coins += earnedCoins;

      // Update daily missions
      this.state.dailyProgress.plays += 1;
      this.state.dailyProgress.perfects += result.perfect || 0;
      this.state.dailyProgress.maxCombo = Math.max(this.state.dailyProgress.maxCombo, result.maxCombo || 0);

      this.save();
      return { earnedCoins, isNewBest };
    }

    getMissions() {
      this._ensureDailyReset();
      return DAILY_MISSIONS_TEMPLATE.map((m) => {
        const cur = this.state.dailyProgress[m.type] || 0;
        const done = cur >= m.target;
        const claimed = !!this.state.dailyClaimed[m.id];
        return { ...m, current: Math.min(cur, m.target), done, claimed };
      });
    }

    claimMission(missionId) {
      this._ensureDailyReset();
      const m = DAILY_MISSIONS_TEMPLATE.find((x) => x.id === missionId);
      if (!m) return { ok: false };
      const cur = this.state.dailyProgress[m.type] || 0;
      if (cur < m.target || this.state.dailyClaimed[missionId]) return { ok: false };
      this.state.dailyClaimed[missionId] = true;
      this.state.coins += m.reward;
      this.save();
      return { ok: true, reward: m.reward };
    }

    deleteSongRecord(songId) {
      if (this.state.records[songId]) {
        delete this.state.records[songId];
        let sumStars = 0;
        let sumCrowns = 0;
        Object.values(this.state.records).forEach((rec) => {
          sumStars += rec.stars || 0;
          sumCrowns += rec.crowns || 0;
        });
        this.state.totalStars = sumStars;
        this.state.totalCrowns = sumCrowns;
        this.save();
      }
    }
  }

  /* ========================================================================
     IndexedDB Permanent Custom Song Library ('내 노래' 보관함)
     Stores: { id, title, composer, bpm, duration, mimeType, rawBuffer, charts, createdAt }
     ======================================================================== */
  class MySongsDB {
    constructor() {
      this.dbPromise = null;
    }

    open() {
      if (this.dbPromise) return this.dbPromise;
      this.dbPromise = new Promise((resolve, reject) => {
        if (!global.indexedDB) {
          reject(new Error('IndexedDB unavailable'));
          return;
        }
        const req = global.indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = (e) => reject(e.target.error || new Error('IndexedDB open failed'));
      });
      return this.dbPromise;
    }

    async getAll() {
      try {
        const db = await this.open();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const req = store.getAll();
          req.onsuccess = () => {
            const list = req.result || [];
            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            resolve(list);
          };
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        return [];
      }
    }

    async saveSong(record) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const clean = {
          id: record.id,
          title: record.title,
          composer: record.composer || '내 노래 (MP3 자동 채보)',
          genre: 'my_mp3',
          tags: ['my_mp3'],
          difficultyLabel: '내 노래',
          tier: 'normal',
          bpm: record.bpm || 120,
          duration: record.duration || 30,
          accent: record.accent || '#38bdf8',
          badge: 'MY SONG',
          mimeType: record.mimeType || 'audio/mpeg',
          rawBuffer: record.rawBuffer,
          charts: record.charts,
          isCustom: true,
          createdAt: record.createdAt || Date.now()
        };
        const req = store.put(clean);
        req.onsuccess = () => resolve(clean);
        req.onerror = () => reject(req.error);
      });
    }

    async renameSong(id, newTitle) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          const item = getReq.result;
          if (!item) return resolve(null);
          item.title = String(newTitle || item.title).trim().slice(0, 36) || item.title;
          const putReq = store.put(item);
          putReq.onsuccess = () => resolve(item);
          putReq.onerror = () => reject(putReq.error);
        };
        getReq.onerror = () => reject(getReq.error);
      });
    }

    async deleteSong(id) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const req = store.delete(id);
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error);
      });
    }
  }

  global.PIANO_THEMES = THEMES;
  global.PIANO_TIMBRES = TIMBRES;
  global.PIANO_EFFECTS = EFFECTS;
  global.GameStore = GameStore;
  global.MySongsDB = MySongsDB;
})(window);
