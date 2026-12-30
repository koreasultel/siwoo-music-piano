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
function buildNormalFromHeight(height, size, strength = 2.6) {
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

// ===== 1. TERRAIN PBR TEXTURE SETS (Albedo + Normal + Roughness) =====
export function getTerrainPBR(stageId, highRes = true) {
  const size = highRes ? 512 : 256;
  return cached(`terrain_${stageId}_${size}`, () => {
    const colC = createCanvas(size, size);
    const roughC = createCanvas(size, size);
    const cCtx = colC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const cImg = cCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const height = new Float32Array(size * size);

    const seedBase = stageId === 'forest' ? 11 : stageId === 'savanna' ? 29 : stageId === 'alpine' ? 47 : 73;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const n1 = tileFbm(u, v, 4, 4, seedBase);
        const n2 = tileFbm(u, v, 16, 3, seedBase + 101);
        const micro = tileNoise(u * 64, v * 64, 64, seedBase + 211);
        const idx = (y * size + x) * 4;
        let r = 80, g = 110, b = 60, rough = 0.88, h = 0.5;

        if (stageId === 'forest') {
          // Lush mossy forest meadow + pine needle loam + grass micro-blades
          const mossMask = Math.max(0, Math.min(1, (n1 - 0.34) * 2.4));
          const blade = tileNoise(u * 48, v * 96, 96, seedBase + 307);
          const soilR = 88 + n2 * 32, soilG = 72 + n2 * 26, soilB = 46 + n2 * 18;
          const grassR = 66 + n2 * 44 + blade * 20;
          const grassG = 116 + n2 * 52 + blade * 26;
          const grassB = 48 + n2 * 26 + micro * 10;
          r = soilR + (grassR - soilR) * mossMask;
          g = soilG + (grassG - soilG) * mossMask;
          b = soilB + (grassB - soilB) * mossMask;
          // Tiny wild clover / pine-needle speckles
          if (micro > 0.86) {
            r += 18; g += 14; b -= 4;
          }
          rough = 0.78 + (1 - mossMask) * 0.14 + micro * 0.06;
          h = n1 * 0.45 + n2 * 0.35 + blade * 0.2;
        } else if (stageId === 'savanna') {
          // Sun-baked ochre clay + dry golden grass tufts + fine gravel
          const dryGrass = Math.max(0, Math.min(1, (n1 - 0.38) * 2.2));
          const crack = Math.abs(tileFbm(u, v, 8, 3, seedBase + 401) - 0.5);
          const dirtR = 164 + n2 * 34, dirtG = 104 + n2 * 26, dirtB = 56 + n2 * 18;
          const grR = 196 + n2 * 34, grG = 158 + n2 * 28, grB = 74 + n2 * 20;
          r = dirtR + (grR - dirtR) * dryGrass;
          g = dirtG + (grG - dirtG) * dryGrass;
          b = dirtB + (grB - dirtB) * dryGrass;
          if (crack < 0.025) {
            r *= 0.76; g *= 0.74; b *= 0.72;
          }
          rough = 0.84 + micro * 0.12;
          h = n1 * 0.4 + n2 * 0.35 + micro * 0.25 - (crack < 0.025 ? 0.22 : 0);
        } else if (stageId === 'alpine') {
          // Wind-sculpted snowdrifts + icy blue ripples + sparkling snow micro-facets
          const drift = tileFbm(u * 1.4, v * 0.6, 4, 4, seedBase + 501);
          const iceMask = Math.max(0, Math.min(1, (0.42 - n1) * 3.0));
          const sparkle = micro > 0.94 ? 1 : 0;
          r = 224 + drift * 28 - iceMask * 36 + sparkle * 18;
          g = 234 + drift * 20 - iceMask * 16 + sparkle * 18;
          b = 246 + drift * 10 + iceMask * 8 + sparkle * 12;
          rough = sparkle ? 0.18 : 0.62 - iceMask * 0.28 + n2 * 0.18;
          h = drift * 0.6 + n2 * 0.28 + micro * 0.12;
        } else {
          // Night: damp forest soil, dark moss, subtle moonlit dew sheen
          const damp = Math.max(0, Math.min(1, (n1 - 0.35) * 2.2));
          r = 28 + n2 * 24 + damp * 14;
          g = 52 + n2 * 34 + damp * 26;
          b = 42 + n2 * 24 + damp * 18;
          rough = 0.56 + (1 - damp) * 0.32 + micro * 0.08;
          h = n1 * 0.45 + n2 * 0.35 + micro * 0.2;
        }

        cImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        cImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        cImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        cImg.data[idx + 3] = 255;

        const rv = Math.max(20, Math.min(250, Math.round(rough * 255)));
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;

        height[y * size + x] = Math.max(0, Math.min(1, h));
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const normC = buildNormalFromHeight(height, size, stageId === 'alpine' ? 1.8 : 3.2);
    const repeat = stageId === 'alpine' ? 18 : 22;
    return {
      map: wrapTexture(colC, { repeatX: repeat, repeatY: repeat, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: repeat, repeatY: repeat, srgb: false }),
      roughnessMap: wrapTexture(roughC, { repeatX: repeat, repeatY: repeat, srgb: false })
    };
  });
}

// ===== 2. BARK PBR TEXTURES =====
export function getBarkPBR(kind = 'pine') {
  return cached(`bark_${kind}`, () => {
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
        // Vertical deep bark furrows
        const ridge = tileFbm(u * 2.5, v * 0.45, 6, 4, seed);
        const plate = tileNoise(u * 16, v * 8, 16, seed + 17);
        const crack = Math.pow(Math.max(0, 1 - Math.abs(ridge - 0.5) * 3.8), 2);
        const h = Math.max(0, Math.min(1, ridge * 0.7 + plate * 0.3 - crack * 0.4));
        const idx = (y * size + x) * 4;
        const baseR = kind === 'acacia' ? 98 : 84;
        const baseG = kind === 'acacia' ? 76 : 58;
        const baseB = kind === 'acacia' ? 54 : 42;
        const shade = 0.55 + h * 0.68;
        img.data[idx] = Math.min(255, Math.round(baseR * shade));
        img.data[idx + 1] = Math.min(255, Math.round(baseG * shade));
        img.data[idx + 2] = Math.min(255, Math.round(baseB * shade));
        img.data[idx + 3] = 255;
        height[y * size + x] = h;
      }
    }
    ctx.putImageData(img, 0, 0);
    const normC = buildNormalFromHeight(height, size, 4.2);
    return {
      map: wrapTexture(colC, { repeatX: 2, repeatY: 3, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: 2, repeatY: 3, srgb: false })
    };
  });
}

