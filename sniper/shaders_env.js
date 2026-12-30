import * as THREE from './lib/three.module.min.js';
import { getBarkPBR, getFoliageTexture, getRockPBR, getSoftSprite, getTerrainPBR } from './pbr_textures.js';

// ===== SHARED ORGANIC LAKE SHORELINE MATH =====
export const LAKE_CENTER = { x: -26, z: -10 };
export const LAKE_WATER_Y = -0.78;

export function lakeRadiusAtAngle(theta) {
  // Organic irregular shoreline (natural coves & peninsulas, zero oval tray look!)
  return (
    18.8 +
    Math.sin(theta * 2.0 + 0.55) * 3.4 +
    Math.cos(theta * 3.0 - 1.15) * 2.3 +
    Math.sin(theta * 5.0 + 2.1) * 1.25 +
    Math.cos(theta * 7.0 - 0.4) * 0.55
  );
}

export function lakeNormalizedDist(x, z) {
  const dx = x - LAKE_CENTER.x;
  const dz = z - LAKE_CENTER.z;
  const r = Math.hypot(dx, dz);
  const theta = Math.atan2(dz, dx);
  return r / Math.max(8.0, lakeRadiusAtAngle(theta));
}

// Smooth tapered 3D curved branch tube for gnarled acacia & fallen logs
function createTaperedBranchGeo(points, rStart, rEnd, tubularSegs = 10, radialSegs = 7) {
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
      positions.push(
        center.x + (N.x * ca + B.x * sa) * r,
        center.y + (N.y * ca + B.y * sa) * r,
        center.z + (N.z * ca + B.z * sa) * r
      );
      uvs.push(u, t * 2.2);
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
  return geo;
}

// ===== 1. PHYSICALLY-BASED ATMOSPHERIC SKY + REALISTIC SUN + LAYERED CUMULUS & CIRRUS CLOUDS =====
export function createPhotorealSky(cfg, sunDir) {
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uZenithColor: { value: new THREE.Color(cfg.skyTop) },
    uHorizonColor: { value: new THREE.Color(cfg.skyBottom) },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uCloudColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0xffcb8e : cfg.id === 'alpine' ? 0xf4f9ff : cfg.id === 'night' ? 0x163830 : 0xffffff
      )
    },
    uCloudShadow: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x7a3430 : cfg.id === 'alpine' ? 0x7a99bc : cfg.id === 'night' ? 0x061614 : 0x6f94ba
      )
    },
    uIsNight: { value: cfg.nightVision ? 1.0 : 0.0 },
    uIsSunset: { value: cfg.id === 'savanna' ? 1.0 : 0.0 },
    uCloudDensity: { value: cfg.id === 'alpine' ? 0.60 : cfg.id === 'savanna' ? 0.46 : cfg.id === 'night' ? 0.30 : 0.56 },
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
      uniform float uIsSunset;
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
        float hFactor = pow(max(0.0001, 1.0 - max(0.0, elev)), 2.5);

        // Rayleigh atmospheric sky gradient
        vec3 sky = mix(uZenithColor, uHorizonColor, hFactor);

        // Subtle warm atmospheric haze right along horizon
        float horizonBand = exp(-abs(dir.y) * 8.5);
        sky = mix(sky, mix(uHorizonColor, uSunColor, uIsNight > 0.5 ? 0.10 : (uIsSunset > 0.5 ? 0.42 : 0.22)), horizonBand * 0.46);

        // Physically proportioned optical sun / moon disc + crisp natural atmospheric Mie scattering
        float sunCos = max(0.0, dot(dir, normalize(uSunDir)));
        float mieWide = pow(max(0.0001, sunCos), 10.0) * (uIsNight > 0.5 ? 0.08 : (uIsSunset > 0.5 ? 0.34 : 0.14));
        float mieMid  = pow(max(0.0001, sunCos), 96.0) * (uIsNight > 0.5 ? 0.14 : (uIsSunset > 0.5 ? 0.45 : 0.22));
        float mieCore = pow(max(0.0001, sunCos), 640.0) * (uIsNight > 0.5 ? 0.28 : 0.55);
        // True camera-lens solar angular size (~1.2 deg)
        float sunDisc = smoothstep(0.99958, 0.99988, sunCos);

        if (uIsNight > 0.5) {
          if (dir.y > 0.02) {
            vec2 starUv = dir.xz / max(0.18, dir.y + 0.18) * 145.0;
            vec2 cell = floor(starUv);
            float rnd = hash21(cell);
            if (rnd > 0.985) {
              vec2 fp = fract(starUv) - 0.5;
              float dist = length(fp);
              float tw = 0.65 + 0.35 * sin(uTime * 3.0 + rnd * 90.0);
              float star = smoothstep(0.24, 0.02, dist) * tw * smoothstep(0.02, 0.22, dir.y);
              sky += vec3(0.75, 0.96, 1.0) * star * 1.15;
            }
            float mwAxis = abs(dir.x * 0.7 + dir.z * 0.35 - dir.y * 0.45);
            float mwBand = exp(-mwAxis * 5.5) * smoothstep(0.05, 0.45, dir.y);
            float mwDust = fbm(dir.xz * 4.5 / max(0.25, dir.y + 0.2));
            sky += vec3(0.10, 0.24, 0.28) * mwBand * mwDust * 0.65;
          }
          float moonDisc = smoothstep(0.9991, 0.99955, sunCos);
          float crater = fbm(dir.xy * 78.0) * 0.30;
          vec3 moonCol = vec3(0.88, 0.98, 0.94) * (1.0 - crater);
          sky += uSunColor * (mieWide + mieMid * 0.6);
          sky = mix(sky, moonCol * 1.35, moonDisc);
        } else {
          sky += uSunColor * mieWide * 0.65;
          sky += mix(uSunColor, vec3(1.0, 0.97, 0.90), 0.35) * mieMid;
          sky += mix(uSunColor, vec3(1.0), 0.65) * mieCore;
          sky = mix(sky, vec3(1.55, 1.48, 1.32), sunDisc);
        }

        // Layer A: High-altitude wispy cirrus streaks
        if (dir.y > 0.03) {
          float highT = 1.0 / max(0.09, dir.y + 0.14);
          vec2 cirUv = dir.xz * highT * 0.34 + vec2(uTime * 0.004, uTime * 0.002);
          float warp = fbm(cirUv * 1.4) * 1.2;
          float streak = fbm(vec2(cirUv.x * 2.8 + warp, cirUv.y * 0.9 - warp * 0.5));
          float cirrusMask = smoothstep(0.56, 0.80, streak) * smoothstep(0.03, 0.24, dir.y) * (uIsNight > 0.5 ? 0.18 : 0.42);
          vec3 cirCol = mix(uCloudColor, uSunColor, uIsSunset > 0.5 ? 0.45 : 0.12);
          sky = mix(sky, cirCol, cirrusMask);
        }

        // Layer B: Sculptural volumetric-feel cumulus cloud deck with sunlit tops & cool shadowed undersides
        if (dir.y > 0.015) {
          float planeT = 1.0 / max(0.08, dir.y + 0.12);
          vec2 cUv = dir.xz * planeT * 0.46 + vec2(uTime * 0.010, uTime * 0.004);
          float baseN = fbm(cUv * 1.55);
          float billow = fbm(cUv * 3.6 - vec2(uTime * 0.006, 0.0));
          float wisps = fbm(cUv * 7.2 + vec2(3.1, 1.9));
          float shape = baseN * 0.62 + billow * 0.28 + wisps * 0.10;
          float thresh = 0.86 - uCloudDensity * 0.54;
          float cloudMask = smoothstep(thresh, thresh + 0.20, shape);
          cloudMask *= smoothstep(0.015, 0.16, dir.y);

          // Multi-sample optical depth lighting toward sun direction
          vec2 sunOff = normalize(uSunDir.xz + vec2(0.0001)) * 0.095;
          float litSample1 = fbm((cUv + sunOff) * 1.55);
          float litSample2 = fbm((cUv + sunOff * 2.1) * 1.55);
          float opticalLit = clamp(0.52 + (shape - litSample1) * 3.2 + (shape - litSample2) * 1.4, 0.0, 1.0);
          float silver = pow(max(0.0001, sunCos), 12.0) * (1.0 - cloudMask * 0.55) * 0.55;
          vec3 cCol = mix(uCloudShadow, uCloudColor, opticalLit);
          cCol += uSunColor * silver;
          // Blend distant horizon clouds softly into atmospheric fog color
          float horizFade = smoothstep(0.02, 0.18, dir.y);
          cCol = mix(uHorizonColor, cCol, 0.35 + 0.65 * horizFade);

          sky = mix(sky, cCol, cloudMask * (uIsNight > 0.5 ? 0.48 : 0.90));
        }

        if (dir.y < 0.0) {
          sky = mix(uHorizonColor * 0.78, uCloudShadow * 0.45, clamp(-dir.y * 5.0, 0.0, 1.0));
        }

        if (uThermal > 0.01) {
          float lum = dot(sky, vec3(0.299, 0.587, 0.114));
          vec3 thermSky = mix(vec3(0.02, 0.04, 0.14), vec3(0.09, 0.16, 0.34), clamp(lum * 0.80, 0.0, 1.0));
          sky = mix(sky, thermSky, uThermal);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(330, 36, 22), skyMat);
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

  // Crisp HDR sun specular reflector for gunmetal steel, copper bullet & scope lenses
  const sunBounce = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.sunColor).multiplyScalar(cfg.nightVision ? 1.8 : 3.4) })
  );
  sunBounce.position.copy(sunDir).normalize().multiplyScalar(15);
  envScene.add(sunBounce);

  const rimPanel = new THREE.Mesh(
    new THREE.SphereGeometry(4.0, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(cfg.skyBottom).multiplyScalar(1.3) })
  );
  rimPanel.position.set(-sunDir.x * 14, 4, -sunDir.z * 14);
  envScene.add(rimPanel);

  const rt = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  return rt;
}

