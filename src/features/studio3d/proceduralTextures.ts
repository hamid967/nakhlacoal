/**
 * 100% procedural CanvasTexture PBR generators for the Palm Charcoal 3D Studio.
 * Zero external image/HDR URLs (zero 404 risk).
 */
import * as THREE from 'three';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context for procedural texture.');
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAniso: number,
  repeat = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.max(1, Math.min(maxAniso, 8));
  tex.needsUpdate = true;
  return tex;
}

/** Smooth 2D value noise for charcoal pores, basalt veins, and ember fissures. */
function buildNoiseGrid(gridSize: number, rng: () => number): Float32Array {
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  return grid;
}

function sampleTileNoise(grid: Float32Array, gridSize: number, u: number, v: number): number {
  const x = u * gridSize;
  const y = v * gridSize;
  const x0 = Math.floor(x) % gridSize;
  const y0 = Math.floor(y) % gridSize;
  const x1 = (x0 + 1) % gridSize;
  const y1 = (y0 + 1) % gridSize;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = grid[y0 * gridSize + x0];
  const n10 = grid[y0 * gridSize + x1];
  const n01 = grid[y1 * gridSize + x0];
  const n11 = grid[y1 * gridSize + x1];
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

export interface CharcoalPbrMaps {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ember: THREE.CanvasTexture;
  ashAlpha: THREE.CanvasTexture;
}

/** Tileable Worley (Voronoi F2-F1) distance for realistic angular charcoal fractures. */
function buildCellPoints(cellCount: number, rng: () => number): Float32Array {
  const pts = new Float32Array(cellCount * cellCount * 2);
  for (let cy = 0; cy < cellCount; cy++) {
    for (let cx = 0; cx < cellCount; cx++) {
      const i = (cy * cellCount + cx) * 2;
      pts[i] = cx + 0.16 + rng() * 0.68;
      pts[i + 1] = cy + 0.16 + rng() * 0.68;
    }
  }
  return pts;
}

function sampleTileWorley(pts: Float32Array, cellCount: number, u: number, v: number): number {
  const px = u * cellCount;
  const py = v * cellCount;
  const bx = Math.floor(px);
  const by = Math.floor(py);
  let d1 = 99;
  let d2 = 99;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = (bx + ox + cellCount) % cellCount;
      const cy = (by + oy + cellCount) % cellCount;
      const i = (cy * cellCount + cx) * 2;
      const fx = pts[i] + Math.floor((bx + ox) / cellCount) * cellCount - px;
      const fy = pts[i + 1] + Math.floor((by + oy) / cellCount) * cellCount - py;
      const dist = Math.hypot(fx, fy);
      if (dist < d1) {
        d2 = d1;
        d1 = dist;
      } else if (dist < d2) {
        d2 = dist;
      }
    }
  }
  return d2 - d1;
}

