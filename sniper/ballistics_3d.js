import * as THREE from './lib/three.module.min.js';
import { getWeaponPBR, getSoftSprite } from './pbr_textures.js';

// ===== 1. PARABOLIC BALLISTIC ARC EVALUATION (Gravity Drop + Crosswind Drift) =====
export function buildBallisticArc(startPos, endPos, windX = 0, bulletSpeedFactor = 1.0) {
  const delta = new THREE.Vector3().subVectors(endPos, startPos);
  const dist = Math.max(1.0, delta.length());
  const forward = delta.clone().normalize();
  const side = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
  else side.normalize();

  const spd = Math.max(0.7, bulletSpeedFactor);
  // Realistic subtle sniper gravity loft & wind curve along flight path
  const arcHeight = THREE.MathUtils.clamp((dist * dist * 0.00016) / (spd * spd), 0.14, 2.2);
  const windCurve = THREE.MathUtils.clamp((-windX * dist * 0.0045) / spd, -1.6, 1.6);
  // Real-time visible flight duration (0.08s short range .. 0.36s long range)
  const flightTime = THREE.MathUtils.clamp(dist / (285 * spd), 0.08, 0.36);

  const samplePos = (t, out = new THREE.Vector3()) => {
    const tc = THREE.MathUtils.clamp(t, 0, 1);
    const parab = 4.0 * tc * (1.0 - tc);
    out.lerpVectors(startPos, endPos, tc);
    out.y += arcHeight * parab;
    out.addScaledVector(side, windCurve * parab);
    return out;
  };

  const sampleTangent = (t, out = new THREE.Vector3()) => {
    const tc = THREE.MathUtils.clamp(t, 0, 1);
    const dParab = 4.0 * (1.0 - 2.0 * tc);
    out.copy(delta);
    out.y += arcHeight * dParab;
    out.addScaledVector(side, windCurve * dParab);
    return out.normalize();
  };

  return {
    startPos: startPos.clone(),
    endPos: endPos.clone(),
    dist,
    forward,
    side,
    arcHeight,
    windCurve,
    flightTime,
    samplePos,
    sampleTangent
  };
}