// ===== 3. ANTI-TILING 3-SCALE TERRAIN MATERIAL (Zero repeating patterns + slope rock + wet shore) =====
export function createAntiTilingTerrainMaterial(cfg, lowPerf = false) {
  const terrPBR = getTerrainPBR(cfg.id, !lowPerf);
  const rockPBR = getRockPBR(cfg.id);

  const mat = new THREE.MeshStandardMaterial({
    map: terrPBR.map,
    normalMap: terrPBR.normalMap,
    normalScale: new THREE.Vector2(cfg.id === 'savanna' ? 0.65 : cfg.id === 'alpine' ? 0.55 : 0.85, cfg.id === 'savanna' ? 0.65 : cfg.id === 'alpine' ? 0.55 : 0.85),
    roughnessMap: terrPBR.roughnessMap,
    roughness: 0.94,
    metalness: 0.02,
    vertexColors: true,
    flatShading: false
  });

  const uniforms = {
    uRockMap: { value: rockPBR.map },
    uShoreColor: {
      value: new THREE.Color(
        cfg.id === 'alpine' ? 0x627c8f : cfg.id === 'savanna' ? 0x7a5738 : cfg.nightVision ? 0x162b23 : 0x5c523e
      )
    },
    uSlopeStart: { value: cfg.id === 'alpine' ? 0.78 : cfg.id === 'savanna' ? 0.84 : 0.86 },
    uThermal: { value: 0.0 }
  };

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRockMap = uniforms.uRockMap;
    shader.uniforms.uShoreColor = uniforms.uShoreColor;
    shader.uniforms.uSlopeStart = uniforms.uSlopeStart;
    shader.uniforms.uThermal = uniforms.uThermal;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNorm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTerrWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNorm;
        uniform sampler2D uRockMap;
        uniform vec3 uShoreColor;
        uniform float uSlopeStart;
        uniform float uThermal;
        mat2 terrRot(float a) {
          float c = cos(a), s = sin(a);
          return mat2(c, -s, s, c);
        }
        float lakeNormDistGLSL(vec2 xz) {
          vec2 d = xz - vec2(-26.0, -10.0);
          float r = length(d);
          float th = atan(d.y, d.x);
          float lr = 18.8 + sin(th * 2.0 + 0.55) * 3.4 + cos(th * 3.0 - 1.15) * 2.3 + sin(th * 5.0 + 2.1) * 1.25 + cos(th * 7.0 - 0.4) * 0.55;
          return r / max(8.0, lr);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 wpXZ = vTerrWorldPos.xz;
          // 3-scale rotated anti-tiling blend (eliminates repeating grid / worm patterns completely!)
          vec2 uvMacro = wpXZ * 0.017;
          vec2 uvMeso  = terrRot(0.64) * (wpXZ * 0.062) + vec2(3.7, 1.9);
          vec2 uvMicro = terrRot(-0.52) * (wpXZ * 0.165) + vec2(8.3, 4.1);
          vec4 cMacro = texture2D(map, uvMacro);
          vec4 cMeso  = texture2D(map, uvMeso);
          vec4 cMicro = texture2D(map, uvMicro);
          vec4 terrCol = cMacro * 0.36 + cMeso * 0.40 + cMicro * 0.24;

          // Automatic steep-slope rocky cliff exposure
          float slopeMask = smoothstep(uSlopeStart, uSlopeStart - 0.16, vTerrWorldNorm.y);
          vec4 rockCol = texture2D(uRockMap, wpXZ * 0.095) * 0.6 + texture2D(uRockMap, terrRot(0.8) * wpXZ * 0.032) * 0.4;
          terrCol = mix(terrCol, rockCol, slopeMask * 0.78);

          // Organic wet shoreline gravel / damp mud transition around lake edge
          float lnd = lakeNormDistGLSL(wpXZ);
          float wetBand = smoothstep(1.22, 0.94, lnd);
          terrCol.rgb = mix(terrCol.rgb, uShoreColor * (0.78 + 0.35 * cMicro.r), wetBand * 0.75);
          // Submerged sandy-pebble lakebed visible through shallow clear water!
          if (lnd < 0.98) {
            float subFade = smoothstep(0.98, 0.65, lnd);
            terrCol.rgb = mix(terrCol.rgb, uShoreColor * 0.56, subFade * 0.68);
          }

          diffuseColor *= terrCol;
        #endif`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
          vec2 nWp = vTerrWorldPos.xz;
          vec3 n1 = texture2D(normalMap, terrRot(0.64) * (nWp * 0.062) + vec2(3.7, 1.9)).xyz * 2.0 - 1.0;
          vec3 n2 = texture2D(normalMap, terrRot(-0.52) * (nWp * 0.165) + vec2(8.3, 4.1)).xyz * 2.0 - 1.0;
          vec3 mapN = normalize(n1 * 0.55 + n2 * 0.45);
          mapN.xy *= normalScale;
          normal = normalize( tbn * mapN );
        #endif`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          vec2 rWp = vTerrWorldPos.xz;
          float rSample = texture2D(roughnessMap, terrRot(0.64) * (rWp * 0.062)).g;
          float lndR = lakeNormDistGLSL(rWp);
          float wetR = smoothstep(1.14, 0.92, lndR);
          roughnessFactor *= mix(rSample, 0.24, wetR * 0.85);
        #endif`
      );
  };
  mat.customProgramCacheKey = () => `terrain_antitile_v3_${cfg.id}`;
  return { material: mat, uniforms };
}