export function createCharcoalPbrMaps(maxAniso: number): CharcoalPbrMaps {
  const size = 512;
  const rng = createRng(4092026);
  const g1 = buildNoiseGrid(10, rng);
  const g2 = buildNoiseGrid(28, rng);
  const g3 = buildNoiseGrid(72, rng);
  const cellsCoarse = buildCellPoints(7, rng);
  const cellsFine = buildCellPoints(15, rng);

  const [cAlb, xAlb] = makeCanvas(size, size);
  const [cBmp, xBmp] = makeCanvas(size, size);
  const [cRgh, xRgh] = makeCanvas(size, size);
  const [cEmb, xEmb] = makeCanvas(size, size);
  const [cAsh, xAsh] = makeCanvas(size, size);

  const imgAlb = xAlb.createImageData(size, size);
  const imgBmp = xBmp.createImageData(size, size);
  const imgRgh = xRgh.createImageData(size, size);
  const imgEmb = xEmb.createImageData(size, size);
  const imgAsh = xAsh.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const edgeV = Math.min(v, 1 - v);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const edgeU = Math.min(u, 1 - u);
      const edgeDist = Math.min(edgeU, edgeV);
      // Soft radial heat glow around cube corners & bevel edges.
      const edgeBias = Math.pow(1 - Math.min(1, edgeDist * 2.55), 1.65);

      const n1 = sampleTileNoise(g1, 10, u, v);
      const n2 = sampleTileNoise(g2, 28, u, v);
      const n3 = sampleTileNoise(g3, 72, u, v);
      const warpU = (u + (n2 - 0.5) * 0.045 + 1) % 1;
      const warpV = (v + (n1 - 0.5) * 0.045 + 1) % 1;

      const w1 = sampleTileWorley(cellsCoarse, 7, warpU, warpV);
      const w2 = sampleTileWorley(cellsFine, 15, warpU, warpV);

      const majorCrack = Math.pow(Math.max(0, 1 - w1 / 0.145), 2.1);
      const microCrack = Math.pow(Math.max(0, 1 - w2 / 0.12), 2.4) * 0.65;
      const crack = Math.min(1, majorCrack + microCrack);

      const grain = n1 * 0.42 + n2 * 0.34 + n3 * 0.24;
      const pore = n3 < 0.29 ? Math.min(1, (0.29 - n3) * 3.6) : 0;

      const idx = (y * size + x) * 4;

      // Albedo: deep velvety pressed coconut shell carbon
      const base = Math.max(10, Math.min(48, Math.round(18 + grain * 22 - pore * 10 - crack * 10)));
      imgAlb.data[idx] = base + 2;
      imgAlb.data[idx + 1] = base + 1;
      imgAlb.data[idx + 2] = base;
      imgAlb.data[idx + 3] = 255;

      // Bump: deeply carved fractures + granular coconut-fiber micro-pores
      const h = Math.max(0, Math.min(255, Math.round(156 + (grain - 0.5) * 108 - pore * 88 - crack * 128)));
      imgBmp.data[idx] = h;
      imgBmp.data[idx + 1] = h;
      imgBmp.data[idx + 2] = h;
      imgBmp.data[idx + 3] = 255;

      // Roughness: deep matte carbon pores, slightly satin compressed ridges
      const rgh = Math.max(182, Math.min(252, Math.round(218 + pore * 30 - (grain - 0.5) * 36)));
      imgRgh.data[idx] = rgh;
      imgRgh.data[idx + 1] = rgh;
      imgRgh.data[idx + 2] = rgh;
      imgRgh.data[idx + 3] = 255;

      // Ember emissive: deep cherry-amber core radiating through angular fissures & glowing edges
      const emberCore = Math.max(0, (n1 * 0.65 + n2 * 0.35 - 0.34) * 1.15);
      const glow = Math.max(
        0,
        Math.min(
          1,
          crack * (0.72 + n2 * 0.38) +
            edgeBias * (0.42 + n2 * 0.44) +
            emberCore * 0.36 +
            pore * 0.14 * edgeBias,
        ),
      );
      const eR = Math.round(Math.pow(glow, 0.78) * 255);
      const eG = Math.round(Math.pow(glow, 1.85) * 136);
      const eB = Math.round(Math.pow(glow, 3.2) * 32);
      imgEmb.data[idx] = eR;
      imgEmb.data[idx + 1] = eG;
      imgEmb.data[idx + 2] = eB;
      imgEmb.data[idx + 3] = 255;

      // Ash veil alpha: powdery white-gray mineral crust mostly across flat high ridges (never solid milky coat)
      const ashMask = (grain * 0.6 + n2 * 0.4) * (1 - crack * 0.92) * (0.45 + 0.55 * (1 - edgeBias));
      const ash = Math.max(0, Math.min(255, Math.round(Math.pow(Math.max(0, ashMask - 0.18), 1.15) * 225)));
      imgAsh.data[idx] = ash;
      imgAsh.data[idx + 1] = ash;
      imgAsh.data[idx + 2] = ash;
      imgAsh.data[idx + 3] = 255;
    }
  }

  xAlb.putImageData(imgAlb, 0, 0);
  xBmp.putImageData(imgBmp, 0, 0);
  xRgh.putImageData(imgRgh, 0, 0);
  xEmb.putImageData(imgEmb, 0, 0);
  xAsh.putImageData(imgAsh, 0, 0);

  return {
    albedo: finalizeTexture(cAlb, true, maxAniso),
    bump: finalizeTexture(cBmp, false, maxAniso),
    roughness: finalizeTexture(cRgh, false, maxAniso),
    ember: finalizeTexture(cEmb, true, maxAniso),
    ashAlpha: finalizeTexture(cAsh, false, maxAniso),
  };
}

