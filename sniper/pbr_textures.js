import * as THREE from './lib/three.module.min.js';

// Deterministic fast hash & 2D tileable value noise / FBM for crisp procedural PBR textures
function hash2(ix, iy, seed) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function tileNoise(x, y, period, seed) {
  const gx = ((x % period) + period) % period;
  const gy = ((y % period) + period) % period;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const ix1 = (ix + 1) % period;
  const iy1 = (iy + 1) % period;
  const a = hash2(ix, iy, seed);
  const b = hash2(ix1, iy, seed);
  const c = hash2(ix, iy1, seed);
  const d = hash2(ix1, iy1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function tileFbm(u, v, baseFreq, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u * freq, v * freq, freq, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function wrapTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false, aniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

// Compute tangent-space normal map from a Float32Array heightfield [0..1]
function buildNormalFromHeight(height, size, strength = 2.4) {
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const tl = height[ym * size + xm];
      const t = height[ym * size + x];
      const tr = height[ym * size + xp];
      const l = height[y * size + xm];
      const r = height[y * size + xp];
      const bl = height[yp * size + xm];
      const b = height[yp * size + x];
      const br = height[yp * size + xp];
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nz = 1.0;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + nz * nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const cache = new Map();
function cached(key, factory) {
  if (!cache.has(key)) cache.set(key, factory());
  return cache.get(key);
}

// ===== 1. TERRAIN PBR TEXTURE SETS (Anti-tiling multi-scale natural soil/meadow/savanna/snow) =====
export function getTerrainPBR(stageId, highRes = true) {
  const size = highRes ? 512 : 256;
  return cached(`terrain_v3_${stageId}_${size}`, () => {
    const colC = createCanvas(size, size);
    const roughC = createCanvas(size, size);
    const cCtx = colC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const cImg = cCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const height = new Float32Array(size * size);

    const seedBase = stageId === 'forest' ? 17 : stageId === 'savanna' ? 37 : stageId === 'alpine' ? 53 : 89;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const n1 = tileFbm(u, v, 4, 4, seedBase);
        const n2 = tileFbm(u, v, 12, 4, seedBase + 101);
        const n3 = tileFbm(u, v, 32, 3, seedBase + 211);
        const micro = tileNoise(u * 96, v * 96, 96, seedBase + 313);
        const idx = (y * size + x) * 4;
        let r = 80, g = 110, b = 60, rough = 0.88, h = 0.5;

        if (stageId === 'forest') {
          // Natural dappled woodland meadow + warm pine needle litter + rich clover earth
          const grassMask = Math.max(0, Math.min(1, (n1 - 0.30) * 2.1 + (n2 - 0.5) * 0.45));
          const soilR = 92 + n2 * 26 + n3 * 14, soilG = 76 + n2 * 22 + n3 * 10, soilB = 50 + n2 * 14;
          const grassR = 72 + n2 * 38 + n3 * 20;
          const grassG = 114 + n2 * 44 + n3 * 22;
          const grassB = 46 + n2 * 18 + n3 * 12;
          r = soilR + (grassR - soilR) * grassMask;
          g = soilG + (grassG - soilG) * grassMask;
          b = soilB + (grassB - soilB) * grassMask;
          // Subtle dry straw & pine needle flecks
          if (micro > 0.84) {
            r += 16; g += 13; b -= 3;
          } else if (micro < 0.14) {
            r *= 0.86; g *= 0.88; b *= 0.86;
          }
          rough = 0.80 + (1 - grassMask) * 0.12 + micro * 0.06;
          h = n1 * 0.32 + n2 * 0.38 + n3 * 0.20 + micro * 0.10;
        } else if (stageId === 'savanna') {
          // Natural African dry laterite soil + fine sandy dust + sun-bleached golden grass patches (NO wormy ridges!)
          const dryGrass = Math.max(0, Math.min(1, (n1 - 0.36) * 2.0 + (n2 - 0.5) * 0.55));
          const pebble = micro > 0.90 ? 1 : 0;
          const dirtR = 162 + n2 * 28 + n3 * 16, dirtG = 110 + n2 * 22 + n3 * 12, dirtB = 64 + n2 * 16 + n3 * 8;
          const grR = 188 + n2 * 26 + n3 * 14, grG = 148 + n2 * 22 + n3 * 12, grB = 78 + n2 * 14 + n3 * 8;
          r = dirtR + (grR - dirtR) * dryGrass;
          g = dirtG + (grG - dirtG) * dryGrass;
          b = dirtB + (grB - dirtB) * dryGrass;
          if (pebble) {
            r += 18; g += 14; b += 10;
          }
          rough = 0.86 + n3 * 0.08 + micro * 0.05;
          h = n1 * 0.28 + n2 * 0.34 + n3 * 0.24 + micro * 0.14 + pebble * 0.08;
        } else if (stageId === 'alpine') {
          // Soft wind-blown alpine powder snowdrifts + subtle glacial ice crust + fine crystal glint
          const drift = tileFbm(u * 1.5, v * 0.75, 4, 4, seedBase + 501);
          const iceMask = Math.max(0, Math.min(1, (0.38 - n1) * 2.6));
          const sparkle = micro > 0.955 ? 1 : 0;
          r = 228 + drift * 22 - iceMask * 32 + sparkle * 16;
          g = 236 + drift * 16 - iceMask * 14 + sparkle * 16;
          b = 247 + drift * 8 + iceMask * 6 + sparkle * 10;
          rough = sparkle ? 0.16 : 0.64 - iceMask * 0.24 + n2 * 0.16;
          h = drift * 0.55 + n2 * 0.28 + n3 * 0.12 + micro * 0.05;
        } else {
          // Moonlit damp forest earth + cool moss + subtle dew sheen
          const damp = Math.max(0, Math.min(1, (n1 - 0.35) * 2.1));
          r = 30 + n2 * 20 + damp * 14;
          g = 52 + n2 * 28 + damp * 24;
          b = 42 + n2 * 20 + damp * 18;
          rough = 0.58 + (1 - damp) * 0.30 + micro * 0.08;
          h = n1 * 0.35 + n2 * 0.35 + n3 * 0.20 + micro * 0.10;
        }

        cImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        cImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        cImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        cImg.data[idx + 3] = 255;

        const rv = Math.max(24, Math.min(250, Math.round(rough * 255)));
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        height[y * size + x] = Math.max(0, Math.min(1, h));
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Subtle crisp micro-normals (never wormy or over-exaggerated!)
    const normStrength = stageId === 'alpine' ? 1.35 : stageId === 'savanna' ? 1.65 : 2.15;
    const normC = buildNormalFromHeight(height, size, normStrength);
    return {
      map: wrapTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: 1, repeatY: 1, srgb: false }),
      roughnessMap: wrapTexture(roughC, { repeatX: 1, repeatY: 1, srgb: false })
    };
  });
}

// ===== 2. BARK PBR TEXTURES =====
export function getBarkPBR(kind = 'pine') {
  return cached(`bark_v3_${kind}`, () => {
    const size = 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const img = ctx.createImageData(size, size);
    const height = new Float32Array(size * size);
    const seed = kind === 'acacia' ? 91 : 55;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const ridge = tileFbm(u * 2.8, v * 0.42, 6, 4, seed);
        const plate = tileNoise(u * 16, v * 8, 16, seed + 17);
        const crack = Math.pow(Math.max(0, 1 - Math.abs(ridge - 0.5) * 4.2), 2);
        const lichen = kind === 'pine' && tileFbm(u, v, 8, 3, seed + 77) > 0.72 ? 0.16 : 0;
        const h = Math.max(0, Math.min(1, ridge * 0.7 + plate * 0.3 - crack * 0.45));
        const idx = (y * size + x) * 4;
        const baseR = kind === 'acacia' ? 88 : 78;
        const baseG = kind === 'acacia' ? 68 : 54;
        const baseB = kind === 'acacia' ? 48 : 40;
        const shade = 0.48 + h * 0.76;
        img.data[idx] = Math.min(255, Math.round(baseR * shade + lichen * 80));
        img.data[idx + 1] = Math.min(255, Math.round(baseG * shade + lichen * 105));
        img.data[idx + 2] = Math.min(255, Math.round(baseB * shade + lichen * 70));
        img.data[idx + 3] = 255;
        height[y * size + x] = h;
      }
    }
    ctx.putImageData(img, 0, 0);
    const normC = buildNormalFromHeight(height, size, 4.4);
    return {
      map: wrapTexture(colC, { repeatX: 2, repeatY: 4, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: 2, repeatY: 4, srgb: false })
    };
  });
}

