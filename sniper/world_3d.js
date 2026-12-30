import * as THREE from './lib/three.module.min.js';
import { getSoftSprite } from './pbr_textures.js';
import {
  LAKE_CENTER,
  LAKE_WATER_Y,
  lakeNormalizedDist,
  createPhotorealSky,
  bakeStageEnvironment,
  createAntiTilingTerrainMaterial,
  createFresnelLake,
  createMountainRanges,
  createWindGrassField,
  populatePhotorealNature,
  createAtmosphereEffects
} from './shaders_env.js';
import { buildOrganicAnimal } from './animals_3d.js';
import { buildPhotorealRifle } from './weapons_3d.js';
import {
  buildBallisticArc,
  buildSpitzerBulletAssembly,
  createParabolicVaporTrace
} from './ballistics_3d.js';

export const STAGE_CONFIGS = [
  {
    id: 'forest',
    name: '에메랄드 소나무 숲',
    subtitle: '낮 · 입문 코스',
    badge: 'DAY · EASY',
    difficulty: 1,
    targetCount: 7,
    timeLimit: 95,
    windRange: [0.3, 1.3],
    skyTop: 0x1a5fc7,
    skyBottom: 0xbde4fa,
    fogColor: 0xaad4ea,
    fogNear: 78,
    fogFar: 265,
    sunColor: 0xfff3cf,
    sunIntensity: 2.3,
    ambientColor: 0x90cbe0,
    ambientIntensity: 0.72,
    groundColor: 0x528f4a,
    groundAccent: 0x355c32,
    waterColor: 0x26b2be,
    exposure: 1.05,
    nightVision: false,
    snow: false,
    animals: ['rabbit', 'fox', 'deer'],
    desc: '맑은 호수와 소나무 숲에서 산토끼·붉은 여우·꽃사슴을 추적하세요.'
  },
  {
    id: 'savanna',
    name: '골든 사바나 초원',
    subtitle: '노을 · 보통 코스',
    badge: 'SUNSET · NORMAL',
    difficulty: 2,
    targetCount: 8,
    timeLimit: 95,
    windRange: [1.1, 2.7],
    skyTop: 0x7d2926,
    skyBottom: 0xffbe6b,
    fogColor: 0xe39456,
    fogNear: 62,
    fogFar: 235,
    sunColor: 0xffad42,
    sunIntensity: 2.2,
    ambientColor: 0xb06c42,
    ambientIntensity: 0.62,
    groundColor: 0xc49547,
    groundAccent: 0x8c5a2b,
    waterColor: 0x458b94,
    exposure: 1.06,
    nightVision: false,
    snow: false,
    animals: ['gazelle', 'boar', 'lion'],
    desc: '황금빛 석양 아래 달리는 사바나 영양·멧돼지·사자를 명중시키세요.'
  },
  {
    id: 'alpine',
    name: '알프스 설산 계곡',
    subtitle: '눈발 · 어려움 코스',
    badge: 'SNOW · HARD',
    difficulty: 3,
    targetCount: 9,
    timeLimit: 100,
    windRange: [2.4, 4.9],
    skyTop: 0x35649e,
    skyBottom: 0xdfeefb,
    fogColor: 0xc6dcf0,
    fogNear: 56,
    fogFar: 215,
    sunColor: 0xf4f9ff,
    sunIntensity: 1.95,
    ambientColor: 0x99b8db,
    ambientIntensity: 0.78,
    groundColor: 0xebf3fa,
    groundAccent: 0xaec6de,
    waterColor: 0x529bc2,
    exposure: 0.99,
    nightVision: false,
    snow: true,
    animals: ['wolf', 'bear', 'eagle'],
    desc: '눈보라와 강한 바람을 계산해 늑대·불곰·비행 독수리를 조준하세요.'
  },
  {
    id: 'night',
    name: '미드나잇 야간 투시경',
    subtitle: '밤 · 스페셜 코스',
    badge: 'NIGHT VISION · SPECIAL',
    difficulty: 4,
    targetCount: 8,
    timeLimit: 100,
    windRange: [1.0, 2.6],
    skyTop: 0x041214,
    skyBottom: 0x102e28,
    fogColor: 0x09241e,
    fogNear: 48,
    fogFar: 190,
    sunColor: 0x92ffd0,
    sunIntensity: 1.15,
    ambientColor: 0x2c6e54,
    ambientIntensity: 0.65,
    groundColor: 0x183d2e,
    groundAccent: 0x0c241b,
    waterColor: 0x124d42,
    exposure: 1.14,
    nightVision: true,
    snow: false,
    animals: ['wolf', 'fox', 'golden_deer'],
    desc: '야간 투시·FLIR 열화상 스코프로 어둠 속 늑대와 전설의 황금 사슴을 포착하세요!'
  }
];

export const ANIMAL_SPECIES = {
  rabbit: {
    id: 'rabbit',
    name: '산토끼',
    emoji: '🐇',
    rarity: '일반',
    points: 180,
    critBonus: 140,
    speed: 7.5,
    fleeSpeed: 15.5,
    scale: 0.96,
    flying: false,
    colorHex: '#d6c6b2',
    desc: '빠르게 깡충뛰며 이동하는 민첩한 숲속 친구'
  },
  fox: {
    id: 'fox',
    name: '붉은 여우',
    emoji: '🦊',
    rarity: '일반',
    points: 240,
    critBonus: 180,
    speed: 8.2,
    fleeSpeed: 17.5,
    scale: 1.06,
    flying: false,
    colorHex: '#e66c2c',
    desc: '복슬복슬한 꼬리를 흔들며 영리하게 달리는 여우'
  },
  deer: {
    id: 'deer',
    name: '꽃사슴',
    emoji: '🦌',
    rarity: '고급',
    points: 300,
    critBonus: 220,
    speed: 7.0,
    fleeSpeed: 18.0,
    scale: 1.2,
    flying: false,
    colorHex: '#b87442',
    desc: '우아한 뿔과 점박이 무늬를 가진 숲의 신사'
  },
  gazelle: {
    id: 'gazelle',
    name: '사바나 영양',
    emoji: '🦌',
    rarity: '고급',
    points: 320,
    critBonus: 240,
    speed: 9.2,
    fleeSpeed: 21.0,
    scale: 1.14,
    flying: false,
    colorHex: '#d49a57',
    desc: '초원을 번개처럼 가로지르는 날렵한 영양'
  },
  boar: {
    id: 'boar',
    name: '멧돼지',
    emoji: '🐗',
    rarity: '고급',
    points: 280,
    critBonus: 210,
    speed: 6.8,
    fleeSpeed: 16.5,
    scale: 1.12,
    flying: false,
    colorHex: '#5c4638',
    desc: '하얀 엄니와 단단한 몸집의 사바나 돌격수'
  },
  lion: {
    id: 'lion',
    name: '사바나 사자',
    emoji: '🦁',
    rarity: '희귀',
    points: 420,
    critBonus: 320,
    speed: 6.5,
    fleeSpeed: 17.0,
    scale: 1.25,
    flying: false,
    colorHex: '#e0a943',
    desc: '풍성한 갈기를 뽐내는 초원의 왕'
  },
  wolf: {
    id: 'wolf',
    name: '회색 늑대',
    emoji: '🐺',
    rarity: '희귀',
    points: 360,
    critBonus: 270,
    speed: 8.8,
    fleeSpeed: 19.5,
    scale: 1.16,
    flying: false,
    colorHex: '#8d99a6',
    desc: '설산과 밤 계곡을 누비는 날카로운 추적자'
  },
  eagle: {
    id: 'eagle',
    name: '황금 독수리',
    emoji: '🦅',
    rarity: '희귀',
    points: 450,
    critBonus: 350,
    speed: 14.5,
    fleeSpeed: 22.0,
    scale: 1.28,
    flying: true,
    colorHex: '#a36b2c',
    desc: '설산 하늘을 선회하는 전설의 공중 표적'
  },
  bear: {
    id: 'bear',
    name: '불곰',
    emoji: '🐻',
    rarity: '희귀',
    points: 400,
    critBonus: 300,
    speed: 5.8,
    fleeSpeed: 14.5,
    scale: 1.36,
    flying: false,
    colorHex: '#5b3c27',
    desc: '묵직한 어깨와 강한 존재감의 알프스 거인'
  },
  golden_deer: {
    id: 'golden_deer',
    name: '전설의 황금 사슴',
    emoji: '✨',
    rarity: '전설 보스',
    points: 800,
    critBonus: 500,
    speed: 8.5,
    fleeSpeed: 20.5,
    scale: 1.4,
    flying: false,
    colorHex: '#ffd84d',
    desc: '별빛 뿔을 빛내며 밤 계곡에 나타나는 전설의 보스!'
  }
};

