import * as THREE from './lib/three.module.min.js';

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
    skyTop: 0x257be8,
    skyBottom: 0xbdeeff,
    fogColor: 0x9cd8ec,
    fogNear: 70,
    fogFar: 240,
    sunColor: 0xfff8dc,
    sunIntensity: 1.85,
    ambientColor: 0x8cc9d4,
    ambientIntensity: 0.88,
    groundColor: 0x4ca356,
    groundAccent: 0x317a40,
    waterColor: 0x1ea8b8,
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
    skyTop: 0xc44b2b,
    skyBottom: 0xffd27a,
    fogColor: 0xe89b55,
    fogNear: 55,
    fogFar: 210,
    sunColor: 0xffb347,
    sunIntensity: 1.65,
    ambientColor: 0x995838,
    ambientIntensity: 0.68,
    groundColor: 0xb88b3a,
    groundAccent: 0x926825,
    waterColor: 0x3c8f99,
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
    skyTop: 0x5282b8,
    skyBottom: 0xe5f3ff,
    fogColor: 0xcbe0f2,
    fogNear: 48,
    fogFar: 195,
    sunColor: 0xf4f9ff,
    sunIntensity: 1.45,
    ambientColor: 0x8eaac9,
    ambientIntensity: 0.82,
    groundColor: 0xe8f1f8,
    groundAccent: 0xbcd1e3,
    waterColor: 0x62a8cc,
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
    skyTop: 0x031110,
    skyBottom: 0x0d2b24,
    fogColor: 0x08221b,
    fogNear: 40,
    fogFar: 175,
    sunColor: 0x7ef7b8,
    sunIntensity: 0.85,
    ambientColor: 0x266349,
    ambientIntensity: 0.72,
    groundColor: 0x16382b,
    groundAccent: 0x0d241b,
    waterColor: 0x0e473a,
    nightVision: true,
    snow: false,
    animals: ['wolf', 'fox', 'golden_deer'],
    desc: '야간 투시·열화상 스코프로 어둠 속 늑대와 전설의 황금 사슴을 포착하세요!'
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
    scale: 0.95,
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
    scale: 1.05,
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
    scale: 1.18,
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
    scale: 1.12,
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
    scale: 1.24,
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
    scale: 1.15,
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
    scale: 1.25,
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
    scale: 1.35,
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
    scale: 1.38,
    flying: false,
    colorHex: '#ffd84d',
    desc: '별빛 뿔을 빛내며 밤 계곡에 나타나는 전설의 보스!'
  }
};

function terrainHeight(x, z, stageId) {
  // Shooter stands near (0, y, 58) looking toward -Z (range 25m to 135m)
  const distFromCenter = Math.hypot(x * 0.85, (z + 18) * 0.9);
  let h = Math.sin(x * 0.045) * Math.cos(z * 0.04) * 2.1 + Math.sin((x + z) * 0.025) * 1.4;
  // Gentle valley bowl so animals at z in [-75, 22] are clearly visible from elevated blind at z=58
  if (z > 32) {
    h += (z - 32) * 0.14;
  }
  if (z < -68) {
    h += (-68 - z) * 0.42;
  }
  if (Math.abs(x) > 58) {
    h += (Math.abs(x) - 58) * 0.32;
  }
  if (stageId === 'alpine') {
    h *= 1.38;
    h += Math.sin(x * 0.09) * 0.8;
  } else if (stageId === 'savanna') {
    h *= 0.62;
  }
  // Flatten lake basin in forest/savanna/alpine near (-26, -12)
  const lakeDist = Math.hypot(x + 26, z + 10);
  if (lakeDist < 22) {
    const t = 1 - lakeDist / 22;
    h -= t * t * 2.4;
  }
  if (distFromCenter < 12) {
    h *= 0.7;
  }
  return h;
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.06,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    flatShading: opts.flatShading ?? true
  });
}