/** Draws a crisp golden procedural palm emblem on the carton face canvas. */
function drawGoldPalmEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  strokeStyle: string | CanvasGradient,
  fillStyle: string | CanvasGradient,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle medallion halo ring
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Gently curved trunk
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(-10, 48);
  ctx.quadraticCurveTo(8, 12, -3, -16);
  ctx.lineTo(5, -16);
  ctx.quadraticCurveTo(15, 12, 8, 48);
  ctx.closePath();
  ctx.fill();

  // Arching palm fronds
  const fronds: Array<[number, number, number, number]> = [
    [-28, -38, -54, -4],
    [-26, -50, -48, -30],
    [-14, -56, -28, -52],
    [2, -58, 2, -60],
    [18, -56, 30, -50],
    [30, -48, 52, -28],
    [30, -36, 56, -2],
  ];

  ctx.strokeStyle = strokeStyle;
  ctx.lineCap = 'round';
  for (const [qx, qy, ex, ey] of fronds) {
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(1, -16);
    ctx.quadraticCurveTo(qx, qy, ex, ey);
    ctx.stroke();
  }

  // Horizon mound line
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-36, 48);
  ctx.quadraticCurveTo(0, 38, 36, 48);
  ctx.stroke();

  ctx.restore();
}

export interface PackagingMaps {
  frontAlbedo: THREE.CanvasTexture;
  frontMetalness: THREE.CanvasTexture;
  sideAlbedo: THREE.CanvasTexture;
  topAlbedo: THREE.CanvasTexture;
}