export function terrainHeight(x, z, stageId) {
  const distFromCenter = Math.hypot(x * 0.85, (z + 18) * 0.9);
  let h =
    Math.sin(x * 0.042) * Math.cos(z * 0.038) * 2.25 +
    Math.sin((x + z) * 0.024) * 1.45 +
    Math.cos(x * 0.095 - z * 0.078) * 0.45;

  if (z > 32) {
    h += (z - 32) * 0.145;
  }
  if (z < -66) {
    h += (-66 - z) * 0.44;
  }
  if (Math.abs(x) > 56) {
    h += (Math.abs(x) - 56) * 0.34;
  }

  const trailX = Math.sin(z * 0.055) * 14 + 4;
  const trailDist = Math.abs(x - trailX);
  if (trailDist < 4.5 && z < 34 && z > -60) {
    const t = 1 - trailDist / 4.5;
    h -= t * t * 0.32;
  }

  if (stageId === 'alpine') {
    h *= 1.42;
    h += Math.sin(x * 0.085) * 0.9;
  } else if (stageId === 'savanna') {
    h *= 0.65;
  }

  // Organic non-circular lake basin carving matched 1:1 to createFresnelLake shoreline!
  const lnd = lakeNormalizedDist(x, z);
  if (lnd < 1.18) {
    const t = 1 - lnd / 1.18;
    h -= t * t * 2.85;
  }
  if (distFromCenter < 12) {
    h *= 0.72;
  }
  return h;
}

