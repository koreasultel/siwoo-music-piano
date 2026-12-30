import * as THREE from './lib/three.module.min.js';
import { getAnimalFurPBR, getSoftSprite } from './pbr_textures.js';

// ===== ANATOMICAL ORGANIC LOFT / TUBE GEOMETRY HELPERS =====

// Smoothly lofts an array of elliptical cross-sections [{ z, y, rx, ry }] into a single organic animal torso/neck/skull
function createOrganicLoft(sections, radialSegs = 16) {
  const rings = sections.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < rings; i++) {
    const s = sections[i];
    const vCoord = i / (rings - 1);
    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const ct = Math.cos(theta);
      const st = Math.sin(theta);
      // Slight dorsal ridge & smooth ventral belly taper for natural vertebrate anatomy
      const yMod = st < 0 ? s.ry * 0.92 : s.ry * 1.04;
      const x = ct * s.rx;
      const y = s.y + st * yMod;
      const z = s.z;
      positions.push(x, y, z);
      // Map top (st=1) to V=0 (dark dorsal fur) and bottom (st=-1) to V=1 (light belly fur)
      uvs.push(vCoord, 0.5 - st * 0.5);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smooth tapered tube along 3D Catmull-Rom curve (for curved antlers, horns, tails, tusks)
function createTaperedCurveMesh(points, rStart, rEnd, mat, tubularSegs = 12, radialSegs = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = THREE.MathUtils.lerp(rStart, rEnd, t);

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const vx = center.x + (N.x * ca + B.x * sa) * r;
      const vy = center.y + (N.y * ca + B.y * sa) * r;
      const vz = center.z + (N.z * ca + B.z * sa) * r;
      positions.push(vx, vy, vz);
      uvs.push(t, u);
    }
  }
  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ===== REAL FLIR THERMAL HEAT-SIGNATURE GLSL MATERIAL =====
