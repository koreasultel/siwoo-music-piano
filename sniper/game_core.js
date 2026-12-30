import { STAGE_CONFIGS, ANIMAL_SPECIES } from './world_3d.js';

export const WEAPONS = [
  {
    id: 'classic',
    name: '클래식 볼트액션',
    tag: '기본 지급',
    price: 0,
    magSize: 5,
    fireRate: 1.05,
    reloadTime: 1.7,
    sway: 1.0,
    bulletSpeed: 1.0,
    critMult: 1.0,
    suppressed: false,
    boltAction: true,
    thermal: false,
    maxZoom: 8,
    color: '#b47843',
    desc: '묵직한 볼트액션 손맛! 모든 사냥터의 믿음직한 기본 저격총'
  },
  {
    id: 'sport',
    name: '정밀 스포츠 라이플',
    tag: '고안정성',
    price: 600,
    magSize: 6,
    fireRate: 0.85,
    reloadTime: 1.45,
    sway: 0.68,
    bulletSpeed: 1.35,
    critMult: 1.15,
    suppressed: false,
    boltAction: true,
    thermal: false,
    maxZoom: 8,
    color: '#38bdf8',
    desc: '흔들림이 적고 탄속이 빨라 이동 표적 저격에 탁월!'
  },
  {
    id: 'stealth',
    name: '소음기 스텔스',
    tag: '저소음 은밀',
    price: 1400,
    magSize: 5,
    fireRate: 0.9,
    reloadTime: 1.5,
    sway: 0.62,
    bulletSpeed: 1.25,
    critMult: 1.2,
    suppressed: true,
    boltAction: true,
    thermal: false,
    maxZoom: 8,
    color: '#4ade80',
    desc: '특수 소음기 장착! 발사해도 주변 동물이 거의 놀라지 않음'
  },
  {
    id: 'semi',
    name: '반자동 멀티샷',
    tag: '연속 속사',
    price: 2400,
    magSize: 8,
    fireRate: 0.38,
    reloadTime: 1.6,
    sway: 0.78,
    bulletSpeed: 1.3,
    critMult: 1.15,
    suppressed: false,
    boltAction: false,
    thermal: false,
    maxZoom: 8,
    color: '#f59e0b',
    desc: '볼트 대기 없이 빠르게 연속 사격하는 대용량 저격총!'
  },
  {
    id: 'thermal',
    name: '열화상 레전드',
    tag: '전설 등급',
    price: 3800,
    magSize: 6,
    fireRate: 0.55,
    reloadTime: 1.25,
    sway: 0.42,
    bulletSpeed: 1.55,
    critMult: 1.35,
    suppressed: true,
    boltAction: true,
    thermal: true,
    maxZoom: 12,
    color: '#22d3ee',
    desc: '주·야간 열화상 하이라이트 + 초정밀 12x 스코프 + 크리티컬 보너스!'
  }
];

export const UPGRADE_TRACKS = [
  {
    id: 'scope',
    name: '스코프 광학 배율',
    icon: '🔍',
    maxLevel: 5,
    basePrice: 250,
    desc: '최대 줌 배율(최대 12x) 및 조준 시야 선명도 강화'
  },
  {
    id: 'stability',
    name: '호흡 안정성',
    icon: '🫁',
    maxLevel: 5,
    basePrice: 250,
    desc: '스코프 흔들림 감소 + 숨 참기 지속시간 최대 5초 연장'
  },
  {
    id: 'reload',
    name: '볼트 장전 속도',
    icon: '⚡',
    maxLevel: 5,
    basePrice: 250,
    desc: '볼트액션 연사 간격 및 탄창 재장전 속도 단축'
  }
];

const STORAGE_KEY = 'siwoo_sniper_hunt_save_v1';

