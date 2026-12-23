import * as THREE from 'three';
import { trademarks } from '@/data/trademarks';
import { COCONUT_ORIGINAL_LIST, type CoconutPoster } from '@/data/coconutOriginalGallery';
import { imgUrl, visibleImages, type ProductImage } from '@/data/alNakhlaProduct';

export interface ProceduralTextureSet {
  charcoalAlbedo: THREE.CanvasTexture;
  charcoalBump: THREE.CanvasTexture;
  charcoalRoughness: THREE.CanvasTexture;
  charcoalEmissive: THREE.CanvasTexture;
  brassBump: THREE.CanvasTexture;
  marbleAlbedo: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  boxLidAlbedo: THREE.CanvasTexture;
  sealAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export interface LoadedMediaEntry {
  texture: THREE.Texture;
  src: string;
  aspect: number;
  listeners: Set<(aspect: number) => void>;
}

export interface ShowroomMediaTextures {
  trademarks: Array<{
    id: string;
    registrationNo: string;
    nameAr: string;
    nameEn: string;
    niceClass: string;
    goodsAr: string;
    src: string;
    entry: LoadedMediaEntry;
  }>;
  coconutPosters: Array<{
    poster: CoconutPoster;
    entry: LoadedMediaEntry;
  }>;
  incensePhotos: Array<{
    photo: ProductImage;
    src: string;
    entry: LoadedMediaEntry;
  }>;
  getEntryBySrc: (src: string) => LoadedMediaEntry | undefined;
  dispose: () => void;
}

/** Deterministic PRNG (Mulberry32) so procedural textures look identical across sessions. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor: boolean,
  repeat = 1,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const rand = mulberry32(202607);
  const created: THREE.CanvasTexture[] = [];

  // 1. Charcoal Albedo + Bump + Roughness + Glowing Ember Fissures (512x512)
  const size = 512;
  const [cAlb, ctxAlb] = makeCanvas(size, size);
  const [cBmp, ctxBmp] = makeCanvas(size, size);
  const [cRgh, ctxRgh] = makeCanvas(size, size);
  const [cEmi, ctxEmi] = makeCanvas(size, size);

  ctxAlb.fillStyle = '#151614';
  ctxAlb.fillRect(0, 0, size, size);
  ctxBmp.fillStyle = '#808080';
  ctxBmp.fillRect(0, 0, size, size);
  ctxRgh.fillStyle = '#e5e5e5'; // high matte roughness (~0.9)
  ctxRgh.fillRect(0, 0, size, size);
  ctxEmi.fillStyle = '#000000';
  ctxEmi.fillRect(0, 0, size, size);

  // Fine compressed carbon micro-grains & pores
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 3.4;
    const shade = Math.floor(14 + rand() * 30);
    ctxAlb.fillStyle = `rgb(${shade},${shade},${shade - 1})`;
    ctxAlb.beginPath();
    ctxAlb.arc(x, y, r, 0, Math.PI * 2);
    ctxAlb.fill();

    const bump = Math.floor(70 + rand() * 145);
    ctxBmp.fillStyle = `rgb(${bump},${bump},${bump})`;
    ctxBmp.beginPath();
    ctxBmp.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctxBmp.fill();

    const rough = Math.floor(200 + rand() * 55);
    ctxRgh.fillStyle = `rgb(${rough},${rough},${rough})`;
    ctxRgh.fillRect(x, y, r, r);
  }

  // Subtle silvery ash dusting speckles
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.2;
    const alpha = 0.08 + rand() * 0.16;
    ctxAlb.fillStyle = `rgba(185, 178, 165, ${alpha.toFixed(2)})`;
    ctxAlb.beginPath();
    ctxAlb.arc(x, y, r, 0, Math.PI * 2);
    ctxAlb.fill();
  }

  // Organic glowing ember fissures & heated core cracks
  for (let i = 0; i < 48; i++) {
    let x = rand() * size;
    let y = rand() * size;
    const segs = 4 + Math.floor(rand() * 7);
    const width = 1.2 + rand() * 3.2;

    // Outer deep-orange glow halo
    ctxEmi.strokeStyle = 'rgba(215, 58, 12, 0.55)';
    ctxEmi.lineWidth = width * 2.8;
    ctxEmi.lineCap = 'round';
    ctxEmi.beginPath();
    ctxEmi.moveTo(x, y);

    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < segs; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      pts.push([x, y]);
      ctxEmi.lineTo(x, y);
    }
    ctxEmi.stroke();

    // Inner incandescent amber-gold crack
    ctxEmi.strokeStyle = 'rgba(255, 158, 42, 0.92)';
    ctxEmi.lineWidth = width;
    ctxEmi.beginPath();
    ctxEmi.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s < pts.length; s++) {
      ctxEmi.lineTo(pts[s][0], pts[s][1]);
    }
    ctxEmi.stroke();

    // Carve matching fissure into bump map
    ctxBmp.strokeStyle = '#222222';
    ctxBmp.lineWidth = width * 1.1;
    ctxBmp.beginPath();
    ctxBmp.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s < pts.length; s++) {
      ctxBmp.lineTo(pts[s][0], pts[s][1]);
    }
    ctxBmp.stroke();
  }

  // Subtle hot ember pockets
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 36;
    const grad = ctxEmi.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, 'rgba(255, 196, 86, 0.85)');
    grad.addColorStop(0.45, 'rgba(220, 68, 18, 0.48)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctxEmi.fillStyle = grad;
    ctxEmi.beginPath();
    ctxEmi.arc(x, y, rad, 0, Math.PI * 2);
    ctxEmi.fill();
  }

  const charcoalAlbedo = configureTexture(new THREE.CanvasTexture(cAlb), maxAnisotropy, true, 1);
  const charcoalBump = configureTexture(new THREE.CanvasTexture(cBmp), maxAnisotropy, false, 1);
  const charcoalRoughness = configureTexture(new THREE.CanvasTexture(cRgh), maxAnisotropy, false, 1);
  const charcoalEmissive = configureTexture(new THREE.CanvasTexture(cEmi), maxAnisotropy, true, 1);
  created.push(charcoalAlbedo, charcoalBump, charcoalRoughness, charcoalEmissive);

  // 2. Anisotropic Brushed Brass Bump Texture (256x256)
  const [cBr, ctxBr] = makeCanvas(256, 256);
  ctxBr.fillStyle = '#808080';
  ctxBr.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = Math.floor(114 + rand() * 30);
    ctxBr.fillStyle = `rgb(${v},${v},${v})`;
    ctxBr.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 240; i++) {
    const y = rand() * 256;
    const v = Math.floor(96 + rand() * 64);
    ctxBr.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctxBr.fillRect(0, y, 256, 1);
  }
  const brassBump = configureTexture(new THREE.CanvasTexture(cBr), maxAnisotropy, false, 2);
  created.push(brassBump);

  // 3. Dark Emerald-Obsidian Veined Marble Plinth (512x512)
  const [cMa, ctxMa] = makeCanvas(512, 512);
  const [cMr, ctxMr] = makeCanvas(512, 512);
  ctxMa.fillStyle = '#111815';
  ctxMa.fillRect(0, 0, 512, 512);
  ctxMr.fillStyle = '#404040';
  ctxMr.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 42; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 40 + rand() * 90;
    const g = ctxMa.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(26, 48, 39, 0.25)');
    g.addColorStop(1, 'rgba(17, 24, 21, 0)');
    ctxMa.fillStyle = g;
    ctxMa.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Gold & parchment mineral veins
  for (let v = 0; v < 22; v++) {
    let x = rand() * 512;
    let y = rand() * 512;
    const isGoldVein = v % 3 === 0;
    ctxMa.strokeStyle = isGoldVein ? 'rgba(207, 169, 79, 0.34)' : 'rgba(230, 224, 210, 0.14)';
    ctxMa.lineWidth = isGoldVein ? 1.1 : 1.8;
    ctxMa.beginPath();
    ctxMa.moveTo(x, y);

    ctxMr.strokeStyle = 'rgba(130, 130, 130, 0.5)';
    ctxMr.lineWidth = 2;
    ctxMr.beginPath();
    ctxMr.moveTo(x, y);

    for (let s = 0; s < 14; s++) {
      x += 22 + rand() * 34;
      y += (rand() - 0.5) * 44;
      ctxMa.lineTo(x % 512, (y + 512) % 512);
      ctxMr.lineTo(x % 512, (y + 512) % 512);
    }
    ctxMa.stroke();
    ctxMr.stroke();
  }
  const marbleAlbedo = configureTexture(new THREE.CanvasTexture(cMa), maxAnisotropy, true, 1);
  const marbleRoughness = configureTexture(new THREE.CanvasTexture(cMr), maxAnisotropy, false, 1);
  created.push(marbleAlbedo, marbleRoughness);

  // 4. Luxury Export Box Lid Artwork (1024x1024, crisp gold-foil typography)
  const [cBox, ctxBox] = makeCanvas(1024, 1024);
  const bgGrad = ctxBox.createLinearGradient(0, 0, 1024, 1024);
  bgGrad.addColorStop(0, '#122920');
  bgGrad.addColorStop(0.5, '#0D1E18');
  bgGrad.addColorStop(1, '#091510');
  ctxBox.fillStyle = bgGrad;
  ctxBox.fillRect(0, 0, 1024, 1024);

  // Fine linen grain
  for (let i = 0; i < 4000; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    ctxBox.fillStyle = `rgba(255,255,255,${(rand() * 0.025).toFixed(3)})`;
    ctxBox.fillRect(x, y, 2, 2);
  }

  // Double gold architectural border
  ctxBox.strokeStyle = '#D4AF5A';
  ctxBox.lineWidth = 6;
  ctxBox.strokeRect(48, 48, 928, 928);
  ctxBox.strokeStyle = 'rgba(212, 175, 90, 0.45)';
  ctxBox.lineWidth = 2;
  ctxBox.strokeRect(72, 72, 880, 880);

  // Stylized palm frond crest at top center
  ctxBox.save();
  ctxBox.translate(512, 265);
  ctxBox.strokeStyle = '#E6C985';
  ctxBox.lineWidth = 5;
  ctxBox.lineCap = 'round';
  // Trunk
  ctxBox.beginPath();
  ctxBox.moveTo(0, 75);
  ctxBox.quadraticCurveTo(4, 18, 0, -25);
  ctxBox.stroke();
  // Fronds
  const frondAngles = [-1.15, -0.78, -0.42, 0.42, 0.78, 1.15];
  for (const ang of frondAngles) {
    ctxBox.save();
    ctxBox.translate(0, -20);
    ctxBox.rotate(ang);
    ctxBox.beginPath();
    ctxBox.moveTo(0, 0);
    ctxBox.quadraticCurveTo(ang < 0 ? -38 : 38, -32, ang < 0 ? -78 : 78, -12);
    ctxBox.stroke();
    ctxBox.restore();
  }
  ctxBox.restore();

  // Arabic Brand Wordmark
  ctxBox.fillStyle = '#EBD293';
  ctxBox.textAlign = 'center';
  ctxBox.textBaseline = 'middle';
  ctxBox.font = '700 96px "Amiri", "IBM Plex Sans Arabic", Georgia, serif';
  ctxBox.fillText('فحم النخلة', 512, 465);

  // Gold divider rule
  ctxBox.fillStyle = '#CFA94F';
  ctxBox.fillRect(362, 540, 300, 3);

  // English Brand Wordmark
  ctxBox.fillStyle = '#F5E8C7';
  ctxBox.font = '600 46px "Cormorant Garamond", Georgia, serif';
  ctxBox.fillText('PALM CHARCOAL', 512, 610);

  // Origin & Specs line
  ctxBox.fillStyle = 'rgba(235, 210, 147, 0.78)';
  ctxBox.font = '500 24px "IBM Plex Sans", system-ui, sans-serif';
  ctxBox.fillText('JEDDAH · SAUDI ARABIA · EXPORT GRADE', 512, 700);
  ctxBox.fillText('85% FIXED CARBON  ·  < 3% ASH  ·  4–5H BURN', 512, 755);

  const boxLidAlbedo = configureTexture(new THREE.CanvasTexture(cBox), maxAnisotropy, true, 1);
  boxLidAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  boxLidAlbedo.wrapT = THREE.ClampToEdgeWrapping;
  created.push(boxLidAlbedo);

  // 5. Medallion Seal Texture (256x256)
  const [cSeal, ctxSeal] = makeCanvas(256, 256);
  const sealGrad = ctxSeal.createRadialGradient(128, 128, 12, 128, 128, 124);
  sealGrad.addColorStop(0, '#F3DFAA');
  sealGrad.addColorStop(0.75, '#C9A249');
  sealGrad.addColorStop(1, '#8A6721');
  ctxSeal.fillStyle = sealGrad;
  ctxSeal.fillRect(0, 0, 256, 256);

  ctxSeal.strokeStyle = '#4B370E';
  ctxSeal.lineWidth = 6;
  ctxSeal.beginPath();
  ctxSeal.arc(128, 128, 108, 0, Math.PI * 2);
  ctxSeal.stroke();

  ctxSeal.fillStyle = '#2B1F06';
  ctxSeal.textAlign = 'center';
  ctxSeal.textBaseline = 'middle';
  ctxSeal.font = '700 40px "Amiri", Georgia, serif';
  ctxSeal.fillText('النخلة', 128, 112);
  ctxSeal.font = '600 18px "IBM Plex Sans", sans-serif';
  ctxSeal.fillText('100% PURE', 128, 160);

  const sealAlbedo = configureTexture(new THREE.CanvasTexture(cSeal), maxAnisotropy, true, 1);
  sealAlbedo.wrapS = THREE.ClampToEdgeWrapping;
  sealAlbedo.wrapT = THREE.ClampToEdgeWrapping;
  created.push(sealAlbedo);

  // 6. Soft Radial Contact Shadow Texture (256x256)
  const [cSh, ctxSh] = makeCanvas(256, 256);
  const shGrad = ctxSh.createRadialGradient(128, 128, 10, 128, 128, 124);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  shGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
  shGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.12)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctxSh.fillStyle = shGrad;
  ctxSh.fillRect(0, 0, 256, 256);

  const contactShadow = new THREE.CanvasTexture(cSh);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;
  created.push(contactShadow);

  return {
    charcoalAlbedo,
    charcoalBump,
    charcoalRoughness,
    charcoalEmissive,
    brassBump,
    marbleAlbedo,
    marbleRoughness,
    boxLidAlbedo,
    sealAlbedo,
    contactShadow,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}

/**
 * Loads all real local Trademark logos (5), Original 1kg Coconut Posters (7),
 * and Al Nakhla Incense Charcoal product photos (6) into a shared Three.js texture pool.
 * Every color texture uses SRGBColorSpace, ClampToEdgeWrapping, and maxAnisotropy,
 * and is cleanly disposed on engine teardown.
 */
export function createShowroomMediaTextures(maxAnisotropy: number): ShowroomMediaTextures {
  const loader = new THREE.TextureLoader();
  const bySrc = new Map<string, LoadedMediaEntry>();
  const allTextures: THREE.Texture[] = [];

  const loadEntry = (src: string, fallbackAspect: number): LoadedMediaEntry => {
    const existing = bySrc.get(src);
    if (existing) return existing;

    const entry: LoadedMediaEntry = {
      texture: new THREE.Texture(),
      src,
      aspect: fallbackAspect,
      listeners: new Set(),
    };

    const tex = loader.load(
      src,
      (loaded) => {
        const img = loaded.image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number } | undefined;
        const w = img?.naturalWidth || img?.width || 0;
        const h = img?.naturalHeight || img?.height || 0;
        if (w > 0 && h > 0) {
          entry.aspect = w / h;
          entry.listeners.forEach((cb) => cb(entry.aspect));
        }
        loaded.needsUpdate = true;
      },
      undefined,
      () => {
        // Silent graceful fallback if a local image fails to decode
      },
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = maxAnisotropy;

    entry.texture = tex;
    allTextures.push(tex);
    bySrc.set(src, entry);
    return entry;
  };

  const trademarkEntries = trademarks.map((tm) => ({
    id: tm.id,
    registrationNo: tm.registrationNo,
    nameAr: tm.nameAr,
    nameEn: tm.nameEn,
    niceClass: tm.niceClass,
    goodsAr: tm.goodsAr,
    src: tm.image,
    entry: loadEntry(tm.image, 1),
  }));

  const coconutPosters = COCONUT_ORIGINAL_LIST.map((poster) => ({
    poster,
    entry: loadEntry(poster.src, 0.75),
  }));

  const incensePhotos = visibleImages().map((photo) => {
    const src = imgUrl(photo.file, 800, 'webp');
    return {
      photo,
      src,
      entry: loadEntry(src, 1),
    };
  });

  return {
    trademarks: trademarkEntries,
    coconutPosters,
    incensePhotos,
    getEntryBySrc: (src: string) => bySrc.get(src),
    dispose: () => {
      bySrc.forEach((entry) => entry.listeners.clear());
      bySrc.clear();
      allTextures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Scales a unit-square (1x1) artwork plane to fit cleanly inside (maxW, maxH)
 * preserving the texture's natural aspect ratio (object-contain in 3D).
 * Returns a cleanup callback to detach the listener on model disposal.
 */
export function fitPlaneToMediaEntry(
  mesh: THREE.Mesh,
  entry: LoadedMediaEntry,
  maxW: number,
  maxH: number,
): () => void {
  const apply = (aspect: number) => {
    const safeAspect = Number.isFinite(aspect) && aspect > 0.1 ? aspect : 1;
    const frameAspect = maxW / maxH;
    if (safeAspect >= frameAspect) {
      mesh.scale.set(maxW, maxW / safeAspect, 1);
    } else {
      mesh.scale.set(maxH * safeAspect, maxH, 1);
    }
  };
  apply(entry.aspect);
  entry.listeners.add(apply);
  return () => {
    entry.listeners.delete(apply);
  };
}