export class SniperWorld3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.performanceLow = false;
    this.stageConfig = STAGE_CONFIGS[0];
    this.visionMode = 'normal';
    this.thermalActive = false;
    this.envTime = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    if (THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.10, 480);
    this.scene.add(this.camera);

    this.baseCamPos = new THREE.Vector3(0, 6.2, 58);
    this.camera.position.copy(this.baseCamPos);
    this.yaw = 0;
    this.pitch = -0.05;
    this.targetFov = 58;
    this.recoilPitch = 0;
    this.recoilKickZ = 0;
    this.boltAnim = 0;
    this.reloadAnim = 0;
    this.muzzleFlashTimer = 0;
    this.barrelSmokeTimer = 0;
    this.barrelSmokeSpawnAccum = 0;
    this.swayOffset = { x: 0, y: 0 };

    this.envGroup = new THREE.Group();
    this.animalGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.animalGroup, this.fxGroup);

    this.animals = [];
    this.hitColliders = [];
    this.rockMeshes = [];
    this.terrainMesh = null;
    this.terrainUniforms = null;
    this.swayTrees = [];
    this.skyCtrl = null;
    this.lakeCtrl = null;
    this.mountainCtrl = null;
    this.grassCtrl = null;
    this.godRays = [];
    this.envRT = null;

    this.particles = [];
    this.activeProjectiles = [];
    this.bulletTrails = [];
    this.shellCasings = [];
    this.ambientParticles = null;
    this.nextAnimalId = 1;
    this.bulletCam = null;

    this.hemiLight = new THREE.HemisphereLight(0xbce8ff, 0x3b593a, 0.72);
    this.dirLight = new THREE.DirectionalLight(0xfff4d2, 2.3);
    this.dirLight.position.set(48, 72, 34);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 12;
    this.dirLight.shadow.camera.far = 230;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.04;
    const d = 88;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;

    this.fillLight = new THREE.DirectionalLight(0x9ecaff, 0.48);
    this.fillLight.position.set(-40, 28, 45);
    this.scene.add(this.hemiLight, this.dirLight, this.fillLight);

    this.rifleGroup = new THREE.Group();
    this.camera.add(this.rifleGroup);
    this.currentWeaponId = 'classic';
    // Keep rifle visibility state cleanly restored after bullet-cam!
    this._wantRifleVisible = true;
    this.muzzleAnchor = null;
    this._buildRifleViewmodel('classic');

    this.raycaster = new THREE.Raycaster();
    this._tmpVec = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();
    this._tmpVec3 = new THREE.Vector3();

    this.loadStage('forest', 'normal');
    this.resize();
  }

  setPerformanceMode(low) {
    const changed = this.performanceLow !== !!low;
    this.performanceLow = !!low;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.performanceLow ? 1.0 : 1.5));
    this.renderer.shadowMap.enabled = true;
    const smSize = this.performanceLow ? 1024 : 2048;
    if (this.dirLight.shadow.mapSize.width !== smSize) {
      this.dirLight.shadow.mapSize.set(smSize, smSize);
      if (this.dirLight.shadow.map) {
        this.dirLight.shadow.map.dispose();
        this.dirLight.shadow.map = null;
      }
    }
    if (changed && this.stageConfig) {
      this._rebuildEnvironmentOnly();
    }
  }

  resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _buildRifleViewmodel(weaponId) {
    this.currentWeaponId = weaponId;
    while (this.rifleGroup.children.length) {
      this.rifleGroup.remove(this.rifleGroup.children[0]);
    }
    const built = buildPhotorealRifle(weaponId);
    this.rifleGroup.add(built.group);
    this.rifleModelInner = built.group;
    this.boltPivot = built.boltPivot;
    this.muzzleFlashMesh = built.muzzleFlash;
    this.muzzleAnchor = built.muzzleAnchor;
  }

  setWeaponVisual(weaponId, visionMode = null) {
    this._buildRifleViewmodel(weaponId);
    if (typeof visionMode === 'string') {
      this.setVisionMode(visionMode);
    } else if (visionMode === true) {
      this.setVisionMode('flir');
    }
  }

  setVisionMode(mode) {
    const normalized = mode === 'flir' ? 'flir' : mode === 'nvg' ? 'nvg' : 'normal';
    this.visionMode = normalized;
    this.thermalActive = normalized === 'flir' || normalized === 'nvg';

    const flirAmt = normalized === 'flir' ? 1.0 : 0.0;
    if (this.skyCtrl) this.skyCtrl.uniforms.uThermal.value = flirAmt;
    if (this.lakeCtrl) this.lakeCtrl.uniforms.uThermal.value = flirAmt;
    if (this.grassCtrl) this.grassCtrl.uniforms.uThermal.value = flirAmt;
    if (this.terrainUniforms) this.terrainUniforms.uThermal.value = flirAmt;
    if (this.mountainCtrl) {
      for (const u of this.mountainCtrl.uniformsList) u.uThermal.value = flirAmt;
    }

    const cfg = this.stageConfig;
    if (cfg) {
      if (normalized === 'flir') {
        this.scene.fog = new THREE.Fog(0x0a1430, cfg.fogNear * 0.85, cfg.fogFar * 0.92);
        this.dirLight.color.setHex(0x3a64a8);
        this.dirLight.intensity = 0.88;
        this.hemiLight.color.setHex(0x1f3c75);
        this.hemiLight.groundColor.setHex(0x081229);
        this.hemiLight.intensity = 0.78;
      } else {
        this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
        this.dirLight.color.setHex(cfg.sunColor);
        this.dirLight.intensity = cfg.sunIntensity;
        this.hemiLight.color.setHex(cfg.skyTop);
        this.hemiLight.groundColor.setHex(cfg.groundAccent);
        this.hemiLight.intensity = cfg.ambientIntensity;
      }
      if (this.terrainMesh && this.terrainMesh.material) {
        this.terrainMesh.material.color.setHex(normalized === 'flir' ? 0x26437a : 0xffffff);
      }
      if (this.natureMats) {
        const tint = normalized === 'flir' ? 0x223c6e : 0xffffff;
        this.natureMats.foliageMat.color.setHex(tint);
        if (this.natureMats.foliageDarkMat) {
          this.natureMats.foliageDarkMat.color.setHex(normalized === 'flir' ? 0x1a3058 : cfg.id === 'savanna' ? 0xb5a87a : 0xcccccc);
        }
        this.natureMats.trunkMat.color.setHex(tint);
        this.natureMats.rockMat.color.setHex(tint);
        if (this.natureMats.wetRockMat) {
          this.natureMats.wetRockMat.color.setHex(normalized === 'flir' ? 0x1b3058 : 0x6f7a82);
        }
      }
    }

    for (const a of this.animals) {
      if (a.applyVisionMode) a.applyVisionMode(normalized);
    }
  }

  setRifleVisible(visible) {
    this._wantRifleVisible = !!visible;
    this.rifleGroup.visible = this._wantRifleVisible && !this.bulletCam;
  }

  _rebuildEnvironmentOnly() {
    while (this.envGroup.children.length) this.envGroup.remove(this.envGroup.children[0]);
    const cfg = this.stageConfig;

    const sunPos =
      cfg.id === 'savanna'
        ? new THREE.Vector3(-68, 26, -172)
        : cfg.id === 'alpine'
        ? new THREE.Vector3(64, 72, -148)
        : cfg.nightVision
        ? new THREE.Vector3(46, 66, -170)
        : new THREE.Vector3(56, 68, -160);
    const sunDir = sunPos.clone().normalize();

    this.dirLight.position.copy(
      cfg.id === 'savanna'
        ? new THREE.Vector3(-64, 34, -56)
        : cfg.nightVision
        ? new THREE.Vector3(42, 62, -38)
        : new THREE.Vector3(52, 74, 34)
    );
    this.fillLight.color.setHex(cfg.id === 'savanna' ? 0xffb380 : cfg.nightVision ? 0x45d69c : 0x99ccff);
    this.fillLight.intensity = cfg.nightVision ? 0.42 : 0.48;
    this.renderer.toneMappingExposure = cfg.exposure || 1.05;

    // 1. Physically-based Atmospheric Sky + Realistic Optical Sun + Layered Cumulus & Cirrus Clouds
    this.skyCtrl = createPhotorealSky(cfg, sunDir);
    this.envGroup.add(this.skyCtrl.mesh);
    this.envRT = bakeStageEnvironment(this.renderer, cfg, sunDir, this.envRT);
    this.scene.environment = this.envRT.texture;
    this.scene.background = new THREE.Color(cfg.skyBottom);

    // 2. High-Density Anti-Tiling 3-Scale PBR Terrain + Slope Rock + Organic Wet Shoreline
    const segs = this.performanceLow ? 72 : 124;
    const terrGeo = new THREE.PlaneGeometry(260, 260, segs, segs);
    terrGeo.rotateX(-Math.PI * 0.5);
    const tp = terrGeo.attributes.position;
    const tColors = [];
    const colMeadow = new THREE.Color(0xffffff);
    const colTrail = new THREE.Color(
      cfg.id === 'alpine' ? 0xcad8e6 : cfg.id === 'savanna' ? 0xd9a87c : cfg.nightVision ? 0x6b7c74 : 0xd4b892
    );
    const colSlope = new THREE.Color(
      cfg.id === 'alpine' ? 0x8799ad : cfg.id === 'savanna' ? 0xba8862 : cfg.nightVision ? 0x5c756c : 0x8e9980
    );
    const tmpC = new THREE.Color();

    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      const y = terrainHeight(x, z, cfg.id);
      tp.setY(i, y);

      const hx = terrainHeight(x + 1.2, z, cfg.id);
      const hz = terrainHeight(x, z + 1.2, cfg.id);
      const slope = Math.hypot(hx - y, hz - y) / 1.2;

      tmpC.copy(colMeadow);
      const trailX = Math.sin(z * 0.055) * 14 + 4;
      const trailDist = Math.abs(x - trailX);
      if (trailDist < 4.8 && z < 36 && z > -64) {
        const tm = Math.pow(1 - trailDist / 4.8, 1.4) * 0.68;
        tmpC.lerp(colTrail, tm);
      }
      if (slope > 0.30) {
        tmpC.lerp(colSlope, Math.min(0.55, (slope - 0.30) * 1.3));
      }
      const ao = THREE.MathUtils.clamp(0.86 + y * 0.028, 0.74, 1.12);
      tColors.push(tmpC.r * ao, tmpC.g * ao, tmpC.b * ao);
    }
    terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(tColors, 3));
    terrGeo.computeVertexNormals();

    const terrBuilt = createAntiTilingTerrainMaterial(cfg, this.performanceLow);
    this.terrainUniforms = terrBuilt.uniforms;
    this.terrainMesh = new THREE.Mesh(terrGeo, terrBuilt.material);
    this.terrainMesh.receiveShadow = true;
    this.envGroup.add(this.terrainMesh);

    // 3. Organic Shoreline Depth-Transparent Fresnel Lake + Dynamic Bullet Splash Ripples
    this.lakeCtrl = createFresnelLake(cfg, sunDir);
    this.envGroup.add(this.lakeCtrl.mesh);

    // 4. Multi-Octave Sculpted Mountain Ranges with Aerial Perspective
    this.mountainCtrl = createMountainRanges(cfg, sunDir);
    this.envGroup.add(this.mountainCtrl.group);

    // 5. Dense Clustered Wind-Swaying Meadow Grass & Organic Shoreline Reeds
    this.grassCtrl = createWindGrassField(cfg, terrainHeight, this.performanceLow, sunDir);
    this.envGroup.add(this.grassCtrl.mesh);

    // 6. Photoreal Feathery Acacia / Conifers / Fallen Logs / Ferns / Wet Shore Cobbles
    const nature = populatePhotorealNature(this.envGroup, cfg, terrainHeight, this.performanceLow, sunDir);
    this.swayTrees = nature.swayTrees;
    this.rockMeshes = nature.rockMeshes;
    this.natureMats = nature;

    // 7. Volumetric God-Rays & Stage Atmosphere Particles
    const atmo = createAtmosphereEffects(this.envGroup, cfg, sunDir, this.performanceLow);
    this.godRays = atmo.godRays;
    this.ambientParticles = atmo.ambientPoints;

    this.setVisionMode(this.visionMode);
  }

  loadStage(stageId, visionOverride = null) {
    const cfg = STAGE_CONFIGS.find((s) => s.id === stageId) || STAGE_CONFIGS[0];
    this.stageConfig = cfg;

    if (typeof visionOverride === 'string') {
      this.visionMode = visionOverride;
    } else if (visionOverride === true) {
      this.visionMode = 'flir';
    } else {
      this.visionMode = cfg.nightVision ? 'nvg' : 'normal';
    }

    this.clearAnimals();
    this.clearFX();
    this._rebuildEnvironmentOnly();

    const standY = terrainHeight(0, 58, cfg.id);
    this.baseCamPos.set(0, standY + 4.4, 58);
    this.rifleGroup.visible = !!this._wantRifleVisible;
    this.camera.position.copy(this.baseCamPos);
    this.yaw = 0;
    this.pitch = -0.06;
  }

  clearAnimals() {
    while (this.animalGroup.children.length) this.animalGroup.remove(this.animalGroup.children[0]);
    this.animals = [];
    this.hitColliders = [];
  }

  clearFX() {
    while (this.fxGroup.children.length) this.fxGroup.remove(this.fxGroup.children[0]);
    this.particles = [];
    this.activeProjectiles = [];
    this.bulletTrails = [];
    this.shellCasings = [];
    this.bulletCam = null;
    this.barrelSmokeTimer = 0;
  }

  spawnWave(speciesPool, count = 5) {
    while (this.animals.filter((a) => a.alive && !a.pendingHit).length < count) {
      const speciesId = speciesPool[Math.floor(Math.random() * speciesPool.length)];
      this.spawnAnimal(speciesId);
    }
  }

  spawnAnimal(speciesId, forcedPos = null) {
    const sp = ANIMAL_SPECIES[speciesId] || ANIMAL_SPECIES.deer;
    const built = buildOrganicAnimal(speciesId, sp, this.visionMode);
    const id = this.nextAnimalId++;

    let x, z, y;
    if (forcedPos) {
      ({ x, z } = forcedPos);
    } else {
      for (let tries = 0; tries < 12; tries++) {
        x = (Math.random() - 0.5) * 76;
        z = -52 + Math.random() * 76;
        if (lakeNormalizedDist(x, z) > 1.12 || sp.flying) break;
      }
    }

    y = sp.flying ? 17 + Math.random() * 8 : terrainHeight(x, z, this.stageConfig.id);
    built.root.position.set(x, y, z);
    const heading = (Math.random() - 0.5) * Math.PI * 2;
    built.root.rotation.y = heading;

    built.critHit.userData.animalId = id;
    built.bodyHit.userData.animalId = id;

    this.animalGroup.add(built.root);
    this.hitColliders.push(built.critHit, built.bodyHit);

    const animal = {
      id,
      speciesId,
      species: sp,
      ...built,
      alive: true,
      pendingHit: false,
      state: sp.flying ? 'fly' : (Math.random() < 0.35 ? 'graze' : 'walk'),
      stateTimer: 2 + Math.random() * 3.5,
      heading,
      orbitAngle: Math.random() * Math.PI * 2,
      orbitRadius: 20 + Math.random() * 18,
      orbitCenter: new THREE.Vector3((Math.random() - 0.5) * 28, y, -18 + (Math.random() - 0.5) * 22),
      animPhase: Math.random() * 10,
      fleeTimer: 0,
      vanishTimer: 0
    };
    this.animals.push(animal);
    return animal;
  }

  alertNearbyAnimals(originPos, radius = 38, suppressed = false) {
    const effRadius = suppressed ? radius * 0.32 : radius;
    for (const a of this.animals) {
      if (!a.alive || a.pendingHit) continue;
      const d = a.root.position.distanceTo(originPos);
      if (d < effRadius) {
        a.state = a.species.flying ? 'fly_fast' : 'flee';
        a.fleeTimer = suppressed ? 2.2 : 4.6;
        const awayX = a.root.position.x - originPos.x;
        const awayZ = a.root.position.z - originPos.z;
        a.heading = Math.atan2(awayX, awayZ) + (Math.random() - 0.5) * 0.9;
      }
    }
  }

  getAimRay(windX = 0, gravityDrop = 0, stabilized = false) {
    this.camera.updateMatrixWorld(true);
    this.animalGroup.updateMatrixWorld(true);
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const origin = this.raycaster.ray.origin.clone();
    const dir = this.raycaster.ray.direction.clone();
    const windScale = stabilized ? 0.00022 : 0.00072;
    const dropScale = stabilized ? 0.00009 : 0.00042;
    dir.x += windX * windScale;
    dir.y -= gravityDrop * dropScale;
    dir.normalize();
    this.raycaster.set(origin, dir);
    return this.raycaster;
  }

  measureRange() {
    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObjects(this.hitColliders, false);
    if (hits.length > 0) {
      const a = this.animals.find((x) => x.id === hits[0].object.userData.animalId && x.alive && !x.pendingHit);
      if (a) {
        return {
          distance: Math.round(hits[0].distance),
          targetAnimal: a,
          hitZone: hits[0].object.userData.hitZone
        };
      }
    }
    if (this.terrainMesh) {
      const tHits = this.raycaster.intersectObject(this.terrainMesh, false);
      if (tHits.length > 0) {
        return { distance: Math.round(THREE.MathUtils.clamp(tHits[0].distance, 15, 220)), targetAnimal: null, hitZone: null };
      }
    }
    const dir = this.raycaster.ray.direction;
    const est = dir.y < -0.02 ? THREE.MathUtils.clamp(-this.camera.position.y / dir.y, 20, 180) : 140;
    return { distance: Math.round(est), targetAnimal: null, hitZone: null };
  }

  _getMuzzleWorldPos() {
    this.camera.updateMatrixWorld(true);
    if (this.muzzleAnchor && this.rifleGroup.visible) {
      const p = new THREE.Vector3();
      this.muzzleAnchor.getWorldPosition(p);
      return p;
    }
    return this.camera.position.clone().add(
      new THREE.Vector3(0.28, -0.42, -2.4).applyQuaternion(this.camera.quaternion)
    );
  }

  fireShot(windX = 0, bulletSpeedFactor = 1.0, suppressed = false, isBoltAction = true, stabilized = false, callbacks = {}) {
    const muzzlePos = this._getMuzzleWorldPos();
    const rc = this.getAimRay(windX, 1.0 / Math.max(0.6, bulletSpeedFactor), stabilized);

    this.recoilPitch = Math.min(0.11, this.recoilPitch + 0.056);
    this.recoilKickZ = 0.16;
    this.muzzleFlashTimer = 0.085;
    this.barrelSmokeTimer = 1.55;
    this.barrelSmokeSpawnAccum = 0;
    if (isBoltAction) {
      this.boltAnim = 1.0;
    }
    this._spawnShellCasing();
    this._spawnMuzzleBlastCloud(muzzlePos, rc.ray.direction, suppressed);

    const hits = rc.intersectObjects(this.hitColliders, false);
    let chosenHit = null;
    for (const h of hits) {
      const a = this.animals.find((x) => x.id === h.object.userData.animalId && x.alive && !x.pendingHit);
      if (!a) continue;
      if (!chosenHit) {
        chosenHit = { hit: h, animal: a, zone: h.object.userData.hitZone };
      } else if (chosenHit.animal.id === a.id && h.object.userData.hitZone === 'crit') {
        chosenHit = { hit: h, animal: a, zone: 'crit' };
      }
    }

    if (chosenHit) {
      const { hit, animal, zone } = chosenHit;
      const dist = Math.round(hit.distance);
      const isCrit = zone === 'crit';
      const isLegend = animal.speciesId === 'golden_deer';
      const hitPoint = hit.point.clone();

      animal.pendingHit = true;
      this.hitColliders = this.hitColliders.filter((c) => c.userData.animalId !== animal.id);

      const arc = buildBallisticArc(muzzlePos, hitPoint, windX, bulletSpeedFactor);
      const useBulletCam = isCrit || dist >= 54 || isLegend;

      const onArrival = () => {
        animal.alive = false;
        animal.vanishTimer = 0.92;
        this._spawnArcadeHitBurst(hitPoint, isCrit, isLegend);
        this.alertNearbyAnimals(hitPoint, 42, suppressed);
        if (callbacks.onImpact) callbacks.onImpact();
      };

      if (useBulletCam && !callbacks.forceNoBulletCam) {
        this._startCinematicBulletCam(arc, isCrit, isLegend, suppressed, onArrival);
      } else {
        this._launchRealtimeProjectile(arc, {
          isCrit,
          kind: 'animal',
          onArrival
        });
      }

      return {
        hit: true,
        isCrit,
        distance: dist,
        speciesId: animal.speciesId,
        species: animal.species,
        flightTime: useBulletCam ? 1.15 : arc.flightTime,
        bulletCam: !!(useBulletCam && !callbacks.forceNoBulletCam)
      };
    }

    // Missed shot -> check Lake Water surface vs Terrain vs Boulders for accurate material impact FX!
    const envTargets = this.terrainMesh ? [this.terrainMesh, ...this.rockMeshes] : this.rockMeshes;
    const envHits = rc.intersectObjects(envTargets, false);
    let impactKind = this.stageConfig.id === 'alpine' ? 'snow' : 'dirt';
    let missPoint = envHits.length > 0
      ? envHits[0].point.clone()
      : rc.ray.origin.clone().add(rc.ray.direction.clone().multiplyScalar(118));
    let minEnvDist = envHits.length > 0 ? envHits[0].distance : 118;

    if (envHits.length > 0 && envHits[0].object !== this.terrainMesh) {
      impactKind = 'rock';
    }

    // Check organic lake water plane intersection before ground/rock!
    if (rc.ray.direction.y < -0.001) {
      const tWater = (LAKE_WATER_Y - rc.ray.origin.y) / rc.ray.direction.y;
      if (tWater > 1.5 && tWater < minEnvDist + 1.2) {
        const wPt = rc.ray.origin.clone().addScaledVector(rc.ray.direction, tWater);
        if (lakeNormalizedDist(wPt.x, wPt.z) < 0.99) {
          missPoint = wPt;
          impactKind = 'water';
        }
      }
    }

    const arc = buildBallisticArc(muzzlePos, missPoint, windX, bulletSpeedFactor);
    this._launchRealtimeProjectile(arc, {
      isCrit: false,
      kind: impactKind,
      onArrival: () => {
        if (impactKind === 'water') {
          this._spawnWaterSplashFX(missPoint);
          if (callbacks.onWaterSplash) callbacks.onWaterSplash();
        } else {
          this._spawnGroundImpactFX(missPoint, impactKind);
        }
        this.alertNearbyAnimals(missPoint, 36, suppressed);
      }
    });

    return {
      hit: false,
      isCrit: false,
      distance: Math.round(arc.dist),
      speciesId: null,
      species: null,
      impactKind,
      flightTime: arc.flightTime,
      bulletCam: false
    };
  }

  _launchRealtimeProjectile(arc, { isCrit, kind, onArrival }) {
    const trace = createParabolicVaporTrace(arc, isCrit, this.visionMode === 'flir');
    this.fxGroup.add(trace.mesh, trace.glintSprite);
    this.activeProjectiles.push({
      arc,
      trace,
      elapsed: 0,
      flightTime: arc.flightTime,
      fadeTime: isCrit ? 0.62 : 0.42,
      arrived: false,
      kind,
      onArrival
    });
  }

  _startCinematicBulletCam(arc, isCrit, isLegend = false, suppressed = false, onArrival = null) {
    // Precision LatheGeometry Spitzer Copper Boat-Tail Bullet + Soft Fresnel Mach Cone + Swirling Corkscrew Wake!
    const slug = buildSpitzerBulletAssembly(1.0);
    const upAxis = new THREE.Vector3(0, 1, 0);
    const initPos = arc.samplePos(0.0, new THREE.Vector3());
    const initTan = arc.sampleTangent(0.0, new THREE.Vector3());
    slug.root.position.copy(initPos);
    slug.root.quaternion.setFromUnitVectors(upAxis, initTan);
    this.fxGroup.add(slug.root);

    // Also spawn a subtle parabolic vapor curve trail along the shot path
    const trace = createParabolicVaporTrace(arc, isCrit, this.visionMode === 'flir');
    this.fxGroup.add(trace.mesh);

    // Dramatic muzzle-exit gas & flame burst right where the bullet exits the barrel
    this._spawnMuzzleBlastCloud(initPos, initTan, suppressed, true);

    this.bulletCam = {
      elapsed: 0,
      duration: 1.48,
      muzzlePhaseEnd: 0.24,   // 0.00-0.24s: Close-up muzzle exit & propellant blast!
      impactPhaseAt: 1.12,    // 0.24-1.12s: Hero 3/4 parabolic supersonic chase!
      startPos: this.camera.position.clone(),
      arc,
      slug,
      trace,
      lastEmberAt: 0,
      impactSpawned: false,
      onArrival,
      isCrit,
      isLegend
    };
  }

  _spawnPropellantEmber(pos, flightDir) {
    const spTex = getSoftSprite('spark');
    const ember = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: spTex,
        color: 0xffb347,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ember.position.copy(pos).addScaledVector(flightDir, -0.34);
    ember.position.x += (Math.random() - 0.5) * 0.08;
    ember.position.y += (Math.random() - 0.5) * 0.08;
    ember.scale.setScalar(0.08 + Math.random() * 0.06);
    const vel = flightDir
      .clone()
      .multiplyScalar(-2.4 - Math.random() * 2.2)
      .add(new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.4));
    this.fxGroup.add(ember);
    this.particles.push({ mesh: ember, vel, gravity: 1.8, grow: -0.15, life: 0.26, maxLife: 0.26 });
  }

  _spawnMuzzleBlastCloud(originPos, dir, suppressed = false, dramatic = false) {
    const smokeTex = getSoftSprite('smoke');
    const muzzleTex = getSoftSprite('muzzle');
    const scopedView = !dramatic && !this._wantRifleVisible;

    // Fiery propellant flash puff right at barrel exit
    const flashCount = dramatic ? 3 : scopedView ? 1 : suppressed ? 1 : 2;
    for (let i = 0; i < flashCount; i++) {
      const fl = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: muzzleTex,
          color: suppressed ? 0x99f6e4 : 0xffc86b,
          transparent: true,
          opacity: scopedView ? 0.32 : suppressed ? 0.52 : 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      fl.position.copy(originPos).addScaledVector(dir, 0.14 + i * 0.18);
      fl.scale.setScalar((dramatic ? 0.55 : scopedView ? 0.22 : 0.36) + i * 0.12);
      this.fxGroup.add(fl);
      this.particles.push({
        mesh: fl,
        vel: dir.clone().multiplyScalar(3.2 + i * 1.4),
        grow: 1.4,
        life: dramatic ? 0.18 : 0.08,
        maxLife: dramatic ? 0.18 : 0.08
      });
    }

    // Expanding translucent gunpowder gas & smoke cloud (delicate & low in scope view so sightline stays crystal clear!)
    const puffCount = dramatic ? 7 : scopedView ? 2 : 4;
    for (let i = 0; i < puffCount; i++) {
      const puff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xd9e0e8,
          transparent: true,
          opacity: dramatic ? 0.50 : scopedView ? 0.14 : 0.34,
          depthWrite: false
        })
      );
      puff.position.copy(originPos).addScaledVector(dir, 0.18 + i * 0.14);
      puff.scale.setScalar((scopedView ? 0.14 : 0.22) + i * 0.06);
      const spread = dramatic ? 1.8 : 0.7;
      const vel = dir
        .clone()
        .multiplyScalar(1.8 + Math.random() * 2.2)
        .add(new THREE.Vector3((Math.random() - 0.5) * spread, 0.48 + Math.random() * 0.65, (Math.random() - 0.5) * spread));
      this.fxGroup.add(puff);
      this.particles.push({
        mesh: puff,
        vel,
        grow: dramatic ? 2.1 : scopedView ? 0.65 : 1.35,
        life: dramatic ? 0.65 : 0.48,
        maxLife: dramatic ? 0.65 : 0.48
      });
    }
  }

  _spawnBarrelSmokeWisp() {
    if (!this.rifleGroup.visible || !this.muzzleAnchor) return;
    const smokeTex = getSoftSprite('smoke');
    const pos = this._getMuzzleWorldPos();
    const wisp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xdbe3ec,
        transparent: true,
        opacity: 0.24 * Math.min(1, this.barrelSmokeTimer),
        depthWrite: false
      })
    );
    wisp.position.copy(pos);
    wisp.scale.setScalar(0.08 + Math.random() * 0.05);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 0.14,
      0.34 + Math.random() * 0.18,
      (Math.random() - 0.5) * 0.14
    );
    this.fxGroup.add(wisp);
    this.particles.push({ mesh: wisp, vel, grow: 0.55, life: 0.72, maxLife: 0.72 });
  }

  _spawnArcadeHitBurst(pos, isCrit, isLegend) {
    // 100% kid-friendly golden trophy burst (ZERO blood/gore!)
    const ringGeo = new THREE.TorusGeometry(0.42, 0.068, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLegend ? 0xffd700 : isCrit ? 0xffd43b : 0x38bdf8,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(pos);
    ring.lookAt(this.camera.position);
    this.fxGroup.add(ring);
    this.particles.push({ mesh: ring, vel: new THREE.Vector3(0, 0.35, 0), grow: 7.0, life: 0.65, maxLife: 0.65 });

    // Radiant golden trophy light pillar
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.40, 0.88, 13, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: isLegend ? 0xffe46b : isCrit ? 0xfacc15 : 0x4ade80,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.set(pos.x, pos.y + 5.2, pos.z);
    this.fxGroup.add(beam);
    this.particles.push({ mesh: beam, vel: new THREE.Vector3(0, 3.0, 0), grow: 0.45, life: 0.88, maxLife: 0.88 });

    const count = isCrit ? 22 : 12;
    const sparkTex = getSoftSprite('spark');
    const sparkColors = isLegend ? [0xffe066, 0xffffff, 0xffa94d] : isCrit ? [0xffd43b, 0x38bdf8, 0xffffff] : [0x4ade80, 0xbae6fd];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: sparkTex,
          color: sparkColors[i % sparkColors.length],
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      m.position.copy(pos);
      m.scale.setScalar(isCrit ? 0.65 : 0.46);
      const v = new THREE.Vector3(
        (Math.random() - 0.5) * 11,
        2.8 + Math.random() * 8.5,
        (Math.random() - 0.5) * 11
      );
      this.fxGroup.add(m);
      this.particles.push({ mesh: m, vel: v, gravity: 9.5, grow: -0.45, life: 0.78, maxLife: 0.78 });
    }
  }

  _spawnWaterSplashFX(pos) {
    // Realistic tall white water plume + spray droplets + expanding GLSL circular ripples on the lake!
    if (this.lakeCtrl && this.lakeCtrl.addRipple) {
      this.lakeCtrl.addRipple(pos.x, pos.z, this.envTime);
    }

    const splashTex = getSoftSprite('splash');
    // Tall central geyser column plumes
    for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: splashTex,
          color: 0xeef9ff,
          transparent: true,
          opacity: 0.88,
          depthWrite: false
        })
      );
      sp.position.set(pos.x + (Math.random() - 0.5) * 0.45, LAKE_WATER_Y + 0.25 + i * 0.22, pos.z + (Math.random() - 0.5) * 0.45);
      sp.scale.set(0.65 + Math.random() * 0.4, 1.05 + Math.random() * 0.65, 1);
      this.fxGroup.add(sp);
      this.particles.push({
        mesh: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2.2, 4.8 + Math.random() * 5.8, (Math.random() - 0.5) * 2.2),
        gravity: 13.5,
        grow: 2.2,
        life: 0.72,
        maxLife: 0.72
      });
    }

    // Arcing sparkling water droplets
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85
    });
    for (let i = 0; i < 14; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.05, 6, 6), dropMat);
      drop.position.set(pos.x, LAKE_WATER_Y + 0.2, pos.z);
      this.fxGroup.add(drop);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 3.8;
      this.particles.push({
        mesh: drop,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 4.5 + Math.random() * 5.5, Math.sin(ang) * spd),
        gravity: 15.5,
        life: 0.68,
        maxLife: 0.68
      });
    }
  }

  _spawnGroundImpactFX(pos, impactKind = 'dirt') {
    const hitRock = impactKind === 'rock';
    const hitSnow = impactKind === 'snow' || this.stageConfig.id === 'alpine';
    const smokeTex = getSoftSprite('smoke');
    const dustColor = hitSnow
      ? 0xf4faff
      : this.stageConfig.id === 'savanna'
      ? 0xd69f62
      : hitRock
      ? 0xc4ccd4
      : 0x8a7556;

    for (let i = 0; i < 8; i++) {
      const puff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: dustColor,
          transparent: true,
          opacity: hitSnow ? 0.86 : 0.78,
          depthWrite: false
        })
      );
      puff.position.set(pos.x + (Math.random() - 0.5) * 0.4, pos.y + 0.25, pos.z + (Math.random() - 0.5) * 0.4);
      puff.scale.setScalar(0.72 + Math.random() * 0.58);
      this.fxGroup.add(puff);
      this.particles.push({
        mesh: puff,
        vel: new THREE.Vector3((Math.random() - 0.5) * 3.8, 2.0 + Math.random() * 3.6, (Math.random() - 0.5) * 3.8),
        grow: 2.8,
        life: 0.68,
        maxLife: 0.68
      });
    }

    const chipMat = new THREE.MeshStandardMaterial({
      color: hitSnow ? 0xf2f8ff : hitRock ? 0x6b7280 : 0x5c4732,
      roughness: 0.9
    });
    for (let i = 0; i < 10; i++) {
      const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075 + Math.random() * 0.075, 0), chipMat);
      chip.position.set(pos.x, pos.y + 0.15, pos.z);
      this.fxGroup.add(chip);
      this.particles.push({
        mesh: chip,
        vel: new THREE.Vector3((Math.random() - 0.5) * 8.5, 3.8 + Math.random() * 6.5, (Math.random() - 0.5) * 8.5),
        gravity: 15,
        life: 0.6,
        maxLife: 0.6
      });
    }

    if (hitRock) {
      const spTex = getSoftSprite('spark');
      for (let i = 0; i < 9; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: spTex,
            color: 0xffd56b,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        sp.position.copy(pos);
        sp.scale.setScalar(0.36);
        this.fxGroup.add(sp);
        this.particles.push({
          mesh: sp,
          vel: new THREE.Vector3((Math.random() - 0.5) * 12, 2.8 + Math.random() * 6.5, (Math.random() - 0.5) * 12),
          gravity: 12,
          life: 0.4,
          maxLife: 0.4
        });
      }
    }
  }

  _spawnShellCasing() {
    if (!this.rifleGroup.visible) return;
    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.014, 0.072, 10),
      new THREE.MeshStandardMaterial({ color: 0xf5c84c, metalness: 0.92, roughness: 0.18 })
    );
    const worldStart = new THREE.Vector3(0.38, -0.22, -0.58).applyMatrix4(this.camera.matrixWorld);
    casing.position.copy(worldStart);
    const vel = new THREE.Vector3(1.85 + Math.random() * 0.6, 1.45 + Math.random() * 0.4, -0.2)
      .applyQuaternion(this.camera.quaternion);
    this.fxGroup.add(casing);
    this.shellCasings.push({ mesh: casing, vel, life: 0.72 });
  }

  aimAtAnimal(animalId) {
    const a = this.animals.find((x) => x.id === animalId && x.alive && !x.pendingHit);
    if (!a) return false;
    const targetPos = new THREE.Vector3();
    a.critHit.getWorldPosition(targetPos);
    const dx = targetPos.x - this.baseCamPos.x;
    const dy = targetPos.y - this.baseCamPos.y;
    const dz = targetPos.z - this.baseCamPos.z;
    const horiz = Math.hypot(dx, dz);
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(dy, horiz);
    this.swayOffset.x = 0;
    this.swayOffset.y = 0;
    this.recoilPitch = 0;
    this._applyCameraTransform(0.016);
    return true;
  }

  getActiveAnimalSummaries() {
    return this.animals
      .filter((a) => a.alive && !a.pendingHit)
      .map((a) => {
        const p = new THREE.Vector3();
        a.critHit.getWorldPosition(p);
        return {
          id: a.id,
          speciesId: a.speciesId,
          name: a.species.name,
          distance: Math.round(p.distanceTo(this.baseCamPos)),
          x: Number(p.x.toFixed(1)),
          y: Number(p.y.toFixed(1)),
          z: Number(p.z.toFixed(1))
        };
      });
  }

  triggerReloadAnim() {
    this.reloadAnim = 1.0;
    this.boltAnim = 1.0;
  }

  _applyCameraTransform(dt) {
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.targetFov, Math.min(1, dt * 12));
    this.camera.updateProjectionMatrix();

    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, Math.min(1, dt * 7.2));
    this.recoilKickZ = THREE.MathUtils.lerp(this.recoilKickZ, 0, Math.min(1, dt * 9.5));
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashMesh) {
        this.muzzleFlashMesh.visible = this.muzzleFlashTimer > 0;
        this.muzzleFlashMesh.rotation.z += dt * 52;
      }
    } else if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.visible = false;
    }

    if (this.boltAnim > 0) this.boltAnim = Math.max(0, this.boltAnim - dt * 2.1);
    if (this.reloadAnim > 0) this.reloadAnim = Math.max(0, this.reloadAnim - dt * 1.15);

    if (this.rifleModelInner) {
      const nowSec = performance.now() * 0.001;
      const idleBobY = Math.sin(nowSec * 2.1) * 0.0048;
      const idleBobX = Math.cos(nowSec * 1.35) * 0.0024;
      const reloadTilt = Math.sin(this.reloadAnim * Math.PI) * 0.34;
      this.rifleModelInner.position.x = 0.32 + idleBobX;
      this.rifleModelInner.position.z = -0.58 + this.recoilKickZ;
      this.rifleModelInner.position.y = -0.3 + idleBobY - reloadTilt * 0.14;
      this.rifleModelInner.rotation.x = this.recoilPitch * 1.5 + reloadTilt * 0.45;
      this.rifleModelInner.rotation.z = reloadTilt * 0.55;
    }
    if (this.boltPivot) {
      const bPhase = 1 - this.boltAnim;
      if (this.boltAnim > 0) {
        const lift = Math.sin(Math.min(1, bPhase * 2) * Math.PI) * 1.05;
        const pull = Math.sin(bPhase * Math.PI) * 0.13;
        this.boltPivot.rotation.z = lift;
        this.boltPivot.position.z = -0.02 + pull;
      } else {
        this.boltPivot.rotation.z = 0;
        this.boltPivot.position.z = -0.02;
      }
    }

    if (this.bulletCam) {
      // ALWAYS hide 1st-person rifle viewmodel during Bullet-Cam so pure bullet flight fills the cinema frame!
      this.rifleGroup.visible = false;
      const bc = this.bulletCam;
      const tNow = bc.elapsed;
      const upAxis = new THREE.Vector3(0, 1, 0);

      // Compute smooth parabolic flight progress [0..1] across Phase 1 (muzzle exit) & Phase 2 (chase)
      const rawFlightP = THREE.MathUtils.clamp(tNow / bc.impactPhaseAt, 0, 1);
      // Slight slow-mo near muzzle exit and right before impact for maximum cinematic feel!
      const flightP = rawFlightP < 0.22
        ? rawFlightP * 0.48
        : 0.1056 + Math.pow((rawFlightP - 0.22) / 0.78, 0.92) * 0.8944;

      const slugPos = bc.arc.samplePos(flightP, this._tmpVec3);
      const slugTan = bc.arc.sampleTangent(flightP, new THREE.Vector3());
      const sideDir = new THREE.Vector3().crossVectors(slugTan, upAxis);
      if (sideDir.lengthSq() < 0.0001) sideDir.set(1, 0, 0);
      else sideDir.normalize();

      if (bc.slug) {
        bc.slug.root.position.copy(slugPos);
        bc.slug.root.quaternion.setFromUnitVectors(upAxis, slugTan);
        bc.slug.root.visible = rawFlightP < 0.985;
        bc.slug.updateEffects(dt, this.envTime * 3.2 + tNow * 2.5, this.visionMode === 'flir');
        if (rawFlightP < 0.92 && tNow - bc.lastEmberAt > 0.045) {
          bc.lastEmberAt = tNow;
          this._spawnPropellantEmber(slugPos, slugTan);
        }
      }
      if (bc.trace) {
        bc.trace.mat.uniforms.uHeadT.value = flightP;
        bc.trace.mat.uniforms.uTime.value = this.envTime + tNow;
        bc.trace.mat.uniforms.uFade.value = rawFlightP < 1.0 ? 0.52 : Math.max(0, 0.52 * (1 - (tNow - bc.impactPhaseAt) / 0.35));
      }

      if (!bc.impactSpawned && rawFlightP >= 0.97) {
        bc.impactSpawned = true;
        if (bc.onArrival) bc.onArrival();
      }

      // 3-Phase Dynamic Cinema Camera Choreography
      if (tNow < bc.muzzlePhaseEnd) {
        // Phase 1 (0.00-0.24s): Tight Muzzle-Exit Close-Up watching copper slug erupt through muzzle gas!
        const mT = tNow / bc.muzzlePhaseEnd;
        this.camera.fov = THREE.MathUtils.lerp(36, 40, mT);
        this.camera.updateProjectionMatrix();
        const camPos = this._tmpVec
          .copy(slugPos)
          .addScaledVector(slugTan, THREE.MathUtils.lerp(0.65, -0.75, mT))
          .addScaledVector(sideDir, THREE.MathUtils.lerp(0.85, 0.72, mT))
          .add(new THREE.Vector3(0, 0.16, 0));
        this.camera.position.copy(camPos);
        this.camera.lookAt(slugPos);
      } else if (tNow < bc.impactPhaseAt) {
        // Phase 2 (0.24-1.12s): Dramatic 3/4 Rear-Side Hero Tracking Shot with supersonic air micro-vibration!
        const cT = (tNow - bc.muzzlePhaseEnd) / (bc.impactPhaseAt - bc.muzzlePhaseEnd);
        this.camera.fov = THREE.MathUtils.lerp(40, 44, cT);
        this.camera.updateProjectionMatrix();

        // Subtle high-speed aerodynamic camera micro-shake
        const vibX = Math.sin(tNow * 68.0) * 0.011 + Math.cos(tNow * 113.0) * 0.007;
        const vibY = Math.cos(tNow * 74.0) * 0.011;

        // Frame hero bullet in golden-ratio lower-left third so nose Mach cone + gleaming copper bullet + swirling corkscrew wake ALL shine inside frame!
        const backDist = THREE.MathUtils.lerp(1.58, 1.88, cT);
        const sideOffset = THREE.MathUtils.lerp(0.92, 1.10, cT);
        const upOffset = THREE.MathUtils.lerp(0.24, 0.36, cT);
        const camPos = this._tmpVec
          .copy(slugPos)
          .addScaledVector(slugTan, -backDist)
          .addScaledVector(sideDir, sideOffset)
          .add(new THREE.Vector3(vibX, upOffset + vibY, 0));
        this.camera.position.copy(camPos);

        // Aim slightly ahead of bullet nose toward target so bullet sits slightly left of center with trailing corkscrew wake clearly visible!
        const lookAhead = this._tmpVec2.copy(slugPos).addScaledVector(slugTan, 1.45).lerp(bc.arc.endPos, 0.22 + cT * 0.22);
        this.camera.lookAt(lookAhead);
      } else {
        // Phase 3 (1.12-1.48s): Impact celebration & smooth pull-back to hunter position
        const easeOut = THREE.MathUtils.clamp((tNow - bc.impactPhaseAt) / (bc.duration - bc.impactPhaseAt), 0, 1);
        this.camera.fov = THREE.MathUtils.lerp(44, 54, easeOut);
        this.camera.updateProjectionMatrix();
        const holdPos = this._tmpVec
          .copy(bc.arc.endPos)
          .addScaledVector(bc.arc.forward, -8.0)
          .addScaledVector(sideDir, 2.2)
          .add(new THREE.Vector3(0, 2.1, 0));
        this.camera.position.lerpVectors(holdPos, bc.startPos, easeOut * easeOut);
        this.camera.lookAt(bc.arc.endPos);
      }
      return;
    }

    this.rifleGroup.visible = !!this._wantRifleVisible;
    this.camera.position.copy(this.baseCamPos);
    const euler = new THREE.Euler(
      THREE.MathUtils.clamp(this.pitch + this.recoilPitch + this.swayOffset.y, -0.52, 0.55),
      THREE.MathUtils.clamp(this.yaw + this.swayOffset.x, -1.15, 1.15),
      0,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
    this.camera.updateMatrixWorld(true);
  }

  update(rawDt, timeScale = 1.0, windX = 0) {
    const dt = Math.min(0.05, rawDt);
    const worldDt = dt * (this.bulletCam ? 0.18 : timeScale);
    this.envTime += worldDt;

    if (this.skyCtrl) this.skyCtrl.uniforms.uTime.value = this.envTime;
    if (this.lakeCtrl) {
      this.lakeCtrl.uniforms.uTime.value = this.envTime;
      this.lakeCtrl.uniforms.uWind.value = windX;
    }
    if (this.grassCtrl) {
      this.grassCtrl.uniforms.uTime.value = this.envTime;
      this.grassCtrl.uniforms.uWind.value = windX;
    }
    if (this.godRays && this.godRays._mat) {
      this.godRays._mat.uniforms.uTime.value = this.envTime;
    }

    // Post-shot rising wispy barrel smoke ribbon
    if (this.barrelSmokeTimer > 0) {
      this.barrelSmokeTimer = Math.max(0, this.barrelSmokeTimer - dt);
      this.barrelSmokeSpawnAccum += dt;
      if (this.barrelSmokeSpawnAccum >= 0.085 && !this.bulletCam) {
        this.barrelSmokeSpawnAccum = 0;
        this._spawnBarrelSmokeWisp();
      }
    }

    // Gentle tree wind sway
    const windStr = 0.012 + Math.abs(windX) * 0.008;
    for (let i = 0; i < this.swayTrees.length; i++) {
      const tr = this.swayTrees[i];
      tr.obj.rotation.z = tr.baseRotZ + Math.sin(this.envTime * 1.45 + tr.phase) * windStr;
    }

    // Update real-time parabolic projectiles (1x / 4x / 8x / 12x visible flight!)
    for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
      const pr = this.activeProjectiles[i];
      pr.elapsed += dt;
      const t = THREE.MathUtils.clamp(pr.elapsed / pr.flightTime, 0, 1);
      pr.trace.mat.uniforms.uHeadT.value = t;
      pr.trace.mat.uniforms.uTime.value = this.envTime + pr.elapsed;

      if (!pr.arrived) {
        pr.arc.samplePos(t, pr.trace.glintSprite.position);
        const pulse = 0.78 + 0.24 * Math.sin(pr.elapsed * 90);
        pr.trace.glintSprite.scale.setScalar(pulse);
        if (t >= 1.0) {
          pr.arrived = true;
          pr.trace.glintSprite.visible = false;
          if (pr.onArrival) pr.onArrival();
        }
      } else {
        const after = pr.elapsed - pr.flightTime;
        const fade = Math.max(0, 1.0 - after / pr.fadeTime);
        pr.trace.mat.uniforms.uFade.value = fade;
        if (fade <= 0.001) {
          this.fxGroup.remove(pr.trace.mesh, pr.trace.glintSprite);
          this.activeProjectiles.splice(i, 1);
        }
      }
    }

    // Update bullet cam timer
    if (this.bulletCam) {
      this.bulletCam.elapsed += dt;
      if (this.bulletCam.elapsed >= this.bulletCam.duration) {
        if (!this.bulletCam.impactSpawned && this.bulletCam.onArrival) {
          this.bulletCam.impactSpawned = true;
          this.bulletCam.onArrival();
        }
        if (this.bulletCam.slug) this.fxGroup.remove(this.bulletCam.slug.root);
        if (this.bulletCam.trace) this.fxGroup.remove(this.bulletCam.trace.mesh);
        this.bulletCam = null;
      }
    }

    // Animate organic animals
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (!a.alive) {
        a.vanishTimer -= dt;
        a.root.position.y += dt * 3.5;
        a.root.rotation.y += dt * 6.5;
        const s = Math.max(0.01, a.species.scale * (a.vanishTimer / 0.92));
        a.root.scale.setScalar(s);
        if (a.vanishTimer <= 0) {
          this.animalGroup.remove(a.root);
          this.animals.splice(i, 1);
        }
        continue;
      }

      if (a.species.flying) {
        const spd = a.state === 'fly_fast' ? 0.9 : 0.44;
        if (a.fleeTimer > 0) {
          a.fleeTimer -= worldDt;
          if (a.fleeTimer <= 0) a.state = 'fly';
        }
        a.orbitAngle += worldDt * spd;
        const nx = a.orbitCenter.x + Math.cos(a.orbitAngle) * a.orbitRadius;
        const nz = a.orbitCenter.z + Math.sin(a.orbitAngle) * (a.orbitRadius * 0.65);
        const ny = a.orbitCenter.y + Math.sin(a.orbitAngle * 2.0) * 2.2;
        const dx = nx - a.root.position.x;
        const dz = nz - a.root.position.z;
        a.root.position.set(nx, ny, nz);
        a.root.rotation.y = Math.atan2(dx, dz);
        a.bodyGroup.rotation.z = -0.22;

        a.animPhase += worldDt * (a.state === 'fly_fast' ? 11.5 : 6.8);
        for (const w of a.wings) {
          const flap = Math.sin(a.animPhase);
          w.pivot.rotation.z = w.side * flap * 0.48;
          if (w.outerPivot) {
            w.outerPivot.rotation.z = w.side * Math.sin(a.animPhase - 0.65) * 0.34;
          }
        }
        continue;
      }

      // Freeze pending-hit ground target slightly during slow-mo bullet flight so trajectory stays locked dead-center!
      const moveScale = a.pendingHit ? 0.08 : 1.0;

      if (a.fleeTimer > 0) {
        a.fleeTimer -= worldDt;
        if (a.fleeTimer <= 0) {
          a.state = 'walk';
          a.stateTimer = 2.5 + Math.random() * 2.5;
        }
      } else {
        a.stateTimer -= worldDt;
        if (a.stateTimer <= 0) {
          if (a.state === 'graze') {
            a.state = 'walk';
            a.heading += (Math.random() - 0.5) * 1.8;
            a.stateTimer = 3.0 + Math.random() * 3.5;
          } else {
            a.state = Math.random() < 0.42 ? 'graze' : 'walk';
            a.heading += (Math.random() - 0.5) * 1.3;
            a.stateTimer = a.state === 'graze' ? (1.8 + Math.random() * 2.2) : (3.0 + Math.random() * 3.0);
          }
        }
      }

      const moveSpeed = (a.state === 'flee' ? a.species.fleeSpeed : a.state === 'walk' ? a.species.speed : 0) * moveScale;
      if (moveSpeed > 0) {
        let nx = a.root.position.x + Math.sin(a.heading) * moveSpeed * worldDt;
        let nz = a.root.position.z + Math.cos(a.heading) * moveSpeed * worldDt;
        if (nx < -46 || nx > 46) {
          a.heading = -a.heading;
          nx = THREE.MathUtils.clamp(nx, -46, 46);
        }
        if (nz < -56 || nz > 26) {
          a.heading = Math.PI - a.heading;
          nz = THREE.MathUtils.clamp(nz, -56, 26);
        }
        if (lakeNormalizedDist(nx, nz) < 1.08) {
          a.heading += 0.9;
        } else {
          const ny = terrainHeight(nx, nz, this.stageConfig.id);
          a.root.position.set(nx, ny, nz);
        }
        let diff = a.heading - a.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.root.rotation.y += diff * Math.min(1, worldDt * 7.5);
      }

      const breath = 1.0 + Math.sin(this.envTime * 2.6 + a.id) * 0.022;
      a.bodyGroup.scale.set(1, breath, 1);

      if (moveSpeed > 0.1) {
        const strideRate = a.state === 'flee' ? 14.5 : 8.0;
        a.animPhase += worldDt * strideRate;
        const amp = a.state === 'flee' ? 0.62 : 0.38;
        for (const l of a.legs) {
          const swing = Math.sin(a.animPhase + l.phase);
          l.pivot.rotation.x = swing * amp;
          if (l.kneePivot) {
            l.kneePivot.rotation.x = Math.max(0, -swing) * (a.state === 'flee' ? 0.72 : 0.42);
          }
        }
        const hopY = Math.abs(Math.sin(a.animPhase)) * (a.speciesId === 'rabbit' ? 0.34 : 0.075);
        a.bodyGroup.position.y = hopY;
        if (a.contactShadow) {
          a.contactShadow.scale.setScalar(Math.max(0.65, 1.0 - hopY * 0.55));
        }
        if (a.headPivot) {
          a.headPivot.rotation.x = THREE.MathUtils.lerp(a.headPivot.rotation.x, 0, Math.min(1, worldDt * 6));
          a.headPivot.rotation.y = Math.sin(a.animPhase * 0.5) * 0.06;
        }
      } else {
        a.animPhase += worldDt * 2.8;
        for (const l of a.legs) {
          l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, 0, Math.min(1, worldDt * 6));
          if (l.kneePivot) l.kneePivot.rotation.x = THREE.MathUtils.lerp(l.kneePivot.rotation.x, 0, Math.min(1, worldDt * 6));
        }
        a.bodyGroup.position.y = 0;
        if (a.contactShadow) a.contactShadow.scale.setScalar(1.0);
        if (a.headPivot) {
          a.headPivot.rotation.x = THREE.MathUtils.lerp(
            a.headPivot.rotation.x,
            0.34 + Math.sin(a.animPhase) * 0.12,
            Math.min(1, worldDt * 4)
          );
          a.headPivot.rotation.y = Math.sin(this.envTime * 0.9 + a.id) * 0.18;
        }
      }

      if (a.ears && a.ears.length) {
        const twitch = Math.sin(this.envTime * 4.5 + a.id * 3.1) > 0.88 ? Math.sin(this.envTime * 28) * 0.18 : 0;
        for (const e of a.ears) {
          e.pivot.rotation.z = e.baseZ + e.side * twitch;
        }
      }
      if (a.tailPivot) {
        a.tailPivot.rotation.y = Math.sin(a.animPhase * 1.4) * 0.24;
      }
    }

    // Ambient atmosphere particles update
    if (this.ambientParticles) {
      const arr = this.ambientParticles.geometry.attributes.position.array;
      const isSnow = this.stageConfig.snow;
      const isSavanna = this.stageConfig.id === 'savanna';
      for (let i = 0; i < arr.length; i += 3) {
        if (isSnow) {
          arr[i] += (windX * 1.45 + Math.sin(this.envTime * 2.2 + i) * 0.65) * worldDt;
          arr[i + 1] -= 4.8 * worldDt;
          if (arr[i + 1] < 0) arr[i + 1] = 35;
          if (arr[i] > 70) arr[i] = -70;
          if (arr[i] < -70) arr[i] = 70;
        } else if (isSavanna) {
          arr[i] += (windX * 0.95 + 0.4) * worldDt;
          arr[i + 1] += Math.sin(this.envTime * 1.4 + i) * 0.25 * worldDt;
          if (arr[i] > 70) arr[i] = -70;
          if (arr[i] < -70) arr[i] = 70;
        } else {
          arr[i] += Math.cos(this.envTime * 0.8 + i) * 0.35 * worldDt;
          arr[i + 1] += Math.sin(this.envTime * 1.3 + i) * 0.38 * worldDt;
        }
      }
      this.ambientParticles.geometry.attributes.position.needsUpdate = true;
    }

    // FX particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.gravity) p.vel.y -= p.gravity * dt;
      if (p.grow) {
        const s = Math.max(0.04, p.mesh.scale.x + p.grow * dt);
        p.mesh.scale.set(s, Math.max(0.04, p.mesh.scale.y + p.grow * dt), s);
      }
      if (p.mesh.material && p.mesh.material.transparent) {
        p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.9);
      }
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const c = this.shellCasings[i];
      c.life -= dt;
      c.vel.y -= 9.2 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += dt * 15;
      c.mesh.rotation.z += dt * 11;
      if (c.life <= 0) {
        this.fxGroup.remove(c.mesh);
        this.shellCasings.splice(i, 1);
      }
    }

    this._applyCameraTransform(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