// ===== 4. ORGANIC SHORELINE DEPTH-TRANSPARENT FRESNEL LAKE + BULLET WATER RIPPLES =====
export function createFresnelLake(cfg, sunDir) {
  const waterUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uDeepColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x1a3e48 : cfg.id === 'alpine' ? 0x1a4868 : cfg.id === 'night' ? 0x051c1a : 0x0b3f4f
      )
    },
    uShallowColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x6b7c54 : cfg.id === 'alpine' ? 0x5ca4bf : cfg.id === 'night' ? 0x0e3d35 : 0x2e8e8a
      )
    },
    uSkyColor: { value: new THREE.Color(cfg.skyBottom) },
    uZenithColor: { value: new THREE.Color(cfg.skyTop) },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uFogColor: { value: new THREE.Color(cfg.fogColor) },
    uFogNear: { value: cfg.fogNear },
    uFogFar: { value: cfg.fogFar },
    uThermal: { value: 0.0 },
    // Up to 4 simultaneous concentric bullet splash ripples: (worldX, worldZ, startTime, active)
    uRipples: {
      value: [
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0),
        new THREE.Vector4(0, 0, -99, 0)
      ]
    }
  };

  // Build organic irregular lake mesh with radial rings so shallow depth & shoreline contour match terrain 1:1
  const radialSegs = 84;
  const ringSegs = 22;
  const positions = [];
  const uvs = [];
  const depths = [];
  const indices = [];

  // Center vertex
  positions.push(0, 0, 0);
  uvs.push(0.5, 0.5);
  depths.push(1.0);

  for (let rIdx = 1; rIdx <= ringSegs; rIdx++) {
    const frac = rIdx / ringSegs;
    const depthVal = Math.pow(Math.max(0, 1.0 - frac), 1.35);
    for (let s = 0; s <= radialSegs; s++) {
      const th = (s / radialSegs) * Math.PI * 2;
      const edgeR = lakeRadiusAtAngle(th) * 1.06; // Slightly extend into carved shallow shore for smooth feathering
      const rad = frac * edgeR;
      const lx = Math.cos(th) * rad;
      const lz = Math.sin(th) * rad;
      positions.push(lx, 0, lz);
      uvs.push(0.5 + (lx / 50), 0.5 + (lz / 50));
      depths.push(depthVal);
    }
  }

  const stride = radialSegs + 1;
  // Center fan
  for (let s = 0; s < radialSegs; s++) {
    indices.push(0, 1 + s + 1, 1 + s);
  }
  // Concentric rings
  for (let rIdx = 1; rIdx < ringSegs; rIdx++) {
    const rowA = 1 + (rIdx - 1) * stride;
    const rowB = 1 + rIdx * stride;
    for (let s = 0; s < radialSegs; s++) {
      indices.push(rowA + s, rowA + s + 1, rowB + s);
      indices.push(rowA + s + 1, rowB + s + 1, rowB + s);
    }
  }

  const lakeGeo = new THREE.BufferGeometry();
  lakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  lakeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  lakeGeo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
  lakeGeo.setIndex(indices);
  lakeGeo.computeVertexNormals();

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aDepth;
      varying vec3 vWorldPos;
      varying float vDepth;
      uniform float uTime;
      void main() {
        vDepth = aDepth;
        vec3 p = position;
        float swell = (sin(p.x * 0.42 + uTime * 1.35) * 0.032 + cos(p.z * 0.52 - uTime * 1.1) * 0.028) * smoothstep(0.0, 0.25, aDepth);
        p.y += swell;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldPos;
      varying float vDepth;
      uniform float uTime;
      uniform float uWind;
      uniform vec3 uSunDir;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uZenithColor;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uThermal;
      uniform vec4 uRipples[4];

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.92 + t * 1.55) * 0.30;
        w += sin(p.y * 1.18 - t * 1.25 + p.x * 0.38) * 0.24;
        w += sin((p.x - p.y) * 2.25 + t * 2.3) * 0.14;
        w += cos((p.x * 1.85 + p.y * 2.75) - t * 2.8) * 0.10;
        w += sin(p.x * 4.2 + p.y * 3.6 + t * 3.4) * 0.05;
        return w;
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float t = uTime * (0.85 + abs(uWind) * 0.18);
        float eps = 0.11;
        float h0 = waveHeight(wp, t);
        float hx = waveHeight(wp + vec2(eps, 0.0), t);
        float hz = waveHeight(wp + vec2(0.0, eps), t);

        // Dynamic expanding circular ripples from bullet water splashes!
        float ripFoam = 0.0;
        for (int i = 0; i < 4; i++) {
          vec4 rp = uRipples[i];
          if (rp.w > 0.5) {
            float age = uTime - rp.z;
            if (age > 0.0 && age < 3.6) {
              float dist = length(wp - rp.xy);
              float ringR = age * 4.6;
              float env = exp(-abs(dist - ringR) * 1.45) * (1.0 - age / 3.6);
              float osc = sin((dist - ringR) * 8.5) * env * 0.85;
              h0 += osc;
              hx += sin((length(wp + vec2(eps, 0.0) - rp.xy) - ringR) * 8.5) * env * 0.85;
              hz += sin((length(wp + vec2(0.0, eps) - rp.xy) - ringR) * 8.5) * env * 0.85;
              ripFoam += max(0.0, env * 0.72 * (0.5 + 0.5 * sin((dist - ringR) * 6.0)));
            }
          }
        }

        vec3 N = normalize(vec3((h0 - hx) * 0.52, 1.0, (h0 - hz) * 0.52));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = max(0.02, dot(N, V));
        float fresnel = clamp(0.04 + 0.96 * pow(max(0.0001, 1.0 - ndotv), 4.4), 0.0, 1.0);

        // Shallow clear shoreline -> deep rich mountain-lake body
        float deepMask = smoothstep(0.05, 0.52, vDepth);
        vec3 waterBase = mix(uShallowColor, uDeepColor, deepMask);

        // Natural sky + zenith reflection + distant shoreline tree shadow darkening
        vec3 R = reflect(-V, N);
        vec3 reflCol = mix(uSkyColor * 0.86, uZenithColor * 1.05, clamp(R.y * 1.25, 0.0, 1.0));
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float specSharp = pow(max(0.0001, dot(N, H)), 180.0) * 2.1;
        float specBroad = pow(max(0.0001, dot(N, H)), 28.0) * 0.30;

        vec3 col = mix(waterBase, reflCol, fresnel * (0.35 + 0.50 * deepMask));
        col += uSunColor * (specSharp + specBroad) * (0.35 + 0.65 * deepMask);

        // Delicate shoreline lapping micro-foam + bullet splash foam rings
        float lap = sin(vDepth * 42.0 + uTime * 2.4 + h0 * 4.0) * 0.5 + 0.5;
        float shoreFoam = smoothstep(0.14, 0.02, vDepth) * smoothstep(0.0, 0.03, vDepth) * (0.35 + 0.65 * lap);
        col = mix(col, vec3(0.92, 0.97, 1.0), clamp(shoreFoam * 0.42 + ripFoam * 0.78, 0.0, 0.88));

        float camDist = length(cameraPosition - vWorldPos);
        float fogF = clamp((camDist - uFogNear) / max(1.0, uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fogF);

        if (uThermal > 0.01) {
          col = mix(col, vec3(0.02, 0.05, 0.16), uThermal * 0.88);
        }

        // Shallow water stays crystal-translucent so submerged wet shore pebbles show naturally through!
        float alpha = clamp(smoothstep(0.0, 0.16, vDepth) * (0.38 + 0.54 * deepMask + fresnel * 0.28 + ripFoam * 0.3), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const lake = new THREE.Mesh(lakeGeo, waterMat);
  lake.position.set(LAKE_CENTER.x, LAKE_WATER_Y, LAKE_CENTER.z);
  lake.renderOrder = 1;

  let rippleSlot = 0;
  const addRipple = (wx, wz, nowTime) => {
    waterUniforms.uRipples.value[rippleSlot].set(wx, wz, nowTime, 1.0);
    rippleSlot = (rippleSlot + 1) % 4;
  };

  return { mesh: lake, uniforms: waterUniforms, addRipple };
}

// ===== 5. MULTI-OCTAVE SCULPTED PHOTOREAL MOUNTAIN RANGES + AERIAL PERSPECTIVE =====
export function createMountainRanges(cfg, sunDir) {
  const group = new THREE.Group();
  const mountainUniformsList = [];

  const rings = [
    {
      radius: 136,
      heightBase: cfg.id === 'alpine' ? 38 : cfg.id === 'savanna' ? 14 : 26,
      heightAmp: cfg.id === 'alpine' ? 32 : cfg.id === 'savanna' ? 10 : 20,
      aerialMix: 0.22,
      seed: 1.7,
      lowCol: cfg.id === 'alpine' ? 0x455a6e : cfg.id === 'savanna' ? 0x7a482c : cfg.nightVision ? 0x09201a : 0x264836,
      rockCol: cfg.id === 'alpine' ? 0x627488 : cfg.id === 'savanna' ? 0x9c623d : cfg.nightVision ? 0x102e26 : 0x566461,
      snowCol: cfg.id === 'alpine' ? 0xf5faff : cfg.id === 'savanna' ? 0xc88958 : cfg.nightVision ? 0x183d33 : 0xdbe7ec,
      snowAlt: cfg.id === 'alpine' ? 0.34 : cfg.id === 'savanna' ? 0.88 : 0.78
    },
    {
      radius: 174,
      heightBase: cfg.id === 'alpine' ? 56 : cfg.id === 'savanna' ? 21 : 38,
      heightAmp: cfg.id === 'alpine' ? 42 : cfg.id === 'savanna' ? 14 : 28,
      aerialMix: 0.44,
      seed: 4.3,
      lowCol: cfg.id === 'alpine' ? 0x59738c : cfg.id === 'savanna' ? 0x9c5a38 : cfg.nightVision ? 0x081a15 : 0x355b52,
      rockCol: cfg.id === 'alpine' ? 0x788ea6 : cfg.id === 'savanna' ? 0xbc7649 : cfg.nightVision ? 0x0e2822 : 0x657d7d,
      snowCol: cfg.id === 'alpine' ? 0xffffff : cfg.id === 'savanna' ? 0xe09f69 : cfg.nightVision ? 0x15352d : 0xeaf4f8,
      snowAlt: cfg.id === 'alpine' ? 0.28 : cfg.id === 'savanna' ? 0.85 : 0.70
    },
    {
      radius: 218,
      heightBase: cfg.id === 'alpine' ? 76 : cfg.id === 'savanna' ? 28 : 52,
      heightAmp: cfg.id === 'alpine' ? 50 : cfg.id === 'savanna' ? 18 : 34,
      aerialMix: 0.68,
      seed: 8.9,
      lowCol: cfg.id === 'alpine' ? 0x7b98b8 : cfg.id === 'savanna' ? 0xbd754a : cfg.nightVision ? 0x061411 : 0x557b88,
      rockCol: cfg.id === 'alpine' ? 0x98b2cc : cfg.id === 'savanna' ? 0xd9925c : cfg.nightVision ? 0x0c241e : 0x7fa0ab,
      snowCol: cfg.id === 'alpine' ? 0xffffff : cfg.id === 'savanna' ? 0xf2b578 : cfg.nightVision ? 0x122d26 : 0xf2f9fc,
      snowAlt: cfg.id === 'alpine' ? 0.24 : cfg.id === 'savanna' ? 0.82 : 0.64
    }
  ];

  // Deterministic ridged multi-octave FBM in JS for true eroded alpine crag geometry
  const ridgeNoise = (ang, seed) => {
    let sum = 0;
    let amp = 0.5;
    let freq = 3.0;
    for (let o = 0; o < 6; o++) {
      const n = Math.sin(ang * freq + seed * (o + 1) * 1.93) * 0.6 + Math.cos(ang * (freq * 1.37) - seed * (o + 2) * 1.27) * 0.4;
      const ridged = 1.0 - Math.abs(n);
      sum += ridged * ridged * amp;
      freq *= 1.88;
      amp *= 0.52;
    }
    return sum;
  };

  for (const r of rings) {
    const segs = 224;
    const rows = 20;
    const geo = new THREE.CylinderGeometry(r.radius, r.radius + 42, 1, segs, rows, true);
    const pos = geo.attributes.position;
    const altAttr = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -0.5 bottom .. +0.5 ridge crest
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const t = vy + 0.5; // 0..1

      const macro = ridgeNoise(ang, r.seed);
      const spur = Math.sin(ang * 13.0 + t * 5.2 + r.seed) * 0.14 * Math.sin(t * Math.PI);
      const gully = Math.cos(ang * 29.0 - t * 8.0 + r.seed * 2.0) * 0.055 * Math.sin(t * Math.PI);
      const peakH = r.heightBase + macro * r.heightAmp;
      // Convex natural mountain profile (broad foothills rising smoothly into sharp sculpted summits)
      const y = -10 + Math.pow(t, 0.88) * peakH;
      const radialMod = 1.0 - t * 0.14 + (spur + gully) * 0.32;
      pos.setXYZ(i, vx * radialMod, y, vz * radialMod);
      altAttr[i] = t;
    }

    geo.setAttribute('aAlt', new THREE.BufferAttribute(altAttr, 1));
    geo.computeVertexNormals();

    const mUniforms = {
      uSunDir: { value: sunDir.clone().normalize() },
      uSunColor: { value: new THREE.Color(cfg.sunColor) },
      uLowCol: { value: new THREE.Color(r.lowCol) },
      uRockCol: { value: new THREE.Color(r.rockCol) },
      uSnowCol: { value: new THREE.Color(r.snowCol) },
      uFogColor: { value: new THREE.Color(cfg.fogColor) },
      uHorizonCol: { value: new THREE.Color(cfg.skyBottom) },
      uSnowAlt: { value: r.snowAlt },
      uAerialMix: { value: r.aerialMix },
      uIsAlpine: { value: cfg.id === 'alpine' ? 1.0 : 0.0 },
      uThermal: { value: 0.0 }
    };
    mountainUniformsList.push(mUniforms);

    const mat = new THREE.ShaderMaterial({
      uniforms: mUniforms,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute float aAlt;
        varying float vAlt;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        void main() {
          vAlt = aAlt;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNorm = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying float vAlt;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uLowCol;
        uniform vec3 uRockCol;
        uniform vec3 uSnowCol;
        uniform vec3 uFogColor;
        uniform vec3 uHorizonCol;
        uniform float uSnowAlt;
        uniform float uAerialMix;
        uniform float uIsAlpine;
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
        float fbm(vec2 p) {
          float s = 0.0, a = 0.5;
          for (int i = 0; i < 4; i++) {
            s += vnoise(p) * a;
            p = p * 2.07 + vec2(5.2, 3.1);
            a *= 0.5;
          }
          return s;
        }

        void main() {
          vec3 N = normalize(vWorldNorm);
          // Ensure normal faces inward & gently upward so lower foothills never show a dark flipped shadow crease!
          vec3 toCam = normalize(cameraPosition - vWorldPos);
          if (dot(N, toCam) < 0.0) N = -N;
          N = normalize(vec3(N.x, max(0.32, abs(N.y) + 0.25), N.z));

          // World-space rocky strata & alpine glacier crevices
          vec2 triUv = vec2(atan(vWorldPos.z, vWorldPos.x) * 48.0, vWorldPos.y * 0.26);
          float detail = fbm(triUv);
          float strata = sin(vWorldPos.y * 0.62 + detail * 4.5) * 0.5 + 0.5;
          float crag = fbm(triUv * 3.0);

          // Altitude + slope-dependent biomes (treeline -> cliff rock -> permanent snowfields)
          float slope = clamp(1.0 - abs(N.y), 0.0, 1.0);
          float treeLine = smoothstep(0.18, 0.62, vAlt + (detail - 0.5) * 0.22);
          vec3 baseCol = mix(uLowCol * (0.84 + detail * 0.32), uRockCol * (0.78 + strata * 0.36), clamp(treeLine + slope * 0.50, 0.0, 1.0));

          // Snow clings onto upper elevations and less-steep ledges, exposing dark granite crags on shear faces!
          float snowNoise = (detail - 0.45) * 0.26 + (crag - 0.5) * 0.14;
          float snowMask = smoothstep(uSnowAlt, uSnowAlt + 0.22, vAlt + snowNoise);
          snowMask *= smoothstep(0.86, 0.38, slope - (uIsAlpine > 0.5 ? 0.18 : 0.0));
          baseCol = mix(baseCol, uSnowCol, clamp(snowMask, 0.0, 1.0));

          // Sculptural directional sunlight + cool atmospheric sky shadow in valleys
          vec3 L = normalize(uSunDir);
          float ndl = max(0.0, dot(N, L));
          float wrap = max(0.0, (dot(N, L) + 0.42) / 1.42);
          vec3 skyShadow = mix(uHorizonCol * 0.54, uFogColor * 0.72, 0.5);
          vec3 lit = baseCol * (skyShadow * (0.62 + 0.30 * vAlt) + uSunColor * (ndl * 0.88 + wrap * 0.28));

          // Seamless aerial perspective haze (smoothly dissolves mountain base seam into valley mist!)
          float baseHaze = smoothstep(0.38, 0.0, vAlt) * 0.62;
          float aerial = clamp(uAerialMix + baseHaze, 0.0, 0.88);
          vec3 hazeCol = mix(uFogColor, uHorizonCol, 0.45);
          vec3 col = mix(lit, hazeCol, aerial);

          if (uThermal > 0.01) {
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            col = mix(col, mix(vec3(0.03, 0.06, 0.18), vec3(0.08, 0.15, 0.32), lum), uThermal * 0.92);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = -12;
    group.add(mesh);
  }
  return { group, uniformsList: mountainUniformsList };
}

// ===== 6. CLUSTERED LUSH WIND-SWAYING MEADOW GRASS & ORGANIC SHORELINE REEDS =====
function createGrassTuftGeometry() {
  // 9 natural arching varied-height grass blades fanned organically per tuft
  const positions = [];
  const normals = [];
  const uvs = [];
  const tipAttr = [];

  for (let b = 0; b < 9; b++) {
    const ang = (b / 9) * Math.PI * 2 + (b % 3) * 0.24;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const ox = ca * (0.04 + (b % 3) * 0.075);
    const oz = sa * (0.04 + (b % 3) * 0.075);
    const halfW = 0.046;
    const h = 0.38 + (b % 5) * 0.095;
    const bend = 0.18 + (b % 3) * 0.085;

    const rows = [
      { y: 0.0, w: halfW, off: 0.0, tip: 0.0 },
      { y: h * 0.55, w: halfW * 0.58, off: bend * 0.42, tip: 0.55 },
      { y: h, w: 0.005, off: bend, tip: 1.0 }
    ];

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

export function createWindGrassField(cfg, terrainHeightFn, lowPerf = false, sunDir = new THREE.Vector3(0.5, 0.8, 0.3)) {
  const count = lowPerf
    ? (cfg.id === 'alpine' ? 220 : 1650)
    : (cfg.id === 'alpine' ? 460 : 5400);

  const grassUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uBaseColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0x9c6e2c : cfg.id === 'alpine' ? 0x7b98a6 : cfg.id === 'night' ? 0x0e2a20 : 0x3b6e2f
      )
    },
    uTipColor: {
      value: new THREE.Color(
        cfg.id === 'savanna' ? 0xf5ca6e : cfg.id === 'alpine' ? 0xf0f7fc : cfg.id === 'night' ? 0x368866 : 0xa9df5c
      )
    },
    uSunColor: { value: new THREE.Color(cfg.sunColor) },
    uSunDir: { value: sunDir.clone().normalize() },
    uFogColor: { value: new THREE.Color(cfg.fogColor) },
    uFogNear: { value: cfg.fogNear },
    uFogFar: { value: cfg.fogFar },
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
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uWind;

      void main() {
        vTip = aTip;
        vec4 worldBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 localPos = position;

        float wavePhase = worldBase.x * 0.14 + worldBase.z * 0.10 + uTime * (1.7 + abs(uWind) * 0.48);
        float gust = sin(wavePhase) * 0.65 + sin(wavePhase * 2.2 + 1.4) * 0.35;
        float sway = aTip * aTip * (0.14 + abs(uWind) * 0.075);
        localPos.x += gust * sway * (uWind >= 0.0 ? 1.0 : -1.0);
        localPos.z += cos(wavePhase * 0.85) * sway * 0.45;

        vec4 wp = modelMatrix * instanceMatrix * vec4(localPos, 1.0);
        vWorldPos = wp.xyz;
        vCamDist = length(cameraPosition - wp.xyz);
        // Macro meadow light/shadow patches across valley
        float patchVar = 0.84 + 0.16 * sin(worldBase.x * 0.21 + worldBase.z * 0.17) + 0.08 * cos(worldBase.x * 0.53 - worldBase.z * 0.41);
        vShade = patchVar;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying float vTip;
      varying float vCamDist;
      varying float vShade;
      varying vec3 vWorldPos;
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uThermal;

      void main() {
        vec3 col = mix(uBaseColor, uTipColor, pow(max(0.0001, vTip), 0.72)) * vShade;
        // Sunlit translucent grass blade rim/backlighting (eliminates dark dead grass look!)
        vec3 V = normalize(cameraPosition - vWorldPos);
        float backlit = pow(max(0.0001, dot(-V, normalize(uSunDir))), 3.0) * vTip * 0.42;
        float sunTop = vTip * 0.16;
        col += uSunColor * (backlit + sunTop);

        float fogF = clamp((vCamDist - uFogNear) / max(1.0, uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fogF);
        if (uThermal > 0.01) {
          col = mix(col, vec3(0.04, 0.09, 0.20) * (0.65 + 0.45 * vTip), uThermal * 0.92);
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

  // Pre-generate natural meadow cluster centers so grass forms realistic thick carpets & wild patches!
  const clusters = [];
  for (let c = 0; c < 46; c++) {
    clusters.push({
      x: (rand() - 0.5) * 116,
      z: -62 + rand() * 112,
      rad: 4.5 + rand() * 9.5
    });
  }

  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  const shoreReedsTarget = cfg.id === 'alpine' ? count : Math.floor(count * 0.14);

  while (placed < count && attempts < count * 6) {
    attempts++;
    let x, z;
    let isShoreReed = false;

    if (placed < shoreReedsTarget) {
      // Dense natural reed beds hugging the organic lake shoreline!
      const th = rand() * Math.PI * 2;
      const edgeR = lakeRadiusAtAngle(th);
      const rad = edgeR * (0.94 + rand() * 0.24);
      x = LAKE_CENTER.x + Math.cos(th) * rad;
      z = LAKE_CENTER.z + Math.sin(th) * rad;
      isShoreReed = true;
    } else if (rand() < 0.68) {
      // Natural clustered meadow carpet patches
      const cl = clusters[Math.floor(rand() * clusters.length)];
      const a = rand() * Math.PI * 2;
      const d = Math.pow(rand(), 0.65) * cl.rad;
      x = cl.x + Math.cos(a) * d;
      z = cl.z + Math.sin(a) * d;
    } else {
      x = (rand() - 0.5) * 124;
      z = -64 + rand() * 116;
    }

    const lnd = lakeNormalizedDist(x, z);
    if (lnd < (isShoreReed ? 0.91 : 1.03)) continue;
    const trailX = Math.sin(z * 0.055) * 14 + 4;
    if (!isShoreReed && cfg.id !== 'alpine' && Math.abs(x - trailX) < 2.8 && rand() < 0.85) continue;

    const y = terrainHeightFn(x, z, cfg.id);
    const sx = isShoreReed ? 1.15 + rand() * 0.9 : 0.95 + rand() * 1.15;
    const sy = isShoreReed
      ? 1.75 + rand() * 1.25
      : cfg.id === 'savanna'
      ? 0.92 + rand() * 0.95
      : 0.78 + rand() * 0.88;

    dummy.position.set(x, y - 0.06, z);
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

// ===== 7. ULTRA-REALISTIC CONIFERS, FEATHERY ACACIA (NO SPHERE BLOBS!), LOGS, FERNS & SHORE STONES =====
function injectFoliageSSS(mat, sunDir, sssColorHex, strength = 0.28) {
  const sssUniforms = {
    uSssSunDir: { value: sunDir.clone().normalize() },
    uSssCol: { value: new THREE.Color(sssColorHex) },
    uSssStr: { value: strength }
  };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssSunDir = sssUniforms.uSssSunDir;
    shader.uniforms.uSssCol = sssUniforms.uSssCol;
    shader.uniforms.uSssStr = sssUniforms.uSssStr;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSssSunDir;
        uniform vec3 uSssCol;
        uniform float uSssStr;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 sssView = normalize(vViewPosition);
        vec3 sssLightV = normalize((viewMatrix * vec4(uSssSunDir, 0.0)).xyz);
        float sssBack = pow(clamp(dot(sssView, -sssLightV), 0.0, 1.0), 2.4);
        gl_FragColor.rgb += diffuseColor.rgb * uSssCol * (sssBack * uSssStr + uSssStr * 0.18);
        #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `foliage_sss_v3_${sssColorHex}_${strength}`;
  return sssUniforms;
}

function buildPineTree(trunkMat, frondMat, isAlpine, rand) {
  const tree = new THREE.Group();
  const h = 7.8 + rand() * 3.8;

  // Slightly crooked gnarled natural conifer trunk with root flare
  const leanX = (rand() - 0.5) * 0.35;
  const leanZ = (rand() - 0.5) * 0.35;
  const trunkGeo = createTaperedBranchGeo(
    [
      [0, 0, 0],
      [leanX * 0.3, h * 0.32, leanZ * 0.3],
      [leanX * 0.7, h * 0.65, leanZ * 0.7],
      [leanX, h * 0.92, leanZ]
    ],
    0.46,
    0.09,
    8,
    8
  );
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 9 rich overlapping irregular bough tiers (dense core + sweeping outer needle sprays)
  const cardGeo = new THREE.PlaneGeometry(3.15, 2.95);
  const tiers = 9;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yPos = h * (0.20 + t * 0.74);
    const tierScale = (1.42 - t * 0.86) * (0.88 + rand() * 0.26);
    const branches = tier < 3 ? 6 : tier < 6 ? 5 : 4;
    const baseAngle = tier * 1.18 + rand() * 0.65;
    for (let b = 0; b < branches; b++) {
      const ang = baseAngle + (b / branches) * Math.PI * 2 + (rand() - 0.5) * 0.34;
      const bough = new THREE.Mesh(cardGeo, frondMat);
      const rad = (1.02 - t * 0.58) * tierScale;
      const cx = leanX * t + Math.cos(ang) * rad;
      const cz = leanZ * t + Math.sin(ang) * rad;
      bough.position.set(cx, yPos + (rand() - 0.5) * 0.28, cz);
      bough.scale.set(tierScale * (1.22 + rand() * 0.18), tierScale * (1.04 + rand() * 0.16), 1);
      bough.rotation.order = 'YXZ';
      bough.rotation.y = -ang + Math.PI * 0.5;
      // Natural conifer droop on lower boughs transitioning to upright tips at crown
      bough.rotation.x = isAlpine ? 0.96 - t * 0.42 : 1.0 - t * 0.46;
      bough.rotation.z = (rand() - 0.5) * 0.22;
      bough.castShadow = true;
      bough.receiveShadow = true;
      tree.add(bough);
    }
  }
  // Vertical crown leader sprays
  for (let c = 0; c < 3; c++) {
    const topCard = new THREE.Mesh(cardGeo, frondMat);
    topCard.position.set(leanX, h * 0.95, leanZ);
    topCard.scale.setScalar(0.56);
    topCard.rotation.y = (c * Math.PI) / 3;
    topCard.castShadow = true;
    tree.add(topCard);
  }
  return tree;
}

function buildAcaciaTree(trunkMat, frondMat, frondDarkMat, rand) {
  // 100% PHOTOGRAPHIC AFRICAN UMBRELLA ACACIA:
  // Crooked gnarled trunk -> 5-7 forked curved bark limbs -> layered lacy alpha-cutout pinnate leaflet clusters!
  // ZERO smooth squashed spheres!
  const tree = new THREE.Group();
  const baseH = 2.6 + rand() * 0.85;
  const bendX = (rand() - 0.5) * 0.8;
  const bendZ = (rand() - 0.5) * 0.8;

  // Gnarled curved main trunk with buttress base
  const trunkGeo = createTaperedBranchGeo(
    [
      [0, -0.1, 0],
      [bendX * 0.35, baseH * 0.48, bendZ * 0.35],
      [bendX, baseH, bendZ]
    ],
    0.46,
    0.25,
    8,
    8
  );
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const canopyCardGeo = new THREE.PlaneGeometry(4.4, 3.6);
  const limbCount = 5 + Math.floor(rand() * 2);

  for (let i = 0; i < limbCount; i++) {
    const ang = (i / limbCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const spread = 2.8 + rand() * 1.45;
    const topY = baseH + 1.85 + rand() * 0.75;
    const midX = bendX + Math.cos(ang) * spread * 0.52;
    const midY = baseH + (topY - baseH) * 0.58 + (rand() - 0.5) * 0.25;
    const midZ = bendZ + Math.sin(ang) * spread * 0.52;
    const tipX = bendX + Math.cos(ang) * spread;
    const tipZ = bendZ + Math.sin(ang) * spread;

    // Sweeping crooked primary limb
    const limbGeo = createTaperedBranchGeo(
      [
        [bendX, baseH - 0.12, bendZ],
        [midX, midY, midZ],
        [tipX, topY, tipZ]
      ],
      0.20,
      0.065,
      8,
      6
    );
    const limb = new THREE.Mesh(limbGeo, trunkMat);
    limb.castShadow = true;
    tree.add(limb);

    // Secondary V-forked sub-branch reaching outward into flat umbrella rim
    const subAng = ang + (i % 2 === 0 ? 0.42 : -0.42);
    const subTipX = midX + Math.cos(subAng) * (spread * 0.62);
    const subTipZ = midZ + Math.sin(subAng) * (spread * 0.62);
    const subTopY = topY - 0.12 + rand() * 0.35;
    const subGeo = createTaperedBranchGeo(
      [
        [midX, midY, midZ],
        [(midX + subTipX) * 0.5, (midY + subTopY) * 0.5 + 0.12, (midZ + subTipZ) * 0.5],
        [subTipX, subTopY, subTipZ]
      ],
      0.11,
      0.04,
      6,
      5
    );
    const subLimb = new THREE.Mesh(subGeo, trunkMat);
    subLimb.castShadow = true;
    tree.add(subLimb);

    // Layered feathery alpha-cutout leaflet clusters (horizontal umbrella mats + slightly tilted edge cards so eye-level silhouette is rich and airy!)
    const spots = [
      { x: tipX, y: topY + 0.18, z: tipZ, sc: 1.05 + rand() * 0.32 },
      { x: subTipX, y: subTopY + 0.14, z: subTipZ, sc: 0.85 + rand() * 0.25 }
    ];
    for (const sp of spots) {
      // Shaded underside lacy mat
      const under = new THREE.Mesh(canopyCardGeo, frondDarkMat);
      under.position.set(sp.x, sp.y - 0.16, sp.z);
      under.rotation.set(-Math.PI * 0.5 + (rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      under.scale.set(sp.sc * 1.15, sp.sc * 1.05, 1);
      under.castShadow = true;
      tree.add(under);

      // Sunlit upper flat lacy mat
      const top = new THREE.Mesh(canopyCardGeo, frondMat);
      top.position.set(sp.x, sp.y + 0.16, sp.z);
      top.rotation.set(-Math.PI * 0.5 + (rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
      top.scale.set(sp.sc * 1.12, sp.sc * 1.02, 1);
      top.castShadow = true;
      top.receiveShadow = true;
      tree.add(top);

      // Gentle low-profile umbrella rim layers (stacked horizontally at +/-15 deg so flat Serengeti umbrella silhouette is 100% photographic, ZERO spiky vertical triangles!)
      for (let k = 0; k < 2; k++) {
        const rim = new THREE.Mesh(canopyCardGeo, k === 0 ? frondMat : frondDarkMat);
        rim.position.set(sp.x + (k === 0 ? 0.28 : -0.28), sp.y + (k === 0 ? 0.34 : -0.02), sp.z + (k === 0 ? -0.22 : 0.22));
        rim.rotation.order = 'YXZ';
        rim.rotation.y = ang + k * 2.1 + (rand() - 0.5) * 0.4;
        rim.rotation.x = -Math.PI * 0.5 + (k === 0 ? 0.26 : -0.24);
        rim.scale.set(sp.sc * 0.94, sp.sc * 0.86, 1);
        rim.castShadow = true;
        tree.add(rim);
      }
    }
  }

  // Central flat-topped bridging feathery crown layers
  for (let c = 0; c < 4; c++) {
    const crown = new THREE.Mesh(canopyCardGeo, c === 0 ? frondDarkMat : frondMat);
    crown.position.set(bendX + (rand() - 0.5) * 1.4, baseH + 2.12 + c * 0.18, bendZ + (rand() - 0.5) * 1.4);
    crown.rotation.set(-Math.PI * 0.5 + (rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
    crown.scale.set(1.52 - c * 0.10, 1.38 - c * 0.08, 1);
    crown.castShadow = true;
    tree.add(crown);
  }

  return tree;
}

function buildCraggyRockGeometry(seed) {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 - seed) * 0.22;
    const n2 = Math.sin(vy * 5.2 + vx * 2.3) * 0.11;
    const scale = 1.0 + n1 + n2;
    const flatY = vy < -0.35 ? vy * 0.52 : vy;
    pos.setXYZ(i, vx * scale, flatY * scale * 0.70, vz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export function populatePhotorealNature(envGroup, cfg, terrainHeightFn, lowPerf = false, sunDir = new THREE.Vector3(0.5, 0.8, 0.3)) {
  const barkPBR = getBarkPBR(cfg.id === 'savanna' ? 'acacia' : 'pine');
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkPBR.map,
    normalMap: barkPBR.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.92,
    metalness: 0.02
  });

  const foliageKind = cfg.id === 'savanna' ? 'acacia' : cfg.id === 'alpine' ? 'alpine' : cfg.nightVision ? 'night' : 'pine';
  const foliageTex = getFoliageTexture(foliageKind);
  const frondMat = new THREE.MeshStandardMaterial({
    map: foliageTex,
    alphaTest: cfg.id === 'savanna' ? 0.32 : 0.36,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.02
  });
  injectFoliageSSS(
    frondMat,
    sunDir,
    cfg.id === 'savanna' ? 0xffb84d : cfg.id === 'alpine' ? 0xdbeeff : cfg.nightVision ? 0x227a58 : 0xb5e655,
    cfg.id === 'savanna' ? 0.42 : cfg.nightVision ? 0.12 : 0.28
  );

  const frondDarkMat = new THREE.MeshStandardMaterial({
    map: foliageTex,
    color: cfg.id === 'savanna' ? 0xb5a87a : 0xcccccc,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.02
  });

  const rockPBR = getRockPBR(cfg.id);
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.7, 1.7),
    roughness: 0.86,
    metalness: 0.04
  });

  const wetRockMat = new THREE.MeshStandardMaterial({
    map: rockPBR.map,
    normalMap: rockPBR.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    color: 0x6f7a82,
    roughness: 0.28,
    metalness: 0.08
  });

  let seed = cfg.difficulty * 9301 + 49297;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const swayTrees = [];
  const treeCount = lowPerf ? 32 : 58;
  for (let i = 0; i < treeCount; i++) {
    const x = (rand() - 0.5) * 144;
    const z = -84 + rand() * 120;
    if (z > 30 && Math.abs(x) < 20) continue;
    if (lakeNormalizedDist(x, z) < 1.15) continue;
    // Preserve clear central valley sightlines for wildlife spotting
    if (Math.abs(x) < 18 && z > -26 && z < 18 && rand() < 0.78) continue;

    const y = terrainHeightFn(x, z, cfg.id);
    const tree = cfg.id === 'savanna'
      ? buildAcaciaTree(trunkMat, frondMat, frondDarkMat, rand)
      : buildPineTree(trunkMat, frondMat, cfg.id === 'alpine', rand);
    const sc = 0.86 + rand() * 0.65;
    tree.position.set(x, y - 0.22, z);
    tree.scale.setScalar(sc);
    tree.rotation.y = rand() * Math.PI * 2;
    envGroup.add(tree);
    swayTrees.push({ obj: tree, phase: rand() * Math.PI * 2, baseRotZ: tree.rotation.z });
  }

  // Craggy boulders & valley outcrops + wet shoreline cobble stones hugging the organic lake edge!
  const rockMeshes = [];
  const rockGeos = [buildCraggyRockGeometry(1.1), buildCraggyRockGeometry(3.7), buildCraggyRockGeometry(6.4)];
  const rockCount = lowPerf ? 18 : 30;
  for (let i = 0; i < rockCount; i++) {
    const x = (rand() - 0.5) * 124;
    const z = -72 + rand() * 102;
    if (lakeNormalizedDist(x, z) < 1.05) continue;
    if (z > 36 && Math.abs(x) < 14) continue;
    const y = terrainHeightFn(x, z, cfg.id);
    const r = 0.75 + rand() * 1.9;
    const rock = new THREE.Mesh(rockGeos[i % rockGeos.length], rockMat);
    rock.scale.set(r * (1.1 + rand() * 0.4), r * (0.72 + rand() * 0.42), r * (0.95 + rand() * 0.4));
    rock.position.set(x, y + r * 0.12, z);
    rock.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
    rockMeshes.push(rock);
  }

  // Wet shoreline stones hugging the organic lake waterline
  const shoreStones = lowPerf ? 14 : 28;
  for (let i = 0; i < shoreStones; i++) {
    const th = (i / shoreStones) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const rad = lakeRadiusAtAngle(th) * (0.95 + rand() * 0.12);
    const x = LAKE_CENTER.x + Math.cos(th) * rad;
    const z = LAKE_CENTER.z + Math.sin(th) * rad;
    const y = terrainHeightFn(x, z, cfg.id);
    const r = 0.38 + rand() * 0.92;
    const stone = new THREE.Mesh(rockGeos[i % rockGeos.length], wetRockMat);
    stone.scale.set(r * 1.25, r * 0.52, r * 1.05);
    stone.position.set(x, Math.max(y, LAKE_WATER_Y - 0.16), z);
    stone.rotation.set(0, rand() * Math.PI * 2, 0);
    stone.castShadow = true;
    stone.receiveShadow = true;
    envGroup.add(stone);
    rockMeshes.push(stone);
  }

  // Woodland ground details: fallen mossy logs & wild fern / shrub clusters (forest, savanna, night)
  if (cfg.id !== 'alpine') {
    const logCount = lowPerf ? 5 : 10;
    for (let i = 0; i < logCount; i++) {
      const x = (rand() - 0.5) * 96;
      const z = -54 + rand() * 82;
      if (lakeNormalizedDist(x, z) < 1.15) continue;
      const y = terrainHeightFn(x, z, cfg.id);
      const len = 3.2 + rand() * 3.4;
      const logGeo = createTaperedBranchGeo(
        [[0, 0, 0], [len * 0.5, 0.08, 0.18], [len, -0.05, -0.1]],
        0.34,
        0.22,
        7,
        8
      );
      const log = new THREE.Mesh(logGeo, trunkMat);
      log.position.set(x, y + 0.16, z);
      log.rotation.y = rand() * Math.PI * 2;
      log.castShadow = true;
      log.receiveShadow = true;
      envGroup.add(log);
    }

    const fernTex = getFoliageTexture(cfg.id === 'savanna' ? 'acacia' : 'fern');
    const fernMat = new THREE.MeshStandardMaterial({
      map: fernTex,
      color: cfg.nightVision ? 0x2e6e54 : cfg.id === 'savanna' ? 0xb88b48 : 0x99cc62,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.84
    });
    const fernGeo = new THREE.PlaneGeometry(1.5, 1.25);
    const fernCount = lowPerf ? 20 : 48;
    for (let i = 0; i < fernCount; i++) {
      const x = (rand() - 0.5) * 104;
      const z = -58 + rand() * 94;
      if (lakeNormalizedDist(x, z) < 1.06) continue;
      const y = terrainHeightFn(x, z, cfg.id);
      const bush = new THREE.Group();
      const blades = cfg.id === 'savanna' ? 3 : 4;
      for (let k = 0; k < blades; k++) {
        const card = new THREE.Mesh(fernGeo, fernMat);
        card.rotation.order = 'YXZ';
        card.rotation.y = (k / blades) * Math.PI * 2 + rand() * 0.5;
        card.rotation.x = 0.45 + rand() * 0.25;
        card.position.y = 0.32;
        bush.add(card);
      }
      const sc = 0.72 + rand() * 0.78;
      bush.position.set(x, y - 0.04, z);
      bush.scale.setScalar(sc);
      envGroup.add(bush);
    }
  }

  return { swayTrees, rockMeshes, foliageMat: frondMat, foliageDarkMat: frondDarkMat, rockMat, wetRockMat, trunkMat };
}

// ===== 8. VOLUMETRIC GOD-RAY LIGHT SHAFTS & STAGE ATMOSPHERE PARTICLES =====
export function createAtmosphereEffects(envGroup, cfg, sunDir, lowPerf = false) {
  const godRays = [];
  if (cfg.id !== 'alpine' && !lowPerf) {
    const rayCol = cfg.id === 'savanna' ? 0xffb85c : cfg.nightVision ? 0x52ffb8 : 0xfff3c4;
    const rayOpacity = cfg.id === 'savanna' ? 0.11 : cfg.nightVision ? 0.07 : 0.085;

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
          horiz = pow(max(0.0001, horiz), 2.4);
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
          float shimmer = 0.84 + 0.16 * sin(uTime * 0.7 + vUv.x * 6.0);
          float alpha = horiz * vert * uOpacity * shimmer;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const raySpots = [
      [-28, 22, -26],
      [-6, 24, -44],
      [18, 23, -18],
      [34, 24, -42]
    ];
    const slantZ = cfg.id === 'savanna' ? 0.36 : -0.28;
    for (const [rx, ry, rz] of raySpots) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(12, 44), rayMat);
      plane.position.set(rx, ry, rz);
      plane.rotation.z = slantZ;
      plane.rotation.y = rx * 0.015;
      envGroup.add(plane);
      godRays.push(plane);
    }
    godRays._mat = rayMat;
  }

  const count = cfg.snow
    ? (lowPerf ? 280 : 680)
    : cfg.nightVision
    ? (lowPerf ? 90 : 210)
    : (lowPerf ? 50 : 120);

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
    size: cfg.snow ? 0.85 : cfg.nightVision ? 0.88 : cfg.id === 'savanna' ? 0.52 : 0.40,
    transparent: true,
    depthWrite: false,
    opacity: cfg.snow ? 0.86 : cfg.nightVision ? 0.85 : 0.55,
    blending: cfg.snow ? THREE.NormalBlending : THREE.AdditiveBlending
  });
  const ambientPoints = new THREE.Points(geo, pMat);
  envGroup.add(ambientPoints);

  return { godRays, ambientPoints };
}
