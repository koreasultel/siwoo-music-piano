import * as THREE from './lib/three.module.min.js';
import { getWeaponPBR, getSoftSprite } from './pbr_textures.js';

// ===== HIGH-PRECISION 1ST-PERSON PBR SNIPER RIFLE VIEWMODELS (5 DISTINCT WEAPONS) =====
export function buildPhotorealRifle(weaponId) {
  const g = new THREE.Group();

  const walnut = getWeaponPBR('walnut');
  const carbon = getWeaponPBR('carbon');
  const steel = getWeaponPBR('steel');
  const camo = getWeaponPBR('camo');
  const knurl = getWeaponPBR('knurl');

  const specs = {
    classic: {
      stockTex: walnut,
      stockCol: 0xb47446,
      stockRough: 0.40,
      stockMetal: 0.05,
      barrelCol: 0x454f5e,
      barrelRough: 0.28,
      barrelMetal: 0.88,
      accentCol: 0xcbd5e1,
      lensCol: 0x10b981,
      lensEmissive: 0x064e3b,
      suppressor: false,
      flirOptic: false,
      semiMag: false,
      muzzleFlash: 0xffd26a
    },
    sport: {
      stockTex: carbon,
      stockCol: 0x2563eb,
      stockRough: 0.34,
      stockMetal: 0.42,
      barrelCol: 0xa6b4c4,
      barrelRough: 0.22,
      barrelMetal: 0.92,
      accentCol: 0x38bdf8,
      lensCol: 0x38bdf8,
      lensEmissive: 0x0c4a6e,
      suppressor: false,
      flirOptic: false,
      semiMag: false,
      muzzleFlash: 0x93c5fd
    },
    stealth: {
      stockTex: camo,
      stockCol: 0x5c6e58,
      stockRough: 0.66,
      stockMetal: 0.14,
      barrelCol: 0x283038,
      barrelRough: 0.36,
      barrelMetal: 0.80,
      accentCol: 0x4ade80,
      lensCol: 0x22c55e,
      lensEmissive: 0x14532d,
      suppressor: true,
      flirOptic: false,
      semiMag: false,
      muzzleFlash: 0x4ade80
    },
    semi: {
      stockTex: carbon,
      stockCol: 0x4b5260,
      stockRough: 0.38,
      stockMetal: 0.45,
      barrelCol: 0x323a47,
      barrelRough: 0.26,
      barrelMetal: 0.86,
      accentCol: 0xf59e0b,
      lensCol: 0xf59e0b,
      lensEmissive: 0x78350f,
      suppressor: false,
      flirOptic: false,
      semiMag: true,
      muzzleFlash: 0xfbbf24
    },
    thermal: {
      stockTex: carbon,
      stockCol: 0x232d42,
      stockRough: 0.28,
      stockMetal: 0.62,
      barrelCol: 0x222e42,
      barrelRough: 0.22,
      barrelMetal: 0.92,
      accentCol: 0x22d3ee,
      lensCol: 0x22d3ee,
      lensEmissive: 0x0e7490,
      suppressor: true,
      flirOptic: true,
      semiMag: false,
      muzzleFlash: 0x22d3ee
    }
  };
  const s = specs[weaponId] || specs.classic;

  const stockM = new THREE.MeshStandardMaterial({
    color: s.stockCol,
    map: s.stockTex.map,
    normalMap: s.stockTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: s.stockTex.roughnessMap,
    roughness: s.stockRough,
    metalness: s.stockMetal,
    envMapIntensity: 1.35
  });
  const rubberM = new THREE.MeshStandardMaterial({
    color: 0x171a1f,
    roughness: 0.86,
    metalness: 0.08
  });
  const barrelM = new THREE.MeshStandardMaterial({
    color: s.barrelCol,
    map: steel.map,
    normalMap: steel.normalMap,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughnessMap: steel.roughnessMap,
    roughness: s.barrelRough,
    metalness: s.barrelMetal,
    envMapIntensity: 1.65
  });
  const knurlM = new THREE.MeshStandardMaterial({
    color: 0x303846,
    map: knurl.map,
    normalMap: knurl.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: knurl.roughnessMap,
    roughness: 0.38,
    metalness: 0.82,
    envMapIntensity: 1.45
  });
  const chromeM = new THREE.MeshStandardMaterial({
    color: weaponId === 'classic' ? 0x8692a2 : s.accentCol,
    map: steel.map,
    normalMap: steel.normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.20,
    metalness: 0.90,
    envMapIntensity: 1.75
  });
  const mountM = new THREE.MeshStandardMaterial({
    color: 0x262f3b,
    map: steel.map,
    normalMap: steel.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.30,
    metalness: 0.84,
    envMapIntensity: 1.45
  });
  const lensM = new THREE.MeshStandardMaterial({
    color: s.lensCol,
    roughness: 0.04,
    metalness: 0.94,
    emissive: new THREE.Color(s.lensEmissive),
    emissiveIntensity: 0.14,
    envMapIntensity: 2.5
  });

  // 1. Ergonomic Sculpted Buttstock + Adjustable Cheek Riser + Rubber Buttpad + Pistol Grip
  const stockMain = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.125, 0.62), stockM);
  stockMain.position.set(0, -0.028, 0.2);
  const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.132, 0.04), rubberM);
  buttpad.position.set(0, -0.03, 0.52);
  const cheekRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.24, 14), rubberM);
  cheekRiser.rotation.x = Math.PI * 0.5;
  cheekRiser.position.set(0, 0.042, 0.34);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.18, 12), knurlM);
  grip.rotation.x = -0.35;
  grip.position.set(0, -0.115, 0.02);
  const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 12, Math.PI), barrelM);
  triggerGuard.rotation.y = Math.PI * 0.5;
  triggerGuard.rotation.x = Math.PI;
  triggerGuard.position.set(0, -0.075, -0.06);

  // 2. Cylindrical Precision Action Receiver + Forend Handguard
  const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.44, 18), barrelM);
  receiver.rotation.x = Math.PI * 0.5;
  receiver.position.set(0, 0.032, -0.16);
  const ejectPort = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036, 0.14), rubberM);
  ejectPort.position.set(0.038, 0.04, -0.14);

  const forend = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.56, 14), stockM);
  forend.rotation.x = Math.PI * 0.5;
  forend.scale.set(0.95, 0.82, 1.0);
  forend.position.set(0, -0.004, -0.54);

  for (let i = 0; i < 5; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.05), s.semiMag || s.flirOptic ? chromeM : rubberM);
    vent.position.set(0, 0.005, -0.36 - i * 0.09);
    g.add(vent);
  }

  const mag = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, s.semiMag ? 0.22 : 0.12, s.semiMag ? 0.13 : 0.11),
    rubberM
  );
  mag.position.set(0, s.semiMag ? -0.12 : -0.085, -0.2);
  mag.rotation.x = s.semiMag ? 0.18 : 0.06;

  // 3. Heavy Fluted Free-Floating Brushed-Steel Barrel + Machined Picatinny Rail
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.029, 1.18, 18), barrelM);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.044, -0.72);
  for (const ang of [0.4, -0.4, 2.7, -2.7]) {
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.004, 0.72, 6), chromeM);
    flute.rotation.x = Math.PI * 0.5;
    flute.position.set(Math.sin(ang) * 0.022, 0.044 + Math.cos(ang) * 0.022, -0.82);
    g.add(flute);
  }

  const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.48), mountM);
  railBase.position.set(0, 0.086, -0.18);
  for (let r = 0; r < 11; r++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.007, 0.018), mountM);
    tooth.position.set(0, 0.094, 0.02 - r * 0.04);
    g.add(tooth);
  }

  // Folding Tactical Bipod
  const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.026, 0.07), barrelM);
  bipodMount.position.set(0, -0.042, -0.74);
  g.add(bipodMount);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.34, 8), barrelM);
    leg.rotation.x = Math.PI * 0.5;
    leg.position.set(side * 0.042, -0.048, -0.89);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8), rubberM);
    foot.rotation.x = Math.PI * 0.5;
    foot.position.set(side * 0.042, -0.048, -1.06);
    g.add(leg, foot);
  }

  // 4. Precision Variable Zoom Optical Scope (with Knurled Turrets & Calibrated Throw Ring) OR Digital FLIR Optic
  if (s.flirOptic) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.088, 0.38), barrelM);
    housing.position.set(0, 0.148, -0.14);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.15, 16), barrelM);
    shroud.rotation.x = Math.PI * 0.5;
    shroud.position.set(0, 0.148, -0.36);
    const focusCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.032, 18), knurlM);
    focusCollar.rotation.x = Math.PI * 0.5;
    focusCollar.position.set(0, 0.148, -0.31);
    const rearCup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.12, 16), rubberM);
    rearCup.rotation.x = Math.PI * 0.5;
    rearCup.position.set(0, 0.148, 0.1);
    const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 18), lensM);
    rearLens.position.set(0, 0.148, 0.162);
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.012, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    ledStrip.position.set(-0.048, 0.156, -0.14);
    const lrf = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.14), chromeM);
    lrf.position.set(0.06, 0.148, -0.2);
    g.add(housing, shroud, focusCollar, rearCup, rearLens, ledStrip, lrf);
  } else {
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.44, 18), barrelM);
    scopeTube.rotation.x = Math.PI * 0.5;
    scopeTube.position.set(0, 0.142, -0.14);
    const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.028, 0.16, 18), barrelM);
    scopeFront.rotation.x = Math.PI * 0.5;
    scopeFront.position.set(0, 0.142, -0.41);
    const sunshadeRing = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0038, 8, 20), mountM);
    sunshadeRing.position.set(0, 0.142, -0.49);
    const scopeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.12, 18), barrelM);
    scopeRear.rotation.x = Math.PI * 0.5;
    scopeRear.position.set(0, 0.142, 0.11);
    const eyecupRim = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0055, 10, 22), rubberM);
    eyecupRim.position.set(0, 0.142, 0.172);
    // Diamond-knurled magnification zoom ring + throw lever!
    const magRing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.038, 20), knurlM);
    magRing.rotation.x = Math.PI * 0.5;
    magRing.position.set(0, 0.142, 0.03);
    const throwLever = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.026, 8), chromeM);
    throwLever.rotation.z = -0.7;
    throwLever.position.set(0.038, 0.166, 0.03);
    const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 22), lensM);
    rearLens.position.set(0, 0.142, 0.168);

    // Precision Diamond-Knurled Elevation (top), Windage (right) & Parallax (left) Turrets with engraved MOA collars!
    const elevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.038, 18), knurlM);
    elevTurret.position.set(0, 0.180, -0.14);
    const elevCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.006, 18), chromeM);
    elevCap.position.set(0, 0.199, -0.14);
    const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.034, 18), knurlM);
    windTurret.rotation.z = Math.PI * 0.5;
    windTurret.position.set(0.038, 0.142, -0.14);
    const parallaxTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.028, 16), knurlM);
    parallaxTurret.rotation.z = Math.PI * 0.5;
    parallaxTurret.position.set(-0.036, 0.142, -0.14);

    for (const rz of [-0.26, -0.02]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0075, 8, 18), mountM);
      ring.position.set(0, 0.142, rz);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.026), mountM);
      riser.position.set(0, 0.106, rz);
      g.add(ring, riser);
    }
    g.add(
      scopeTube,
      scopeFront,
      sunshadeRing,
      scopeRear,
      eyecupRim,
      magRing,
      throwLever,
      rearLens,
      elevTurret,
      elevCap,
      windTurret,
      parallaxTurret
    );
  }

  // 5. Animated Precision Bolt Handle Pivot with Knurled Tactical Bolt Knob
  const boltPivot = new THREE.Group();
  boltPivot.position.set(0.042, 0.038, -0.02);
  const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 14), chromeM);
  boltBody.rotation.x = Math.PI * 0.5;
  boltBody.position.set(-0.02, 0, -0.04);
  const boltArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.1, 8), chromeM);
  boltArm.rotation.z = -Math.PI * 0.42;
  boltArm.position.set(0.04, -0.015, 0);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), knurlM);
  boltKnob.position.set(0.088, -0.03, 0);
  boltPivot.add(boltBody, boltArm, boltKnob);

  // 6. Suppressor OR Multi-Port Tactical Muzzle Brake
  const muzzleZ = s.suppressor ? -1.56 : -1.44;
  if (s.suppressor) {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.38, 18), barrelM);
    sup.rotation.x = Math.PI * 0.5;
    sup.position.set(0, 0.044, -1.32);
    for (let k = 0; k < 4; k++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0038, 6, 18), k === 0 ? chromeM : knurlM);
      band.position.set(0, 0.044, -1.16 - k * 0.09);
      g.add(band);
    }
    g.add(sup);
  } else {
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.042, 0.12), barrelM);
    brake.position.set(0, 0.044, -1.32);
    for (const bz of [-1.29, -1.34]) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.02, 0.022), rubberM);
      port.position.set(0, 0.044, bz);
      g.add(port);
    }
    g.add(brake);
  }

  // 7. Volumetric Additive Star-Petal Muzzle Flash + Muzzle Anchor
  const flashGroup = new THREE.Group();
  const flashTex = getSoftSprite('muzzle');
  const flashMat = new THREE.MeshBasicMaterial({
    map: flashTex,
    color: s.muzzleFlash,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fSize = s.suppressor ? 0.20 : 0.48;
  for (let i = 0; i < 3; i++) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(fSize, fSize * 1.75), flashMat);
    petal.rotation.z = (i * Math.PI) / 3;
    petal.rotation.x = Math.PI * 0.5;
    flashGroup.add(petal);
  }
  const flashCore = new THREE.Mesh(new THREE.PlaneGeometry(fSize * 1.2, fSize * 1.2), flashMat);
  flashGroup.add(flashCore);
  flashGroup.position.set(0, 0.044, muzzleZ);
  flashGroup.visible = false;

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0.044, muzzleZ);
  g.add(muzzleAnchor);

  g.add(
    stockMain,
    buttpad,
    cheekRiser,
    grip,
    triggerGuard,
    receiver,
    ejectPort,
    forend,
    mag,
    barrel,
    railBase,
    boltPivot,
    flashGroup
  );
  g.position.set(0.32, -0.3, -0.58);
  g.rotation.y = 0.048;

  return { group: g, boltPivot, muzzleFlash: flashGroup, muzzleAnchor };
}