// ===== 3. ULTRA-CRISP 512px ALPHA-CUTOUT FOLIAGE FROND & ACACIA LEAFLET TEXTURES =====
export function getFoliageTexture(kind = 'pine') {
  return cached(`foliage_v3_${kind}`, () => {
    const size = 512;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    let s = kind === 'pine' ? 1234 : kind === 'alpine' ? 5678 : kind === 'acacia' ? 9012 : kind === 'fern' ? 7711 : 3456;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    if (kind === 'acacia') {
      // Photographic feathery African umbrella acacia foliage cluster:
      // Delicate forked twigs + hundreds of tiny lacy pinnate leaflets letting warm sunset light filter through!
      const drawAcaciaSpray = (cx, cy, radiusX, radiusY, depthShade) => {
        // Fine woody twigs inside cluster
        ctx.strokeStyle = depthShade > 0.5 ? '#5b4328' : '#3a2a18';
        ctx.lineWidth = 2.6;
        for (let t = 0; t < 8; t++) {
          const ang = (t / 8) * Math.PI * 2 + (rand() - 0.5) * 0.4;
          ctx.beginPath();
          ctx.moveTo(cx, cy + radiusY * 0.2);
          ctx.quadraticCurveTo(
            cx + Math.cos(ang) * radiusX * 0.45,
            cy + Math.sin(ang) * radiusY * 0.35,
            cx + Math.cos(ang) * radiusX * 0.85,
            cy + Math.sin(ang) * radiusY * 0.72
          );
          ctx.stroke();
        }
        // Dense lacy clouds of tiny olive & sunlit golden-green acacia leaflets
        for (let i = 0; i < 340; i++) {
          const a = rand() * Math.PI * 2;
          const dist = Math.pow(rand(), 0.58);
          const lx = cx + Math.cos(a) * radiusX * dist;
          const ly = cy + Math.sin(a) * radiusY * dist;
          const sunTop = Math.max(0, 1 - ly / size);
          const edgeGlow = dist * 0.35;
          const hue = 66 + rand() * 24 - sunTop * 10;
          const sat = 38 + rand() * 24;
          const light = 16 + depthShade * 14 + sunTop * 18 + edgeGlow * 10 + rand() * 11;
          ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
          const rx = 4.2 + rand() * 5.2;
          const ry = 1.6 + rand() * 2.2;
          ctx.beginPath();
          ctx.ellipse(lx, ly, rx, ry, a + (rand() - 0.5) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // Layered flat-topped overlapping leaflet sub-clouds for authentic ragged silhouette
      drawAcaciaSpray(256, 290, 200, 118, 0.25);
      drawAcaciaSpray(150, 240, 132, 92, 0.55);
      drawAcaciaSpray(362, 236, 134, 94, 0.58);
      drawAcaciaSpray(256, 206, 178, 104, 0.85);
      drawAcaciaSpray(205, 168, 112, 68, 1.0);
      drawAcaciaSpray(312, 172, 116, 70, 0.96);
    } else if (kind === 'fern') {
      // Woodland fern / low undergrowth frond
      const drawFrond = (ox, oy, ang, len) => {
        const ex = ox + Math.cos(ang) * len;
        const ey = oy + Math.sin(ang) * len;
        ctx.strokeStyle = '#2d4a1e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        const pairs = 18;
        for (let i = 2; i < pairs; i++) {
          const t = i / pairs;
          const px = ox + (ex - ox) * t;
          const py = oy + (ey - oy) * t;
          const pLen = Math.sin(t * Math.PI) * 58 + 8;
          for (const side of [-1, 1]) {
            const pa = ang + side * 1.15;
            const lx = px + Math.cos(pa) * pLen;
            const ly = py + Math.sin(pa) * pLen;
            const g = 88 + Math.floor(t * 58 + rand() * 22);
            ctx.strokeStyle = `rgb(${38 + Math.floor(t * 32)},${g},${26 + Math.floor(t * 14)})`;
            ctx.lineWidth = 6.5 * (1 - t * 0.45);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(lx, ly);
            ctx.stroke();
          }
        }
      };
      drawFrond(256, 488, -Math.PI * 0.5, 430);
      drawFrond(256, 488, -Math.PI * 0.5 - 0.34, 340);
      drawFrond(256, 488, -Math.PI * 0.5 + 0.34, 340);
    } else {
      // High-density 512px Conifer / Snow-Fir / Night Pine boughs with rich internal shadow & sunlit needle tips!
      const isAlpine = kind === 'alpine';
      const isNight = kind === 'night';
      const drawTwig = (x0, y0, angle, length, depth) => {
        const x1 = x0 + Math.cos(angle) * length;
        const y1 = y0 + Math.sin(angle) * length;
        ctx.strokeStyle = isNight ? '#15241c' : '#432e1e';
        ctx.lineWidth = Math.max(2.2, depth * 3.4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        const needles = Math.floor(length * 0.92);
        for (let i = 0; i < needles; i++) {
          const t = i / needles;
          const bx = x0 + (x1 - x0) * t;
          const by = y0 + (y1 - y0) * t;
          // Depth darkening near trunk base, bright sunlit needles on tips
          const tipLit = Math.pow(t, 0.8) * 0.55 + (1 - by / size) * 0.45;
          for (const side of [-1, 1]) {
            const nAng = angle + side * (0.42 + rand() * 0.62);
            const nLen = (18 + rand() * 24) * (1 - t * 0.28);
            const nx = bx + Math.cos(nAng) * nLen;
            const ny = by + Math.sin(nAng) * nLen;
            let r, g, b;
            if (isAlpine && rand() < 0.42 && by < 340 && t > 0.18) {
              // Crisp sunlit snow pillows resting on upper fir needles
              r = 222 + Math.floor(rand() * 30);
              g = 234 + Math.floor(rand() * 20);
              b = 246 + Math.floor(rand() * 9);
            } else if (isNight) {
              r = 14 + Math.floor(rand() * 18 + tipLit * 12);
              g = 48 + Math.floor(rand() * 34 + tipLit * 28);
              b = 38 + Math.floor(rand() * 22 + tipLit * 18);
            } else if (isAlpine) {
              r = 20 + Math.floor(rand() * 22 + tipLit * 24);
              g = 58 + Math.floor(rand() * 34 + tipLit * 38);
              b = 48 + Math.floor(rand() * 24 + tipLit * 24);
            } else {
              // Rich natural forest conifer depth: deep shaded interior -> warm sunlit chartreuse/emerald tips
              r = 18 + Math.floor(rand() * 22 + tipLit * 44);
              g = 52 + Math.floor(rand() * 36 + tipLit * 72);
              b = 22 + Math.floor(rand() * 16 + tipLit * 20);
            }
            ctx.strokeStyle = `rgb(${r},${g},${b})`;
            ctx.lineWidth = 2.6 + rand() * 1.8;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }
        }
        if (depth > 1) {
          drawTwig(x0 + (x1 - x0) * 0.28, y0 + (y1 - y0) * 0.28, angle - 0.62, length * 0.66, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.32, y0 + (y1 - y0) * 0.32, angle + 0.62, length * 0.66, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.56, y0 + (y1 - y0) * 0.56, angle - 0.54, length * 0.54, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.58, y0 + (y1 - y0) * 0.58, angle + 0.54, length * 0.54, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.78, y0 + (y1 - y0) * 0.78, angle - 0.44, length * 0.38, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.78, y0 + (y1 - y0) * 0.78, angle + 0.44, length * 0.38, depth - 1);
        }
      };
      drawTwig(256, 484, -Math.PI * 0.5, 415, 2);
      drawTwig(256, 452, -Math.PI * 0.5 - 0.48, 285, 1);
      drawTwig(256, 452, -Math.PI * 0.5 + 0.48, 285, 1);
    }

    return wrapTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  });
}

// ===== 4. CRAGGY ROCK / GRANITE PBR =====
export function getRockPBR(stageId) {
  return cached(`rock_v3_${stageId}`, () => {
    const size = 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const img = ctx.createImageData(size, size);
    const height = new Float32Array(size * size);
    const seed = stageId === 'savanna' ? 303 : stageId === 'alpine' ? 404 : 202;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const strata = tileFbm(u, v * 2.4, 5, 4, seed);
        const cracks = Math.abs(tileFbm(u * 1.5, v * 1.5, 6, 3, seed + 55) - 0.5);
        const grain = tileNoise(u * 48, v * 48, 48, seed + 99);
        const moss = stageId === 'forest' ? Math.max(0, (tileFbm(u, v, 4, 3, 777) - 0.56) * 3.0) : 0;
        const snow = stageId === 'alpine' ? Math.max(0, (tileFbm(u, v, 3, 3, 888) - 0.52) * 3.4) : 0;

        let r, g, b;
        if (stageId === 'savanna') {
          r = 146 + strata * 44; g = 100 + strata * 32; b = 66 + strata * 22;
        } else if (stageId === 'alpine') {
          r = 96 + strata * 44; g = 106 + strata * 46; b = 122 + strata * 48;
        } else if (stageId === 'night') {
          r = 36 + strata * 26; g = 54 + strata * 30; b = 50 + strata * 26;
        } else {
          r = 96 + strata * 46; g = 100 + strata * 44; b = 98 + strata * 42;
        }
        if (cracks < 0.028) {
          r *= 0.48; g *= 0.48; b *= 0.48;
        }
        r += (grain - 0.5) * 18;
        g += (grain - 0.5) * 18;
        b += (grain - 0.5) * 18;
        if (moss > 0) {
          const m = Math.min(0.75, moss);
          r = r * (1 - m) + 52 * m;
          g = g * (1 - m) + 96 * m;
          b = b * (1 - m) + 38 * m;
        }
        if (snow > 0) {
          const sn = Math.min(0.88, snow);
          r = r * (1 - sn) + 236 * sn;
          g = g * (1 - sn) + 242 * sn;
          b = b * (1 - sn) + 250 * sn;
        }
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        img.data[idx + 3] = 255;
        height[y * size + x] = Math.max(0, Math.min(1, strata * 0.65 + grain * 0.35 - (cracks < 0.028 ? 0.42 : 0)));
      }
    }
    ctx.putImageData(img, 0, 0);
    const normC = buildNormalFromHeight(height, size, 4.6);
    return {
      map: wrapTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: 2, repeatY: 2, srgb: false })
    };
  });
}

