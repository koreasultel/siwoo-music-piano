import * as THREE from './lib/three.module.min.js';
import { getBarkPBR, getFoliageTexture, getRockPBR, getSoftSprite } from './pbr_textures.js';

// ===== 1. PHYSICALLY-BASED ATMOSPHERIC SKY + VOLUMETRIC-LOOK CLOUDS + MILKY WAY =====
export function createPhotorealSky(cfg, sunDir) {
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uZenithColor: { value: new THREE.Color(cfg.skyTop) },
    uHorizonColor: { value: new THREE.Color(cfg.skyBottom) },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uCloudColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0xffc68a : cfg.id === 'alpine' ? 0xeef6ff : cfg.id === 'night' ? 0x163830 : 0xffffff
      )
    },
    uCloudShadow: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x8f3e32 : cfg.id === 'alpine' ? 0x89a6c4 : cfg.id === 'night' ? 0x061614 : 0x7ca2c4
      )
    },
    uIsNight: { value: cfg.nightVision ? 1.0 : 0.0 },
    uCloudDensity: { value: cfg.id === 'alpine' ? 0.64 : cfg.id === 'savanna' ? 0.5 : cfg.id === 'night' ? 0.3 : 0.62 },
    uThermal: { value: 0.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldDir;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudShadow;
      uniform float uIsNight;
      uniform float uCloudDensity;
      uniform float uThermal;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          val += amp * vnoise(p);
          p = rot * p * 2.04 + vec2(11.3, 7.1);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.2, 1.0);
        float hFactor = pow(max(0.0001, 1.0 - max(0.0, elev)), 2.4);

        // Rayleigh sky base gradient
        vec3 sky = mix(uZenithColor, uHorizonColor, hFactor);

        // Subtle warm atmospheric haze right near horizon
        float horizonBand = exp(-abs(dir.y) * 9.0);
        sky = mix(sky, mix(uHorizonColor, uSunColor, uIsNight > 0.5 ? 0.12 : 0.35), horizonBand * 0.48);

        // Mie forward scattering & crisp solar/lunar disc
        float sunCos = max(0.0, dot(dir, normalize(uSunDir)));
        float mieWide = pow(max(0.0001, sunCos), 6.0) * (uIsNight > 0.5 ? 0.16 : 0.42);
        float mieTight = pow(max(0.0001, sunCos), 64.0) * (uIsNight > 0.5 ? 0.38 : 0.95);
        float sunDisc = smoothstep(0.9984, 0.9994, sunCos);

        if (uIsNight > 0.5) {
          // Twinkling stars + Milky Way band + textured full moon
          if (dir.y > 0.02) {
            vec2 starUv = dir.xz / max(0.18, dir.y + 0.18) * 140.0;
            vec2 cell = floor(starUv);
            float rnd = hash21(cell);
            if (rnd > 0.986) {
              vec2 fp = fract(starUv) - 0.5;
              float dist = length(fp);
              float tw = 0.65 + 0.35 * sin(uTime * 3.0 + rnd * 90.0);
              float star = smoothstep(0.26, 0.02, dist) * tw * smoothstep(0.02, 0.22, dir.y);
              sky += vec3(0.75, 0.96, 1.0) * star * 1.15;
            }
            // Subtle diagonal Milky Way glow
            float mwAxis = abs(dir.x * 0.7 + dir.z * 0.35 - dir.y * 0.45);
            float mwBand = exp(-mwAxis * 5.5) * smoothstep(0.05, 0.45, dir.y);
            float mwDust = fbm(dir.xz * 4.5 / max(0.25, dir.y + 0.2));
            sky += vec3(0.10, 0.24, 0.28) * mwBand * mwDust * 0.65;
          }
          // Full moon disc with soft crater modulation
          float crater = fbm(dir.xy * 65.0) * 0.28;
          vec3 moonCol = vec3(0.88, 0.98, 0.94) * (1.0 - crater);
          sky += uSunColor * (mieWide + mieTight * 0.85);
          sky = mix(sky, moonCol * 1.45, sunDisc);
        } else {
          sky += uSunColor * mieWide * 0.72;
          sky += mix(uSunColor, vec3(1.0), 0.5) * mieTight;
          sky += vec3(1.4, 1.35, 1.2) * sunDisc;
        }

        // Volumetric-look layered drifting clouds projected onto upper dome
        if (dir.y > 0.015) {
          float planeT = 1.0 / max(0.075, dir.y + 0.11);
          vec2 cUv = dir.xz * planeT * 0.52 + vec2(uTime * 0.012, uTime * 0.005);
          float baseN = fbm(cUv * 1.65);
          float detailN = fbm(cUv * 3.8 - vec2(uTime * 0.008, 0.0));
          float shape = baseN * 0.72 + detailN * 0.28;
          float thresh = 0.96 - uCloudDensity * 0.68;
          float cloudMask = smoothstep(thresh, thresh + 0.22, shape);
          cloudMask *= smoothstep(0.015, 0.15, dir.y);

          // Self-shadowing & bright silver-lining toward sun
          vec2 sunOff = normalize(uSunDir.xz + vec2(0.0001)) * 0.11;
          float litSample = fbm((cUv + sunOff) * 1.65);
          float selfLit = clamp(0.5 + (shape - litSample) * 3.4, 0.0, 1.0);
          float silver = pow(max(0.0001, sunCos), 10.0) * (1.0 - cloudMask * 0.45) * 0.7;
          vec3 cCol = mix(uCloudShadow, uCloudColor, selfLit);
          cCol += uSunColor * silver;

          sky = mix(sky, cCol, cloudMask * (uIsNight > 0.5 ? 0.52 : 0.94));
        }

        // Below-horizon ground bounce fallback
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor * 0.75, uCloudShadow * 0.45, clamp(-dir.y * 5.0, 0.0, 1.0));
        }

        // FLIR Thermal sky cooling override
        if (uThermal > 0.01) {
          float lum = dot(sky, vec3(0.299, 0.587, 0.114));
          vec3 thermSky = mix(vec3(0.03, 0.05, 0.16), vec3(0.10, 0.18, 0.36), clamp(lum * 0.85, 0.0, 1.0));
          sky = mix(sky, thermSky, uThermal);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(310, 32, 20), skyMat);
  mesh.renderOrder = -10;
  return { mesh, uniforms: skyUniforms };
}