// ===== 3. REALISTIC ALPHA-CUTOUT FOLIAGE FROND TEXTURES =====
export function getFoliageTexture(kind = 'pine') {
  return cached(`foliage_${kind}`, () => {
    const size = 256;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    let s = kind === 'pine' ? 1234 : kind === 'alpine' ? 5678 : kind === 'acacia' ? 9012 : 3456;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    if (kind === 'acacia') {
      // Feathery wide umbrella acacia leaf sprays with sunlit warm tips
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = 4;
      for (let b = 0; b < 7; b++) {
        const ang = -Math.PI * 0.88 + (b / 6) * Math.PI * 0.76;
        const len = 85 + rand() * 32;
        const ex = 128 + Math.cos(ang) * len;
        const ey = 210 + Math.sin(ang) * len * 0.78;
        ctx.beginPath();
        ctx.moveTo(128, 220);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Clusters of tiny olive/golden leaflets along twigs
        for (let k = 0; k < 28; k++) {
          const t = 0.28 + rand() * 0.75;
          const lx = 128 + (ex - 128) * t + (rand() - 0.5) * 44;
          const ly = 220 + (ey - 220) * t + (rand() - 0.5) * 28;
          const rx = 5 + rand() * 7;
          const ry = 2.5 + rand() * 3.5;
          const hue = 72 + rand() * 24;
          const light = 22 + rand() * 22 + (1 - ly / 256) * 14;
          ctx.fillStyle = `hsl(${hue}, 42%, ${light}%)`;
          ctx.beginPath();
          ctx.ellipse(lx, ly, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Pine / Alpine Snow-Fir / Night Pine radiating dense needle sprays!
      const isAlpine = kind === 'alpine';
      const isNight = kind === 'night';
      const drawTwig = (x0, y0, angle, length, depth) => {
        const x1 = x0 + Math.cos(angle) * length;
        const y1 = y0 + Math.sin(angle) * length;
        ctx.strokeStyle = isNight ? '#1b2c23' : '#4a3423';
        ctx.lineWidth = Math.max(1.5, depth * 1.9);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Dense individual pine needles fanning outward
        const needles = Math.floor(length * 0.85);
        for (let i = 0; i < needles; i++) {
          const t = i / needles;
          const bx = x0 + (x1 - x0) * t;
          const by = y0 + (y1 - y0) * t;
          for (const side of [-1, 1]) {
            const nAng = angle + side * (0.45 + rand() * 0.55);
            const nLen = (11 + rand() * 13) * (1 - t * 0.32);
            const nx = bx + Math.cos(nAng) * nLen;
            const ny = by + Math.sin(nAng) * nLen;
            let r, g, b;
            if (isAlpine && rand() < 0.36 && by < 155) {
              // Crisp snow-dusted fir needles on upper crown
              r = 218 + Math.floor(rand() * 34);
              g = 232 + Math.floor(rand() * 22);
              b = 245 + Math.floor(rand() * 10);
            } else if (isNight) {
              r = 18 + Math.floor(rand() * 20);
              g = 62 + Math.floor(rand() * 36);
              b = 46 + Math.floor(rand() * 24);
            } else if (isAlpine) {
              r = 26 + Math.floor(rand() * 24);
              g = 72 + Math.floor(rand() * 34);
              b = 58 + Math.floor(rand() * 26);
            } else {
              // Rich sunlit emerald/pine variation
              const sunTip = t * 24;
              r = 28 + Math.floor(rand() * 28 + sunTip * 0.6);
              g = 78 + Math.floor(rand() * 48 + sunTip);
              b = 34 + Math.floor(rand() * 22 + sunTip * 0.3);
            }
            ctx.strokeStyle = `rgb(${r},${g},${b})`;
            ctx.lineWidth = 2.0 + rand() * 1.1;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }
        }
        if (depth > 1) {
          drawTwig(x0 + (x1 - x0) * 0.38, y0 + (y1 - y0) * 0.38, angle - 0.58, length * 0.62, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.42, y0 + (y1 - y0) * 0.42, angle + 0.58, length * 0.62, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.72, y0 + (y1 - y0) * 0.72, angle - 0.48, length * 0.46, depth - 1);
          drawTwig(x0 + (x1 - x0) * 0.72, y0 + (y1 - y0) * 0.72, angle + 0.48, length * 0.46, depth - 1);
        }
      };
      drawTwig(128, 240, -Math.PI * 0.5, 198, 2);
      drawTwig(128, 224, -Math.PI * 0.5 - 0.45, 138, 1);
      drawTwig(128, 224, -Math.PI * 0.5 + 0.45, 138, 1);
    }

    return wrapTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  });
}

// ===== 4. CRAGGY ROCK / GRANITE PBR =====
export function getRockPBR(stageId) {
  return cached(`rock_${stageId}`, () => {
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
        const strata = tileFbm(u, v * 2.2, 5, 4, seed);
        const cracks = Math.abs(tileFbm(u * 1.5, v * 1.5, 6, 3, seed + 55) - 0.5);
        const grain = tileNoise(u * 48, v * 48, 48, seed + 99);
        const moss = stageId === 'forest' ? Math.max(0, (tileFbm(u, v, 4, 3, 777) - 0.55) * 3.2) : 0;
        const snow = stageId === 'alpine' ? Math.max(0, (tileFbm(u, v, 3, 3, 888) - 0.52) * 3.5) : 0;

        let r, g, b;
        if (stageId === 'savanna') {
          r = 148 + strata * 48; g = 102 + strata * 34; b = 68 + strata * 24;
        } else if (stageId === 'alpine') {
          r = 108 + strata * 44; g = 118 + strata * 46; b = 132 + strata * 48;
        } else if (stageId === 'night') {
          r = 38 + strata * 28; g = 58 + strata * 32; b = 52 + strata * 28;
        } else {
          r = 102 + strata * 46; g = 106 + strata * 44; b = 104 + strata * 42;
        }
        if (cracks < 0.03) {
          r *= 0.52; g *= 0.52; b *= 0.52;
        }
        r += (grain - 0.5) * 18;
        g += (grain - 0.5) * 18;
        b += (grain - 0.5) * 18;
        if (moss > 0) {
          const m = Math.min(0.75, moss);
          r = r * (1 - m) + 56 * m;
          g = g * (1 - m) + 102 * m;
          b = b * (1 - m) + 42 * m;
        }
        if (snow > 0) {
          const sn = Math.min(0.85, snow);
          r = r * (1 - sn) + 236 * sn;
          g = g * (1 - sn) + 242 * sn;
          b = b * (1 - sn) + 250 * sn;
        }
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
        img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
        img.data[idx + 3] = 255;
        height[y * size + x] = Math.max(0, Math.min(1, strata * 0.65 + grain * 0.35 - (cracks < 0.03 ? 0.4 : 0)));
      }
    }
    ctx.putImageData(img, 0, 0);
    const normC = buildNormalFromHeight(height, size, 4.5);
    return {
      map: wrapTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
      normalMap: wrapTexture(normC, { repeatX: 2, repeatY: 2, srgb: false })
    };
  });
}

// ===== 5. ANIMAL FUR / COAT / FEATHER PBR TEXTURES =====
export function getAnimalFurPBR(speciesId) {
  return cached(`fur_${speciesId}`, () => {
    const size = 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bumpC = createCanvas(size, size);
    const bCtx = bumpC.getContext('2d');

    const palettes = {
      rabbit: { base: '#c7b59e', dark: '#8d7a64', light: '#efe7db', spots: false, stripes: false, strands: 1800 },
      fox: { base: '#d96324', dark: '#8a320e', light: '#f4a261', spots: false, stripes: false, strands: 2000 },
      deer: { base: '#a96838', dark: '#6d3e1e', light: '#d69c6a', spots: true, stripes: false, strands: 2200 },
      gazelle: { base: '#cfa063', dark: '#54381e', light: '#f3e5cf', spots: false, stripes: true, strands: 2000 },
      boar: { base: '#4f3c2f', dark: '#241a14', light: '#7a624f', spots: false, stripes: false, strands: 2400 },
      lion: { base: '#d9a44b', dark: '#9e6b24', light: '#f0cf88', spots: false, stripes: false, strands: 1900 },
      wolf: { base: '#7c8691', dark: '#3c434d', light: '#cfd6de', spots: false, stripes: false, strands: 2400 },
      bear: { base: '#543722', dark: '#29190e', light: '#7e583b', spots: false, stripes: false, strands: 2600 },
      eagle: { base: '#4e3119', dark: '#26160a', light: '#875c36', feathers: true, strands: 900 },
      golden_deer: { base: '#f4c430', dark: '#b8860b', light: '#fff6b8', spots: true, golden: true, strands: 1800 }
    };
    const p = palettes[speciesId] || palettes.deer;

    // Base smooth vertical gradient (darker dorsal back -> warm sides -> lighter underbelly)
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, p.dark);
    grad.addColorStop(0.32, p.base);
    grad.addColorStop(0.76, p.base);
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
      // Overlapping layered eagle plumage scallops
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 10; col++) {
          const cx = (col + (row % 2) * 0.5) * (size / 10);
          const cy = row * (size / 15);
          ctx.fillStyle = rand() < 0.4 ? p.dark : rand() < 0.8 ? p.base : p.light;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 15, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,235,205,0.22)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          bCtx.fillStyle = 'rgba(220,220,220,0.45)';
          bCtx.beginPath();
          bCtx.ellipse(cx, cy, 13, 20, 0, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    } else {
      // Directional silky fur strokes
      for (let i = 0; i < p.strands; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const len = 7 + rand() * 14;
        const ang = (rand() - 0.5) * 0.35;
        ctx.strokeStyle = rand() < 0.35 ? p.dark : rand() < 0.7 ? p.light : p.base;
        ctx.globalAlpha = 0.28 + rand() * 0.34;
        ctx.lineWidth = 1.0 + rand() * 1.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();

        bCtx.strokeStyle = rand() < 0.5 ? '#c8c8c8' : '#404040';
        bCtx.globalAlpha = 0.42;
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        bCtx.stroke();
      }
      ctx.globalAlpha = 1;
      bCtx.globalAlpha = 1;
    }

    // Dappled fawn spots on Sika Deer / Golden Deer
    if (p.spots) {
      for (let i = 0; i < 38; i++) {
        const sx = rand() * size;
        const sy = size * (0.14 + rand() * 0.48);
        const sr = 3.5 + rand() * 4.5;
        const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, sr);
        sg.addColorStop(0, p.golden ? 'rgba(255,255,230,0.92)' : 'rgba(248,236,214,0.86)');
        sg.addColorStop(1, 'rgba(248,236,214,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Thomson's Gazelle dark side-stripe + crisp white belly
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

// ===== 6. WEAPON PBR TEXTURES (Walnut Wood, Carbon Fiber, Brushed Gunmetal, Camo) =====
export function getWeaponPBR(kind) {
  return cached(`weapon_${kind}`, () => {
    const size = 256;
    const colC = createCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bumpC = createCanvas(size, size);
    const bCtx = bumpC.getContext('2d');

    if (kind === 'walnut') {
      // Rich oiled American walnut rifle stock wood grain
      const img = ctx.createImageData(size, size);
      const bImg = bCtx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const warp = tileFbm(u * 0.8, v * 2.5, 4, 3, 611) * 3.8;
          const ring = Math.sin((v * 14 + warp) * Math.PI * 2) * 0.5 + 0.5;
          const pore = tileNoise(u * 48, v * 12, 48, 622);
          const gVal = ring * 0.72 + pore * 0.28;
          const idx = (y * size + x) * 4;
          img.data[idx] = Math.round(62 + gVal * 72);
          img.data[idx + 1] = Math.round(32 + gVal * 42);
          img.data[idx + 2] = Math.round(16 + gVal * 22);
          img.data[idx + 3] = 255;
          const bv = Math.round(gVal * 255);
          bImg.data[idx] = bv; bImg.data[idx + 1] = bv; bImg.data[idx + 2] = bv; bImg.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      bCtx.putImageData(bImg, 0, 0);
    } else if (kind === 'carbon') {
      // 2x2 Twill Woven Carbon Fiber
      ctx.fillStyle = '#141923';
      ctx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(0, 0, size, size);
      const step = 16;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const odd = ((x / step) + (y / step)) % 2 === 0;
          const gr = odd
            ? ctx.createLinearGradient(x, y, x + step, y)
            : ctx.createLinearGradient(x, y, x, y + step);
          gr.addColorStop(0, '#10151f');
          gr.addColorStop(0.5, '#303b4e');
          gr.addColorStop(1, '#10151f');
          ctx.fillStyle = gr;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);

          bCtx.fillStyle = odd ? '#d8d8d8' : '#8a8a8a';
          bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }
    } else if (kind === 'camo') {
      // Matte olive-drab & tactical woodland polymer
      ctx.fillStyle = '#2d3a2c';
      ctx.fillRect(0, 0, size, size);
      let s = 8421;
      const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const cols = ['#1e2920', '#3d4d37', '#253028', '#4a553e', '#171f18'];
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.ellipse(r() * size, r() * size, 16 + r() * 34, 10 + r() * 22, r() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);
    } else {
      // Brushed gunmetal steel with subtle horizontal machining lines
      ctx.fillStyle = '#2b3340';
      ctx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);
      let s = 5151;
      const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      for (let y = 0; y < size; y++) {
        const v = 38 + Math.floor(r() * 24);
        ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
        ctx.fillRect(0, y, size, 1);
        const bv = 105 + Math.floor(r() * 50);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(0, y, size, 1);
      }
    }

    return {
      map: wrapTexture(colC, { repeatX: 2, repeatY: 2, srgb: true }),
      bumpMap: wrapTexture(bumpC, { repeatX: 2, repeatY: 2, srgb: false })
    };
  });
}

// ===== 7. SOFT PARTICLE / CONTACT SHADOW / SPARK SPRITES =====
export function getSoftSprite(kind = 'smoke') {
  return cached(`sprite_${kind}`, () => {
    const size = 128;
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    const cx = size / 2;

    if (kind === 'shadow') {
      // Soft ambient occlusion ground contact shadow
      const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(0, 0, 0, 0.56)');
      g.addColorStop(0.5, 'rgba(0, 0, 0, 0.28)');
      g.addColorStop(0.82, 'rgba(0, 0, 0, 0.08)');
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else if (kind === 'spark') {
      // Glowing bokeh / firefly / golden sparkle star
      const g = ctx.createRadialGradient(cx, cx, 1, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      g.addColorStop(0.24, 'rgba(255, 245, 200, 0.9)');
      g.addColorStop(0.55, 'rgba(255, 220, 120, 0.28)');
      g.addColorStop(1.0, 'rgba(255, 200, 80, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    } else {
      // Billowing soft smoke / dust cloud sprite
      const g = ctx.createRadialGradient(cx, cx, 6, cx, cx, cx);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
      g.addColorStop(0.45, 'rgba(235, 232, 225, 0.45)');
      g.addColorStop(0.8, 'rgba(215, 210, 200, 0.12)');
      g.addColorStop(1.0, 'rgba(200, 195, 185, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    return wrapTexture(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
  });
}