function defaultSave() {
  return {
    coins: 750,
    bestScore: 0,
    totalHunts: 0,
    totalCrits: 0,
    equippedWeapon: 'classic',
    ownedWeapons: ['classic'],
    upgrades: { scope: 1, stability: 1, reload: 1 },
    encyclopedia: {}, // speciesId -> { count, maxDist, crits }
    tvPerfMode: false
  };
}

export class SniperGameCore {
  constructor(world, audio, callbacks = {}) {
    this.world = world;
    this.audio = audio;
    this.cb = callbacks;
    this.save = this._loadSave();

    this.mode = 'home'; // 'home' | 'playing' | 'result'
    this.stageIndex = 0;
    this.stage = STAGE_CONFIGS[0];

    this.score = 0;
    this.roundCoins = 0;
    this.huntedCount = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.critsCount = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.timeLeft = 95;

    this.zoomLevels = [1, 4, 8];
    this.zoomIdx = 0;
    this.ammo = 5;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;

    this.breathActive = false;
    this.breathEnergy = 1.0; // 0..1
    this.windX = 0.8;
    this.swayTime = 0;
    this.visionMode = 'normal'; // 'normal' | 'nvg' | 'flir'
    this.rangeInfo = { distance: 65, targetAnimal: null, hitZone: null };
    this.lastHitPopup = null;

    this._applyEquipmentToWorld();
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...defaultSave(),
          ...parsed,
          upgrades: { ...defaultSave().upgrades, ...(parsed.upgrades || {}) },
          encyclopedia: parsed.encyclopedia || {}
        };
      }
    } catch (_) {}
    return defaultSave();
  }

  _persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch (_) {}
  }

  getWeapon() {
    return WEAPONS.find((w) => w.id === this.save.equippedWeapon) || WEAPONS[0];
  }

  getZoomLevels() {
    const w = this.getWeapon();
    const scopeLv = this.save.upgrades.scope || 1;
    if (w.maxZoom >= 12 || scopeLv >= 4) return [1, 4, 8, 12];
    if (scopeLv >= 2) return [1, 4, 8, 10];
    return [1, 4, 8];
  }

  getCurrentZoom() {
    const levels = this.getZoomLevels();
    return levels[this.zoomIdx % levels.length];
  }

  _resolveDefaultVisionMode() {
    const w = this.getWeapon();
    if (w.thermal) return 'flir';
    if (this.stage && this.stage.nightVision) return 'nvg';
    return 'normal';
  }

  toggleVisionMode() {
    const w = this.getWeapon();
    if (!this.stage.nightVision && !w.thermal) return this.visionMode;
    if (this.stage.nightVision) {
      this.visionMode = this.visionMode === 'flir' ? 'nvg' : 'flir';
    } else {
      this.visionMode = this.visionMode === 'flir' ? 'normal' : 'flir';
    }
    this.world.setVisionMode(this.visionMode);
    this.audio.playClick(this.visionMode === 'flir' ? 1180 : 860, 0.09);
    this._emitHud();
    return this.visionMode;
  }

  setVisionMode(mode) {
    this.visionMode = mode === 'flir' ? 'flir' : mode === 'nvg' ? 'nvg' : 'normal';
    this.world.setVisionMode(this.visionMode);
    this._emitHud();
    return this.visionMode;
  }

  _applyEquipmentToWorld() {
    const w = this.getWeapon();
    this.zoomLevels = this.getZoomLevels();
    this.visionMode = this._resolveDefaultVisionMode();
    this.world.setWeaponVisual(w.id, this.visionMode);
    this.world.setPerformanceMode(!!this.save.tvPerfMode);
  }

  togglePerfMode() {
    this.save.tvPerfMode = !this.save.tvPerfMode;
    this.world.setPerformanceMode(this.save.tvPerfMode);
    this._persistSave();
    return this.save.tvPerfMode;
  }

  selectStage(index) {
    this.stageIndex = ((index % STAGE_CONFIGS.length) + STAGE_CONFIGS.length) % STAGE_CONFIGS.length;
    this.stage = STAGE_CONFIGS[this.stageIndex];
    this.visionMode = this._resolveDefaultVisionMode();
    this.world.loadStage(this.stage.id, this.visionMode);
    this.world.spawnWave(this.stage.animals, 4);
    if (this.cb.onStagePreview) this.cb.onStagePreview(this.stage, this.stageIndex);
  }

  startStage(stageIndex = this.stageIndex) {
    this.stageIndex = ((stageIndex % STAGE_CONFIGS.length) + STAGE_CONFIGS.length) % STAGE_CONFIGS.length;
    this.stage = STAGE_CONFIGS[this.stageIndex];
    const w = this.getWeapon();

    this.mode = 'playing';
    this.score = 0;
    this.roundCoins = 0;
    this.huntedCount = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.critsCount = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.timeLeft = this.stage.timeLimit;

    this.zoomLevels = this.getZoomLevels();
    this.zoomIdx = 0;
    this.ammo = w.magSize;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.breathActive = false;
    this.breathEnergy = 1.0;

    const [wMin, wMax] = this.stage.windRange;
    const dir = Math.random() < 0.5 ? -1 : 1;
    this.windX = Number((dir * (wMin + Math.random() * (wMax - wMin))).toFixed(1));

    this.visionMode = this._resolveDefaultVisionMode();
    this.world.loadStage(this.stage.id, this.visionMode);
    this.world.setWeaponVisual(w.id, this.visionMode);
    this.world.setRifleVisible(true);
    this.world.targetFov = 58;
    // Guarantee iconic species in first wave (especially deer in forest, golden_deer in night!)
    this.world.clearAnimals();
    const guaranteed = [...this.stage.animals];
    for (let i = 0; i < guaranteed.length; i++) {
      const sp = guaranteed[i];
      // Place guaranteed animals nicely across sightlines so player immediately spots wildlife
      const fx = (i - 1) * 16 + (Math.random() - 0.5) * 6;
      const fz = -6 - i * 14 + (Math.random() - 0.5) * 6;
      this.world.spawnAnimal(sp, { x: fx, z: fz });
    }
    this.world.spawnWave(this.stage.animals, 5);

    this.audio.startAmbience(this.stage.id);
    if (this.cb.onModeChange) this.cb.onModeChange('playing');
    this._emitHud();
  }

  returnHome() {
    this.mode = 'home';
    this.setBreathHold(false);
    this.zoomIdx = 0;
    this.world.targetFov = 58;
    this.world.setRifleVisible(true);
    this.audio.stopAmbience();
    if (this.cb.onModeChange) this.cb.onModeChange('home');
    this._emitHud();
  }

  cycleZoom(explicitIdx = null) {
    if (this.mode !== 'playing') return 1;
    this.zoomLevels = this.getZoomLevels();
    if (typeof explicitIdx === 'number') {
      this.zoomIdx = ((explicitIdx % this.zoomLevels.length) + this.zoomLevels.length) % this.zoomLevels.length;
    } else {
      this.zoomIdx = (this.zoomIdx + 1) % this.zoomLevels.length;
    }
    const z = this.getCurrentZoom();
    // Map zoom to crisp optical FOV
    const fovMap = { 1: 58, 4: 20, 8: 10.5, 10: 8.4, 12: 7.0 };
    this.world.targetFov = fovMap[z] || 58 / z;
    this.world.setRifleVisible(z === 1);
    this.audio.playZoom(z);
    if (this.cb.onZoomChange) this.cb.onZoomChange(z);
    this._emitHud();
    return z;
  }

  setBreathHold(active) {
    if (this.mode !== 'playing') {
      this.breathActive = false;
      this.audio.setBreathHold(false);
      return;
    }
    if (active && this.breathEnergy > 0.12) {
      this.breathActive = true;
      this.audio.setBreathHold(true);
    } else {
      this.breathActive = false;
      this.audio.setBreathHold(false);
    }
  }

  applyAimDelta(dxNorm, dyNorm) {
    // dxNorm, dyNorm in scaled radians/screen units; slower precision when zoomed in!
    const z = this.getCurrentZoom();
    const zoomScale = z === 1 ? 1.0 : 1.0 / (z * 0.72);
    this.world.yaw = Math.max(-1.12, Math.min(1.12, this.world.yaw - dxNorm * zoomScale));
    this.world.pitch = Math.max(-0.48, Math.min(0.52, this.world.pitch - dyNorm * zoomScale));
  }

  reload() {
    if (this.mode !== 'playing' || this.reloading) return false;
    const w = this.getWeapon();
    if (this.ammo >= w.magSize) return false;
    const reloadLv = this.save.upgrades.reload || 1;
    const speedFactor = 1 - (reloadLv - 1) * 0.11;
    this.reloading = true;
    this.reloadTimer = Math.max(0.65, w.reloadTime * speedFactor);
    this.setBreathHold(false);
    this.world.triggerReloadAnim();
    this.audio.playReload();
    this._emitHud();
    return true;
  }

  fire(options = {}) {
    if (this.mode !== 'playing') return { fired: false, reason: 'not_playing' };
    if (this.reloading || this.fireCooldown > 0) return { fired: false, reason: 'busy' };
    if (this.ammo <= 0) {
      this.reload();
      return { fired: false, reason: 'empty' };
    }

    const w = this.getWeapon();
    const reloadLv = this.save.upgrades.reload || 1;
    this.ammo -= 1;
    this.shotsFired += 1;
    this.fireCooldown = Math.max(0.24, w.fireRate * (1 - (reloadLv - 1) * 0.08));

    this.audio.playShot(w.suppressed, w.boltAction);

    let pendingPopup = null;
    let res = null;
    res = this.world.fireShot(
      this.windX,
      w.bulletSpeed,
      w.suppressed,
      w.boltAction,
      this.breathActive || this.getCurrentZoom() >= 4,
      {
        forceNoBulletCam: !!options.forceNoBulletCam,
        onImpact: () => {
          if (res && res.hit) {
            this.audio.playHitMarker(res.isCrit, res.speciesId === 'golden_deer');
            if (pendingPopup && this.cb.onHit) this.cb.onHit(pendingPopup);
          }
        },
        onWaterSplash: () => {
          if (this.audio.playWaterSplash) this.audio.playWaterSplash();
        }
      }
    );

    if (res.hit) {
      this.shotsHit += 1;
      this.huntedCount += 1;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);

      const sp = res.species;
      const distBonus = Math.max(0, Math.round((res.distance - 35) * 3.5));
      const comboBonus = (this.combo - 1) * 60;
      const rawPts = sp.points + (res.isCrit ? sp.critBonus : 0) + distBonus + comboBonus;
      const finalPts = Math.round(rawPts * (res.isCrit ? w.critMult : 1.0));
      const earnedCoins = Math.round(finalPts * 0.28);

      this.score += finalPts;
      this.roundCoins += earnedCoins;
      this.save.coins += earnedCoins;
      this.save.totalHunts += 1;
      if (res.isCrit) {
        this.critsCount += 1;
        this.save.totalCrits += 1;
      }

      // Encyclopedia record
      const prev = this.save.encyclopedia[res.speciesId] || { count: 0, maxDist: 0, crits: 0 };
      this.save.encyclopedia[res.speciesId] = {
        count: prev.count + 1,
        maxDist: Math.max(prev.maxDist, res.distance),
        crits: prev.crits + (res.isCrit ? 1 : 0)
      };
      this.save.bestScore = Math.max(this.save.bestScore, this.score);
      this._persistSave();

      pendingPopup = {
        speciesName: sp.name,
        emoji: sp.emoji,
        points: finalPts,
        coins: earnedCoins,
        distance: res.distance,
        isCrit: res.isCrit,
        isLegend: res.speciesId === 'golden_deer',
        combo: this.combo,
        ts: performance.now()
      };
      this.lastHitPopup = pendingPopup;

      // Keep valley populated or finish stage when targetCount reached
      if (this.huntedCount >= this.stage.targetCount) {
        setTimeout(() => {
          if (this.mode === 'playing') this._finishStage(true);
        }, res.bulletCam ? 1680 : 620);
      } else {
        setTimeout(() => {
          if (this.mode === 'playing') {
            this.world.spawnWave(this.stage.animals, 5);
          }
        }, res.bulletCam ? 1600 : 760);
      }
    } else {
      this.combo = 0;
      if (this.cb.onMiss) this.cb.onMiss();
    }

    if (this.ammo === 0 && this.huntedCount < this.stage.targetCount) {
      setTimeout(() => {
        if (this.mode === 'playing' && this.ammo === 0 && !this.reloading) this.reload();
      }, 420);
    }

    this._emitHud();
    return { fired: true, ...res, popup: this.lastHitPopup };
  }

  _finishStage(cleared) {
    this.mode = 'result';
    this.setBreathHold(false);
    this.zoomIdx = 0;
    this.world.targetFov = 58;
    this.world.setRifleVisible(true);
    this.audio.stopAmbience();
    if (cleared) {
      const clearBonus = 300 + Math.round(this.timeLeft * 5);
      this.score += clearBonus;
      const bonusCoins = Math.round(clearBonus * 0.35);
      this.roundCoins += bonusCoins;
      this.save.coins += bonusCoins;
      this.save.bestScore = Math.max(this.save.bestScore, this.score);
      this._persistSave();
      this.audio.playFanfare();
    }
    const accuracy = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    const summary = {
      cleared,
      stageName: this.stage.name,
      score: this.score,
      roundCoins: this.roundCoins,
      huntedCount: this.huntedCount,
      targetCount: this.stage.targetCount,
      critsCount: this.critsCount,
      bestCombo: this.bestCombo,
      accuracy,
      timeLeft: Math.max(0, Math.round(this.timeLeft))
    };
    if (this.cb.onRoundEnd) this.cb.onRoundEnd(summary);
    if (this.cb.onModeChange) this.cb.onModeChange('result');
    this._emitHud();
  }

  // Shop & Upgrade actions
  buyOrEquipWeapon(weaponId) {
    const w = WEAPONS.find((x) => x.id === weaponId);
    if (!w) return { ok: false, msg: '무기를 찾을 수 없습니다' };
    if (this.save.ownedWeapons.includes(weaponId)) {
      this.save.equippedWeapon = weaponId;
      this._persistSave();
      this._applyEquipmentToWorld();
      this.audio.playClick(980, 0.12);
      return { ok: true, action: 'equipped', weapon: w };
    }
    if (this.save.coins < w.price) {
      return { ok: false, msg: '코인이 부족합니다' };
    }
    this.save.coins -= w.price;
    this.save.ownedWeapons.push(weaponId);
    this.save.equippedWeapon = weaponId;
    this._persistSave();
    this._applyEquipmentToWorld();
    this.audio.playFanfare();
    return { ok: true, action: 'bought', weapon: w };
  }

  getUpgradePrice(trackId) {
    const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
    const lv = this.save.upgrades[trackId] || 1;
    if (!track || lv >= track.maxLevel) return null;
    return Math.round(track.basePrice * Math.pow(1.45, lv - 1));
  }

  upgradeStat(trackId) {
    const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
    const lv = this.save.upgrades[trackId] || 1;
    if (!track || lv >= track.maxLevel) return { ok: false, msg: '최대 레벨 달성!' };
    const price = this.getUpgradePrice(trackId);
    if (this.save.coins < price) return { ok: false, msg: '코인이 부족합니다' };
    this.save.coins -= price;
    this.save.upgrades[trackId] = lv + 1;
    this._persistSave();
    this._applyEquipmentToWorld();
    this.audio.playHitMarker(true, false);
    return { ok: true, level: lv + 1 };
  }

  update(dt) {
    if (this.mode === 'playing') {
      const stabLv = this.save.upgrades.stability || 1;
      const w = this.getWeapon();

      // Breath energy & timeScale
      let timeScale = 1.0;
      if (this.breathActive) {
        const drainRate = 1 / (3.0 + (stabLv - 1) * 0.5); // 3s to 5s
        this.breathEnergy = Math.max(0, this.breathEnergy - dt * drainRate);
        timeScale = 0.45;
        if (this.breathEnergy <= 0.01) {
          this.setBreathHold(false);
        }
      } else {
        this.breathEnergy = Math.min(1.0, this.breathEnergy + dt * 0.34);
      }

      // Reload & cooldown
      if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
      if (this.reloading) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          this.reloading = false;
          this.ammo = w.magSize;
        }
      }

      // Timer
      this.timeLeft = Math.max(0, this.timeLeft - dt * (this.world.bulletCam ? 0.25 : timeScale));
      if (this.timeLeft <= 0) {
        this._finishStage(false);
        return;
      }

      // Realistic breathing scope sway (0% during Breath Hold!)
      this.swayTime += dt * (this.getCurrentZoom() > 1 ? 1.85 : 1.1);
      const swayAmp = this.breathActive
        ? 0
        : (this.getCurrentZoom() > 1 ? 0.0052 : 0.0014) * w.sway * Math.max(0.45, 1 - (stabLv - 1) * 0.13);
      this.world.swayOffset.x = Math.sin(this.swayTime * 1.15) * swayAmp;
      this.world.swayOffset.y = Math.cos(this.swayTime * 1.75) * swayAmp * 0.72;

      // Update 3D world & laser rangefinder
      this.world.update(dt, timeScale, this.windX);
      this.rangeInfo = this.world.measureRange();
      this._emitHud();
    } else {
      // Gentle scenic camera pan on Home / Result screens
      this.swayTime += dt * 0.24;
      this.world.yaw = Math.sin(this.swayTime) * 0.26;
      this.world.pitch = -0.08 + Math.cos(this.swayTime * 0.7) * 0.025;
      this.world.swayOffset.x = 0;
      this.world.swayOffset.y = 0;
      this.world.update(dt, 0.75, 0.6);
    }
  }

  getHudSnapshot() {
    const w = this.getWeapon();
    return {
      mode: this.mode,
      stageId: this.stage.id,
      stageIndex: this.stageIndex,
      stageName: this.stage.name,
      nightVision: this.visionMode === 'nvg' || this.visionMode === 'flir',
      thermal: this.visionMode === 'flir',
      visionMode: this.visionMode,
      canToggleThermal: !!(this.stage.nightVision || w.thermal),
      score: this.score,
      coins: this.save.coins,
      huntedCount: this.huntedCount,
      targetCount: this.stage.targetCount,
      timeLeft: Math.ceil(this.timeLeft),
      zoom: this.getCurrentZoom(),
      ammo: this.ammo,
      magSize: w.magSize,
      reloading: this.reloading,
      breathActive: this.breathActive,
      breathEnergy: this.breathEnergy,
      windX: this.windX,
      distance: this.rangeInfo.distance,
      onTarget: !!this.rangeInfo.targetAnimal,
      onCrit: this.rangeInfo.hitZone === 'crit',
      targetName: this.rangeInfo.targetAnimal ? this.rangeInfo.targetAnimal.species.name : '',
      combo: this.combo,
      weaponName: w.name,
      weaponId: w.id,
      bulletCam: !!this.world.bulletCam
    };
  }

  _emitHud() {
    if (this.cb.onHudUpdate) this.cb.onHudUpdate(this.getHudSnapshot());
  }
}

export { STAGE_CONFIGS, ANIMAL_SPECIES };