export function createPackagingMaps(maxAniso: number): PackagingMaps {
  // ── Front panel (512 × 768) ────────────────────────────────
  const [cFront, xF] = makeCanvas(512, 768);
  const [cFMetal, xFM] = makeCanvas(512, 768);

  const bgGrad = xF.createLinearGradient(0, 0, 512, 768);
  bgGrad.addColorStop(0, '#0f1c17');
  bgGrad.addColorStop(0.55, '#0b1511');
  bgGrad.addColorStop(1, '#12211b');
  xF.fillStyle = bgGrad;
  xF.fillRect(0, 0, 512, 768);

  // Subtle diagonal velvet paper sheen lines
  xF.strokeStyle = 'rgba(209, 173, 94, 0.04)';
  xF.lineWidth = 1;
  for (let i = -512; i < 1024; i += 28) {
    xF.beginPath();
    xF.moveTo(i, 0);
    xF.lineTo(i + 320, 768);
    xF.stroke();
  }

  // Hot-foil gold frame
  const goldGrad = xF.createLinearGradient(36, 36, 476, 732);
  goldGrad.addColorStop(0, '#e6c884');
  goldGrad.addColorStop(0.5, '#c59d45');
  goldGrad.addColorStop(1, '#ebd093');

  xF.strokeStyle = goldGrad;
  xF.lineWidth = 5;
  xF.strokeRect(28, 28, 456, 712);
  xF.lineWidth = 1.6;
  xF.strokeRect(42, 42, 428, 684);

  // Corner geometric flourishes
  const corners: Array<[number, number, number, number]> = [
    [42, 42, 1, 1],
    [470, 42, -1, 1],
    [42, 726, 1, -1],
    [470, 726, -1, -1],
  ];
  xF.fillStyle = goldGrad;
  for (const [cx, cy, sx, sy] of corners) {
    xF.fillRect(cx, cy, 24 * sx, 4 * sy);
    xF.fillRect(cx, cy, 4 * sx, 24 * sy);
  }

  // Metalness mask base (matte paperboard = black)
  xFM.fillStyle = '#080808';
  xFM.fillRect(0, 0, 512, 768);
  xFM.strokeStyle = '#ffffff';
  xFM.lineWidth = 7;
  xFM.strokeRect(28, 28, 456, 712);
  xFM.lineWidth = 3;
  xFM.strokeRect(42, 42, 428, 684);

  // Top origin eyebrow
  xF.fillStyle = '#d9bc79';
  xF.font = '600 18px sans-serif';
  xF.textAlign = 'center';
  xF.fillText('JEDDAH · SAUDI ARABIA', 256, 98);

  // Center golden palm medallion
  drawGoldPalmEmblem(xF, 256, 266, 1.32, goldGrad, goldGrad);
  drawGoldPalmEmblem(xFM, 256, 266, 1.32, '#efefef', '#efefef');

  // Arabic & English wordmarks
  xF.fillStyle = '#f2e6ca';
  xF.font = '700 66px serif';
  xF.fillText('فحم النخلة', 256, 466);

  xF.fillStyle = goldGrad;
  xF.font = '600 28px serif';
  xF.fillText('PALM CHARCOAL', 256, 516);

  // Subtle gold divider
  xF.strokeStyle = goldGrad;
  xF.lineWidth = 2;
  xF.beginPath();
  xF.moveTo(116, 550);
  xF.lineTo(396, 550);
  xF.stroke();

  // Product subtitle & spec strip (positioned comfortably above the bottom brass plinth trim)
  xF.fillStyle = '#dfd2b5';
  xF.font = '500 24px sans-serif';
  xF.fillText('100% Coconut Shell Cubes', 256, 588);

  xF.fillStyle = '#d9bc79';
  xF.font = '600 18px sans-serif';
  xF.fillText('CARBON ≥ 85%   ·   ASH < 3%   ·   4–5 HRS', 256, 636);

  xF.fillStyle = '#e6c884';
  xF.font = '700 26px serif';
  xF.fillText('1 KG NET', 256, 682);

  // Metalness mask for wordmark & foil accents
  xFM.fillStyle = '#dcdcdc';
  xFM.font = '700 66px serif';
  xFM.textAlign = 'center';
  xFM.fillText('فحم النخلة', 256, 466);
  xFM.font = '600 28px serif';
  xFM.fillText('PALM CHARCOAL', 256, 516);
  xFM.fillRect(116, 548, 280, 4);

  // ── Side panel (256 × 768) ─────────────────────────────────
  const [cSide, xS] = makeCanvas(256, 768);
  xS.fillStyle = '#0c1612';
  xS.fillRect(0, 0, 256, 768);
  xS.strokeStyle = '#c59d45';
  xS.lineWidth = 4;
  xS.strokeRect(18, 28, 220, 712);

  xS.fillStyle = '#d9bc79';
  xS.font = '700 22px serif';
  xS.textAlign = 'center';
  xS.fillText('SPECIFICATIONS', 128, 120);

  const specs: Array<[string, string]> = [
    ['MOISTURE', '< 6%'],
    ['ASH CONTENT', '< 3%'],
    ['FIXED CARBON', '≥ 85%'],
    ['PEAK HEAT', '750 °C'],
    ['BURN TIME', '4–5 HRS'],
    ['CUBE SIZE', '25×25 MM'],
  ];
  specs.forEach(([label, val], idx) => {
    const y = 210 + idx * 78;
    xS.fillStyle = '#9ca89e';
    xS.font = '600 15px sans-serif';
    xS.fillText(label, 128, y);
    xS.fillStyle = '#f0e2c2';
    xS.font = '700 24px serif';
    xS.fillText(val, 128, y + 30);
    if (idx < specs.length - 1) {
      xS.strokeStyle = 'rgba(197, 157, 69, 0.25)';
      xS.lineWidth = 1;
      xS.beginPath();
      xS.moveTo(46, y + 48);
      xS.lineTo(210, y + 48);
      xS.stroke();
    }
  });

  // ── Top flap panel (512 × 256) ─────────────────────────────
  const [cTop, xT] = makeCanvas(512, 256);
  xT.fillStyle = '#101d18';
  xT.fillRect(0, 0, 512, 256);
  xT.strokeStyle = '#c59d45';
  xT.lineWidth = 4;
  xT.strokeRect(24, 24, 464, 208);
  xT.fillStyle = '#e6c884';
  xT.font = '700 36px serif';
  xT.textAlign = 'center';
  xT.fillText('فحم النخلة الأصلي', 256, 124);
  xT.fillStyle = '#cbb06e';
  xT.font = '600 18px sans-serif';
  xT.fillText('REGISTERED TRADEMARK · JEDDAH', 256, 168);

  const frontAlbedo = finalizeTexture(cFront, true, maxAniso);
  const frontMetalness = finalizeTexture(cFMetal, false, maxAniso);
  const sideAlbedo = finalizeTexture(cSide, true, maxAniso);
  const topAlbedo = finalizeTexture(cTop, true, maxAniso);
  // Carton art should not tile.
  [frontAlbedo, frontMetalness, sideAlbedo, topAlbedo].forEach((t) => {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  });

  return { frontAlbedo, frontMetalness, sideAlbedo, topAlbedo };
}