// ===== 2. REAL-TIME IBL ENVIRONMENT MAP (PMREMGenerator) =====
export function bakeStageEnvironment(renderer, cfg, sunDir, prevRenderTarget = null) {
  if (prevRenderTarget) {
    try {
      prevRenderTarget.dispose();
    } catch (_) {}
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Procedural gradient lighting dome for crisp metallic & glass reflections
  const domeGeo = new THREE.SphereGeometry(20, 24, 16);
  const pos = domeGeo.attributes.position;
  const cols = [];
  const topC = new THREE.Color(cfg.skyTop);
  const horC = new THREE.Color(cfg.skyBottom);
  const gndC = new THREE.Color(cfg.groundAccent).multiplyScalar(0.65);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const ny = pos.getY(i) / 20;
    if (ny >= 0) {
      tmp.copy(horC).lerp(topC, Math.pow(ny, 0.65));
    } else {
      tmp.copy(horC).lerp(gndC, Math.min(1, -ny * 2.2));
    }
    cols.push(tmp.r, tmp.g, tmp.b);
  }
  domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  envScene.add(
    new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))
  );

  // Bright HDR-style sun reflector disc so gunmetal & scope lenses catch crisp specular highlights!
  const sunBounce = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.sunColor).multiplyScalar(cfg.nightVision ? 1.8 : 3.2) })
  );
  sunBounce.position.copy(sunDir).normalize().multiplyScalar(15);
  envScene.add(sunBounce);

  // Warm rim bounce panel on opposite horizon for sculpted silhouette rim highlights
  const rimPanel = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.skyBottom).multiplyScalar(1.35) })
  );
  rimPanel.position.set(-sunDir.x * 14, 4, -sunDir.z * 14);
  envScene.add(rimPanel);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt;
}

