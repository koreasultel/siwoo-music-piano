import * as THREE from './lib/three.module.min.js';
import { getTerrainPBR, getSoftSprite } from './pbr_textures.js';
import {
  createPhotorealSky,
  bakeStageEnvironment,
  createFresnelLake,
  createMountainRanges,
  createWindGrassField,
  populatePhotorealNature,
  createAtmosphereEffects
} from './shaders_env.js';
import { buildOrganicAnimal } from './animals_3d.js';
import { buildPhotorealRifle } from './weapons_3d.js';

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
    skyTop: 0x1a68d8,
    skyBottom: 0xc2e9ff,
    fogColor: 0xaad8ec,
    fogNear: 72,
    fogFar: 255,
    sunColor: 0xfff4d2,
    sunIntensity: 2.25,
    ambientColor: 0x90cbe0,
    ambientIntensity: 0.72,
    groundColor: 0x528f4a,
    groundAccent: 0x355c32,
    waterColor: 0x26b2be,
    exposure: 1.06,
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
    skyTop: 0x8f2d24,
    skyBottom: 0xffc36e,
    fogColor: 0xe69553,
    fogNear: 58,
    fogFar: 225,
    sunColor: 0xffad42,
    sunIntensity: 2.15,
    ambientColor: 0xb06c42,
    ambientIntensity: 0.62,
    groundColor: 0xc49547,
    groundAccent: 0x8c5a2b,
    waterColor: 0x458b94,
    exposure: 1.08,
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
    skyTop: 0x3f6ea6,
    skyBottom: 0xe4f2ff,
    fogColor: 0xcbe0f2,
    fogNear: 52,
    fogFar: 205,
    sunColor: 0xf4f9ff,
    sunIntensity: 1.95,
    ambientColor: 0x99b8db,
    ambientIntensity: 0.78,
    groundColor: 0xebf3fa,
    groundAccent: 0xaec6de,
    waterColor: 0x529bc2,
    exposure: 1.0,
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
    fogNear: 44,
    fogFar: 185,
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
  // Multi-octave organic rolling hills & valley floor
  let h =
    Math.sin(x * 0.042) * Math.cos(z * 0.038) * 2.25 +
    Math.sin((x + z) * 0.024) * 1.45 +
    Math.cos(x * 0.095 - z * 0.078) * 0.45;

  // Natural elevated hunter ridge behind z=32 and scenic amphitheater walls beyond valley
  if (z > 32) {
    h += (z - 32) * 0.145;
  }
  if (z < -66) {
    h += (-66 - z) * 0.44;
  }
  if (Math.abs(x) > 56) {
    h += (Math.abs(x) - 56) * 0.34;
  }

  // Subtle carved depression along winding animal dirt path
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

  // Lake basin near (-26, -10)
  const lakeDist = Math.hypot(x + 26, z + 10);
  if (lakeDist < 23) {
    const t = 1 - lakeDist / 23;
    h -= t * t * 2.55;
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
    this.visionMode = 'normal'; // 'normal' | 'nvg' | 'flir'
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
    this.renderer.toneMappingExposure = 1.06;
    if (THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 460);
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
    this.swayOffset = { x: 0, y: 0 };

    this.envGroup = new THREE.Group();
    this.animalGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.animalGroup, this.fxGroup);

    this.animals = [];
    this.hitColliders = [];
    this.rockMeshes = [];
    this.terrainMesh = null;
    this.swayTrees = [];
    this.skyCtrl = null;
    this.lakeCtrl = null;
    this.grassCtrl = null;
    this.godRays = [];
    this.envRT = null;

    this.particles = [];
    this.bulletTrails = [];
    this.shellCasings = [];
    this.ambientParticles = null;
    this.nextAnimalId = 1;
    this.bulletCam = null;

    // Cinematic Outdoor Lighting Rig (Sky/Ground Hemisphere + Shadow-casting Sun + Subtle Rim Fill)
    this.hemiLight = new THREE.HemisphereLight(0xbce8ff, 0x3b593a, 0.72);
    this.dirLight = new THREE.DirectionalLight(0xfff4d2, 2.25);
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

    // Subtle cool sky fill light so shaded sides of rifle & animals stay rich (never pitch black!)
    this.fillLight = new THREE.DirectionalLight(0x9ecaff, 0.48);
    this.fillLight.position.set(-40, 28, 45);
    this.scene.add(this.hemiLight, this.dirLight, this.fillLight);

    // 1st-Person Photoreal Sniper Rifle Viewmodel
    this.rifleGroup = new THREE.Group();
    this.camera.add(this.rifleGroup);
    this.currentWeaponId = 'classic';
    this._buildRifleViewmodel('classic');

    this.raycaster = new THREE.Raycaster();
    this._tmpVec = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();

    this.loadStage('forest', 'normal');
    this.resize();
  }

  setPerformanceMode(low) {
    const changed = this.performanceLow !== !!low;
    this.performanceLow = !!low;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.performanceLow ? 1.0 : 1.5));
    // Keep soft shadows active on both modes, scale map size smoothly (2048 Ultra vs 1024 TV 60fps)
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

    // Shift terrain/fog/lights to authentic cool FLIR thermal indigo palette when in FLIR mode!
    const cfg = this.stageConfig;
    if (cfg) {
      if (normalized === 'flir') {
        this.scene.fog = new THREE.Fog(0x0b1633, cfg.fogNear * 0.85, cfg.fogFar * 0.92);
        this.dirLight.color.setHex(0x3a64a8);
        this.dirLight.intensity = 0.92;
        this.hemiLight.color.setHex(0x1f3c75);
        this.hemiLight.groundColor.setHex(0x09132b);
        this.hemiLight.intensity = 0.82;
      } else {
        this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);
        this.dirLight.color.setHex(cfg.sunColor);
        this.dirLight.intensity = cfg.sunIntensity;
        this.hemiLight.color.setHex(cfg.skyTop);
        this.hemiLight.groundColor.setHex(cfg.groundAccent);
        this.hemiLight.intensity = cfg.ambientIntensity;
      }
      if (this.terrainMesh && this.terrainMesh.material) {
        this.terrainMesh.material.color.setHex(normalized === 'flir' ? 0x2c4b85 : 0xffffff);
      }
      if (this.natureMats) {
        const tint = normalized === 'flir' ? 0x274275 : 0xffffff;
        this.natureMats.foliageMat.color.setHex(tint);
        this.natureMats.trunkMat.color.setHex(tint);
        this.natureMats.rockMat.color.setHex(tint);
      }
    }

    for (const a of this.animals) {
      if (a.applyVisionMode) a.applyVisionMode(normalized);
    }
  }

  setRifleVisible(visible) {
    this.rifleGroup.visible = visible;
  }

  _rebuildEnvironmentOnly() {
    while (this.envGroup.children.length) this.envGroup.remove(this.envGroup.children[0]);
    const cfg = this.stageConfig;

    const sunPos =
      cfg.id === 'savanna'
        ? new THREE.Vector3(-72, 22, -165)
        : cfg.id === 'alpine'
        ? new THREE.Vector3(62, 74, -140)
        : cfg.nightVision
        ? new THREE.Vector3(48, 66, -168)
        : new THREE.Vector3(58, 64, -155);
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
    this.renderer.toneMappingExposure = cfg.exposure || 1.06;

    // 1. Physically-based Atmospheric Sky + Volumetric-look Clouds + IBL Environment Map
    this.skyCtrl = createPhotorealSky(cfg, sunDir);
    this.envGroup.add(this.skyCtrl.mesh);
    this.envRT = bakeStageEnvironment(this.renderer, cfg, sunDir, this.envRT);
    this.scene.environment = this.envRT.texture;
    this.scene.background = new THREE.Color(cfg.skyBottom);

    // 2. High-Density PBR Terrain (Albedo + Normal + Roughness + Winding Dirt Trail + Shore Splatting)
    const segs = this.performanceLow ? 64 : 116;
    const terrGeo = new THREE.PlaneGeometry(260, 260, segs, segs);
    terrGeo.rotateX(-Math.PI * 0.5);
    const tp = terrGeo.attributes.position;
    const tColors = [];
    const colMeadow = new THREE.Color(0xffffff);
    const colTrail = new THREE.Color(
      cfg.id === 'alpine' ? 0xcad8e6 : cfg.id === 'savanna' ? 0xd9a87c : cfg.nightVision ? 0x6b7c74 : 0xd4b892
    );
    const colShore = new THREE.Color(
      cfg.id === 'alpine' ? 0x9ab8cc : cfg.nightVision ? 0x4e6e62 : 0x9e9278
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

      // Compute local slope & path proximity for realistic natural ground color variation
      const hx = terrainHeight(x + 1.2, z, cfg.id);
      const hz = terrainHeight(x, z + 1.2, cfg.id);
      const slope = Math.hypot(hx - y, hz - y) / 1.2;

      tmpC.copy(colMeadow);
      const trailX = Math.sin(z * 0.055) * 14 + 4;
      const trailDist = Math.abs(x - trailX);
      if (trailDist < 4.8 && z < 36 && z > -64) {
        const tm = Math.pow(1 - trailDist / 4.8, 1.4) * 0.72;
        tmpC.lerp(colTrail, tm);
      }
      const lakeDist = Math.hypot(x + 26, z + 10);
      if (lakeDist < 25) {
        const sm = Math.max(0, 1 - Math.abs(lakeDist - 19.5) / 6.0) * 0.62;
        tmpC.lerp(colShore, sm);
      }
      if (slope > 0.28) {
        tmpC.lerp(colSlope, Math.min(0.65, (slope - 0.28) * 1.4));
      }
      // Subtle ambient hill shading
      const ao = THREE.MathUtils.clamp(0.84 + y * 0.032, 0.72, 1.12);
      tColors.push(tmpC.r * ao, tmpC.g * ao, tmpC.b * ao);
    }
    terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(tColors, 3));
    terrGeo.computeVertexNormals();

    const terrPBR = getTerrainPBR(cfg.id, !this.performanceLow);
    const terrMat = new THREE.MeshStandardMaterial({
      map: terrPBR.map,
      normalMap: terrPBR.normalMap,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: terrPBR.roughnessMap,
      roughness: 0.96,
      metalness: 0.02,
      vertexColors: true,
      flatShading: false
    });
    this.terrainMesh = new THREE.Mesh(terrGeo, terrMat);
    this.terrainMesh.receiveShadow = true;
    this.envGroup.add(this.terrainMesh);

    // 3. Real-Time GLSL Fresnel Lake with Shoreline Foam
    this.lakeCtrl = createFresnelLake(cfg, sunDir);
    this.envGroup.add(this.lakeCtrl.mesh);

    // 4. Layered Sculpted Distant Mountain Ranges
    this.envGroup.add(createMountainRanges(cfg));

    // 5. Wind-Swaying 3D Instanced Grass, Lakeside Reeds & Shrubs
    this.grassCtrl = createWindGrassField(cfg, terrainHeight, this.performanceLow);
    this.envGroup.add(this.grassCtrl.mesh);

    // 6. Photoreal Multi-Tier Trees (Pine / Acacia / Alpine Fir) & Craggy Normal-Mapped Boulders
    const nature = populatePhotorealNature(this.envGroup, cfg, terrainHeight, this.performanceLow);
    this.swayTrees = nature.swayTrees;
    this.rockMeshes = nature.rockMeshes;
    this.natureMats = nature;

    // 7. Volumetric God-Rays & Stage Atmosphere Particles (Blizzard / Fireflies / Sunset Dust / Pollen)
    const atmo = createAtmosphereEffects(this.envGroup, cfg, sunDir, this.performanceLow);
    this.godRays = atmo.godRays;
    this.ambientParticles = atmo.ambientPoints;

    // Re-apply current vision mode (normal / nvg / flir) onto fresh stage materials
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
    this.bulletTrails = [];
    this.shellCasings = [];
    this.bulletCam = null;
  }

  spawnWave(speciesPool, count = 5) {
    while (this.animals.filter((a) => a.alive).length < count) {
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
      for (let tries = 0; tries < 10; tries++) {
        x = (Math.random() - 0.5) * 76;
        z = -52 + Math.random() * 76;
        if (Math.hypot(x + 26, z + 10) > 19.5 || sp.flying) break;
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
      if (!a.alive) continue;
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
    const windScale = stabilized ? 0.00025 : 0.00075;
    const dropScale = stabilized ? 0.0001 : 0.00045;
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
      const a = this.animals.find((x) => x.id === hits[0].object.userData.animalId && x.alive);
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

  fireShot(windX = 0, bulletSpeedFactor = 1.0, suppressed = false, isBoltAction = true, stabilized = false) {
    this.recoilPitch = Math.min(0.11, this.recoilPitch + 0.058);
    this.recoilKickZ = 0.16;
    this.muzzleFlashTimer = 0.085;
    if (isBoltAction) {
      this.boltAnim = 1.0;
    }
    this._spawnShellCasing();
    this._spawnMuzzleSmoke();

    const rc = this.getAimRay(windX, 1.0 / Math.max(0.6, bulletSpeedFactor), stabilized);
    const hits = rc.intersectObjects(this.hitColliders, false);

    let chosenHit = null;
    for (const h of hits) {
      const a = this.animals.find((x) => x.id === h.object.userData.animalId && x.alive);
      if (!a) continue;
      if (!chosenHit) {
        chosenHit = { hit: h, animal: a, zone: h.object.userData.hitZone };
      } else if (chosenHit.animal.id === a.id && h.object.userData.hitZone === 'crit') {
        chosenHit = { hit: h, animal: a, zone: 'crit' };
      }
    }

    const startPos = this.camera.position.clone().add(
      new THREE.Vector3(0.14, -0.15, -4.2).applyQuaternion(this.camera.quaternion)
    );

    if (chosenHit) {
      const { hit, animal, zone } = chosenHit;
      const dist = Math.round(hit.distance);
      const isCrit = zone === 'crit';
      const hitPoint = hit.point.clone();

      animal.alive = false;
      animal.vanishTimer = 0.92;
      this.hitColliders = this.hitColliders.filter((c) => c.userData.animalId !== animal.id);

      const useBulletCam = isCrit || dist >= 54 || animal.speciesId === 'golden_deer';
      this._spawnBulletTrail(startPos, hitPoint, isCrit);
      if (useBulletCam) {
        this._startCinematicBulletCam(startPos, hitPoint, isCrit, animal.speciesId === 'golden_deer');
      } else {
        this._spawnArcadeHitBurst(hitPoint, isCrit, animal.speciesId === 'golden_deer');
      }
      this.alertNearbyAnimals(hitPoint, 42, suppressed);

      return {
        hit: true,
        isCrit,
        distance: dist,
        speciesId: animal.speciesId,
        species: animal.species,
        bulletCam: !!this.bulletCam
      };
    }

    // Missed shot -> raycast actual terrain & boulders for realistic dirt/rock debris burst!
    const envTargets = this.terrainMesh ? [this.terrainMesh, ...this.rockMeshes] : this.rockMeshes;
    const envHits = rc.intersectObjects(envTargets, false);
    const hitRock = envHits.length > 0 && envHits[0].object !== this.terrainMesh;
    const missPoint = envHits.length > 0
      ? envHits[0].point.clone()
      : rc.ray.origin.clone().add(rc.ray.direction.clone().multiplyScalar(115));

    this._spawnBulletTrail(startPos, missPoint, false);
    this._spawnGroundImpactFX(missPoint, hitRock);
    this.alertNearbyAnimals(missPoint, 36, suppressed);
    return { hit: false, isCrit: false, distance: 0, speciesId: null, species: null, bulletCam: false };
  }

  _startCinematicBulletCam(startPos, hitPoint, isCrit, isLegend = false) {
    // Detailed spinning copper/brass spitzer sniper projectile + Mach shockwave cone
    const slugGroup = new THREE.Group();
    const copperM = new THREE.MeshStandardMaterial({
      color: 0xf0a848,
      metalness: 0.94,
      roughness: 0.15,
      emissive: 0xa65800,
      emissiveIntensity: 0.6
    });
    const brassM = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      metalness: 0.92,
      roughness: 0.16,
      emissive: 0xffb700,
      emissiveIntensity: 0.72
    });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 14), copperM);
    nose.position.y = 0.26;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.082, 0.32, 14), brassM);
    body.position.y = -0.06;
    const boatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.06, 0.11, 14), brassM);
    boatTail.position.y = -0.27;
    // Translucent supersonic Mach vapor cone hugging nose
    const machCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.85, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xe6f8ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    machCone.position.y = -0.02;
    slugGroup.add(nose, body, boatTail, machCone);

    slugGroup.position.copy(startPos);
    const fDir = new THREE.Vector3().subVectors(hitPoint, startPos).normalize();
    slugGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fDir);
    this.fxGroup.add(slugGroup);

    // Side offset perpendicular to flight path for dramatic cinema framing of the spinning bullet
    const sideDir = new THREE.Vector3().crossVectors(fDir, new THREE.Vector3(0, 1, 0)).normalize();
    this.bulletCam = {
      elapsed: 0,
      duration: 0.95,
      startPos: this.camera.position.clone(),
      bulletStart: startPos.clone(),
      targetPos: hitPoint.clone(),
      flightDir: fDir,
      sideDir,
      slugMesh: slugGroup,
      lastRingAt: 0,
      impactSpawned: false,
      isCrit,
      isLegend
    };
  }

  _spawnMachRing(pos, dir) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.024, 8, 22),
      new THREE.MeshBasicMaterial({
        color: 0xe6f6ff,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ring.position.copy(pos);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    this.fxGroup.add(ring);
    this.particles.push({
      mesh: ring,
      vel: new THREE.Vector3(0, 0, 0),
      grow: 4.8,
      life: 0.34,
      maxLife: 0.34
    });
  }

  _spawnBulletTrail(from, to, isCrit) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    if (len < 1) return;
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(isCrit ? 0.03 : 0.016, isCrit ? 0.016 : 0.009, len, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xffe885 : 0xf4f9ff,
      transparent: true,
      opacity: isCrit ? 0.62 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.fxGroup.add(mesh);
    this.bulletTrails.push({ mesh, life: isCrit ? 0.8 : 0.34, maxLife: isCrit ? 0.8 : 0.34 });
  }

  _spawnArcadeHitBurst(pos, isCrit, isLegend) {
    // 100% kid-friendly golden trophy burst (ZERO blood/gore!)
    const ringGeo = new THREE.TorusGeometry(0.45, 0.075, 8, 28);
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
    this.particles.push({ mesh: ring, vel: new THREE.Vector3(0, 0.35, 0), grow: 7.2, life: 0.65, maxLife: 0.65 });

    // Radiant golden trophy light pillar
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.92, 13, 14, 1, true),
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
    this.particles.push({ mesh: beam, vel: new THREE.Vector3(0, 3.0, 0), grow: 0.45, life: 0.85, maxLife: 0.85 });

    // Glowing bokeh sparks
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
      m.scale.setScalar(isCrit ? 0.68 : 0.48);
      const v = new THREE.Vector3(
        (Math.random() - 0.5) * 11,
        2.8 + Math.random() * 8.5,
        (Math.random() - 0.5) * 11
      );
      this.fxGroup.add(m);
      this.particles.push({ mesh: m, vel: v, gravity: 9.5, grow: -0.45, life: 0.78, maxLife: 0.78 });
    }
  }

  _spawnGroundImpactFX(pos, hitRock = false) {
    // Billowing dirt/snow dust clouds + flying earth clods / stone sparks
    const smokeTex = getSoftSprite('smoke');
    const dustColor =
      this.stageConfig.id === 'alpine'
        ? 0xf0f8ff
        : this.stageConfig.id === 'savanna'
        ? 0xd69f62
        : hitRock
        ? 0xc4ccd4
        : 0x8f7a5b;

    for (let i = 0; i < 8; i++) {
      const puff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: dustColor,
          transparent: true,
          opacity: 0.78,
          depthWrite: false
        })
      );
      puff.position.set(pos.x + (Math.random() - 0.5) * 0.4, pos.y + 0.25, pos.z + (Math.random() - 0.5) * 0.4);
      puff.scale.setScalar(0.75 + Math.random() * 0.6);
      this.fxGroup.add(puff);
      this.particles.push({
        mesh: puff,
        vel: new THREE.Vector3((Math.random() - 0.5) * 3.8, 1.8 + Math.random() * 3.4, (Math.random() - 0.5) * 3.8),
        grow: 2.8,
        life: 0.68,
        maxLife: 0.68
      });
    }

    // Solid flying dirt clods / stone chips
    const chipMat = new THREE.MeshStandardMaterial({
      color: hitRock ? 0x6b7280 : 0x5c4732,
      roughness: 0.9
    });
    for (let i = 0; i < 10; i++) {
      const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + Math.random() * 0.08, 0), chipMat);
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

    // Bright stone ricochet sparks if bullet struck a boulder!
    if (hitRock) {
      const spTex = getSoftSprite('spark');
      for (let i = 0; i < 7; i++) {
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
        sp.scale.setScalar(0.38);
        this.fxGroup.add(sp);
        this.particles.push({
          mesh: sp,
          vel: new THREE.Vector3((Math.random() - 0.5) * 11, 2.5 + Math.random() * 6, (Math.random() - 0.5) * 11),
          gravity: 12,
          life: 0.38,
          maxLife: 0.38
        });
      }
    }
  }

  _spawnMuzzleSmoke() {
    if (!this.rifleGroup.visible) return;
    const smokeTex = getSoftSprite('smoke');
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xd8dfe8,
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        })
      );
      const start = new THREE.Vector3(0.32, -0.24, -1.95).applyMatrix4(this.camera.matrixWorld);
      puff.position.copy(start);
      puff.scale.setScalar(0.28 + i * 0.08);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.7 + Math.random() * 0.5, -1.2)
        .applyQuaternion(this.camera.quaternion);
      this.fxGroup.add(puff);
      this.particles.push({ mesh: puff, vel, grow: 1.5, life: 0.55, maxLife: 0.55 });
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
    const a = this.animals.find((x) => x.id === animalId && x.alive);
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
      .filter((a) => a.alive)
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

    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, Math.min(1, dt * 7.5));
    this.recoilKickZ = THREE.MathUtils.lerp(this.recoilKickZ, 0, Math.min(1, dt * 10));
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
      const idleBob = Math.sin(performance.now() * 0.0024) * 0.0055;
      const reloadTilt = Math.sin(this.reloadAnim * Math.PI) * 0.34;
      this.rifleModelInner.position.z = -0.58 + this.recoilKickZ;
      this.rifleModelInner.position.y = -0.3 + idleBob - reloadTilt * 0.14;
      this.rifleModelInner.rotation.x = this.recoilPitch * 1.45 + reloadTilt * 0.45;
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
      const bc = this.bulletCam;
      // Wide cinematic Bullet-Cam FOV so spinning bullet, Mach rings, and FLIR target compose cleanly!
      this.camera.fov = 46;
      this.camera.updateProjectionMatrix();

      const p = Math.min(1, bc.elapsed / bc.duration);
      const flightP = Math.min(1, p / 0.64);
      if (bc.slugMesh) {
        bc.slugMesh.position.lerpVectors(bc.bulletStart, bc.targetPos, flightP);
        bc.slugMesh.rotateY(dt * 42);
        bc.slugMesh.visible = flightP < 0.96;
        if (flightP < 0.9 && bc.elapsed - bc.lastRingAt > 0.075) {
          bc.lastRingAt = bc.elapsed;
          this._spawnMachRing(bc.slugMesh.position, bc.flightDir);
        }
      }
      if (!bc.impactSpawned && flightP >= 0.88) {
        bc.impactSpawned = true;
        this._spawnArcadeHitBurst(bc.targetPos, bc.isCrit, bc.isLegend);
      }

      const slugPos = bc.slugMesh ? bc.slugMesh.position : bc.targetPos;
      if (flightP < 0.95) {
        const camOffset = this._tmpVec
          .copy(bc.flightDir)
          .multiplyScalar(-3.2)
          .addScaledVector(bc.sideDir, 1.35)
          .add(new THREE.Vector3(0, 0.65, 0));
        this.camera.position.copy(slugPos).add(camOffset);
        const lookAhead = this._tmpVec2.copy(slugPos).lerp(bc.targetPos, 0.45);
        this.camera.lookAt(lookAhead);
      } else {
        const easeOut = (p - 0.64) / 0.36;
        const holdPos = this._tmpVec
          .copy(bc.targetPos)
          .addScaledVector(bc.flightDir, -8.5)
          .addScaledVector(bc.sideDir, 2.4)
          .add(new THREE.Vector3(0, 2.3, 0));
        this.camera.position.lerpVectors(holdPos, bc.startPos, easeOut * easeOut);
        this.camera.lookAt(bc.targetPos);
      }
      return;
    }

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
    const worldDt = dt * (this.bulletCam ? 0.24 : timeScale);
    this.envTime += worldDt;

    // Update atmospheric sky clouds, Fresnel lake waves, wind-swaying grass & God-rays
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

    // Gentle tree wind sway
    const windStr = 0.012 + Math.abs(windX) * 0.008;
    for (let i = 0; i < this.swayTrees.length; i++) {
      const tr = this.swayTrees[i];
      tr.obj.rotation.z = tr.baseRotZ + Math.sin(this.envTime * 1.45 + tr.phase) * windStr;
    }

    // Update bullet cam timer
    if (this.bulletCam) {
      this.bulletCam.elapsed += dt;
      if (this.bulletCam.elapsed >= this.bulletCam.duration) {
        if (this.bulletCam.slugMesh) this.fxGroup.remove(this.bulletCam.slugMesh);
        this.bulletCam = null;
      }
    }

    // Animate organic animals (2-joint gallop, breathing, ear twitches, contact shadow sync)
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

      if (a.haloMesh) a.haloMesh.rotation.z += worldDt * 2.2;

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
        a.bodyGroup.rotation.z = -0.22; // Graceful banking into turn!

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

      // Ground animal AI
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

      const moveSpeed = a.state === 'flee' ? a.species.fleeSpeed : a.state === 'walk' ? a.species.speed : 0;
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
        if (Math.hypot(nx + 26, nz + 10) < 18) {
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

      // 2-Joint Anatomical Stride + Breathing + Ear Twitches + Ground Contact Shadow
      const breath = 1.0 + Math.sin(this.envTime * 2.6 + a.id) * 0.022;
      a.bodyGroup.scale.set(1, breath, 1);

      if (moveSpeed > 0) {
        const strideRate = a.state === 'flee' ? 14.5 : 8.0;
        a.animPhase += worldDt * strideRate;
        const amp = a.state === 'flee' ? 0.62 : 0.38;
        for (const l of a.legs) {
          const swing = Math.sin(a.animPhase + l.phase);
          l.pivot.rotation.x = swing * amp;
          if (l.kneePivot) {
            // Bend knee naturally during lift phase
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

    // Ambient atmosphere particles update (Blizzard / Fireflies / Savanna Dust / Pollen)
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

    // FX particles & bullet trails
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.gravity) p.vel.y -= p.gravity * dt;
      if (p.grow) {
        const s = Math.max(0.05, p.mesh.scale.x + p.grow * dt);
        p.mesh.scale.setScalar(s);
      }
      if (p.mesh.material && p.mesh.material.transparent) {
        p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.92);
      }
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.bulletTrails.length - 1; i >= 0; i--) {
      const b = this.bulletTrails[i];
      b.life -= dt;
      b.mesh.material.opacity = Math.max(0, (b.life / b.maxLife) * 0.72);
      if (b.life <= 0) {
        this.fxGroup.remove(b.mesh);
        this.bulletTrails.splice(i, 1);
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