// ===== 2. PRECISION .338 LAPUA MAGNUM SPITZER BOAT-TAIL COPPER BULLET (LatheGeometry + PBR) =====
function createMachConeShader(isPrimary = true) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: isPrimary ? 0.68 : 0.42 },
      uThermal: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uThermal;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 41.3);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // vUv.y: 1.0 = nose apex, 0.0 = flared rear rim
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));

        // Smooth edge-dissolving Schlieren Fresnel envelope:
        // Zero hard silhouette edge (fades cleanly to 0 as ndotv -> 0) AND subtle hollow core (fades toward center)!
        float outerSoft = smoothstep(0.02, 0.42, ndotv);
        float shellPeak = pow(clamp(1.0 - ndotv * 0.58, 0.0, 1.0), 1.45);
        float fresnelWall = outerSoft * shellPeak;

        // Smooth front-tip and rear-skirt axial dissolve (ZERO sharp geometric cutoff!)
        float axialFade = smoothstep(0.0, 0.46, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

        // High-speed supersonic air-compression striations scrolling backward over the cone
        float flow1 = vnoise(vec2(vUv.x * 16.0 + vUv.y * 4.5, vUv.y * 7.5 - uTime * 22.0));
        float flow2 = vnoise(vec2(vUv.x * 32.0 - vUv.y * 7.0, vUv.y * 14.0 - uTime * 34.0));
        float wisps = 0.45 + 0.55 * (flow1 * 0.65 + flow2 * 0.35);

        // Subtle aerodynamic pressure rim highlight near nose shock front
        float shockCrest = exp(-pow((vUv.y - 0.78) * 5.2, 2.0)) * 0.82;

        float alpha = (fresnelWall * wisps * 1.15 + shockCrest * outerSoft * 0.72) * axialFade * uOpacity;
        if (alpha < 0.004) discard;

        // Crisp photographic Schlieren vapor tint visible in BOTH bright daylight & night!
        vec3 coolVapor = vec3(0.90, 0.96, 1.00);
        vec3 warmRim   = vec3(1.00, 0.94, 0.82);
        vec3 col = mix(coolVapor, warmRim, clamp(shockCrest * 0.55 + (1.0 - ndotv) * 0.25, 0.0, 1.0));
        if (uThermal > 0.5) {
          col = mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.72, 0.32), shockCrest);
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.76));
      }
    `
  });
}

function createCorkscrewWakeMesh() {
  // Helical swirling turbulent vapor wake trailing smoothly behind the boat-tail (NO stiff grey stick!)
  const length = 6.2;
  const segsY = 48;
  const segsR = 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segsY; i++) {
    const t = i / segsY; // 0 = right behind boat-tail, 1 = far turbulent dissipation
    const y = -0.28 - t * length;
    // Gentle corkscrew centerline precession caused by supersonic bullet spin!
    const spiralPhase = t * Math.PI * 5.5;
    const spiralAmp = 0.012 + t * 0.068;
    const cx = Math.cos(spiralPhase) * spiralAmp;
    const cz = Math.sin(spiralPhase) * spiralAmp;
    const radius = 0.032 + Math.pow(t, 0.78) * 0.175;

    for (let j = 0; j <= segsR; j++) {
      const u = j / segsR;
      const ang = u * Math.PI * 2 + t * 7.5;
      positions.push(cx + Math.cos(ang) * radius, y, cz + Math.sin(ang) * radius);
      uvs.push(u, t);
    }
  }
  const stride = segsR + 1;
  for (let i = 0; i < segsY; i++) {
    for (let j = 0; j < segsR; j++) {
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

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uThermal: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uThermal;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // vUv.y: 0 near boat-tail -> 1 far behind
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float softEdge = smoothstep(0.04, 0.55, ndotv);

        // Twin helical vortex filaments twisting rapidly backward
        float helixA = pow(0.5 + 0.5 * sin((vUv.x * 2.0 + vUv.y * 5.2 - uTime * 3.8) * 6.2831), 2.2);
        float turb = vnoise(vec2(vUv.x * 8.0 + vUv.y * 4.0, vUv.y * 12.0 - uTime * 16.0));
        float filament = mix(0.32, 1.0, helixA * 0.65 + turb * 0.35);

        // Fade cleanly right at boat-tail start and dissolve smoothly along trail length
        float startFade = smoothstep(0.0, 0.04, vUv.y);
        float tailFade = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.35);

        // Warm propellant trace near tail transitioning to crisp white-silver vortex mist
        float hotTail = exp(-vUv.y * 7.5);
        vec3 col = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.82, 0.52), hotTail * 0.78);
        if (uThermal > 0.5) {
          col = mix(vec3(0.38, 0.65, 1.0), vec3(1.0, 0.82, 0.32), hotTail);
        }

        float alpha = softEdge * filament * startFade * tailFade * 0.68;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
      }
    `
  });

  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function buildSpitzerBulletAssembly(scale = 1.0) {
  const root = new THREE.Group();
  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  const copperPBR = getWeaponPBR('copper');
  const knurlPBR = getWeaponPBR('knurl');

  // 1) Precision Spitzer Copper Jacket Lathe Profile (from boat-tail base to ballistic tip collar)
  const jacketPts = [
    new THREE.Vector2(0.001, -0.305), // Base center
    new THREE.Vector2(0.047, -0.305), // Boat-tail rear rim
    new THREE.Vector2(0.056, -0.255), // Boat-tail taper mid
    new THREE.Vector2(0.066, -0.195), // Bearing surface heel
    new THREE.Vector2(0.068, -0.110), // Full-caliber bearing surface
    new THREE.Vector2(0.067, -0.072), // Cannelure lower shoulder
    new THREE.Vector2(0.061, -0.056), // Cannelure recessed groove
    new THREE.Vector2(0.061, -0.042), // Cannelure groove top
    new THREE.Vector2(0.068, -0.026), // Cannelure upper shoulder
    new THREE.Vector2(0.068, 0.065),  // Upper bearing surface
    new THREE.Vector2(0.064, 0.125),  // Secant ogive curve 1
    new THREE.Vector2(0.054, 0.185),  // Secant ogive curve 2
    new THREE.Vector2(0.040, 0.242),  // Secant ogive curve 3
    new THREE.Vector2(0.023, 0.296),  // Polymer tip meplat collar
    new THREE.Vector2(0.001, 0.296)
  ];
  const jacketGeo = new THREE.LatheGeometry(jacketPts, 32);
  jacketGeo.computeVertexNormals();
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xf4b67c,
    map: copperPBR.map,
    normalMap: copperPBR.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: copperPBR.roughnessMap,
    roughness: 0.18,
    metalness: 0.94,
    envMapIntensity: 2.35
  });
  const jacketMesh = new THREE.Mesh(jacketGeo, copperMat);
  spinGroup.add(jacketMesh);

  // 2) Machined Cannelure Knurled Ring Band (authentic match-grade crimp visual detail!)
  const cannelureGeo = new THREE.CylinderGeometry(0.0622, 0.0622, 0.022, 32, 1, true);
  const cannelureMat = new THREE.MeshStandardMaterial({
    color: 0x7c4620,
    map: knurlPBR.map,
    normalMap: knurlPBR.normalMap,
    normalScale: new THREE.Vector2(2.0, 2.0),
    roughness: 0.44,
    metalness: 0.88,
    envMapIntensity: 1.5
  });
  const cannelure = new THREE.Mesh(cannelureGeo, cannelureMat);
  cannelure.position.y = -0.049;
  spinGroup.add(cannelure);

  // 3) Aerodynamic Match-Grade Ballistic Polymer Tip (sharp metallic crimson-graphite tip)
  const tipPts = [
    new THREE.Vector2(0.023, 0.294),
    new THREE.Vector2(0.017, 0.330),
    new THREE.Vector2(0.010, 0.368),
    new THREE.Vector2(0.003, 0.402),
    new THREE.Vector2(0.0005, 0.414)
  ];
  const tipGeo = new THREE.LatheGeometry(tipPts, 24);
  tipGeo.computeVertexNormals();
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0x8f1d1d,
    roughness: 0.24,
    metalness: 0.36,
    envMapIntensity: 1.8
  });
  const tipMesh = new THREE.Mesh(tipGeo, tipMat);
  spinGroup.add(tipMesh);

  // 4) Hot Incandescent Boat-Tail Base Glow (heated by chamber propellant gases!)
  const baseGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.044, 20),
    new THREE.MeshBasicMaterial({ color: 0xff9238 })
  );
  baseGlow.rotation.x = Math.PI * 0.5;
  baseGlow.position.y = -0.307;
  spinGroup.add(baseGlow);

  // Subtle soft base heat bloom sprite (tiny, natural, never a giant orb)
  const baseHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSoftSprite('muzzle'),
      color: 0xff9c42,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  baseHalo.position.set(0, -0.33, 0);
  baseHalo.scale.set(0.24, 0.24, 1);
  root.add(baseHalo);

  // 5) Real Soft-Edge Fresnel Supersonic Mach Vapor Cone (Primary Nose + Secondary Tail Shimmer)
  const primaryMachMat = createMachConeShader(true);
  const primaryConeGeo = new THREE.CylinderGeometry(0.014, 0.34, 1.08, 36, 12, true);
  // Flip UV y so 1.0 = nose apex, 0.0 = flared rear rim
  const primaryCone = new THREE.Mesh(primaryConeGeo, primaryMachMat);
  primaryCone.position.y = -0.18;
  root.add(primaryCone);

  const secondaryMachMat = createMachConeShader(false);
  const secondaryConeGeo = new THREE.CylinderGeometry(0.068, 0.44, 1.35, 32, 10, true);
  const secondaryCone = new THREE.Mesh(secondaryConeGeo, secondaryMachMat);
  secondaryCone.position.y = -0.78;
  root.add(secondaryCone);

  // 6) Helical Corkscrew Swirling Vapor Trail (replaces stiff straight grey rod!)
  const wake = createCorkscrewWakeMesh();
  root.add(wake.mesh);

  // Dedicated warm fill point light riding right alongside the copper slug so bullet gleams vividly in day/sunset/night!
  const glintLight = new THREE.PointLight(0xffe0b2, 1.4, 3.5);
  glintLight.position.set(0.4, 0.25, 0.4);
  root.add(glintLight);

  root.scale.setScalar(scale);

  return {
    root,
    spinGroup,
    wakeMesh: wake.mesh,
    updateEffects(dt, totalTime, isThermal = false) {
      // High-speed rifling spin (~1:10" twist at Mach 2.7 -> rapid axial rotation even in slow-mo!)
      spinGroup.rotation.y += dt * 78.0;
      const th = isThermal ? 1.0 : 0.0;
      primaryMachMat.uniforms.uTime.value = totalTime;
      primaryMachMat.uniforms.uThermal.value = th;
      secondaryMachMat.uniforms.uTime.value = totalTime * 1.15;
      secondaryMachMat.uniforms.uThermal.value = th;
      wake.mat.uniforms.uTime.value = totalTime;
      wake.mat.uniforms.uThermal.value = th;
    }
  };
}