function buildArticulatedAnimal(speciesId, thermalBoost = false) {
  const sp = ANIMAL_SPECIES[speciesId] || ANIMAL_SPECIES.deer;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const legs = [];
  const wings = [];
  let headPivot = null;
  let tailPivot = null;
  let haloMesh = null;

  const emissiveTint = thermalBoost
    ? (speciesId === 'golden_deer' ? 0xffd000 : 0xff7b29)
    : (speciesId === 'golden_deer' ? 0xffb700 : 0x000000);
  const emissivePower = thermalBoost
    ? (speciesId === 'golden_deer' ? 0.95 : 0.72)
    : (speciesId === 'golden_deer' ? 0.55 : 0.0);

  const mat = (hex, extra = {}) =>
    makeMat(hex, {
      emissive: extra.emissive ?? emissiveTint,
      emissiveIntensity: extra.emissiveIntensity ?? emissivePower,
      metalness: extra.metalness ?? (speciesId === 'golden_deer' ? 0.55 : 0.08),
      roughness: extra.roughness ?? (speciesId === 'golden_deer' ? 0.25 : 0.75)
    });

  const addLeg = (x, y, z, w, h, d, material, phase) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.55, w * 0.42, h * 0.56, 6), material);
    upper.position.y = -h * 0.28;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.32, h * 0.48, 6), material);
    lower.position.y = -h * 0.76;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, h * 0.14, d * 0.95), mat(0x232020));
    hoof.position.y = -h * 0.98;
    pivot.add(upper, lower, hoof);
    bodyGroup.add(pivot);
    legs.push({ pivot, phase });
  };

  if (speciesId === 'eagle') {
    const bodyM = mat(0x5c3a1e);
    const headM = mat(0xf6f2e8);
    const beakM = mat(0xffbe2e);
    const wingM = mat(0x472a14);
    const tipM = mat(0x2b190c);

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.75, 7), bodyM);
    torso.rotation.x = Math.PI * 0.5;
    bodyGroup.add(torso);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.1, 0.88);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 7), headM);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 5), beakM);
    beak.rotation.x = Math.PI * 0.55;
    beak.position.set(0, -0.04, 0.36);
    headPivot.add(head, beak);
    const eyeM = makeMat(0x111111, { roughness: 0.1, metalness: 0.8 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), eyeM);
      eye.position.set(s * 0.21, 0.08, 0.2);
      headPivot.add(eye);
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.88);
    const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.65), headM);
    tailFan.position.z = -0.25;
    tailPivot.add(tailFan);
    bodyGroup.add(tailPivot);

    for (const side of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(side * 0.32, 0.12, 0.15);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.68), wingM);
      inner.position.set(side * 0.72, 0, -0.04);
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.48), tipM);
      outer.position.set(side * 1.9, -0.04, -0.14);
      outer.rotation.y = side * -0.18;
      wp.add(inner, outer);
      bodyGroup.add(wp);
      wings.push({ pivot: wp, side });
    }
  } else if (speciesId === 'rabbit') {
    const fur = mat(0xd8cab8);
    const belly = mat(0xf4efe6);
    const pink = mat(0xe89ca8);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 7), fur);
    torso.scale.set(0.85, 0.9, 1.25);
    torso.position.set(0, 0.56, 0);
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 7, 6), belly);
    chest.position.set(0, 0.48, 0.25);
    bodyGroup.add(chest);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.88, 0.48);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 7), fur);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), pink);
    nose.position.set(0, -0.03, 0.29);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.48, 4, 6), fur);
      ear.position.set(s * 0.13, 0.42, -0.05);
      ear.rotation.z = s * -0.14;
      ear.rotation.x = -0.18;
      headPivot.add(ear);
    }
    headPivot.add(head, nose);
    const eyeM = makeMat(0x141414, { roughness: 0.1, metalness: 0.8 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 5), eyeM);
      eye.position.set(s * 0.17, 0.08, 0.22);
      headPivot.add(eye);
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.58, -0.6);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), belly);
    tailPivot.add(puff);
    bodyGroup.add(tailPivot);

    addLeg(-0.22, 0.42, 0.28, 0.14, 0.42, 0.18, fur, 0);
    addLeg(0.22, 0.42, 0.28, 0.14, 0.42, 0.18, fur, 0.2);
    addLeg(-0.26, 0.44, -0.3, 0.2, 0.44, 0.28, fur, Math.PI);
    addLeg(0.26, 0.44, -0.3, 0.2, 0.44, 0.28, fur, Math.PI + 0.2);
  } else if (speciesId === 'fox' || speciesId === 'wolf') {
    const isWolf = speciesId === 'wolf';
    const mainM = mat(isWolf ? 0x86929e : 0xe36b2b);
    const lightM = mat(isWolf ? 0xd4dce3 : 0xf7eee2);
    const darkM = mat(isWolf ? 0x353c45 : 0x2b221e);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.55, 8), mainM);
    torso.rotation.x = Math.PI * 0.5;
    torso.position.set(0, 0.92, 0);
    bodyGroup.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 7), lightM);
    chest.position.set(0, 0.94, 0.64);
    bodyGroup.add(chest);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.18, 0.85);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.45, 7), mainM);
    neck.rotation.x = 0.55;
    neck.position.set(0, -0.12, -0.1);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 7), mainM);
    skull.scale.set(0.95, 0.9, 1.15);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.46, 6), lightM);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.06, 0.42);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), darkM);
    nose.position.set(0, -0.04, 0.65);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 5), mainM);
      ear.position.set(s * 0.19, 0.32, -0.04);
      ear.rotation.z = s * -0.15;
      headPivot.add(ear);
    }
    headPivot.add(neck, skull, snout, nose);
    const eyeM = makeMat(isWolf ? 0xfacc15 : 0x1a1410, { roughness: 0.15, emissive: isWolf ? 0x6b5608 : 0x000000, emissiveIntensity: 0.45 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), eyeM);
      eye.position.set(s * 0.18, 0.09, 0.26);
      headPivot.add(eye);
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.96, -0.78);
    const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.92, 7), mainM);
    tailMain.rotation.x = -Math.PI * 0.68;
    tailMain.position.set(0, -0.14, -0.38);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), lightM);
    tailTip.position.set(0, -0.3, -0.76);
    tailPivot.add(tailMain, tailTip);
    bodyGroup.add(tailPivot);

    const legH = isWolf ? 0.88 : 0.78;
    addLeg(-0.25, legH, 0.54, 0.14, legH, 0.15, darkM, 0);
    addLeg(0.25, legH, 0.54, 0.14, legH, 0.15, darkM, Math.PI);
    addLeg(-0.25, legH, -0.54, 0.15, legH, 0.16, darkM, Math.PI);
    addLeg(0.25, legH, -0.54, 0.15, legH, 0.16, darkM, 0);
  } else if (speciesId === 'boar') {
    const fur = mat(0x5a4334);
    const crest = mat(0x2f231b);
    const tuskM = mat(0xf6f0de);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 9, 7), fur);
    torso.scale.set(0.88, 0.92, 1.48);
    torso.position.set(0, 0.84, 0);
    bodyGroup.add(torso);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.25), crest);
    mane.position.set(0, 1.4, 0.08);
    bodyGroup.add(mane);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.9, 0.85);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.86, 7), fur);
    head.rotation.x = Math.PI * 0.55;
    head.position.set(0, -0.04, 0.28);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.15, 7), crest);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.1, 0.72);
    for (const s of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 5), tuskM);
      tusk.position.set(s * 0.2, -0.06, 0.52);
      tusk.rotation.z = s * -0.45;
      tusk.rotation.x = -0.3;
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.08), crest);
      ear.position.set(s * 0.24, 0.28, -0.02);
      headPivot.add(tusk, ear);
    }
    headPivot.add(head, snout);
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.92, -0.88);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.45, 5), crest);
    tail.rotation.x = -0.5;
    tail.position.set(0, -0.16, -0.12);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    addLeg(-0.34, 0.62, 0.48, 0.18, 0.62, 0.18, crest, 0);
    addLeg(0.34, 0.62, 0.48, 0.18, 0.62, 0.18, crest, Math.PI);
    addLeg(-0.34, 0.62, -0.48, 0.18, 0.62, 0.18, crest, Math.PI);
    addLeg(0.34, 0.62, -0.48, 0.18, 0.62, 0.18, crest, 0);
  } else if (speciesId === 'lion') {
    const coat = mat(0xdca746);
    const maneM = mat(0x7c4318);
    const muzzleM = mat(0xf2d9a2);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.85, 8), coat);
    torso.rotation.x = Math.PI * 0.5;
    torso.position.set(0, 1.08, 0);
    bodyGroup.add(torso);

    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.56, 8, 7), coat);
    shoulders.position.set(0, 1.12, 0.68);
    bodyGroup.add(shoulders);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.32, 1.02);
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), maneM);
    mane.scale.set(1.0, 1.08, 0.85);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 7), coat);
    face.position.set(0, -0.02, 0.24);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), muzzleM);
    snout.position.set(0, -0.1, 0.48);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), coat);
      ear.position.set(s * 0.3, 0.32, 0.12);
      headPivot.add(ear);
    }
    headPivot.add(mane, face, snout);
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.06, -0.92);
    const tailStick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.95, 5), coat);
    tailStick.rotation.x = -0.8;
    tailStick.position.set(0, -0.28, -0.35);
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), maneM);
    tuft.position.set(0, -0.58, -0.72);
    tailPivot.add(tailStick, tuft);
    bodyGroup.add(tailPivot);

    addLeg(-0.32, 0.95, 0.64, 0.2, 0.95, 0.2, coat, 0);
    addLeg(0.32, 0.95, 0.64, 0.2, 0.95, 0.2, coat, Math.PI);
    addLeg(-0.32, 0.95, -0.64, 0.2, 0.95, 0.2, coat, Math.PI);
    addLeg(0.32, 0.95, -0.64, 0.2, 0.95, 0.2, coat, 0);
  } else if (speciesId === 'bear') {
    const fur = mat(0x5b3b24);
    const snoutM = mat(0x8c6343);
    const darkM = mat(0x2a1b10);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.76, 9, 8), fur);
    torso.scale.set(0.95, 0.98, 1.48);
    torso.position.set(0, 1.18, 0);
    bodyGroup.add(torso);

    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 7), fur);
    hump.position.set(0, 1.42, 0.52);
    bodyGroup.add(hump);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.38, 1.05);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 7), fur);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.38, 7), snoutM);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, -0.1, 0.44);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), darkM);
    nose.position.set(0, -0.07, 0.63);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), fur);
      ear.position.set(s * 0.32, 0.36, -0.04);
      headPivot.add(ear);
    }
    headPivot.add(skull, snout, nose);
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.12, -1.06);
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), fur);
    tailPivot.add(nub);
    bodyGroup.add(tailPivot);

    addLeg(-0.46, 0.92, 0.62, 0.28, 0.92, 0.28, fur, 0);
    addLeg(0.46, 0.92, 0.62, 0.28, 0.92, 0.28, fur, Math.PI);
    addLeg(-0.46, 0.92, -0.62, 0.28, 0.92, 0.28, fur, Math.PI);
    addLeg(0.46, 0.92, -0.62, 0.28, 0.92, 0.28, fur, 0);
  } else {
    // deer, gazelle, golden_deer
    const isGolden = speciesId === 'golden_deer';
    const isGazelle = speciesId === 'gazelle';
    const coat = mat(isGolden ? 0xffcf40 : isGazelle ? 0xd99e57 : 0xb46d3b);
    const belly = mat(isGolden ? 0xfff5be : 0xf2e7d5);
    const antlerM = mat(isGolden ? 0xfff2a6 : isGazelle ? 0x2e2925 : 0xd8c9ae, {
      emissive: isGolden ? 0xffd700 : emissiveTint,
      emissiveIntensity: isGolden ? 1.15 : emissivePower * 0.6
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 1.65, 8), coat);
    torso.rotation.x = Math.PI * 0.5;
    torso.position.set(0, 1.26, 0);
    bodyGroup.add(torso);

    const underside = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 1.25), belly);
    underside.position.set(0, 1.0, 0);
    bodyGroup.add(underside);

    // Subtle spots on forest deer
    if (speciesId === 'deer') {
      const spotM = mat(0xf6ead6);
      for (const [sx, sz] of [[-0.25, 0.2], [0.26, -0.1], [-0.22, -0.35], [0.24, 0.35], [0, -0.25]]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 5), spotM);
        dot.position.set(sx, 1.56, sz);
        bodyGroup.add(dot);
      }
    }

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.48, 0.72);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.85, 7), coat);
    neck.rotation.x = 0.28;
    neck.position.set(0, 0.32, 0.12);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 7), coat);
    skull.scale.set(0.88, 0.9, 1.25);
    skull.position.set(0, 0.72, 0.28);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), belly);
    snout.rotation.x = Math.PI * 0.52;
    snout.position.set(0, 0.68, 0.56);
    headPivot.add(neck, skull, snout);
    const deerEyeM = makeMat(isGolden ? 0xffffff : 0x121212, { roughness: 0.1, emissive: isGolden ? 0xfff5a8 : 0x000000, emissiveIntensity: isGolden ? 0.9 : 0 });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 5), deerEyeM);
      eye.position.set(s * 0.18, 0.78, 0.4);
      headPivot.add(eye);
    }

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), coat);
      ear.position.set(s * 0.22, 0.92, 0.16);
      ear.rotation.z = s * -0.55;
      headPivot.add(ear);

      if (isGazelle) {
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.62, 5), antlerM);
        horn.position.set(s * 0.14, 1.12, 0.16);
        horn.rotation.x = -0.35;
        horn.rotation.z = s * -0.18;
        headPivot.add(horn);
      } else {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, isGolden ? 0.95 : 0.7, 5), antlerM);
        stem.position.set(s * 0.18, isGolden ? 1.24 : 1.12, 0.2);
        stem.rotation.z = s * -0.42;
        stem.rotation.x = -0.15;
        const fork1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, isGolden ? 0.56 : 0.4, 5), antlerM);
        fork1.position.set(s * 0.34, isGolden ? 1.48 : 1.32, 0.32);
        fork1.rotation.z = s * -0.1;
        fork1.rotation.x = 0.45;
        const fork2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, isGolden ? 0.48 : 0.32, 5), antlerM);
        fork2.position.set(s * 0.46, isGolden ? 1.56 : 1.36, 0.12);
        fork2.rotation.z = s * -0.65;
        headPivot.add(stem, fork1, fork2);
      }
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.3, -0.82);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 5), belly);
    tail.rotation.x = -0.9;
    tail.position.set(0, -0.06, -0.1);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    const legH = 1.12;
    addLeg(-0.24, legH, 0.58, 0.13, legH, 0.14, coat, 0);
    addLeg(0.24, legH, 0.58, 0.13, legH, 0.14, coat, Math.PI);
    addLeg(-0.24, legH, -0.58, 0.14, legH, 0.15, coat, Math.PI);
    addLeg(0.24, legH, -0.58, 0.14, legH, 0.15, coat, 0);

    if (isGolden) {
      const ringGeo = new THREE.TorusGeometry(1.15, 0.045, 6, 20);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.72 });
      haloMesh = new THREE.Mesh(ringGeo, ringMat);
      haloMesh.rotation.x = Math.PI * 0.5;
      haloMesh.position.y = 0.25;
      root.add(haloMesh);
    }
  }

  // Invisible generous arcade hit colliders (Crit = head/chest star zone, Body = torso)
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const isFlying = sp.flying;
  const critHit = new THREE.Mesh(
    new THREE.SphereGeometry(isFlying ? 0.82 : 0.78, 8, 6),
    hitMat
  );
  critHit.position.set(0, isFlying ? 0.1 : (speciesId === 'rabbit' ? 0.85 : 1.55), isFlying ? 0.55 : 0.72);
  critHit.userData.hitZone = 'crit';
  bodyGroup.add(critHit);

  const bodyHit = new THREE.Mesh(
    new THREE.BoxGeometry(isFlying ? 3.5 : 1.6, isFlying ? 1.05 : 1.65, isFlying ? 2.3 : 2.55),
    hitMat
  );
  bodyHit.position.set(0, isFlying ? 0.05 : 0.98, 0);
  bodyHit.userData.hitZone = 'body';
  bodyGroup.add(bodyHit);

  root.scale.setScalar(sp.scale);
  return { root, bodyGroup, legs, wings, headPivot, tailPivot, haloMesh, critHit, bodyHit };
}