// ===== 3. REAL-TIME GLSL FRESNEL LAKE WATER WITH SHORELINE FOAM =====
export function createFresnelLake(cfg, sunDir) {
  const waterUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uDeepColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x224c54 : cfg.id === 'alpine' ? 0x245675 : cfg.id === 'night' ? 0x062420 : 0x0d4f5c
      )
    },
    uShallowColor: { value: new THREE.Color(cfg.waterColor) },
    uSkyColor: { value: new THREE.Color(cfg.skyBottom) },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uFogColor: { value: new THREE.Color(cfg.fogColor) },
    uFogNear: { value: cfg.fogNear },
    uFogFar: { value: cfg.fogFar },
    uThermal: { value: 0.0 }
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Gentle vertex swell
        p.z += sin(p.x * 0.45 + uTime * 1.4) * 0.04 + cos(p.y * 0.55 - uTime * 1.1) * 0.035;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uWind;
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uThermal;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.95 + t * 1.65) * 0.35;
        w += sin(p.y * 1.25 - t * 1.35 + p.x * 0.4) * 0.28;
        w += sin((p.x - p.y) * 2.1 + t * 2.4) * 0.16;
        w += cos((p.x * 1.7 + p.y * 2.6) - t * 2.9) * 0.12;
        return w;
      }

      void main() {
        vec2 distCenter = (vUv - 0.5) * 2.0;
        float rad = length(distCenter);
        if (rad > 0.99) discard;

        // Compute organic ripple normals via finite difference
        vec2 wp = vWorldPos.xz;
        float t = uTime * (0.85 + abs(uWind) * 0.18);
        float eps = 0.12;
        float h0 = waveHeight(wp, t);
        float hx = waveHeight(wp + vec2(eps, 0.0), t);
        float hz = waveHeight(wp + vec2(0.0, eps), t);
        vec3 N = normalize(vec3((h0 - hx) * 0.55, 1.0, (h0 - hz) * 0.55));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = max(0.02, dot(N, V));
        // Schlick Fresnel reflection (NaN safe)
        float fresnel = clamp(0.06 + 0.94 * pow(max(0.0001, 1.0 - ndotv), 4.2), 0.0, 1.0);

        // Shallow turquoise shoreline -> deep reflective center
        float shore = smoothstep(0.62, 0.97, rad);
        vec3 waterBase = mix(uDeepColor, uShallowColor, shore * 0.78);

        // Sky reflection + sparkling sun specular glitter path
        vec3 R = reflect(-V, N);
        vec3 reflCol = mix(uSkyColor * 0.88, uSkyColor * 1.15, clamp(R.y * 1.4, 0.0, 1.0));
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float specSharp = pow(max(0.0001, dot(N, H)), 140.0) * 1.85;
        float specBroad = pow(max(0.0001, dot(N, H)), 24.0) * 0.35;

        vec3 col = mix(waterBase, reflCol, fresnel * 0.78);
        col += uSunColor * (specSharp + specBroad);

        // Animated shoreline foam edge
        float foamWave = sin(rad * 32.0 - uTime * 2.6 + h0 * 3.5) * 0.5 + 0.5;
        float foamMask = smoothstep(0.84, 0.96, rad) * (0.45 + 0.55 * foamWave);
        col = mix(col, vec3(0.92, 0.97, 1.0), foamMask * 0.65);

        // Distance atmospheric fog
        float camDist = length(cameraPosition - vWorldPos);
        float fogF = clamp((camDist - uFogNear) / max(1.0, uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fogF);

        if (uThermal > 0.01) {
          col = mix(col, vec3(0.03, 0.06, 0.18), uThermal * 0.85);
        }

        // Soft feathered edge alpha right at shore
        float alpha = smoothstep(0.99, 0.91, rad) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const lake = new THREE.Mesh(new THREE.CircleGeometry(21.5, 48), waterMat);
  lake.rotation.x = -Math.PI * 0.5;
  lake.position.set(-26, -0.78, -10);
  return { mesh: lake, uniforms: waterUniforms };
}

// ===== 4. LAYERED SCULPTED DISTANT MOUNTAIN RANGES =====
export function createMountainRanges(cfg) {
  const group = new THREE.Group();
  const rings = [
    {
      radius: 138,
      heightBase: cfg.id === 'alpine' ? 42 : cfg.id === 'savanna' ? 18 : 30,
      heightAmp: cfg.id === 'alpine' ? 28 : cfg.id === 'savanna' ? 11 : 18,
      baseCol: cfg.id === 'alpine' ? 0x6f849c : cfg.id === 'savanna' ? 0x8f4e34 : cfg.nightVision ? 0x0a221c : 0x2d5447,
      peakCol: cfg.id === 'alpine' ? 0xf2f8ff : cfg.id === 'savanna' ? 0xc2774c : cfg.nightVision ? 0x163d32 : 0x5c8070,
      seed: 1.7
    },
    {
      radius: 185,
      heightBase: cfg.id === 'alpine' ? 66 : cfg.id === 'savanna' ? 26 : 46,
      heightAmp: cfg.id === 'alpine' ? 38 : cfg.id === 'savanna' ? 15 : 26,
      baseCol: cfg.id === 'alpine' ? 0x99b3cc : cfg.id === 'savanna' ? 0xb86f49 : cfg.nightVision ? 0x071a15 : 0x587f82,
      peakCol: cfg.id === 'alpine' ? 0xffffff : cfg.id === 'savanna' ? 0xe09a64 : cfg.nightVision ? 0x123029 : 0x8ab0b5,
      seed: 4.3
    }
  ];

  for (const r of rings) {
    const segs = 128;
    const rows = 5;
    const geo = new THREE.CylinderGeometry(r.radius, r.radius + 26, 1, segs, rows, true);
    const pos = geo.attributes.position;
    const cols = [];
    const cBase = new THREE.Color(r.baseCol);
    const cPeak = new THREE.Color(r.peakCol);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -0.5 to +0.5
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const t = vy + 0.5; // 0 bottom .. 1 ridge top

      // Multi-harmonic alpine ridgeline
      const ridge =
        Math.sin(ang * 5 + r.seed) * 0.42 +
        Math.sin(ang * 11 - r.seed * 2.1) * 0.28 +
        Math.cos(ang * 19 + r.seed * 0.7) * 0.16 +
        Math.abs(Math.sin(ang * 8 + r.seed)) * 0.25;
      const peakH = r.heightBase + ridge * r.heightAmp;
      const y = -8 + t * peakH;
      // Pull ridge inward slightly at peaks for natural sloped faces
      const radialPush = 1.0 - t * 0.08 + Math.sin(ang * 13) * 0.025 * t;
      pos.setXYZ(i, vx * radialPush, y, vz * radialPush);

      const snowLine = cfg.id === 'alpine' ? 0.52 : 0.72;
      const mixT = THREE.MathUtils.clamp((t - snowLine + 0.35) / 0.65, 0, 1);
      tmp.copy(cBase).lerp(cPeak, mixT);
      cols.push(tmp.r, tmp.g, tmp.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = -12;
    group.add(mesh);
  }
  return group;
}

// ===== 5. WIND-SWAYING 3D INSTANCED GRASS, REEDS & SHRUBS =====
function createGrassTuftGeometry() {
  // 7 slender gracefully arching grass blades fanned naturally per tuft (feathery meadow look!)
  const positions = [];
  const normals = [];
  const uvs = [];
  const tipAttr = [];

  for (let b = 0; b < 7; b++) {
    const ang = (b / 7) * Math.PI * 2 + (b % 2) * 0.28;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const ox = ca * (0.04 + (b % 3) * 0.055);
    const oz = sa * (0.04 + (b % 3) * 0.055);
    const halfW = 0.048;
    const h = 0.44 + (b % 4) * 0.11;
    const bend = 0.22 + (b % 3) * 0.08;

    const rows = [
      { y: 0.0, w: halfW, off: 0.0, tip: 0.0 },
      { y: h * 0.55, w: halfW * 0.58, off: bend * 0.42, tip: 0.55 },
      { y: h, w: 0.006, off: bend, tip: 1.0 }
    ];

    // Cross-blade perpendicular vector for width, radial vector for arch
    const wx = -sa;
    const wz = ca;
    for (let s = 0; s < 2; s++) {
      const r0 = rows[s];
      const r1 = rows[s + 1];
      const p00 = [ox - wx * r0.w + ca * r0.off, r0.y, oz - wz * r0.w + sa * r0.off];
      const p10 = [ox + wx * r0.w + ca * r0.off, r0.y, oz + wz * r0.w + sa * r0.off];
      const p01 = [ox - wx * r1.w + ca * r1.off, r1.y, oz - wz * r1.w + sa * r1.off];
      const p11 = [ox + wx * r1.w + ca * r1.off, r1.y, oz + wz * r1.w + sa * r1.off];

      const tris = [
        [p00, p10, p11, [0, r0.tip], [1, r0.tip], [1, r1.tip], r0.tip, r0.tip, r1.tip],
        [p00, p11, p01, [0, r0.tip], [1, r1.tip], [0, r1.tip], r0.tip, r1.tip, r1.tip]
      ];
      for (const t of tris) {
        positions.push(...t[0], ...t[1], ...t[2]);
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        uvs.push(...t[3], ...t[4], ...t[5]);
        tipAttr.push(t[6], t[7], t[8]);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aTip', new THREE.Float32BufferAttribute(tipAttr, 1));
  return geo;
}

export function createWindGrassField(cfg, terrainHeightFn, lowPerf = false) {
  // Lush feathery meadow in forest/savanna/night; clean snowfield with frosted shore reeds only in alpine!
  const count = lowPerf
    ? (cfg.id === 'alpine' ? 160 : 1200)
    : (cfg.id === 'alpine' ? 320 : 3800);

  const grassUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uBaseColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x875c28 : cfg.id === 'alpine' ? 0x7a96a3 : cfg.id === 'night' ? 0x0c281e : 0x2f5e2c
      )
    },
    uTipColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0xebbc5c : cfg.id === 'alpine' ? 0xeef6fc : cfg.id === 'night' ? 0x2e7a5c : 0x8cc852
      )
    },
    uFogColor: { value: new THREE.Color(cfg.fogColor) },
    uFogNear: { value: cfg.fogNear },
    uFogFar: { value: cfg.fogFar },
    uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
    uThermal: { value: 0.0 }
  };

  const grassMat = new THREE.ShaderMaterial({
    uniforms: grassUniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aTip;
      varying float vTip;
      varying float vCamDist;
      varying float vShade;
      uniform float uTime;
      uniform float uWind;

      void main() {
        vTip = aTip;
        vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 localPos = position;

        // Rolling wind wave across the hunting valley
        float wavePhase = worldBase.x * 0.16 + worldBase.z * 0.11 + uTime * (1.8 + abs(uWind) * 0.45);
        float gust = sin(wavePhase) * 0.65 + sin(wavePhase * 2.3 + 1.4) * 0.35;
        float sway = aTip * aTip * (0.14 + abs(uWind) * 0.075);
        localPos.x += gust * sway * (uWind >= 0.0 ? 1.0 : -1.0);
        localPos.z += cos(wavePhase * 0.8) * sway * 0.45;

        vec4 wp = modelMatrix * instanceMatrix * vec4(localPos, 1.0);
        vCamDist = length(cameraPosition - wp.xyz);
        vShade = 0.78 + 0.22 * sin(worldBase.x * 0.37 + worldBase.z * 0.29);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying float vTip;
      varying float vCamDist;
      varying float vShade;
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uThermal;

      void main() {
        // Dark ambient occlusion at roots -> sunlit translucent tips
        vec3 col = mix(uBaseColor, uTipColor, pow(max(0.0001, vTip), 0.85)) * vShade;
        float fogF = clamp((vCamDist - uFogNear) / max(1.0, uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fogF);
        if (uThermal > 0.01) {
          col = mix(col, vec3(0.05, 0.10, 0.22) * (0.7 + 0.5 * vTip), uThermal * 0.9);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const geo = createGrassTuftGeometry();
  const inst = new THREE.InstancedMesh(geo, grassMat, count);
  inst.frustumCulled = false;

  let seed = cfg.difficulty * 7717 + 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < count * 5) {
    attempts++;
    let x = (rand() - 0.5) * 126;
    let z = -66 + rand() * 116; // [-66, 50]
    if (cfg.id === 'alpine') {
      // Cluster frosted reeds strictly near the glacial lake shoreline
      const ang = rand() * Math.PI * 2;
      const rr = 19.5 + rand() * 9.5;
      x = -26 + Math.cos(ang) * rr;
      z = -10 + Math.sin(ang) * rr;
    }
    const lakeDist = Math.hypot(x + 26, z + 10);
    if (lakeDist < 18.2) continue;
    const trailX = Math.sin(z * 0.055) * 14 + 4;
    if (cfg.id !== 'alpine' && Math.abs(x - trailX) < 3.0 && rand() < 0.86) continue;

    const y = terrainHeightFn(x, z, cfg.id);
    const isReed = lakeDist < 23.8;
    const sx = isReed ? 1.05 + rand() * 0.8 : 0.85 + rand() * 1.05;
    const sy = isReed
      ? 1.55 + rand() * 1.1
      : (cfg.id === 'savanna' ? 0.85 + rand() * 0.9 : 0.72 + rand() * 0.78);

    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  return { mesh: inst, uniforms: grassUniforms };
}

// ===== 6. REALISTIC MULTI-TIER TREES (NO CONES!) & CRAGGY NORMAL-MAPPED BOULDERS =====
function buildPineTree(trunkMat, frondMat, isAlpine, rand) {
  const tree = new THREE.Group();
  const h = 7.4 + rand() * 3.4;

  // Tapered organic bark trunk with root flare
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.42, h * 0.86, 8), trunkMat);
  trunk.position.y = h * 0.43;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Spiraling whorls of stately wide-spreading conifer boughs (zero geometric cones!)
  const cardGeo = new THREE.PlaneGeometry(2.85, 2.7);
  const tiers = 7;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yPos = h * (0.24 + t * 0.7);
    const tierScale = (1.36 - t * 0.82) * (0.9 + rand() * 0.22);
    const branches = tier < 2 ? 6 : tier < 5 ? 5 : 3;
    const baseAngle = tier * 1.2 + rand() * 0.5;
    for (let b = 0; b < branches; b++) {
      const ang = baseAngle + (b / branches) * Math.PI * 2 + (rand() - 0.5) * 0.28;
      const bough = new THREE.Mesh(cardGeo, frondMat);
      const rad = (1.05 - t * 0.62) * tierScale;
      bough.position.set(Math.cos(ang) * rad, yPos, Math.sin(ang) * rad);
      bough.scale.set(tierScale * 1.24, tierScale * 1.05, 1);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = -ang + Math.PI * 0.5;
      bough.rotation.x = isAlpine ? 0.88 - t * 0.34 : 0.92 - t * 0.38;
      bough.rotation.z = (rand() - 0.5) * 0.16;
      bough.castShadow = true;
      bough.receiveShadow = true;
      tree.add(bough);
    }
  }
  // Leader crown cross-cards at very top
  for (let c = 0; c < 2; c++) {
    const topCard = new THREE.Mesh(cardGeo, frondMat);
    topCard.position.y = h * 0.96;
    topCard.scale.setScalar(0.58);
    topCard.rotation.y = c * Math.PI * 0.5;
    topCard.castShadow = true;
    tree.add(topCard);
  }
  return tree;
}

function buildAcaciaTree(trunkMat, frondMat, rand) {
  const tree = new THREE.Group();
  const baseH = 3.2 + rand() * 0.9;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, baseH, 8), trunkMat);
  trunk.position.y = baseH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.14;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Lush sculpted umbrella foliage cushion material (reads full & photographic from eye level!)
  const umbrellaMat = new THREE.MeshStandardMaterial({
    color: 0x5c722c,
    roughness: 0.88,
    metalness: 0.02
  });
  const umbrellaTopMat = new THREE.MeshStandardMaterial({
    color: 0x7a8a38,
    roughness: 0.84,
    metalness: 0.02
  });
  const domeGeo = new THREE.IcosahedronGeometry(1.0, 2);

  const limbCount = 4;
  for (let i = 0; i < limbCount; i++) {
    const ang = (i / limbCount) * Math.PI * 2 + rand() * 0.55;
    const spread = 2.2 + rand() * 1.1;
    const limbH = 2.4 + rand() * 0.65;

    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, limbH, 7), trunkMat);
    limb.position.set(Math.cos(ang) * spread * 0.46, baseH + limbH * 0.34, Math.sin(ang) * spread * 0.46);
    limb.rotation.order = 'YXZ';
    limb.rotation.y = -ang;
    limb.rotation.z = -0.72;
    limb.castShadow = true;
    tree.add(limb);

    // Broad layered organic umbrella foliage cushions at each limb end
    const dome = new THREE.Mesh(domeGeo, i % 2 === 0 ? umbrellaMat : umbrellaTopMat);
    const rx = 2.2 + rand() * 0.7;
    const ry = 0.56 + rand() * 0.18;
    const rz = 2.0 + rand() * 0.65;
    dome.scale.set(rx, ry, rz);
    dome.position.set(Math.cos(ang) * spread, baseH + limbH * 0.66 + (rand() - 0.5) * 0.25, Math.sin(ang) * spread);
    dome.castShadow = true;
    dome.receiveShadow = true;
    tree.add(dome);
  }
  // Wide central crowning umbrella canopy
  const crown = new THREE.Mesh(domeGeo, umbrellaTopMat);
  crown.scale.set(3.4, 0.68, 3.1);
  crown.position.set(0, baseH + 2.25, 0);
  crown.castShadow = true;
  crown.receiveShadow = true;
  tree.add(crown);
  return tree;
}