// ===== 3. REAL-TIME CURVED SUPERSONIC VAPOR TRACE (1x / 4x / 8x / 12x Scope Flight Visibility!) =====
export function createParabolicVaporTrace(arc, isCrit = false, isThermal = false) {
  const segs = 44;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    pts.push(arc.samplePos(i / segs, new THREE.Vector3()));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  // Slender tapered vapor tube along the true parabolic trajectory (clearly visible through optical scope!)
  const geo = new THREE.TubeGeometry(curve, segs, isCrit ? 0.072 : 0.062, 10, false);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uHeadT: { value: 0.0 },     // Current bullet position along curve [0..1]
      uFade: { value: 1.0 },      // Overall dissipation after bullet arrives
      uTime: { value: 0.0 },
      uColor: {
        value: new THREE.Color(isThermal ? 0x99d6ff : isCrit ? 0xfff4d4 : 0xf4faff)
      }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uHeadT;
      uniform float uFade;
      uniform float uTime;
      uniform vec3 uColor;

      void main() {
        // Only draw vapor wake behind the live flying projectile (vUv.x <= uHeadT)!
        float behind = smoothstep(uHeadT + 0.01, uHeadT - 0.025, vUv.x);
        if (behind <= 0.002) discard;

        // Strongest vapor condensation right behind bullet nose, tapering softly into wispy air
        float distBehind = max(0.0, uHeadT - vUv.x);
        float wakeFalloff = exp(-distBehind * 2.4) * 0.72 + 0.28 * (1.0 - distBehind);
        float muzzleFade = smoothstep(0.0, 0.04, vUv.x);

        // Helical turbulent shimmer along vapor trace
        float swirl = 0.58 + 0.42 * sin(vUv.x * 58.0 + vUv.y * 12.56 - uTime * 14.0);
        float ndotv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float softEdge = smoothstep(0.05, 0.65, ndotv);

        // Bright glinting copper/white flash right at projectile tip
        float headFlash = exp(-distBehind * 28.0) * 1.45;

        float alpha = (behind * wakeFalloff * swirl * softEdge * 0.68 + headFlash * behind * 0.78) * muzzleFade * uFade;
        if (alpha < 0.004) discard;

        vec3 col = mix(uColor, vec3(1.0, 0.86, 0.56), clamp(headFlash, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  // Live flying glinting copper streak head sprite so the player tracks the bullet mid-air in 1x/4x/8x!
  const glintSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSoftSprite('spark'),
      color: isCrit ? 0xffe296 : 0xffd28a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glintSprite.scale.set(0.85, 0.85, 1);
  glintSprite.position.copy(arc.startPos);

  return { mesh, mat, glintSprite };
}