export function createFLIRThermalMaterial(isLegend = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLegend: { value: isLegend ? 1.0 : 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vLocalY;
      void main() {
        vLocalY = position.y;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vLocalY;
      uniform float uLegend;
      void main() {
        // Core body facing camera = hottest (white/yellow), grazing edges = vivid orange/magenta
        float core = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
        float heat = clamp(core * 0.85 + 0.18 + uLegend * 0.15, 0.0, 1.0);
        vec3 colCool = vec3(0.45, 0.06, 0.55);   // Purple rim
        vec3 colWarm = vec3(0.98, 0.28, 0.04);   // Vivid FLIR orange-red
        vec3 colHot  = vec3(1.00, 0.88, 0.18);   // Intense yellow
        vec3 colCore = vec3(1.00, 0.99, 0.92);   // White-hot vitals

        vec3 col = mix(colCool, colWarm, smoothstep(0.05, 0.42, heat));
        col = mix(col, colHot, smoothstep(0.42, 0.76, heat));
        col = mix(col, colCore, smoothstep(0.76, 0.98, heat));
        gl_FragColor = vec4(col * 1.15, 1.0);
      }
    `
  });
}

// ===== PHOTOREAL ORGANIC 10-SPECIES ANIMAL BUILDER =====
export function buildOrganicAnimal(speciesId, speciesData, visionMode = 'normal') {
  const sp = speciesData;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furPBR = getAnimalFurPBR(speciesId);
  const isGolden = speciesId === 'golden_deer';

  const makeFurMat = (tint = 0xffffff, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({
      color: tint,
      map: extra.noMap ? null : furPBR.map,
      bumpMap: extra.noMap ? null : furPBR.bumpMap,
      bumpScale: extra.bumpScale ?? 0.032,
      roughness: extra.roughness ?? (isGolden ? 0.26 : 0.82),
      metalness: extra.metalness ?? (isGolden ? 0.62 : 0.04),
      emissive: new THREE.Color(extra.emissive ?? (isGolden ? 0xd99b00 : 0x000000)),
      emissiveIntensity: extra.emissiveIntensity ?? (isGolden ? 0.42 : 0.0),
      flatShading: false
    });
    return m;
  };

  const makeSolidMat = (hex, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      roughness: extra.roughness ?? 0.65,
      metalness: extra.metalness ?? 0.06,
      emissive: new THREE.Color(extra.emissive ?? 0x000000),
      emissiveIntensity: extra.emissiveIntensity ?? 0.0,
      flatShading: false
    });

  const legs = [];
  const wings = [];
  const ears = [];
  let headPivot = null;
  let tailPivot = null;
  let haloMesh = null;
  let contactShadow = null;

  const enableShadow = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Soft ground-hugging AO Contact Shadow (eliminates floating illusion 100%)
  if (!sp.flying) {
    const shScale = speciesId === 'rabbit' ? 1.3 : speciesId === 'bear' ? 3.2 : speciesId === 'lion' ? 2.8 : 2.35;
    contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(shScale, shScale * 1.35),
      new THREE.MeshBasicMaterial({
        map: getSoftSprite('shadow'),
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI * 0.5;
    contactShadow.position.y = 0.04;
    contactShadow.userData.isShadowDecal = true;
    root.add(contactShadow);
  }

  // Two-segment articulated anatomical leg (upper thigh + knee pivot + slender shin + hoof/paw)
  const addOrganicLeg = (x, y, z, rTop, len, upperMat, lowerMat, hoofMat, phase, isPaw = false) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(x, y, z);

    const upperLen = len * 0.52;
    const lowerLen = len * 0.48;
    const upper = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(rTop, rTop * 0.66, upperLen, 10), upperMat)
    );
    upper.position.y = -upperLen * 0.5;
    hipPivot.add(upper);

    // Muscular shoulder/hip joint cap
    const joint = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.05, 10, 8), upperMat));
    hipPivot.add(joint);

    // Knee / hock lower pivot
    const kneePivot = new THREE.Group();
    kneePivot.position.y = -upperLen;
    const kneeCap = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(rTop * 0.68, 8, 7), lowerMat));
    const shin = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.62, rTop * 0.46, lowerLen, 10), lowerMat)
    );
    shin.position.y = -lowerLen * 0.5;

    let foot;
    if (isPaw) {
      foot = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(rTop * 0.78, 10, 8), hoofMat));
      foot.scale.set(1.0, 0.55, 1.45);
      foot.position.set(0, -lowerLen, rTop * 0.32);
    } else {
      foot = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.48, rTop * 0.58, len * 0.13, 10), hoofMat));
      foot.position.set(0, -lowerLen - len * 0.03, rTop * 0.08);
    }
    kneePivot.add(kneeCap, shin, foot);
    hipPivot.add(kneePivot);
    bodyGroup.add(hipPivot);
    legs.push({ pivot: hipPivot, kneePivot, phase });
  };

  // Glossy living eye with white specular catchlight feel
  const addEyes = (parent, xOff, yPos, zPos, radius, irisHex = 0x161210, emissiveHex = 0x000000) => {
    const eyeM = makeSolidMat(irisHex, {
      roughness: 0.06,
      metalness: 0.15,
      emissive: emissiveHex,
      emissiveIntensity: emissiveHex ? 0.55 : 0
    });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), eyeM);
      eye.position.set(s * xOff, yPos, zPos);
      parent.add(eye);
    }
  };

  if (speciesId === 'eagle') {
    const bodyM = makeFurMat(0xffffff, { roughness: 0.78 });
    const whitePlume = makeSolidMat(0xf7f4eb, { roughness: 0.72 });
    const beakM = makeSolidMat(0xf5b82e, { roughness: 0.35, metalness: 0.12 });
    const wingDarkM = makeFurMat(0x887260, { roughness: 0.8 });

    // Aerodynamic sculpted raptor torso
    const torsoGeo = createOrganicLoft([
      { z: -0.92, y: 0.02, rx: 0.06, ry: 0.05 },
      { z: -0.58, y: 0.04, rx: 0.24, ry: 0.22 },
      { z: -0.1, y: 0.06, rx: 0.39, ry: 0.36 },
      { z: 0.42, y: 0.08, rx: 0.36, ry: 0.34 },
      { z: 0.78, y: 0.12, rx: 0.22, ry: 0.22 },
      { z: 0.96, y: 0.14, rx: 0.04, ry: 0.04 }
    ], 14);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, bodyM)));

    // Crisp white eagle head + hooked golden raptor beak
    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.88);
    const skull = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), whitePlume));
    skull.scale.set(0.92, 0.92, 1.2);
    const beakCurve = createTaperedCurveMesh(
      [[0, 0.02, 0.24], [0, -0.01, 0.44], [0, -0.14, 0.54]],
      0.11, 0.018, beakM, 8, 8
    );
    headPivot.add(skull, beakCurve);
    addEyes(headPivot, 0.19, 0.07, 0.15, 0.048, 0xfacc15, 0x453200);
    bodyGroup.add(headPivot);

    // Fanned layered white tail feathers
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.02, -0.88);
    for (let f = -2; f <= 2; f++) {
      const feather = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.78), whitePlume));
      feather.position.set(f * 0.15, 0, -0.34);
      feather.rotation.y = f * 0.16;
      tailPivot.add(feather);
    }
    bodyGroup.add(tailPivot);

    // Sculpted layered raptor wings with splayed primary flight feathers
    for (const side of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(side * 0.3, 0.12, 0.18);
      const innerGeo = createOrganicLoft([
        { z: 0.0, y: 0.0, rx: 0.36, ry: 0.065 },
        { z: 0.68, y: 0.04, rx: 0.46, ry: 0.07 },
        { z: 1.48, y: 0.02, rx: 0.34, ry: 0.045 }
      ], 10);
      innerGeo.rotateY(side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const innerWing = enableShadow(new THREE.Mesh(innerGeo, bodyM));
      wp.add(innerWing);

      const outerPivot = new THREE.Group();
      outerPivot.position.set(side * 1.4, 0.02, -0.05);
      const outerWing = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.045, 0.46), wingDarkM));
      outerWing.position.set(side * 0.52, 0, -0.08);
      outerWing.rotation.y = side * -0.18;
      outerPivot.add(outerWing);
      // 5 splayed primary flight feather tips
      for (let p = 0; p < 5; p++) {
        const prim = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.1), wingDarkM));
        prim.position.set(side * (1.1 + p * 0.04), p * 0.025, -0.02 - p * 0.09);
        prim.rotation.y = side * (-0.12 - p * 0.13);
        outerPivot.add(prim);
      }
      wp.add(outerPivot);
      bodyGroup.add(wp);
      wings.push({ pivot: wp, outerPivot, side });
    }
  } else if (speciesId === 'rabbit') {
    const furM = makeFurMat(0xffffff);
    const bellyM = makeSolidMat(0xf5efe6, { roughness: 0.88 });
    const innerEarM = makeSolidMat(0xe5a4ab, { roughness: 0.8 });

    const torsoGeo = createOrganicLoft([
      { z: -0.62, y: 0.48, rx: 0.06, ry: 0.06 },
      { z: -0.42, y: 0.56, rx: 0.44, ry: 0.46 },
      { z: -0.06, y: 0.58, rx: 0.42, ry: 0.44 },
      { z: 0.34, y: 0.54, rx: 0.34, ry: 0.36 },
      { z: 0.56, y: 0.62, rx: 0.16, ry: 0.16 }
    ], 14);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.78, 0.46);
    const skull = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), furM));
    skull.scale.set(0.92, 0.9, 1.18);
    const cheek = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bellyM));
    cheek.position.set(0, -0.06, 0.18);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), innerEarM);
    nose.position.set(0, -0.03, 0.33);
    headPivot.add(skull, cheek, nose);
    addEyes(headPivot, 0.17, 0.08, 0.19, 0.05, 0x161210);

    for (const s of [-1, 1]) {
      const earP = new THREE.Group();
      earP.position.set(s * 0.11, 0.22, -0.04);
      const earOut = enableShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.44, 6, 10), furM));
      earOut.scale.set(0.8, 1.0, 0.52);
      earOut.position.y = 0.24;
      const earIn = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.36, 4, 8), innerEarM);
      earIn.scale.set(0.75, 1.0, 0.3);
      earIn.position.set(0, 0.24, 0.028);
      earP.add(earOut, earIn);
      earP.rotation.z = s * -0.18;
      earP.rotation.x = -0.22;
      headPivot.add(earP);
      ears.push({ pivot: earP, baseZ: earP.rotation.z, side: s });
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.52, -0.62);
    tailPivot.add(enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bellyM)));
    bodyGroup.add(tailPivot);

    addOrganicLeg(-0.2, 0.4, 0.26, 0.085, 0.4, furM, furM, bellyM, 0, true);
    addOrganicLeg(0.2, 0.4, 0.26, 0.085, 0.4, furM, furM, bellyM, 0.25, true);
    addOrganicLeg(-0.25, 0.46, -0.32, 0.14, 0.46, furM, furM, bellyM, Math.PI, true);
    addOrganicLeg(0.25, 0.46, -0.32, 0.14, 0.46, furM, furM, bellyM, Math.PI + 0.25, true);
  } else if (speciesId === 'fox' || speciesId === 'wolf') {
    const isWolf = speciesId === 'wolf';
    const furM = makeFurMat(0xffffff);
    const lightM = makeSolidMat(isWolf ? 0xdbe2e8 : 0xfaf2e8, { roughness: 0.85 });
    const darkM = makeSolidMat(isWolf ? 0x2f363e : 0x261d19, { roughness: 0.78 });

    // Sleek canine anatomical torso (deep ribcage, tucked waist, muscular haunches)
    const torsoGeo = createOrganicLoft([
      { z: -0.92, y: 0.88, rx: 0.06, ry: 0.06 },
      { z: -0.66, y: 0.94, rx: 0.34, ry: 0.36 },
      { z: -0.18, y: 0.92, rx: 0.29, ry: 0.31 },
      { z: 0.36, y: 0.96, rx: 0.39, ry: 0.44 },
      { z: 0.76, y: 1.0, rx: 0.3, ry: 0.34 },
      { z: 0.96, y: 1.08, rx: 0.14, ry: 0.16 }
    ], 16);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    // Soft white ruff chest fur
    const ruff = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), lightM));
    ruff.scale.set(0.95, 1.1, 0.9);
    ruff.position.set(0, 0.92, 0.68);
    bodyGroup.add(ruff);

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.18, 0.86);
    const neck = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.46, 12), furM));
    neck.rotation.x = 0.56;
    neck.position.set(0, -0.08, -0.08);
    const skull = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), furM));
    skull.scale.set(0.94, 0.88, 1.15);
    const cheek = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), lightM));
    cheek.scale.set(1.12, 0.65, 0.88);
    cheek.position.set(0, -0.08, 0.08);
    const snoutGeo = createOrganicLoft([
      { z: 0.12, y: -0.05, rx: 0.18, ry: 0.16 },
      { z: 0.42, y: -0.07, rx: 0.11, ry: 0.1 },
      { z: 0.6, y: -0.06, rx: 0.065, ry: 0.055 }
    ], 10);
    const snout = enableShadow(new THREE.Mesh(snoutGeo, isWolf ? lightM : furM));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkM);
    nose.position.set(0, -0.04, 0.62);
    headPivot.add(neck, skull, cheek, snout, nose);
    addEyes(headPivot, 0.17, 0.09, 0.23, 0.046, isWolf ? 0xf5c84c : 0x22160c, isWolf ? 0x8a6400 : 0);

    for (const s of [-1, 1]) {
      const earP = new THREE.Group();
      earP.position.set(s * 0.17, 0.22, -0.02);
      const ear = enableShadow(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 8), furM));
      ear.scale.set(0.9, 1.0, 0.55);
      ear.position.y = 0.14;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 8), darkM);
      tip.scale.set(0.9, 1.0, 0.55);
      tip.position.y = 0.25;
      earP.add(ear, tip);
      earP.rotation.z = s * -0.18;
      headPivot.add(earP);
      ears.push({ pivot: earP, baseZ: earP.rotation.z, side: s });
    }
    bodyGroup.add(headPivot);

    // Lush curved bushy tail with crisp white brush tip
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.94, -0.84);
    const tailGeo = createOrganicLoft([
      { z: 0.0, y: 0.0, rx: 0.09, ry: 0.09 },
      { z: -0.32, y: -0.12, rx: 0.19, ry: 0.2 },
      { z: -0.68, y: -0.24, rx: 0.2, ry: 0.2 },
      { z: -0.96, y: -0.22, rx: 0.04, ry: 0.04 }
    ], 12);
    const tailMesh = enableShadow(new THREE.Mesh(tailGeo, furM));
    const tailTip = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lightM));
    tailTip.scale.set(0.9, 0.9, 1.55);
    tailTip.position.set(0, -0.23, -0.84);
    tailPivot.add(tailMesh, tailTip);
    bodyGroup.add(tailPivot);

    const legH = isWolf ? 0.88 : 0.76;
    const lowerLegM = isWolf ? furM : darkM;
    addOrganicLeg(-0.24, legH, 0.52, 0.095, legH, furM, lowerLegM, darkM, 0, true);
    addOrganicLeg(0.24, legH, 0.52, 0.095, legH, furM, lowerLegM, darkM, Math.PI, true);
    addOrganicLeg(-0.24, legH, -0.54, 0.11, legH, furM, lowerLegM, darkM, Math.PI, true);
    addOrganicLeg(0.24, legH, -0.54, 0.11, legH, furM, lowerLegM, darkM, 0, true);
  } else if (speciesId === 'boar') {
    const furM = makeFurMat(0xffffff);
    const darkM = makeSolidMat(0x281e17, { roughness: 0.86 });
    const tuskM = makeSolidMat(0xf7f1e1, { roughness: 0.28, metalness: 0.08 });

    // Heavy barrel-chested wild boar torso sloping toward rump
    const torsoGeo = createOrganicLoft([
      { z: -0.94, y: 0.76, rx: 0.08, ry: 0.08 },
      { z: -0.68, y: 0.84, rx: 0.44, ry: 0.44 },
      { z: -0.1, y: 0.9, rx: 0.54, ry: 0.54 },
      { z: 0.52, y: 0.96, rx: 0.56, ry: 0.58 },
      { z: 0.92, y: 0.92, rx: 0.34, ry: 0.38 }
    ], 16);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    // Bristly dorsal mohawk crest
    const maneGeo = createOrganicLoft([
      { z: -0.45, y: 1.32, rx: 0.05, ry: 0.05 },
      { z: 0.05, y: 1.44, rx: 0.1, ry: 0.14 },
      { z: 0.55, y: 1.48, rx: 0.11, ry: 0.16 },
      { z: 0.88, y: 1.32, rx: 0.05, ry: 0.06 }
    ], 8);
    bodyGroup.add(enableShadow(new THREE.Mesh(maneGeo, darkM)));

    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.92, 0.88);
    const headGeo = createOrganicLoft([
      { z: -0.1, y: 0.02, rx: 0.36, ry: 0.38 },
      { z: 0.34, y: -0.06, rx: 0.24, ry: 0.24 },
      { z: 0.74, y: -0.14, rx: 0.17, ry: 0.16 },
      { z: 0.84, y: -0.14, rx: 0.16, ry: 0.15 }
    ], 12);
    headPivot.add(enableShadow(new THREE.Mesh(headGeo, furM)));
    const disc = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.08, 12), darkM));
    disc.rotation.x = Math.PI * 0.5;
    disc.position.set(0, -0.14, 0.84);
    headPivot.add(disc);
    addEyes(headPivot, 0.23, 0.08, 0.18, 0.045, 0x161210);

    for (const s of [-1, 1]) {
      // Sweeping curved ivory boar tusks
      const tusk = createTaperedCurveMesh(
        [[s * 0.16, -0.16, 0.44], [s * 0.28, -0.08, 0.58], [s * 0.26, 0.14, 0.52]],
        0.048, 0.01, tuskM, 8, 8
      );
      const earP = new THREE.Group();
      earP.position.set(s * 0.24, 0.24, -0.02);
      const ear = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), darkM));
      ear.scale.set(0.75, 1.35, 0.38);
      earP.add(ear);
      earP.rotation.z = s * -0.35;
      headPivot.add(tusk, earP);
      ears.push({ pivot: earP, baseZ: earP.rotation.z, side: s });
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.86, -0.92);
    tailPivot.add(createTaperedCurveMesh([[0, 0, 0], [0, -0.18, -0.14], [0.05, -0.34, -0.1]], 0.032, 0.015, darkM, 6, 6));
    bodyGroup.add(tailPivot);

    addOrganicLeg(-0.34, 0.64, 0.48, 0.12, 0.64, furM, darkM, darkM, 0, false);
    addOrganicLeg(0.34, 0.64, 0.48, 0.12, 0.64, furM, darkM, darkM, Math.PI, false);
    addOrganicLeg(-0.32, 0.62, -0.48, 0.125, 0.62, furM, darkM, darkM, Math.PI, false);
    addOrganicLeg(0.32, 0.62, -0.48, 0.125, 0.62, furM, darkM, darkM, 0, false);
  } else if (speciesId === 'lion') {
    const furM = makeFurMat(0xffffff);
    const maneM = makeSolidMat(0x6e3b14, { roughness: 0.92 });
    const maneDarkM = makeSolidMat(0x472309, { roughness: 0.94 });
    const muzzleM = makeSolidMat(0xf0d8a8, { roughness: 0.8 });
    const noseM = makeSolidMat(0x2e1a12, { roughness: 0.5 });

    // Powerful feline silhouette (broad shoulders, athletic waist, strong hind legs)
    const torsoGeo = createOrganicLoft([
      { z: -1.04, y: 1.04, rx: 0.08, ry: 0.08 },
      { z: -0.76, y: 1.08, rx: 0.42, ry: 0.44 },
      { z: -0.14, y: 1.06, rx: 0.38, ry: 0.4 },
      { z: 0.52, y: 1.14, rx: 0.5, ry: 0.54 },
      { z: 0.94, y: 1.18, rx: 0.42, ry: 0.46 }
    ], 16);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.32, 1.02);

    // Sculpted layered multi-tuft royal lion mane (zero dodecahedron!)
    const maneCore = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), maneM));
    maneCore.scale.set(1.02, 1.12, 0.86);
    headPivot.add(maneCore);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const tuft = enableShadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 7), i % 2 ? maneM : maneDarkM));
      tuft.position.set(Math.cos(ang) * 0.46, Math.sin(ang) * 0.5 - 0.02, -0.06);
      tuft.rotation.z = ang - Math.PI * 0.5;
      tuft.rotation.x = -0.35;
      headPivot.add(tuft);
    }
    const face = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), furM));
    face.scale.set(0.96, 0.94, 1.1);
    face.position.set(0, -0.02, 0.24);
    const muzzle = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), muzzleM));
    muzzle.scale.set(1.0, 0.82, 1.15);
    muzzle.position.set(0, -0.1, 0.48);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), noseM);
    nose.scale.set(1.25, 0.8, 0.8);
    nose.position.set(0, -0.04, 0.68);
    headPivot.add(face, muzzle, nose);
    addEyes(headPivot, 0.19, 0.08, 0.48, 0.048, 0xd99b26, 0x3b2600);

    for (const s of [-1, 1]) {
      const earP = new THREE.Group();
      earP.position.set(s * 0.28, 0.3, 0.14);
      const ear = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), furM));
      ear.scale.set(0.9, 1.0, 0.45);
      earP.add(ear);
      headPivot.add(earP);
      ears.push({ pivot: earP, baseZ: 0, side: s });
    }
    bodyGroup.add(headPivot);

    // Sweeping curved feline tail with dark tufted tip
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.08, -0.98);
    tailPivot.add(createTaperedCurveMesh([[0, 0, 0], [0, -0.26, -0.34], [0, -0.58, -0.62], [0, -0.5, -0.82]], 0.052, 0.032, furM, 10, 8));
    const tuft = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), maneDarkM));
    tuft.scale.set(0.85, 0.85, 1.5);
    tuft.position.set(0, -0.5, -0.86);
    tailPivot.add(tuft);
    bodyGroup.add(tailPivot);

    addOrganicLeg(-0.32, 0.96, 0.64, 0.135, 0.96, furM, furM, muzzleM, 0, true);
    addOrganicLeg(0.32, 0.96, 0.64, 0.135, 0.96, furM, furM, muzzleM, Math.PI, true);
    addOrganicLeg(-0.32, 0.96, -0.64, 0.145, 0.96, furM, furM, muzzleM, Math.PI, true);
    addOrganicLeg(0.32, 0.96, -0.64, 0.145, 0.96, furM, furM, muzzleM, 0, true);
  } else if (speciesId === 'bear') {
    const furM = makeFurMat(0xffffff);
    const snoutM = makeSolidMat(0x8a6142, { roughness: 0.82 });
    const darkM = makeSolidMat(0x22150c, { roughness: 0.72 });

    // Massive grizzly bear anatomy with pronounced shoulder hump
    const torsoGeo = createOrganicLoft([
      { z: -1.12, y: 1.06, rx: 0.12, ry: 0.12 },
      { z: -0.78, y: 1.18, rx: 0.62, ry: 0.64 },
      { z: -0.1, y: 1.24, rx: 0.68, ry: 0.72 },
      { z: 0.56, y: 1.38, rx: 0.66, ry: 0.76 }, // Shoulder hump
      { z: 1.02, y: 1.32, rx: 0.44, ry: 0.48 }
    ], 16);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.36, 1.08);
    const skull = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), furM));
    skull.scale.set(1.02, 0.96, 1.08);
    const snoutGeo = createOrganicLoft([
      { z: 0.2, y: -0.06, rx: 0.26, ry: 0.24 },
      { z: 0.52, y: -0.1, rx: 0.17, ry: 0.16 },
      { z: 0.66, y: -0.09, rx: 0.12, ry: 0.11 }
    ], 12);
    headPivot.add(skull, enableShadow(new THREE.Mesh(snoutGeo, snoutM)));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), darkM);
    nose.position.set(0, -0.06, 0.68);
    headPivot.add(nose);
    addEyes(headPivot, 0.24, 0.1, 0.34, 0.048, 0x16100a);

    for (const s of [-1, 1]) {
      const earP = new THREE.Group();
      earP.position.set(s * 0.32, 0.34, -0.02);
      const ear = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), furM));
      ear.scale.set(1.0, 1.0, 0.48);
      earP.add(ear);
      headPivot.add(earP);
      ears.push({ pivot: earP, baseZ: 0, side: s });
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.12, -1.12);
    tailPivot.add(enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), furM)));
    bodyGroup.add(tailPivot);

    addOrganicLeg(-0.46, 0.94, 0.64, 0.2, 0.94, furM, furM, darkM, 0, true);
    addOrganicLeg(0.46, 0.94, 0.64, 0.2, 0.94, furM, furM, darkM, Math.PI, true);
    addOrganicLeg(-0.46, 0.92, -0.62, 0.21, 0.92, furM, furM, darkM, Math.PI, true);
    addOrganicLeg(0.46, 0.92, -0.62, 0.21, 0.92, furM, furM, darkM, 0, true);
  } else {
    // deer, gazelle, golden_deer — graceful cervidae/antelope anatomy!
    const isGazelle = speciesId === 'gazelle';
    const furM = makeFurMat(0xffffff);
    const bellyM = makeSolidMat(isGolden ? 0xfff5c0 : 0xf6eee2, {
      roughness: isGolden ? 0.3 : 0.84,
      metalness: isGolden ? 0.45 : 0.02,
      emissive: isGolden ? 0xd9a000 : 0,
      emissiveIntensity: isGolden ? 0.38 : 0
    });
    const hoofM = makeSolidMat(isGolden ? 0x996d14 : 0x221e1c, { roughness: 0.42 });
    const antlerM = makeSolidMat(isGolden ? 0xfff2a8 : isGazelle ? 0x2b2520 : 0xd9cab0, {
      roughness: isGolden ? 0.16 : 0.52,
      metalness: isGolden ? 0.82 : 0.08,
      emissive: isGolden ? 0xffd700 : 0x000000,
      emissiveIntensity: isGolden ? 0.95 : 0.0
    });

    // Graceful sculpted deer torso (deep chest, slender waist, rounded hindquarters)
    const torsoGeo = createOrganicLoft([
      { z: -0.96, y: 1.24, rx: 0.07, ry: 0.07 },
      { z: -0.72, y: 1.3, rx: 0.38, ry: 0.4 },
      { z: -0.14, y: 1.26, rx: 0.35, ry: 0.37 },
      { z: 0.44, y: 1.32, rx: 0.41, ry: 0.45 },
      { z: 0.8, y: 1.38, rx: 0.28, ry: 0.32 },
      { z: 0.96, y: 1.44, rx: 0.14, ry: 0.16 }
    ], 16);
    bodyGroup.add(enableShadow(new THREE.Mesh(torsoGeo, furM)));

    // Creamy white rump patch (iconic deer/gazelle field mark)
    const rump = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bellyM));
    rump.scale.set(0.95, 1.05, 0.55);
    rump.position.set(0, 1.26, -0.82);
    bodyGroup.add(rump);

    // Graceful arched neck + refined deer head + sculpted branching antlers!
    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.46, 0.72);
    const neckGeo = createOrganicLoft([
      { z: -0.08, y: -0.06, rx: 0.25, ry: 0.28 },
      { z: 0.06, y: 0.32, rx: 0.19, ry: 0.21 },
      { z: 0.18, y: 0.68, rx: 0.15, ry: 0.16 }
    ], 12);
    const skull = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), furM));
    skull.scale.set(0.86, 0.9, 1.24);
    skull.position.set(0, 0.76, 0.28);
    const snoutGeo = createOrganicLoft([
      { z: 0.36, y: 0.72, rx: 0.14, ry: 0.13 },
      { z: 0.58, y: 0.68, rx: 0.095, ry: 0.085 },
      { z: 0.72, y: 0.67, rx: 0.065, ry: 0.055 }
    ], 10);
    const snout = enableShadow(new THREE.Mesh(snoutGeo, bellyM));
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), hoofM);
    nose.position.set(0, 0.68, 0.73);
    headPivot.add(enableShadow(new THREE.Mesh(neckGeo, furM)), skull, snout, nose);
    addEyes(headPivot, 0.17, 0.82, 0.4, 0.048, isGolden ? 0xffffff : 0x14100c, isGolden ? 0xffe875 : 0);

    for (const s of [-1, 1]) {
      // Leaf-shaped deer ears
      const earP = new THREE.Group();
      earP.position.set(s * 0.18, 0.92, 0.16);
      const ear = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), furM));
      ear.scale.set(0.55, 1.45, 0.36);
      ear.position.y = 0.12;
      earP.add(ear);
      earP.rotation.z = s * -0.58;
      headPivot.add(earP);
      ears.push({ pivot: earP, baseZ: earP.rotation.z, side: s });

      if (isGazelle) {
        // S-curved lyre horns
        const horn = createTaperedCurveMesh(
          [[s * 0.09, 0.96, 0.2], [s * 0.16, 1.24, 0.04], [s * 0.2, 1.54, 0.14]],
          0.042, 0.012, antlerM, 10, 8
        );
        headPivot.add(horn);
      } else {
        // Majestic multi-tine sweeping curved deer / royal golden antlers!
        const hScale = isGolden ? 1.32 : 1.0;
        const mainBeam = createTaperedCurveMesh(
          [
            [s * 0.09, 0.96, 0.22],
            [s * 0.26 * hScale, 1.24 * hScale, 0.16],
            [s * 0.44 * hScale, 1.54 * hScale, 0.24],
            [s * 0.42 * hScale, 1.78 * hScale, 0.38]
          ],
          0.042, 0.012, antlerM, 12, 8
        );
        const browTine = createTaperedCurveMesh(
          [[s * 0.18 * hScale, 1.12 * hScale, 0.2], [s * 0.22 * hScale, 1.26 * hScale, 0.42], [s * 0.18 * hScale, 1.4 * hScale, 0.5]],
          0.026, 0.008, antlerM, 8, 6
        );
        const midTine = createTaperedCurveMesh(
          [[s * 0.35 * hScale, 1.38 * hScale, 0.2], [s * 0.54 * hScale, 1.56 * hScale, 0.12], [s * 0.58 * hScale, 1.72 * hScale, 0.08]],
          0.024, 0.008, antlerM, 8, 6
        );
        headPivot.add(mainBeam, browTine, midTine);
        if (isGolden) {
          const crownTine = createTaperedCurveMesh(
            [[s * 0.44 * hScale, 1.58 * hScale, 0.26], [s * 0.64 * hScale, 1.82 * hScale, 0.32]],
            0.022, 0.008, antlerM, 6, 6
          );
          headPivot.add(crownTine);
        }
      }
    }
    bodyGroup.add(headPivot);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.32, -0.92);
    const tail = enableShadow(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 8), bellyM));
    tail.rotation.x = -0.92;
    tail.position.set(0, -0.06, -0.1);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    const legH = isGazelle ? 1.18 : 1.14;
    addOrganicLeg(-0.23, legH, 0.56, 0.09, legH, furM, furM, hoofM, 0, false);
    addOrganicLeg(0.23, legH, 0.56, 0.09, legH, furM, furM, hoofM, Math.PI, false);
    addOrganicLeg(-0.24, legH, -0.58, 0.105, legH, furM, furM, hoofM, Math.PI, false);
    addOrganicLeg(0.24, legH, -0.58, 0.105, legH, furM, furM, hoofM, 0, false);

    if (isGolden) {
      const ringGeo = new THREE.TorusGeometry(1.18, 0.036, 8, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffe875,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
      });
      haloMesh = new THREE.Mesh(ringGeo, ringMat);
      haloMesh.rotation.x = Math.PI * 0.5;
      haloMesh.position.y = 0.22;
      root.add(haloMesh);
    }
  }

  // Record original PBR materials & create shared FLIR thermal override material
  const flirMat = createFLIRThermalMaterial(isGolden);
  const meshMatPairs = [];
  bodyGroup.traverse((obj) => {
    if (obj.isMesh && obj.material && !obj.userData.hitZone) {
      meshMatPairs.push({ mesh: obj, normalMat: obj.material });
    }
  });

  // Invisible generous arcade hit colliders (Crit = head/chest star zone, Body = torso)
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const isFlying = sp.flying;
  const critHit = new THREE.Mesh(
    new THREE.SphereGeometry(isFlying ? 0.85 : 0.8, 10, 8),
    hitMat
  );
  critHit.position.set(0, isFlying ? 0.1 : (speciesId === 'rabbit' ? 0.85 : 1.55), isFlying ? 0.55 : 0.72);
  critHit.userData.hitZone = 'crit';
  bodyGroup.add(critHit);

  const bodyHit = new THREE.Mesh(
    new THREE.BoxGeometry(isFlying ? 3.5 : 1.65, isFlying ? 1.05 : 1.68, isFlying ? 2.35 : 2.6),
    hitMat
  );
  bodyHit.position.set(0, isFlying ? 0.05 : 0.98, 0);
  bodyHit.userData.hitZone = 'body';
  bodyGroup.add(bodyHit);

  const applyVisionMode = (mode) => {
    for (const pair of meshMatPairs) {
      if (mode === 'flir') {
        pair.mesh.material = flirMat;
      } else {
        pair.mesh.material = pair.normalMat;
        if (pair.normalMat.emissive) {
          if (mode === 'nvg') {
            pair.normalMat.emissive.setHex(isGolden ? 0xffe042 : 0x268a5c);
            pair.normalMat.emissiveIntensity = isGolden ? 0.92 : 0.34;
          } else {
            pair.normalMat.emissive.setHex(isGolden ? 0xd99b00 : 0x000000);
            pair.normalMat.emissiveIntensity = isGolden ? 0.42 : 0.0;
          }
        }
      }
    }
  };
  applyVisionMode(visionMode);

  root.scale.setScalar(sp.scale);
  return {
    root,
    bodyGroup,
    legs,
    wings,
    ears,
    headPivot,
    tailPivot,
    haloMesh,
    contactShadow,
    critHit,
    bodyHit,
    applyVisionMode
  };
}