// ===== 5. ANIMAL FUR / COAT / FEATHER PBR TEXTURES =====
export function getAnimalFurPBR(speciesId) {
  return cached(`fur_v3_${speciesId}`, () => {
    const size = 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bumpC = createCanvas(size, size);
    const bCtx = bumpC.getContext('2d');

    const palettes = {
      rabbit: { base: '#c4b199', dark: '#85715b', light: '#efe7db', spots: false, stripes: false, strands: 2200 },
      fox: { base: '#d96122', dark: '#862e0c', light: '#f4a261', spots: false, stripes: false, strands: 2400 },
      deer: { base: '#a66534', dark: '#66381a', light: '#d69c6a', spots: true, stripes: false, strands: 2600 },
      gazelle: { base: '#cd9d5f', dark: '#52361c', light: '#f3e5cf', spots: false, stripes: true, strands: 2200 },
      boar: { base: '#4d392c', dark: '#221812', light: '#7a624f', spots: false, stripes: false, strands: 2800 },
      lion: { base: '#d8a248', dark: '#986520', light: '#f0cf88', spots: false, stripes: false, strands: 2200 },
      wolf: { base: '#798490', dark: '#383f49', light: '#cfd6de', spots: false, stripes: false, strands: 2800 },
      bear: { base: '#503420', dark: '#26170d', light: '#7c563a', spots: false, stripes: false, strands: 3000 },
      eagle: { base: '#4b2e17', dark: '#231409', light: '#875c36', feathers: true, strands: 900 },
      golden_deer: { base: '#f4c430', dark: '#b8860b', light: '#fff6b8', spots: true, golden: true, strands: 2000 }
    };
    const p = palettes[speciesId] || palettes.deer;

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, p.dark);
    grad.addColorStop(0.30, p.base);
    grad.addColorStop(0.75, p.base);
    grad.addColorStop(1.0, p.light);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    let seed = speciesId.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 131, 999);
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (p.feathers) {
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 10; col++) {
          const cx = (col + (row % 2) * 0.5) * (size / 10);
          const cy = row * (size / 15);
          ctx.fillStyle = rand() < 0.4 ? p.dark : rand() < 0.8 ? p.base : p.light;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 15, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,235,205,0.24)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          bCtx.fillStyle = 'rgba(220,220,220,0.45)';
          bCtx.beginPath();
          bCtx.ellipse(cx, cy, 13, 20, 0, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    } else {
      for (let i = 0; i < p.strands; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const len = 7 + rand() * 14;
        const ang = (rand() - 0.5) * 0.35;
        ctx.strokeStyle = rand() < 0.35 ? p.dark : rand() < 0.7 ? p.light : p.base;
        ctx.globalAlpha = 0.28 + rand() * 0.34;
        ctx.lineWidth = 0.9 + rand() * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();

        bCtx.strokeStyle = rand() < 0.5 ? '#c8c8c8' : '#3a3a3a';
        bCtx.globalAlpha = 0.45;
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        bCtx.stroke();
      }
      ctx.globalAlpha = 1;
      bCtx.globalAlpha = 1;
    }

    if (p.spots) {
      for (let i = 0; i < 42; i++) {
        const sx = rand() * size;
        const sy = size * (0.14 + rand() * 0.48);
        const sr = 3.2 + rand() * 4.4;
        const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sr);
        sg.addColorStop(0, p.golden ? 'rgba(255,255,230,0.92)' : 'rgba(248,236,214,0.88)');
        sg.addColorStop(1, 'rgba(248,236,214,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (p.stripes) {
      const stGrad = ctx.createLinearGradient(0, size * 0.58, 0, size * 0.78);
      stGrad.addColorStop(0, 'rgba(42,28,18,0)');
      stGrad.addColorStop(0.35, 'rgba(42,28,18,0.88)');
      stGrad.addColorStop(0.7, 'rgba(42,28,18,0.85)');
      stGrad.addColorStop(1, 'rgba(248,242,232,0.95)');
      ctx.fillStyle = stGrad;
      ctx.fillRect(0, size * 0.56, size, size * 0.24);
      ctx.fillStyle = '#f6efe4';
      ctx.fillRect(0, size * 0.78, size, size * 0.22);
    }

    return {
      map: wrapTexture(colC, { repeatX: 1, repeatY: 1, srgb: true }),
      bumpMap: wrapTexture(bumpC, { repeatX: 1, repeatY: 1, srgb: false })
    };
  });
}