export class SniperWorld3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.performanceLow = false;
    this.stageConfig = STAGE_CONFIGS[0];
    this.thermalActive = false;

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
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 420);
    this.scene.add(this.camera);

    // Shooter vantage point overlooking the hunting valley
    this.baseCamPos = new THREE.Vector3(0, 6.2, 58);
    this.camera.position.copy(this.baseCamPos);
    this.yaw = 0; // radians, 0 looks straight -Z
    this.pitch = -0.05;
    this.targetFov = 58;
    this.recoilPitch = 0;
    this.recoilKickZ = 0;
    this.boltAnim = 0; // 0..1 bolt cycle animation
    this.reloadAnim = 0; // 0..1 reload tilt animation
    this.muzzleFlashTimer = 0;
    this.swayOffset = { x: 0, y: 0 };

    // Groups
    this.envGroup = new THREE.Group();
    this.animalGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.animalGroup, this.fxGroup);

    this.animals = [];
    this.hitColliders = [];
    this.particles = [];
    this.bulletTrails = [];
    this.shellCasings = [];
    this.ambientParticles = null;
    this.nextAnimalId = 1;

    // Bullet cam state
    this.bulletCam = null;

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xbce8ff, 0x3b593a, 0.85);
    this.dirLight = new THREE.DirectionalLight(0xfff5d6, 1.5);
    this.dirLight.position.set(42, 68, 36);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 220;
    const d = 95;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.hemiLight, this.dirLight);

    // 3D Sniper Rifle Viewmodel (attached to camera, shown in 1x mode)
    this.rifleGroup = new THREE.Group();
    this.camera.add(this.rifleGroup);
    this._buildRifleViewmodel('classic');

    this.raycaster = new THREE.Raycaster();
    this._tmpVec = new THREE.Vector3();
    this._tmpVec2 = new THREE.Vector3();

    this.loadStage('forest');
    this.resize();
  }

  setPerformanceMode(low) {
    this.performanceLow = !!low;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.0 : 1.5));
    this.renderer.shadowMap.enabled = !low;
  }

  resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _buildRifleViewmodel(weaponId) {
    while (this.rifleGroup.children.length) {
      this.rifleGroup.remove(this.rifleGroup.children[0]);
    }
    const palettes = {
      classic: { stock: 0x7c4a26, grip: 0x4b2a14, barrel: 0x2a313b, accent: 0xcbd5e1, suppressor: false, muzzleFlash: 0xffd25a },
      sport: { stock: 0x1d4ed8, grip: 0x1e293b, barrel: 0x1f2937, accent: 0x38bdf8, suppressor: false, muzzleFlash: 0x93c5fd },
      stealth: { stock: 0x223026, grip: 0x141b16, barrel: 0x12161b, accent: 0x4ade80, suppressor: true, muzzleFlash: 0x4ade80 },
      semi: { stock: 0x3f3f46, grip: 0x18181b, barrel: 0x1c1f24, accent: 0xf59e0b, suppressor: false, muzzleFlash: 0xfbbf24 },
      thermal: { stock: 0x161c2b, grip: 0x0b101b, barrel: 0x0f172a, accent: 0x22d3ee, suppressor: true, muzzleFlash: 0x22d3ee }
    };
    const p = palettes[weaponId] || palettes.classic;
    const stockM = makeMat(p.stock, { roughness: 0.5, metalness: 0.28 });
    const gripM = makeMat(p.grip, { roughness: 0.72, metalness: 0.15 });
    const barrelM = makeMat(p.barrel, { roughness: 0.3, metalness: 0.78 });
    const accentM = makeMat(p.accent, { roughness: 0.24, metalness: 0.75 });
    const glassM = makeMat(0x22d3ee, { roughness: 0.08, metalness: 0.9, emissive: 0x083344, emissiveIntensity: 0.65 });

    const g = new THREE.Group();
    // Buttstock + cheek riser + receiver
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.145, 0.68), stockM);
    stock.position.set(0, -0.025, 0.18);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.26), gripM);
    cheek.position.set(0, 0.06, 0.34);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.115, 0.44), barrelM);
    receiver.position.set(0, 0.025, -0.14);
    const forend = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.52), stockM);
    forend.position.set(0, -0.01, -0.52);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.16, 0.14), gripM);
    mag.position.set(0, -0.12, -0.18);
    mag.rotation.x = 0.12;

    // Heavy fluted barrel + Picatinny rail + folded bipod
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.029, 1.12, 10), barrelM);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.042, -0.68);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.42), accentM);
    rail.position.set(0, 0.088, -0.16);

    for (const s of [-1, 1]) {
      const bipod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 6), barrelM);
      bipod.rotation.x = Math.PI * 0.5;
      bipod.position.set(s * 0.048, -0.042, -0.78);
      g.add(bipod);
    }

    // Tactical Optical Scope (tube + bells + lens + twin mounts)
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), barrelM);
    scopeTube.rotation.x = Math.PI * 0.5;
    scopeTube.position.set(0, 0.138, -0.12);
    const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.14, 10), barrelM);
    scopeFront.rotation.x = Math.PI * 0.5;
    scopeFront.position.set(0, 0.138, -0.36);
    const scopeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.11, 10), barrelM);
    scopeRear.rotation.x = Math.PI * 0.5;
    scopeRear.position.set(0, 0.138, 0.11);
    const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), glassM);
    scopeLens.position.set(0, 0.138, 0.167);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.035, 8), accentM);
    turret.position.set(0, 0.175, -0.12);
    for (const rz of [-0.24, -0.02]) {
      const mount = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 6, 12), accentM);
      mount.position.set(0, 0.138, rz);
      g.add(mount);
    }

    // Animated Bolt Handle Pivot
    const boltPivot = new THREE.Group();
    boltPivot.position.set(0.04, 0.042, -0.02);
    const boltRod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.11, 6), accentM);
    boltRod.rotation.z = -Math.PI * 0.44;
    boltRod.position.set(0.045, -0.012, 0);
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), accentM);
    boltKnob.position.set(0.098, -0.026, 0);
    boltPivot.add(boltRod, boltKnob);
    this.boltPivot = boltPivot;

    g.add(stock, cheek, receiver, forend, mag, barrel, rail, scopeTube, scopeFront, scopeRear, scopeLens, turret, boltPivot);

    // Muzzle brake or Suppressor + Muzzle Flash Star
    if (p.suppressor) {
      const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.34, 10), barrelM);
      sup.rotation.x = Math.PI * 0.5;
      sup.position.set(0, 0.042, -1.26);
      const supRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 12), accentM);
      supRing.position.set(0, 0.042, -1.14);
      g.add(sup, supRing);
    } else {
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.046, 0.11), accentM);
      brake.position.set(0, 0.042, -1.22);
      g.add(brake);
    }

    const flashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(p.suppressor ? 0.065 : 0.145, 0),
      new THREE.MeshBasicMaterial({ color: p.muzzleFlash, transparent: true, opacity: 0.92 })
    );
    flashMesh.scale.set(1.1, 1.1, 2.2);
    flashMesh.position.set(0, 0.042, p.suppressor ? -1.46 : -1.34);
    flashMesh.visible = false;
    g.add(flashMesh);
    this.muzzleFlashMesh = flashMesh;

    g.position.set(0.32, -0.31, -0.6);
    g.rotation.y = 0.045;
    this.rifleGroup.add(g);
    this.rifleModelInner = g;
  }

  setWeaponVisual(weaponId, thermalOverride = false) {
    this._buildRifleViewmodel(weaponId);
    const shouldThermal = thermalOverride || this.stageConfig.nightVision;
    if (shouldThermal !== this.thermalActive) {
      this.thermalActive = shouldThermal;
      this._refreshAnimalThermalMaterials();
    }
  }

  _refreshAnimalThermalMaterials() {
    for (const a of this.animals) {
      const isGolden = a.speciesId === 'golden_deer';
      const em = this.thermalActive ? (isGolden ? 0xffe042 : 0xff7b29) : (isGolden ? 0xffb700 : 0x000000);
      const ei = this.thermalActive ? (isGolden ? 1.05 : 0.78) : (isGolden ? 0.55 : 0.0);
      a.bodyGroup.traverse((obj) => {
        if (obj.isMesh && obj.material && obj.material.emissive && obj.material.visible !== false) {
          obj.material.emissive.setHex(em);
          obj.material.emissiveIntensity = ei;
        }
      });
    }
  }

  setRifleVisible(visible) {
    this.rifleGroup.visible = visible;
  }

  loadStage(stageId, thermalOverride = false) {
    const cfg = STAGE_CONFIGS.find((s) => s.id === stageId) || STAGE_CONFIGS[0];
    this.stageConfig = cfg;
    this.thermalActive = cfg.nightVision || thermalOverride;

    // Clear previous environment & animals
    while (this.envGroup.children.length) this.envGroup.remove(this.envGroup.children[0]);
    this.clearAnimals();
    this.clearFX();

    // Sky & Fog
    this.scene.background = new THREE.Color(cfg.skyBottom);
    this.scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);

    this.hemiLight.color.setHex(cfg.skyTop);
    this.hemiLight.groundColor.setHex(cfg.groundAccent);
    this.hemiLight.intensity = cfg.ambientIntensity;
    this.dirLight.color.setHex(cfg.sunColor);
    this.dirLight.intensity = cfg.sunIntensity;
    this.dirLight.position.set(cfg.id === 'savanna' ? -55 : 42, cfg.id === 'savanna' ? 26 : 68, cfg.id === 'savanna' ? -70 : 36);

    // Sky dome gradient
    const skyGeo = new THREE.SphereGeometry(290, 20, 14);
    const pos = skyGeo.attributes.position;
    const colors = [];
    const topC = new THREE.Color(cfg.skyTop);
    const botC = new THREE.Color(cfg.skyBottom);
    const tmpC = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp((y + 30) / 230, 0, 1);
      tmpC.copy(botC).lerp(topC, Math.pow(t, 0.72));
      colors.push(tmpC.r, tmpC.g, tmpC.b);
    }
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const skyMesh = new THREE.Mesh(
      skyGeo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
    );
    this.envGroup.add(skyMesh);

    // Sun / Moon disc
    const orbColor = cfg.nightVision ? 0xb5ffd9 : (cfg.id === 'savanna' ? 0xffe07a : 0xfffce0);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.id === 'savanna' ? 14 : 9, 14, 12),
      new THREE.MeshBasicMaterial({ color: orbColor, fog: false })
    );
    orb.position.set(cfg.id === 'savanna' ? -68 : 55, cfg.id === 'savanna' ? 32 : 88, -190);
    this.envGroup.add(orb);

    // Terrain mesh
    const terrGeo = new THREE.PlaneGeometry(250, 250, 48, 48);
    terrGeo.rotateX(-Math.PI * 0.5);
    const tp = terrGeo.attributes.position;
    const tColors = [];
    const gBase = new THREE.Color(cfg.groundColor);
    const gAcc = new THREE.Color(cfg.groundAccent);
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      const y = terrainHeight(x, z, cfg.id);
      tp.setY(i, y);
      const mix = THREE.MathUtils.clamp((y + 3) / 14 + (Math.sin(x * 0.13) * 0.12), 0, 1);
      tmpC.copy(gAcc).lerp(gBase, mix);
      tColors.push(tmpC.r, tmpC.g, tmpC.b);
    }
    terrGeo.setAttribute('color', new THREE.Float32BufferAttribute(tColors, 3));
    terrGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      terrGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02, flatShading: true })
    );
    terrain.receiveShadow = true;
    this.envGroup.add(terrain);

    // Shimmering lake / pond
    const lake = new THREE.Mesh(
      new THREE.CircleGeometry(20, 20),
      new THREE.MeshStandardMaterial({
        color: cfg.waterColor,
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88
      })
    );
    lake.rotation.x = -Math.PI * 0.5;
    lake.position.set(-26, -0.85, -10);
    this.envGroup.add(lake);

    // Distant mountain ring
    const mtnMat = makeMat(cfg.id === 'alpine' ? 0xd9e9f7 : cfg.nightVision ? 0x0c2920 : cfg.id === 'savanna' ? 0x995335 : 0x3b6959);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const rad = 128 + (i % 3) * 14;
      const mx = Math.cos(angle) * rad;
      const mz = Math.sin(angle) * rad - 10;
      const mh = 26 + ((i * 19) % 24);
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(26 + (i % 4) * 5, mh, 6), mtnMat);
      mtn.position.set(mx, mh * 0.42 - 2, mz);
      this.envGroup.add(mtn);
    }

    // Trees & Rocks (carefully keeping the main sightline corridor open so animals are easy to spot!)
    this._populateNatureProps(cfg);

    // Ambient particles (snow in alpine, fireflies in night, gentle clouds/pollen in day)
    this._buildAmbientParticles(cfg);

    // Reset aim
    const standY = terrainHeight(0, 58, cfg.id);
    this.baseCamPos.set(0, standY + 4.4, 58);
    this.camera.position.copy(this.baseCamPos);
    this.yaw = 0;
    this.pitch = -0.06;
  }

  _populateNatureProps(cfg) {
    const trunkM = makeMat(cfg.id === 'savanna' ? 0x5c3c24 : 0x4f3524);
    const leafHex = cfg.id === 'savanna' ? 0x627a2d : cfg.id === 'alpine' ? 0x2a5449 : cfg.nightVision ? 0x164a38 : 0x226b3f;
    const leafM = makeMat(leafHex);
    const snowCapM = makeMat(0xf0f8ff);
    const rockM = makeMat(cfg.id === 'savanna' ? 0x9c6745 : cfg.id === 'alpine' ? 0x7a8a99 : cfg.nightVision ? 0x1e4035 : 0x687378);

    // Deterministic pseudo-random for reproducible scenic layout
    let seed = cfg.difficulty * 9301 + 49297;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const treeCount = this.performanceLow ? 34 : 58;
    for (let i = 0; i < treeCount; i++) {
      const x = (rand() - 0.5) * 145;
      const z = -88 + rand() * 124;
      // Keep foreground camera & lake center clear
      if (z > 32 && Math.abs(x) < 18) continue;
      if (Math.hypot(x + 26, z + 10) < 21) continue;
      // Keep central meadow sparser so players see wildlife clearly
      if (Math.abs(x) < 18 && z > -24 && z < 16 && rand() < 0.72) continue;

      const y = terrainHeight(x, z, cfg.id);
      const tree = new THREE.Group();
      const s = 0.8 + rand() * 0.85;

      if (cfg.id === 'savanna') {
        // Flat-top Acacia tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 4.8, 6), trunkM);
        trunk.position.y = 2.4;
        const canopy1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.8, 0.9, 7), leafM);
        canopy1.position.y = 5.0;
        const canopy2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.2, 0.7, 7), leafM);
        canopy2.position.set(1.2, 4.6, 0.4);
        tree.add(trunk, canopy1, canopy2);
      } else {
        // Layered Pine tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.2, 6), trunkM);
        trunk.position.y = 1.1;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.6, 6), leafM);
        c1.position.y = 3.2;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.0, 6), leafM);
        c2.position.y = 5.0;
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 6), cfg.id === 'alpine' ? snowCapM : leafM);
        c3.position.y = 6.6;
        tree.add(trunk, c1, c2, c3);
      }
      tree.position.set(x, y - 0.2, z);
      tree.scale.setScalar(s);
      tree.rotation.y = rand() * Math.PI * 2;
      this.envGroup.add(tree);
    }

    // Scenic boulders
    for (let i = 0; i < 24; i++) {
      const x = (rand() - 0.5) * 120;
      const z = -70 + rand() * 100;
      if (Math.hypot(x + 26, z + 10) < 16) continue;
      const y = terrainHeight(x, z, cfg.id);
      const r = 0.7 + rand() * 1.4;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockM);
      rock.scale.set(1.2, 0.65, 1.0);
      rock.position.set(x, y + r * 0.2, z);
      rock.rotation.set(rand(), rand(), rand());
      this.envGroup.add(rock);
    }

    // Soft clouds in daytime / sunset, or sparkling stars in night vision stage
    if (!cfg.nightVision) {
      const cloudM = new THREE.MeshBasicMaterial({
        color: cfg.id === 'savanna' ? 0xffdfa8 : 0xffffff,
        transparent: true,
        opacity: 0.72,
        fog: false
      });
      for (let i = 0; i < 10; i++) {
        const cg = new THREE.Group();
        const cx = (rand() - 0.5) * 220;
        const cy = 48 + rand() * 24;
        const cz = -40 - rand() * 140;
        for (let k = 0; k < 3; k++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(4 + rand() * 3.5, 7, 6), cloudM);
          puff.scale.set(1.6, 0.55, 1.0);
          puff.position.set((k - 1) * 5.2, (k % 2) * 1.2, 0);
          cg.add(puff);
        }
        cg.position.set(cx, cy, cz);
        this.envGroup.add(cg);
      }
    } else {
      // Starry night dome points
      const starCount = 160;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const th = rand() * Math.PI * 2;
        const ph = 0.15 + rand() * 0.75;
        const r = 240;
        starPos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
        starPos[i * 3 + 1] = Math.sin(ph) * r;
        starPos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const stars = new THREE.Points(
        sGeo,
        new THREE.PointsMaterial({ color: 0xb9ffd8, size: 1.5, transparent: true, opacity: 0.85, fog: false })
      );
      this.envGroup.add(stars);
    }
  }

  _buildAmbientParticles(cfg) {
    if (this.ambientParticles) {
      this.envGroup.remove(this.ambientParticles);
      this.ambientParticles = null;
    }
    const count = cfg.snow ? 280 : cfg.nightVision ? 140 : 60;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = 2 + Math.random() * 36;
      positions[i * 3 + 2] = -60 + Math.random() * 125;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: cfg.snow ? 0xffffff : cfg.nightVision ? 0xa3ff78 : 0xfff5c2,
      size: cfg.snow ? 0.45 : cfg.nightVision ? 0.55 : 0.28,
      transparent: true,
      opacity: cfg.snow ? 0.85 : 0.72
    });
    this.ambientParticles = new THREE.Points(geo, mat);
    this.envGroup.add(this.ambientParticles);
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
    // Keep up to `count` active animals in natural hunting valley positions
    while (this.animals.filter((a) => a.alive).length < count) {
      const speciesId = speciesPool[Math.floor(Math.random() * speciesPool.length)];
      this.spawnAnimal(speciesId);
    }
  }

  spawnAnimal(speciesId, forcedPos = null) {
    const sp = ANIMAL_SPECIES[speciesId] || ANIMAL_SPECIES.deer;
    const built = buildArticulatedAnimal(speciesId, this.thermalActive);
    const id = this.nextAnimalId++;

    let x, z, y;
    if (forcedPos) {
      ({ x, z } = forcedPos);
    } else {
      // Spread across scenic valley 30m to 108m in front of hunter
      for (let tries = 0; tries < 10; tries++) {
        x = (Math.random() - 0.5) * 76;
        z = -52 + Math.random() * 76; // z in [-52, 24] -> distance ~34m to ~110m
        if (Math.hypot(x + 26, z + 10) > 19 || sp.flying) break;
      }
    }

    y = sp.flying ? 17 + Math.random() * 9 : terrainHeight(x, z, this.stageConfig.id);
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
        // Run perpendicular or away from shot
        const awayX = a.root.position.x - originPos.x;
        const awayZ = a.root.position.z - originPos.z;
        a.heading = Math.atan2(awayX, awayZ) + (Math.random() - 0.5) * 0.9;
      }
    }
  }

  getAimRay(windX = 0, gravityDrop = 0, stabilized = false) {
    this.camera.updateMatrixWorld(true);
    this.animalGroup.updateMatrixWorld(true);
    // Center of camera crosshair
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const origin = this.raycaster.ray.origin.clone();
    const dir = this.raycaster.ray.direction.clone();
    // Subtle realistic wind drift + drop (reduced when holding breath for crisp arcade headshots)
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
    // Estimate terrain distance along aim ray
    const dir = this.raycaster.ray.direction;
    const est = dir.y < -0.02 ? THREE.MathUtils.clamp(-this.camera.position.y / dir.y, 20, 180) : 140;
    return { distance: Math.round(est), targetAnimal: null, hitZone: null };
  }

  fireShot(windX = 0, bulletSpeedFactor = 1.0, suppressed = false, isBoltAction = true, stabilized = false) {
    // Recoil kick + muzzle flash + bolt-action cycle + brass shell casing
    this.recoilPitch = Math.min(0.11, this.recoilPitch + 0.058);
    this.recoilKickZ = 0.16;
    this.muzzleFlashTimer = 0.075;
    if (isBoltAction) {
      this.boltAnim = 1.0;
    }
    this._spawnShellCasing();

    const rc = this.getAimRay(windX, 1.0 / Math.max(0.6, bulletSpeedFactor), stabilized);
    const hits = rc.intersectObjects(this.hitColliders, false);

    // Filter alive hits, prefer crit if both hit on same animal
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
      new THREE.Vector3(0.12, -0.14, -4.6).applyQuaternion(this.camera.quaternion)
    );

    if (chosenHit) {
      const { hit, animal, zone } = chosenHit;
      const dist = Math.round(hit.distance);
      const isCrit = zone === 'crit';
      const hitPoint = hit.point.clone();

      // Mark animal caught (arcade golden sparkle ascent — NO blood!)
      animal.alive = false;
      animal.vanishTimer = 0.85;
      this.hitColliders = this.hitColliders.filter((c) => c.userData.animalId !== animal.id);

      this._spawnBulletTrail(startPos, hitPoint, isCrit);
      this._spawnArcadeHitBurst(hitPoint, isCrit, animal.speciesId === 'golden_deer');
      this.alertNearbyAnimals(hitPoint, 42, suppressed);

      // Trigger dramatic Bullet Cam on crit or long range (>= 58m) or golden deer
      if (isCrit || dist >= 58 || animal.speciesId === 'golden_deer') {
        const slug = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.42, 7),
          makeMat(0xffe066, { metalness: 0.9, roughness: 0.15, emissive: 0xffae00, emissiveIntensity: 0.85 })
        );
        slug.position.copy(startPos);
        const fDir = new THREE.Vector3().subVectors(hitPoint, startPos).normalize();
        slug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fDir);
        this.fxGroup.add(slug);
        this.bulletCam = {
          elapsed: 0,
          duration: 0.72,
          startPos: this.camera.position.clone(),
          bulletStart: startPos.clone(),
          targetPos: hitPoint.clone(),
          slugMesh: slug,
          isCrit
        };
      }

      return {
        hit: true,
        isCrit,
        distance: dist,
        speciesId: animal.speciesId,
        species: animal.species,
        bulletCam: !!this.bulletCam
      };
    }

    // Missed shot -> bullet trail to terrain/sky + scare nearby animals
    const missPoint = rc.ray.origin.clone().add(rc.ray.direction.clone().multiplyScalar(115));
    this._spawnBulletTrail(startPos, missPoint, false);
    this._spawnDustPuff(missPoint);
    this.alertNearbyAnimals(missPoint, 36, suppressed);
    return { hit: false, isCrit: false, distance: 0, speciesId: null, species: null, bulletCam: false };
  }

  _spawnBulletTrail(from, to, isCrit) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    if (len < 1) return;
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(isCrit ? 0.036 : 0.018, isCrit ? 0.022 : 0.012, len, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xffe45e : 0xfff8dc,
      transparent: true,
      opacity: 0.88
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.fxGroup.add(mesh);
    this.bulletTrails.push({ mesh, life: isCrit ? 0.72 : 0.3, maxLife: isCrit ? 0.72 : 0.3 });
  }

  _spawnArcadeHitBurst(pos, isCrit, isLegend) {
    // Expanding golden/cyan ring + sparkling star cubes (100% kid-friendly arcade trophy burst)
    const ringGeo = new THREE.TorusGeometry(0.45, 0.08, 6, 18);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLegend ? 0xffd700 : isCrit ? 0xffd43b : 0x38bdf8,
      transparent: true,
      opacity: 0.95
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(pos);
    ring.lookAt(this.camera.position);
    this.fxGroup.add(ring);
    this.particles.push({ mesh: ring, vel: new THREE.Vector3(0, 0.4, 0), grow: 6.5, life: 0.62, maxLife: 0.62 });

    // Light pillar trophy beam
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 11, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: isLegend ? 0xffe066 : isCrit ? 0xfacc15 : 0x4ade80,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide
      })
    );
    beam.position.set(pos.x, pos.y + 4.5, pos.z);
    this.fxGroup.add(beam);
    this.particles.push({ mesh: beam, vel: new THREE.Vector3(0, 3.2, 0), grow: 0.4, life: 0.75, maxLife: 0.75 });

    // Spark burst
    const count = isCrit ? 18 : 11;
    const sparkColors = isLegend ? [0xffe066, 0xffffff, 0xffa94d] : isCrit ? [0xffd43b, 0x38bdf8, 0xffffff] : [0x4ade80, 0xbae6fd];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(isCrit ? 0.22 : 0.16, 0),
        new THREE.MeshBasicMaterial({
          color: sparkColors[i % sparkColors.length],
          transparent: true,
          opacity: 1
        })
      );
      m.position.copy(pos);
      const v = new THREE.Vector3(
        (Math.random() - 0.5) * 11,
        2.5 + Math.random() * 8,
        (Math.random() - 0.5) * 11
      );
      this.fxGroup.add(m);
      this.particles.push({ mesh: m, vel: v, gravity: 10, grow: -0.6, life: 0.7, maxLife: 0.7 });
    }
  }

  _spawnDustPuff(pos) {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 })
      );
      m.position.copy(pos);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4),
        grow: 2.2,
        life: 0.45,
        maxLife: 0.45
      });
    }
  }

  _spawnShellCasing() {
    if (!this.rifleGroup.visible) return;
    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6),
      makeMat(0xf5c84c, { metalness: 0.85, roughness: 0.2 })
    );
    const worldStart = new THREE.Vector3(0.38, -0.22, -0.55).applyMatrix4(this.camera.matrixWorld);
    casing.position.copy(worldStart);
    const vel = new THREE.Vector3(1.8 + Math.random() * 0.6, 1.4 + Math.random() * 0.4, -0.2)
      .applyQuaternion(this.camera.quaternion);
    this.fxGroup.add(casing);
    this.shellCasings.push({ mesh: casing, vel, life: 0.65 });
  }

  aimAtAnimal(animalId) {
    // Helper for accessibility / automated verification / quick focus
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
    // Smooth FOV zoom
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.targetFov, Math.min(1, dt * 12));
    this.camera.updateProjectionMatrix();

    // Recoil, muzzle flash, bolt-action handle & reload tilt animation
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, Math.min(1, dt * 7.5));
    this.recoilKickZ = THREE.MathUtils.lerp(this.recoilKickZ, 0, Math.min(1, dt * 10));
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashMesh) {
        this.muzzleFlashMesh.visible = this.muzzleFlashTimer > 0;
        this.muzzleFlashMesh.rotation.z += dt * 45;
      }
    } else if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.visible = false;
    }

    if (this.boltAnim > 0) {
      this.boltAnim = Math.max(0, this.boltAnim - dt * 2.1);
    }
    if (this.reloadAnim > 0) {
      this.reloadAnim = Math.max(0, this.reloadAnim - dt * 1.15);
    }

    if (this.rifleModelInner) {
      const idleBob = Math.sin(performance.now() * 0.0024) * 0.006;
      const reloadTilt = Math.sin(this.reloadAnim * Math.PI) * 0.34;
      this.rifleModelInner.position.z = -0.6 + this.recoilKickZ;
      this.rifleModelInner.position.y = -0.31 + idleBob - reloadTilt * 0.14;
      this.rifleModelInner.rotation.x = this.recoilPitch * 1.45 + reloadTilt * 0.45;
      this.rifleModelInner.rotation.z = reloadTilt * 0.55;
    }
    if (this.boltPivot) {
      const bPhase = 1 - this.boltAnim;
      if (this.boltAnim > 0) {
        // Lift handle -> pull back -> push forward -> lock down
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
      const p = Math.min(1, bc.elapsed / bc.duration);
      const flightP = Math.min(1, p / 0.52);
      if (bc.slugMesh) {
        bc.slugMesh.position.lerpVectors(bc.bulletStart, bc.targetPos, flightP);
        bc.slugMesh.visible = flightP < 0.98;
      }
      // Zoom smoothly along bullet trajectory then ease back
      const zoomCurve = p < 0.65 ? Math.sin((p / 0.65) * Math.PI * 0.5) : 1 - (p - 0.65) / 0.35;
      const camPos = this._tmpVec.copy(bc.startPos).lerp(bc.targetPos, zoomCurve * 0.68);
      camPos.y += zoomCurve * 1.5;
      this.camera.position.copy(camPos);
      this.camera.lookAt(bc.targetPos);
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
    const worldDt = dt * (this.bulletCam ? 0.28 : timeScale);

    // Update bullet cam timer
    if (this.bulletCam) {
      this.bulletCam.elapsed += dt;
      if (this.bulletCam.elapsed >= this.bulletCam.duration) {
        if (this.bulletCam.slugMesh) this.fxGroup.remove(this.bulletCam.slugMesh);
        this.bulletCam = null;
      }
    }

    // Animate animals
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (!a.alive) {
        a.vanishTimer -= dt;
        a.root.position.y += dt * 3.8;
        a.root.rotation.y += dt * 7.0;
        const s = Math.max(0.01, a.species.scale * (a.vanishTimer / 0.85));
        a.root.scale.setScalar(s);
        if (a.vanishTimer <= 0) {
          this.animalGroup.remove(a.root);
          this.animals.splice(i, 1);
        }
        continue;
      }

      if (a.haloMesh) {
        a.haloMesh.rotation.z += worldDt * 2.2;
      }

      if (a.species.flying) {
        const spd = a.state === 'fly_fast' ? 0.9 : 0.45;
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

        a.animPhase += worldDt * (a.state === 'fly_fast' ? 12 : 7.5);
        for (const w of a.wings) {
          w.pivot.rotation.z = w.side * Math.sin(a.animPhase) * 0.55;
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
        // Keep animals inside the visible hunting valley
        if (nx < -46 || nx > 46) {
          a.heading = -a.heading;
          nx = THREE.MathUtils.clamp(nx, -46, 46);
        }
        if (nz < -56 || nz > 26) {
          a.heading = Math.PI - a.heading;
          nz = THREE.MathUtils.clamp(nz, -56, 26);
        }
        // Avoid walking straight through lake center
        if (Math.hypot(nx + 26, nz + 10) < 17) {
          a.heading += 0.9;
        } else {
          const ny = terrainHeight(nx, nz, this.stageConfig.id);
          a.root.position.set(nx, ny, nz);
        }
        // Smooth turn interpolation
        let diff = a.heading - a.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.root.rotation.y += diff * Math.min(1, worldDt * 7.5);
      }

      // Limb & head animation
      if (moveSpeed > 0) {
        const strideRate = a.state === 'flee' ? 14.5 : 8.0;
        a.animPhase += worldDt * strideRate;
        const amp = a.state === 'flee' ? 0.65 : 0.42;
        for (const l of a.legs) {
          l.pivot.rotation.x = Math.sin(a.animPhase + l.phase) * amp;
        }
        a.bodyGroup.position.y = Math.abs(Math.sin(a.animPhase)) * (a.speciesId === 'rabbit' ? 0.35 : 0.08);
        if (a.headPivot) a.headPivot.rotation.x = THREE.MathUtils.lerp(a.headPivot.rotation.x, 0, Math.min(1, worldDt * 6));
      } else {
        // Grazing bob
        a.animPhase += worldDt * 3.0;
        for (const l of a.legs) {
          l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, 0, Math.min(1, worldDt * 6));
        }
        a.bodyGroup.position.y = 0;
        if (a.headPivot) {
          a.headPivot.rotation.x = THREE.MathUtils.lerp(
            a.headPivot.rotation.x,
            0.35 + Math.sin(a.animPhase) * 0.12,
            Math.min(1, worldDt * 4)
          );
        }
      }
      if (a.tailPivot) {
        a.tailPivot.rotation.y = Math.sin(a.animPhase * 1.4) * 0.22;
      }
    }

    // Ambient particles update
    if (this.ambientParticles) {
      const arr = this.ambientParticles.geometry.attributes.position.array;
      const isSnow = this.stageConfig.snow;
      for (let i = 0; i < arr.length; i += 3) {
        if (isSnow) {
          arr[i] += windX * 1.2 * worldDt;
          arr[i + 1] -= 4.2 * worldDt;
          if (arr[i + 1] < 0) arr[i + 1] = 36;
          if (arr[i] > 70) arr[i] = -70;
          if (arr[i] < -70) arr[i] = 70;
        } else {
          arr[i + 1] += Math.sin(performance.now() * 0.001 + i) * 0.35 * worldDt;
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
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      }
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.bulletTrails.length - 1; i >= 0; i--) {
      const b = this.bulletTrails[i];
      b.life -= dt;
      b.mesh.material.opacity = Math.max(0, (b.life / b.maxLife) * 0.92);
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