function buildCraggyRockGeometry(seed) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    // Stratified rock displacement (craggy fractured faces, flat-ish bottom)
    const n1 = Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 - seed) * 0.22;
    const n2 = Math.sin(vy * 5.2 + vx * 2.3) * 0.11;
    const scale = 1.0 + n1 + n2;
    const flatY = vy < -0.35 ? vy * 0.55 : vy;
    pos.setXYZ(i, vx * scale, flatY * scale * 0.72, vz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function populatePhotorealNature(envGroup, cfg, terrainHeightFn, lowPerf = false) {
  const barkPBR = getBarkPBR(cfg.id === 'savanna' ? 'acacia' : 'pine');
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    normalMap: barkPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.92,
    metalness: 0.02
  });

  const foliageKind = cfg.id === 'savanna' ? 'acacia' : cfg.id === 'alpine' ? 'alpine' : cfg.nightVision ? 'night' : 'pine';
  const foliageTex = getFoliageTexture(foliageKind);
  const frondMat = new THREE.MeshStandardMaterial({
    map: foliageTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02
  });

  const rockPBR = getRockPBR(cfg.id);
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughness: 0.88,
    metalness: 0.04
  });

  let seed = cfg.difficulty * 9301 + 49297;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const swayTrees = [];
  const treeCount = lowPerf ? 30 : 54;
  for (let i = 0; i < treeCount; i++) {
    const x = (rand() - 0.5) * 144;
    const z = -84 + rand() * 120;
    if (z > 30 && Math.abs(x) < 20) continue;
    if (Math.hypot(x + 26, z + 10) < 22) continue;
    // Keep central meadow sightlines cleanly open for clear wildlife spotting
    if (Math.abs(x) < 19 && z > -26 && z < 18 && rand() < 0.78) continue;

    const y = terrainHeightFn(x, z, cfg.id);
    const tree = cfg.id === 'savanna'
      ? buildAcaciaTree(trunkMat, frondMat, rand)
      : buildPineTree(trunkMat, frondMat, cfg.id === 'alpine', rand);
    const sc = 0.88 + rand() * 0.65;
    tree.position.set(x, y - 0.25, z);
    tree.scale.setScalar(sc);
    tree.rotation.y = rand() * Math.PI * 2;
    envGroup.add(tree);
    swayTrees.push({ obj: tree, phase: rand() * Math.PI * 2, baseRotZ: tree.rotation.z });
  }

  // Craggy natural boulders & valley cliff outcrops (also return for bullet-impact raycasting!)
  const rockMeshes = [];
  const rockGeos = [buildCraggyRockGeometry(1.1), buildCraggyRockGeometry(3.7), buildCraggyRockGeometry(6.4)];
  const rockCount = lowPerf ? 18 : 30;
  for (let i = 0; i < rockCount; i++) {
    const x = (rand() - 0.5) * 124;
    const z = -72 + rand() * 102;
    if (Math.hypot(x + 26, z + 10) < 17) continue;
    if (z > 36 && Math.abs(x) < 14) continue;
    const y = terrainHeightFn(x, z, cfg.id);
    const r = 0.75 + rand() * 1.9;
    const rock = new THREE.Mesh(rockGeos[i % rockGeos.length], rockMat);
    rock.scale.set(r * (1.1 + rand() * 0.4), r * (0.75 + rand() * 0.45), r * (0.95 + rand() * 0.4));
    rock.position.set(x, y + r * 0.14, z);
    rock.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
    rockMeshes.push(rock);
  }

  return { swayTrees, rockMeshes, foliageMat: frondMat, rockMat, trunkMat };
}