export interface PedestalMaps {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
}

export function createPedestalMaps(maxAniso: number): PedestalMaps {
  const size = 512;
  const rng = createRng(991042);
  const g1 = buildNoiseGrid(12, rng);
  const g2 = buildNoiseGrid(32, rng);

  const [cAlb, xAlb] = makeCanvas(size, size);
  const [cRgh, xRgh] = makeCanvas(size, size);
  const imgAlb = xAlb.createImageData(size, size);
  const imgRgh = xRgh.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = sampleTileNoise(g1, 12, u, v);
      const n2 = sampleTileNoise(g2, 32, u, v);
      // Honed dark volcanic basalt with subtle fine mineral grain (zero caustic veins)
      const speck = n2 > 0.86 ? 4 : n2 < 0.14 ? -3 : 0;
      const idx = (y * size + x) * 4;
      const stone = Math.max(11, Math.min(34, Math.round(16 + n1 * 9 + n2 * 4 + speck)));
      imgAlb.data[idx] = stone;
      imgAlb.data[idx + 1] = stone + 3;
      imgAlb.data[idx + 2] = stone + 2;
      imgAlb.data[idx + 3] = 255;

      const r = Math.max(188, Math.min(248, Math.round(212 + (n2 - 0.5) * 42)));
      imgRgh.data[idx] = r;
      imgRgh.data[idx + 1] = r;
      imgRgh.data[idx + 2] = r;
      imgRgh.data[idx + 3] = 255;
    }
  }
  xAlb.putImageData(imgAlb, 0, 0);
  xRgh.putImageData(imgRgh, 0, 0);

  // Soft radial contact shadow disc
  const [cShd, xShd] = makeCanvas(256, 256);
  const rad = xShd.createRadialGradient(128, 128, 12, 128, 128, 124);
  rad.addColorStop(0, 'rgba(2, 5, 4, 0.78)');
  rad.addColorStop(0.55, 'rgba(2, 5, 4, 0.34)');
  rad.addColorStop(1, 'rgba(2, 5, 4, 0)');
  xShd.fillStyle = rad;
  xShd.fillRect(0, 0, 256, 256);

  const shadowDisc = new THREE.CanvasTexture(cShd);
  shadowDisc.colorSpace = THREE.SRGBColorSpace;
  shadowDisc.needsUpdate = true;

  return {
    albedo: finalizeTexture(cAlb, true, maxAniso, 2),
    roughness: finalizeTexture(cRgh, false, maxAniso, 2),
    shadowDisc,
  };
}
