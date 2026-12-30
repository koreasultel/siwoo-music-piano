import * as THREE from './lib/three.module.min.js';
import { getWeaponPBR, getSoftSprite } from './pbr_textures.js';

// ===== HIGH-DETAIL 1ST-PERSON PBR SNIPER RIFLE VIEWMODELS (5 DISTINCT WEAPONS) =====
export function buildPhotorealRifle(weaponId) {
  const g = new THREE.Group();

  const walnut = getWeaponPBR('walnut');
  const carbon = getWeaponPBR('carbon');
  const steel = getWeaponPBR('steel');
  const camo = getWeaponPBR('camo');

  const specs = {
    classic: {
      stockTex: walnut,
      stockCol: 0x9c6238,
      stockRough: 0.44,
      stockMetal: 0.06,
      barrelCol: 0x3b4452,
      barrelRough: 0.24,
      barrelMetal: 0.88,
      accentCol: 0xd8e0e8,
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
      barrelRough: 0.2,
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
      stockRough: 0.68,
      stockMetal: 0.14,
      barrelCol: 0x252c33,
      barrelRough: 0.36,
      barrelMetal: 0.78,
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
      stockRough: 0.4,
      stockMetal: 0.45,
      barrelCol: 0x2c333f,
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
      barrelCol: 0x1e293b,
      barrelRough: 0.2,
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
    bumpMap: s.stockTex.bumpMap,
    bumpScale: 0.015,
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
    bumpMap: steel.bumpMap,
    bumpScale: 0.008,
    roughness: s.barrelRough,
    metalness: s.barrelMetal,
    envMapIntensity: 1.75
  });
  const chromeM = new THREE.MeshStandardMaterial({
    color: weaponId === 'classic' ? 0x6b7785 : s.accentCol,
    roughness: 0.24,
    metalness: 0.88,
    envMapIntensity: 1.65
  });
  const mountM = new THREE.MeshStandardMaterial({
    color: 0x262f3b,
    roughness: 0.32,
    metalness: 0.84,
    envMapIntensity: 1.5
  });
  const lensM = new THREE.MeshStandardMaterial({
    color: s.lensCol,
    roughness: 0.06,
    metalness: 0.92,
    emissive: new THREE.Color(s.lensEmissive),
    emissiveIntensity: 0.16,
    envMapIntensity: 2.4
  });

  // 1. Ergonomic Sculpted Buttstock + Adjustable Cheek Riser + Rubber Buttpad + Pistol Grip
  const stockMain = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.125, 0.62), stockM);
  stockMain.position.set(0, -0.028, 0.2);
  const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.132, 0.04), rubberM);
  buttpad.position.set(0, -0.03, 0.52);
  const cheekRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.24, 12), rubberM);
  cheekRiser.rotation.x = Math.PI * 0.5;
  cheekRiser.position.set(0, 0.042, 0.34);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.18, 10), rubberM);
  grip.rotation.x = -0.35;
  grip.position.set(0, -0.115, 0.02);
  const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 12, Math.PI), barrelM);
  triggerGuard.rotation.y = Math.PI * 0.5;
  triggerGuard.rotation.x = Math.PI;
  triggerGuard.position.set(0, -0.075, -0.06);

  // 2. Cylindrical Precision Action Receiver + Forend Handguard
  const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.44, 16), barrelM);
  receiver.rotation.x = Math.PI * 0.5;
  receiver.position.set(0, 0.032, -0.16);
  const ejectPort = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036, 0.14), rubberM);
  ejectPort.position.set(0.038, 0.04, -0.14);

  const forend = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.56, 12), stockM);
  forend.rotation.x = Math.PI * 0.5;
  forend.scale.set(0.95, 0.82, 1.0);
  forend.position.set(0, -0.004, -0.54);

  // Ventilated M-LOK / tactical rail slots along forend
  for (let i = 0; i < 5; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.05), s.semiMag || s.flirOptic ? chromeM : rubberM);
    vent.position.set(0, 0.005, -0.36 - i * 0.09);
    g.add(vent);
  }

  // Magazine (extended curved DMR mag for semi, flush precision mag for bolt actions)
  const mag = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, s.semiMag ? 0.22 : 0.12, s.semiMag ? 0.13 : 0.11),
    rubberM
  );
  mag.position.set(0, s.semiMag ? -0.12 : -0.085, -0.2);
  mag.rotation.x = s.semiMag ? 0.18 : 0.06;

  // 3. Heavy Fluted Free-Floating Steel Barrel + Machined Picatinny Rail Teeth
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.029, 1.18, 16), barrelM);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, 0.044, -0.72);
  // Barrel flute highlight strips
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

  // Folding Tactical Bipod (twin legs + spring + rubber feet)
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

  // 4. High-Detail Variable Zoom Optical Scope OR Digital FLIR Thermal Optic
  if (s.flirOptic) {
    // Sleek futuristic FLIR digital thermal scope box + cyan laser rangefinder module
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.088, 0.38), barrelM);
    housing.position.set(0, 0.148, -0.14);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.15, 14), barrelM);
    shroud.rotation.x = Math.PI * 0.5;
    shroud.position.set(0, 0.148, -0.36);
    const rearCup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.12, 14), rubberM);
    rearCup.rotation.x = Math.PI * 0.5;
    rearCup.position.set(0, 0.148, 0.1);
    const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), lensM);
    rearLens.position.set(0, 0.148, 0.162);
    // Glowing cyan status strip along side of FLIR housing
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.012, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    ledStrip.position.set(-0.048, 0.156, -0.14);
    // Side laser rangefinder pod
    const lrf = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.14), chromeM);
    lrf.position.set(0.06, 0.148, -0.2);
    g.add(housing, shroud, rearCup, rearLens, ledStrip, lrf);
  } else {
    // Classic / Precision Variable Sniper Scope (tube + objective bell + ocular eyecup + elevation/windage turrets + twin heavy mounts)
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.44, 16), barrelM);
    scopeTube.rotation.x = Math.PI * 0.5;
    scopeTube.position.set(0, 0.142, -0.14);
    const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.028, 0.16, 16), barrelM);
    scopeFront.rotation.x = Math.PI * 0.5;
    scopeFront.position.set(0, 0.142, -0.41);
    const sunshadeRing = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.0038, 8, 18), mountM);
    sunshadeRing.position.set(0, 0.142, -0.49);
    const scopeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.12, 16), barrelM);
    scopeRear.rotation.x = Math.PI * 0.5;
    scopeRear.position.set(0, 0.142, 0.11);
    const eyecupRim = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0055, 10, 20), rubberM);
    eyecupRim.position.set(0, 0.142, 0.172);
    const magRing = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.034, 16), rubberM);
    magRing.rotation.x = Math.PI * 0.5;
    magRing.position.set(0, 0.142, 0.03);
    // Recessed dark coated glass ocular lens seated cleanly inside rubber eyecup
    const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 20), lensM);
    rearLens.position.set(0, 0.142, 0.168);

    // Elevation (top) & Windage (side) knurled tactical turrets
    const elevTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.034, 14), mountM);
    elevTurret.position.set(0, 0.178, -0.14);
    const elevCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 14), chromeM);
    elevCap.position.set(0, 0.195, -0.14);
    const windTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.032, 14), mountM);
    windTurret.rotation.z = Math.PI * 0.5;
    windTurret.position.set(0.038, 0.142, -0.14);

    // Twin precision scope mounting rings
    for (const rz of [-0.26, -0.02]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0075, 8, 16), mountM);
      ring.position.set(0, 0.142, rz);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.038, 0.026), mountM);
      riser.position.set(0, 0.106, rz);
      g.add(ring, riser);
    }
    g.add(scopeTube, scopeFront, sunshadeRing, scopeRear, eyecupRim, magRing, rearLens, elevTurret, elevCap, windTurret);
  }

  // 5. Animated Precision Bolt Handle Pivot
  const boltPivot = new THREE.Group();
  boltPivot.position.set(0.042, 0.038, -0.02);
  const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 12), chromeM);
  boltBody.rotation.x = Math.PI * 0.5;
  boltBody.position.set(-0.02, 0, -0.04);
  const boltArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.1, 8), chromeM);
  boltArm.rotation.z = -Math.PI * 0.42;
  boltArm.position.set(0.04, -0.015, 0);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), rubberM);
  boltKnob.position.set(0.088, -0.03, 0);
  boltPivot.add(boltBody, boltArm, boltKnob);

  // 6. Suppressor OR Multi-Port Tactical Muzzle Brake
  if (s.suppressor) {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.38, 16), barrelM);
    sup.rotation.x = Math.PI * 0.5;
    sup.position.set(0, 0.044, -1.32);
    for (let k = 0; k < 4; k++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0038, 6, 16), k === 0 ? chromeM : rubberM);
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

  // 7. Volumetric Additive Star-Petal Muzzle Flash (replaces chunky octahedron!)
  const flashGroup = new THREE.Group();
  const flashTex = getSoftSprite('spark');
  const flashMat = new THREE.MeshBasicMaterial({
    map: flashTex,
    color: s.muzzleFlash,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const fSize = s.suppressor ? 0.22 : 0.44;
  for (let i = 0; i < 3; i++) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(fSize, fSize * 1.65), flashMat);
    petal.rotation.z = (i * Math.PI) / 3;
    petal.rotation.x = Math.PI * 0.5;
    flashGroup.add(petal);
  }
  const flashCore = new THREE.Mesh(new THREE.PlaneGeometry(fSize * 1.15, fSize * 1.15), flashMat);
  flashGroup.add(flashCore);
  flashGroup.position.set(0, 0.044, s.suppressor ? -1.56 : -1.44);
  flashGroup.visible = false;

  g.add(stockMain, buttpad, cheekRiser, grip, triggerGuard, receiver, ejectPort, forend, mag, barrel, railBase, boltPivot, flashGroup);
  g.position.set(0.32, -0.3, -0.58);
  g.rotation.y = 0.048;

  return { group: g, boltPivot, muzzleFlash: flashGroup };
}