// ===== 6. HIGH-PRECISION WEAPON & BALLISTIC METAL PBR TEXTURES =====
// Supports: 'walnut', 'carbon', 'steel', 'camo', 'knurl', 'copper'
export function getWeaponPBR(kind) {
  return cached(`weapon_v3_${kind}`, () => {
    const size = kind === 'steel' || kind === 'walnut' || kind === 'copper' ? 512 : 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const roughC = createCanvas(size, size);
    const rCtx = roughC.getContext('2d');
    const height = new Float32Array(size * size);

    if (kind === 'walnut') {
      // Rich hand-rubbed satin American walnut grain (smooth silky oiled finish, no harsh pixel noise)
      const img = ctx.createImageData(size, size);
      const rImg = rCtx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const warp = tileFbm(u * 0.6, v * 1.8, 4, 3, 611) * 2.8;
          const ring = Math.sin((v * 12 + warp) * Math.PI * 2) * 0.5 + 0.5;
          const fiber = tileFbm(u * 4, v * 1.5, 8, 3, 622);
          const gVal = ring * 0.68 + fiber * 0.32;
          const idx = (y * size + x) * 4;
          img.data[idx] = Math.round(58 + gVal * 68);
          img.data[idx + 1] = Math.round(30 + gVal * 38);
          img.data[idx + 2] = Math.round(15 + gVal * 18);
          img.data[idx + 3] = 255;
          const rv = Math.round((0.36 + (1 - gVal) * 0.18) * 255);
          rImg.data[idx] = rv; rImg.data[idx + 1] = rv; rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
          height[y * size + x] = 0.45 + gVal * 0.25;
        }
      }
      ctx.putImageData(img, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
    } else if (kind === 'carbon') {
      ctx.fillStyle = '#141923';
      ctx.fillRect(0, 0, size, size);
      rCtx.fillStyle = '#555555';
      rCtx.fillRect(0, 0, size, size);
      const step = 14;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const odd = (Math.floor(x / step) + Math.floor(y / step)) % 2 === 0;
          const gr = odd
            ? ctx.createLinearGradient(x, y, x + step, y)
            : ctx.createLinearGradient(x, y, x, y + step);
          gr.addColorStop(0, '#0f141e');
          gr.addColorStop(0.5, '#354258');
          gr.addColorStop(1, '#0f141e');
          ctx.fillStyle = gr;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
          rCtx.fillStyle = odd ? '#3c3c3c' : '#787878';
          rCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const odd = (Math.floor(x / step) + Math.floor(y / step)) % 2 === 0;
          const fx = (x % step) / step;
          const fy = (y % step) / step;
          height[y * size + x] = odd ? Math.sin(fx * Math.PI) : Math.sin(fy * Math.PI) * 0.85;
        }
      }
    } else if (kind === 'camo') {
      ctx.fillStyle = '#2c392b';
      ctx.fillRect(0, 0, size, size);
      rCtx.fillStyle = '#b4b4b4';
      rCtx.fillRect(0, 0, size, size);
      let s = 8421;
      const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const cols = ['#1e2920', '#3d4d37', '#253028', '#4a553e', '#171f18'];
      for (let i = 0; i < 46; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.ellipse(r() * size, r() * size, 16 + r() * 34, 10 + r() * 22, r() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          height[y * size + x] = tileNoise((x / size) * 64, (y / size) * 64, 64, 8422) * 0.35 + 0.35;
        }
      }
    } else if (kind === 'knurl') {
      // Precision diamond-knurled tactical scope turret grip + crisp white elevation tick numbers
      const img = ctx.createImageData(size, size);
      const rImg = rCtx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const d1 = Math.abs(Math.sin((u + v) * Math.PI * 28));
          const d2 = Math.abs(Math.sin((u - v) * Math.PI * 28));
          const pyr = Math.min(d1, d2);
          const idx = (y * size + x) * 4;
          const shade = 26 + pyr * 42;
          img.data[idx] = Math.round(shade);
          img.data[idx + 1] = Math.round(shade + 4);
          img.data[idx + 2] = Math.round(shade + 10);
          img.data[idx + 3] = 255;
          const rv = Math.round((0.28 + (1 - pyr) * 0.48) * 255);
          rImg.data[idx] = rv; rImg.data[idx + 1] = rv; rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
          height[y * size + x] = pyr;
        }
      }
      ctx.putImageData(img, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
      // Engraved MOA/MIL white calibration ticks along lower collar
      ctx.strokeStyle = 'rgba(226, 236, 245, 0.85)';
      for (let i = 0; i < 32; i++) {
        const tx = (i / 32) * size;
        const tall = i % 4 === 0 ? 22 : 12;
        ctx.lineWidth = i % 4 === 0 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(tx, size - 4);
        ctx.lineTo(tx, size - 4 - tall);
        ctx.stroke();
      }
    } else if (kind === 'copper') {
      // Silky burnished .338 Lapua Magnum copper jacket: subtle spiral barrel rifling lands + mirror metallic copper
      const img = ctx.createImageData(size, size);
      const rImg = rCtx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        const baseBurn = Math.max(0, 1 - v * 5.2);
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const spiral = (u * 6 + v * 1.2) % 1;
          const groove = Math.exp(-Math.pow((spiral - 0.5) * 11.0, 2)) * 0.16;
          const microBrush = tileFbm(u * 2, v * 8, 8, 2, 919) * 0.08;
          const h = 0.52 - groove * 0.35 + microBrush * 0.25;
          const idx = (y * size + x) * 4;
          const r = 224 - groove * 42 - baseBurn * 36 + microBrush * 18;
          const g = 136 - groove * 30 - baseBurn * 48 + microBrush * 12;
          const b = 78 - groove * 18 - baseBurn * 28 + microBrush * 8;
          img.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
          img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
          img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
          img.data[idx + 3] = 255;
          const rv = Math.round((0.14 + groove * 0.16 + microBrush * 0.08 + baseBurn * 0.18) * 255);
          rImg.data[idx] = rv; rImg.data[idx + 1] = rv; rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
          height[y * size + x] = h;
        }
      }
      ctx.putImageData(img, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
    } else {
      // Silky satin anodized CNC gunmetal steel (ultra-fine hairline finish, zero noisy speckling!)
      const img = ctx.createImageData(size, size);
      const rImg = rCtx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        const streak = tileNoise(0.5, v * 64, 64, 5151);
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const oil = tileFbm(u, v, 4, 3, 5233);
          const fine = tileFbm(u * 2.0, v * 12.0, 8, 2, 5199);
          const h = 0.48 + (streak - 0.5) * 0.08 + (fine - 0.5) * 0.08 + (oil - 0.5) * 0.06;
          const idx = (y * size + x) * 4;
          const base = 44 + oil * 14 + streak * 8;
          img.data[idx] = Math.round(base);
          img.data[idx + 1] = Math.round(base + 4);
          img.data[idx + 2] = Math.round(base + 10);
          img.data[idx + 3] = 255;
          const rv = Math.round((0.24 + (1 - oil) * 0.14 + fine * 0.06) * 255);
          rImg.data[idx] = rv; rImg.data[idx + 1] = rv; rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
          height[y * size + x] = h;
        }
      }
      ctx.putImageData(img, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
    }

    const normStrength = kind === 'knurl' ? 3.2 : kind === 'walnut' ? 0.9 : kind === 'copper' ? 0.65 : 0.45;
    const normC = buildNormalFromHeight(height, size, normStrength);
    const rep = kind === 'copper' ? 1 : kind === 'knurl' ? 2 : 2;
    return {
      map: wrapTexture(colC, { repeatX: rep, repeatY: rep, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: rep, repeatY: rep, srgb: false }),
      bumpMap: wrapTexture(normC, { repeatX: rep, repeatY: rep, srgb: false }),
      roughnessMap: wrapTexture(roughC, { repeatX: rep, repeatY: rep, srgb: false })
    };
  });
}