// ===== 7. VOLUMETRIC GOD-RAY LIGHT SHAFTS & STAGE ATMOSPHERE PARTICLES =====
export function createAtmosphereEffects(envGroup, cfg, sunDir, lowPerf = false) {
  const godRays = [];
  // Volumetric soft God-Ray shafts in Forest, Savanna, and subtle Moonbeams in Night!
  if (cfg.id !== 'alpine' && !lowPerf) {
    const rayCol = cfg.id === 'savanna' ? 0xffb85c : cfg.nightVision ? 0x52ffb8 : 0xfff3c4;
    const rayOpacity = cfg.id === 'savanna' ? 0.13 : cfg.nightVision ? 0.08 : 0.11;

    const rayMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(rayCol) },
        uOpacity: { value: rayOpacity },
        uTime: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        void main() {
          float horiz = sin(vUv.x * 3.14159);
          horiz = pow(max(0.0001, horiz), 2.2);
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
          float shimmer = 0.82 + 0.18 * sin(uTime * 0.7 + vUv.x * 6.0);
          float alpha = horiz * vert * uOpacity * shimmer;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const raySpots = [
      [-28, 22, -26],
      [-6, 24, -44],
      [18, 23, -18],
      [34, 24, -42],
      [-14, 20, 4]
    ];
    const slantZ = cfg.id === 'savanna' ? 0.36 : -0.28;
    for (const [rx, ry, rz] of raySpots) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(13, 46), rayMat);
      plane.position.set(rx, ry, rz);
      plane.rotation.z = slantZ;
      plane.rotation.y = (rx * 0.015);
      envGroup.add(plane);
      godRays.push(plane);
    }
    godRays._mat = rayMat;
  }

  // Stage-specific floating atmosphere particles (Blizzard snow / Savanna dust / Fireflies / Forest pollen)
  const count = cfg.snow
    ? (lowPerf ? 260 : 620)
    : cfg.nightVision
    ? (lowPerf ? 90 : 210)
    : (lowPerf ? 60 : 140);

  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 140;
    positions[i * 3 + 1] = 1.5 + Math.random() * 34;
    positions[i * 3 + 2] = -60 + Math.random() * 124;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const spriteTex = getSoftSprite(cfg.snow ? 'smoke' : 'spark');
  const pMat = new THREE.PointsMaterial({
    map: spriteTex,
    color: cfg.snow ? 0xf6fbff : cfg.nightVision ? 0xb4ff6e : cfg.id === 'savanna' ? 0xffcb80 : 0xfff7c2,
    size: cfg.snow ? 0.85 : cfg.nightVision ? 0.92 : cfg.id === 'savanna' ? 0.55 : 0.45,
    transparent: true,
    depthWrite: false,
    opacity: cfg.snow ? 0.86 : cfg.nightVision ? 0.88 : 0.62,
    blending: cfg.snow ? THREE.NormalBlending : THREE.AdditiveBlending
  });
  const ambientPoints = new THREE.Points(geo, pMat);
  envGroup.add(ambientPoints);

  return { godRays, ambientPoints };
}