// ===== 7. SOFT PARTICLE / CONTACT SHADOW / SPARK / WATER SPLASH / MUZZLE SPRITES =====
export function getSoftSprite(kind = 'smoke') {
  return cached(`sprite_v3_${kind}`, () => {
    const size = 128;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const cx = size / 2;

    if (kind === 'shadow') {
      const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(0, 0, 0, 0.52)');
      g.addColorStop(0.52, 'rgba(0, 0, 0, 0.24)');
      g.addColorStop(0.84, 'rgba(0, 0, 0, 0.06)');
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else if (kind === 'spark') {
      const g = ctx.createRadialGradient(cx, cx, 1, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      g.addColorStop(0.20, 'rgba(255, 245, 200, 0.92)');
      g.addColorStop(0.52, 'rgba(255, 210, 110, 0.30)');
      g.addColorStop(1.0, 'rgba(255, 180, 60, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else if (kind === 'splash') {
      // Foamy misty water spray droplet burst
      const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(245, 252, 255, 0.92)');
      g.addColorStop(0.35, 'rgba(210, 238, 250, 0.65)');
      g.addColorStop(0.72, 'rgba(180, 224, 242, 0.22)');
      g.addColorStop(1.0, 'rgba(170, 215, 235, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else if (kind === 'muzzle') {
      // Fiery propellant gas flash core
      const g = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(255, 255, 245, 1.0)');
      g.addColorStop(0.25, 'rgba(255, 210, 110, 0.90)');
      g.addColorStop(0.58, 'rgba(255, 120, 30, 0.38)');
      g.addColorStop(1.0, 'rgba(220, 60, 10, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else {
      // Billowing organic multi-lobe soft smoke / gunpowder / dust cloud sprite
      ctx.clearRect(0, 0, size, size);
      const lobes = [
        [cx, cx, cx * 0.88, 0.72],
        [cx - 16, cx - 10, cx * 0.56, 0.42],
        [cx + 18, cx - 8, cx * 0.54, 0.40],
        [cx + 4, cx + 16, cx * 0.58, 0.44]
      ];
      for (const [lx, ly, lr, alpha] of lobes) {
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, lr);
        g.addColorStop(0.0, `rgba(255, 255, 255, ${alpha})`);
        g.addColorStop(0.5, `rgba(235, 234, 230, ${alpha * 0.48})`);
        g.addColorStop(1.0, 'rgba(215, 214, 210, 0.0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
    }

    return wrapTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  });
}
