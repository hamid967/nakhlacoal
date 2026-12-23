import * as THREE from 'three';
import {
  fitPlaneToMediaEntry,
  type LoadedMediaEntry,
  type ProceduralTextureSet,
  type ShowroomMediaTextures,
} from './textures';

export type ShowroomModelId = 'gallery' | 'productsWall' | 'mabkhara' | 'hookah' | 'exportBox';

export interface InspectablePartMeta {
  id: string;
  nameAr: string;
  nameEn: string;
  specAr: string;
  specEn: string;
  imageSrc?: string;
  badgeAr?: string;
  badgeEn?: string;
  linkTo?: string;
}

export interface ExplodableEntry {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface BuiltShowroomModel {
  id: ShowroomModelId;
  root: THREE.Group;
  explodables: ExplodableEntry[];
  emberMaterials: THREE.MeshStandardMaterial[];
  emberOrigin: THREE.Vector3;
  emberSpread: number;
  inspectables: THREE.Object3D[];
  dispose: () => void;
}

function createRoundedSquareShape(size: number, radius: number): THREE.Shape {
  const half = size / 2;
  const r = Math.min(radius, half * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half);
  s.quadraticCurveTo(half, -half, half, -half + r);
  s.lineTo(half, half - r);
  s.quadraticCurveTo(half, half, half - r, half);
  s.lineTo(-half + r, half);
  s.quadraticCurveTo(-half, half, -half, half - r);
  s.lineTo(-half, -half + r);
  s.quadraticCurveTo(-half, -half, -half + r, -half);
  return s;
}

function createRegularPolygonShape(sides: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** Creates a slightly organic, chamfered charcoal cube via ExtrudeGeometry with subtle vertex perturbation. */
function createBeveledCharcoalCube(size: number, seedOffset: number): THREE.BufferGeometry {
  const shape = createRoundedSquareShape(size * 0.86, size * 0.11);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.82,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 2,
    bevelSize: size * 0.07,
    bevelThickness: size * 0.08,
  });
  geo.center();

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * 16 + seedOffset) *
      Math.cos(y * 19 + seedOffset * 1.7) *
      Math.sin(z * 14 - seedOffset);
    const disp = n * size * 0.016;
    pos.setXYZ(i, x + disp, y + disp * 0.8, z + disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Helper to tag a mesh or group for raycast inspection and shadow casting. */
function registerPart(
  obj: THREE.Object3D,
  meta: InspectablePartMeta,
  inspectables: THREE.Object3D[],
  explodables: ExplodableEntry[],
  explodeOffset: THREE.Vector3,
) {
  obj.userData.inspectMeta = meta;
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      m.layers.enable(1);
      m.userData.inspectMeta = meta;
      inspectables.push(m);
    }
  });
  explodables.push({
    object: obj,
    basePos: obj.position.clone(),
    explodeOffset,
  });
}

function createSharedMaterials(textures: ProceduralTextureSet) {
  const brushedBrass = new THREE.MeshPhysicalMaterial({
    color: 0xd4ae57,
    metalness: 0.94,
    roughness: 0.2,
    bumpMap: textures.brassBump,
    bumpScale: 0.008,
    anisotropy: 0.8,
    anisotropyRotation: 0.35,
    clearcoat: 0.15,
    clearcoatRoughness: 0.28,
  });

  const agedBronze = new THREE.MeshPhysicalMaterial({
    color: 0x8f6b36,
    metalness: 0.88,
    roughness: 0.34,
    bumpMap: textures.brassBump,
    bumpScale: 0.012,
  });

  const satinSteel = new THREE.MeshPhysicalMaterial({
    color: 0xcbd0d6,
    metalness: 0.95,
    roughness: 0.22,
    bumpMap: textures.brassBump,
    bumpScale: 0.005,
    anisotropy: 0.7,
  });

  const emeraldLacquer = new THREE.MeshPhysicalMaterial({
    color: 0x133528,
    metalness: 0.08,
    roughness: 0.46,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
  });

  const obsidianPack = new THREE.MeshPhysicalMaterial({
    color: 0x111312,
    metalness: 0.1,
    roughness: 0.38,
    clearcoat: 0.45,
    clearcoatRoughness: 0.26,
  });

  const ivoryCard = new THREE.MeshStandardMaterial({
    color: 0xfbf8f1,
    roughness: 0.72,
    metalness: 0.02,
    emissive: new THREE.Color(0xf7f2e6),
    emissiveIntensity: 0.14,
  });

  const darkMarble = new THREE.MeshStandardMaterial({
    map: textures.marbleAlbedo,
    roughnessMap: textures.marbleRoughness,
    roughness: 0.26,
    metalness: 0.06,
  });

  const matteBasalt = new THREE.MeshStandardMaterial({
    color: 0x202220,
    roughness: 0.88,
    metalness: 0.03,
    bumpMap: textures.charcoalBump,
    bumpScale: 0.015,
  });

  const charcoalGlowing = new THREE.MeshStandardMaterial({
    map: textures.charcoalAlbedo,
    bumpMap: textures.charcoalBump,
    bumpScale: 0.035,
    roughnessMap: textures.charcoalRoughness,
    roughness: 0.93,
    metalness: 0.04,
    emissive: new THREE.Color(0xff5a12),
    emissiveMap: textures.charcoalEmissive,
    emissiveIntensity: 1.85,
  });

  const oudWood = new THREE.MeshStandardMaterial({
    color: 0x3b2213,
    roughness: 0.62,
    metalness: 0.04,
    bumpMap: textures.charcoalBump,
    bumpScale: 0.02,
  });

  const sealMedallion = new THREE.MeshPhysicalMaterial({
    map: textures.sealAlbedo,
    metalness: 0.85,
    roughness: 0.24,
    clearcoat: 0.3,
  });

  const all = [
    brushedBrass,
    agedBronze,
    satinSteel,
    emeraldLacquer,
    obsidianPack,
    ivoryCard,
    darkMarble,
    matteBasalt,
    charcoalGlowing,
    oudWood,
    sealMedallion,
  ];

  return {
    brushedBrass,
    agedBronze,
    satinSteel,
    emeraldLacquer,
    obsidianPack,
    ivoryCard,
    darkMarble,
    matteBasalt,
    charcoalGlowing,
    oudWood,
    sealMedallion,
    dispose: () => all.forEach((m) => m.dispose()),
  };
}

type SharedMaterials = ReturnType<typeof createSharedMaterials>;

function createArtworkMaterial(
  entry: LoadedMediaEntry,
  extraMats: THREE.Material[],
  options?: { transparent?: boolean; emissiveBoost?: number },
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: entry.texture,
    roughness: 0.38,
    metalness: 0.04,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: entry.texture,
    emissiveIntensity: options?.emissiveBoost ?? 0.22,
    transparent: options?.transparent ?? false,
    alphaTest: options?.transparent ? 0.02 : 0,
  });
  extraMats.push(mat);
  return mat;
}

/**
 * Creates a physical 3D retail product packaging box with real artwork on front & back faces,
 * obsidian lacquer sides, and subtle brushed-brass top/bottom bevel strips.
 * Grounded so its local bottom sits at y = 0.
 */
function createRetailProductBox(
  width: number,
  height: number,
  depth: number,
  frontEntry: LoadedMediaEntry,
  backEntry: LoadedMediaEntry,
  mats: SharedMaterials,
  geos: THREE.BufferGeometry[],
  extraMats: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const bodyGeo = new THREE.BoxGeometry(width, height, depth);
  bodyGeo.translate(0, height / 2, 0);
  geos.push(bodyGeo);

  const frontMat = createArtworkMaterial(frontEntry, extraMats, { emissiveBoost: 0.24 });
  const backMat = createArtworkMaterial(backEntry, extraMats, { emissiveBoost: 0.2 });

  const boxMesh = new THREE.Mesh(bodyGeo, [
    mats.obsidianPack, // +X
    mats.obsidianPack, // -X
    mats.obsidianPack, // +Y
    mats.obsidianPack, // -Y
    frontMat, // +Z front
    backMat, // -Z back
  ]);
  group.add(boxMesh);

  // Subtle top & bottom brass architectural trim rails
  const railGeo = new THREE.BoxGeometry(width + 0.018, 0.022, depth + 0.018);
  geos.push(railGeo);
  const bottomRail = new THREE.Mesh(railGeo, mats.brushedBrass);
  bottomRail.position.y = 0.012;
  const topRail = new THREE.Mesh(railGeo, mats.brushedBrass);
  topRail.position.y = height - 0.012;
  group.add(bottomRail, topRail);

  return group;
}

/**
 * Creates a museum-grade illuminated brass-framed exhibition stand grounded at local y = 0.
 * Preserves natural image aspect ratio inside the frame via fitPlaneToMediaEntry.
 */
function createExhibitionStand(
  options: {
    frameW: number;
    frameH: number;
    frameCenterY: number;
    pedestalRadius: number;
    pedestalHeight: number;
    entry: LoadedMediaEntry;
    backingMat: THREE.Material;
    innerPadding?: number;
    transparentArt?: boolean;
  },
  mats: SharedMaterials,
  geos: THREE.BufferGeometry[],
  extraMats: THREE.Material[],
  unsubs: Array<() => void>,
): THREE.Group {
  const {
    frameW,
    frameH,
    frameCenterY,
    pedestalRadius,
    pedestalHeight,
    entry,
    backingMat,
    innerPadding = 0.07,
    transparentArt = false,
  } = options;
  const group = new THREE.Group();

  // 1. Grounded dark-marble plinth base
  const pedGeo = new THREE.CylinderGeometry(pedestalRadius * 0.92, pedestalRadius, pedestalHeight, 8);
  pedGeo.translate(0, pedestalHeight / 2, 0);
  geos.push(pedGeo);
  group.add(new THREE.Mesh(pedGeo, mats.darkMarble));

  // Brass plinth collar
  const collarGeo = new THREE.CylinderGeometry(pedestalRadius * 0.96, pedestalRadius * 0.96, 0.026, 8);
  collarGeo.translate(0, pedestalHeight + 0.013, 0);
  geos.push(collarGeo);
  group.add(new THREE.Mesh(collarGeo, mats.brushedBrass));

  // 2. Vertical brass support column connecting plinth to frame bottom
  const frameBottomY = frameCenterY - frameH / 2;
  const stemHeight = Math.max(0.08, frameBottomY - pedestalHeight);
  const stemGeo = new THREE.CylinderGeometry(0.042, 0.056, stemHeight, 16);
  stemGeo.translate(0, pedestalHeight + stemHeight / 2, -0.02);
  geos.push(stemGeo);
  group.add(new THREE.Mesh(stemGeo, mats.agedBronze));

  // 3. Recessed outer brass & obsidian frame
  const outerBorder = 0.052;
  const frameDepth = 0.075;
  const outerGeo = new THREE.BoxGeometry(frameW + outerBorder * 2, frameH + outerBorder * 2, frameDepth);
  geos.push(outerGeo);
  const outerMesh = new THREE.Mesh(outerGeo, mats.brushedBrass);
  outerMesh.position.set(0, frameCenterY, -frameDepth / 2);
  group.add(outerMesh);

  // Inner backing board sitting slightly proud of brass housing
  const backGeo = new THREE.BoxGeometry(frameW, frameH, 0.024);
  geos.push(backGeo);
  const backMesh = new THREE.Mesh(backGeo, backingMat);
  backMesh.position.set(0, frameCenterY, 0.008);
  group.add(backMesh);

  // 4. Crisp aspect-ratio-preserving real artwork plane on front face (+Z)
  const artGeo = new THREE.PlaneGeometry(1, 1);
  geos.push(artGeo);
  const artMat = createArtworkMaterial(entry, extraMats, {
    transparent: transparentArt,
    emissiveBoost: transparentArt ? 0.14 : 0.24,
  });
  const artMesh = new THREE.Mesh(artGeo, artMat);
  artMesh.position.set(0, frameCenterY, 0.026);
  const maxW = Math.max(0.1, frameW - innerPadding * 2);
  const maxH = Math.max(0.1, frameH - innerPadding * 2);
  unsubs.push(fitPlaneToMediaEntry(artMesh, entry, maxW, maxH));
  group.add(artMesh);

  // Small top brass gallery accent bar
  const barGeo = new THREE.BoxGeometry(frameW * 0.46, 0.024, 0.09);
  geos.push(barGeo);
  const topBar = new THREE.Mesh(barGeo, mats.agedBronze);
  topBar.position.set(0, frameCenterY + frameH / 2 + outerBorder + 0.012, 0.02);
  group.add(topBar);

  return group;
}

/**
 * Creates a compact tabletop brass-framed plaque (e.g. official registered trademark plaque)
 * angled slightly backward on an easel foot, grounded at local y = 0.
 */
function createDeskTrademarkPlaque(
  width: number,
  height: number,
  entry: LoadedMediaEntry,
  mats: SharedMaterials,
  geos: THREE.BufferGeometry[],
  extraMats: THREE.Material[],
  unsubs: Array<() => void>,
): THREE.Group {
  const group = new THREE.Group();

  // Base marble foot
  const footGeo = new THREE.BoxGeometry(width + 0.1, 0.055, 0.22);
  footGeo.translate(0, 0.0275, 0);
  geos.push(footGeo);
  group.add(new THREE.Mesh(footGeo, mats.darkMarble));

  // Tilted plaque holder
  const holder = new THREE.Group();
  holder.position.set(0, 0.055, 0);
  holder.rotation.x = -0.22;

  const frameGeo = new THREE.BoxGeometry(width + 0.06, height + 0.06, 0.045);
  frameGeo.translate(0, height / 2 + 0.03, 0);
  geos.push(frameGeo);
  holder.add(new THREE.Mesh(frameGeo, mats.brushedBrass));

  const cardGeo = new THREE.BoxGeometry(width, height, 0.018);
  cardGeo.translate(0, height / 2 + 0.03, 0.02);
  geos.push(cardGeo);
  holder.add(new THREE.Mesh(cardGeo, mats.ivoryCard));

  const artGeo = new THREE.PlaneGeometry(1, 1);
  geos.push(artGeo);
  const artMat = createArtworkMaterial(entry, extraMats, {
    transparent: true,
    emissiveBoost: 0.14,
  });
  const artMesh = new THREE.Mesh(artGeo, artMat);
  artMesh.position.set(0, height / 2 + 0.03, 0.034);
  unsubs.push(fitPlaneToMediaEntry(artMesh, entry, width - 0.06, height - 0.06));
  holder.add(artMesh);

  group.add(holder);
  return group;
}

/**
 * MODEL 0 (HERO PAVILION): Official Trademarks & Authentic Products 3D Pavilion
 * Displays both real retail product packs (1kg Coconut + 80-Disc Incense) on a central marble
 * podium surrounded by an illuminated semicircular arc of all 5 SAIP-registered trademarks.
 */
export function buildGalleryPavilionModel(
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  const root = new THREE.Group();
  const mats = createSharedMaterials(textures);
  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const unsubs: Array<() => void> = [];
  const explodables: ExplodableEntry[] = [];
  const inspectables: THREE.Object3D[] = [];

  // Part 1: Central Stepped Emerald-Marble & Brass Exhibition Podium (y: 0 -> 0.24)
  const podiumGroup = new THREE.Group();
  const lowerStepGeo = new THREE.CylinderGeometry(1.52, 1.62, 0.12, 48);
  lowerStepGeo.translate(0, 0.06, 0);
  const upperStepGeo = new THREE.CylinderGeometry(1.32, 1.38, 0.12, 48);
  upperStepGeo.translate(0, 0.18, 0);
  const trimRingGeo = new THREE.TorusGeometry(1.35, 0.022, 12, 64);
  trimRingGeo.rotateX(Math.PI / 2);
  trimRingGeo.translate(0, 0.24, 0);
  geos.push(lowerStepGeo, upperStepGeo, trimRingGeo);

  podiumGroup.add(new THREE.Mesh(lowerStepGeo, mats.darkMarble));
  podiumGroup.add(new THREE.Mesh(upperStepGeo, mats.darkMarble));
  podiumGroup.add(new THREE.Mesh(trimRingGeo, mats.brushedBrass));
  root.add(podiumGroup);
  registerPart(
    podiumGroup,
    {
      id: 'gallery-podium',
      nameAr: 'منصة عرض منتجات باعشن الفاخرة',
      nameEn: 'Baashen Luxury Product Podium',
      specAr: 'منصة رخامية مزدوجة لعرض العبوات الأصلية والعلامات المسجلة',
      specEn: 'Stepped emerald-marble exhibition podium with brass trim',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.22, 0),
  );

  // Part 2: Hero 3D Product Pack #1 — Original Al Nakhla 1kg Coconut Charcoal (3:4 portrait)
  const coconutMain = media.coconutPosters[0];
  const coconutBack = media.coconutPosters[1] ?? coconutMain;
  const coconutBox = createRetailProductBox(
    0.92,
    1.22,
    0.32,
    coconutMain.entry,
    coconutBack.entry,
    mats,
    geos,
    extraMats,
  );
  coconutBox.position.set(-0.56, 0.24, -0.08);
  coconutBox.rotation.y = 0.2;
  root.add(coconutBox);
  registerPart(
    coconutBox,
    {
      id: 'hero-coconut-pack',
      nameAr: coconutMain.poster.labelAr,
      nameEn: coconutMain.poster.labelEn,
      specAr: coconutMain.poster.descAr,
      specEn: coconutMain.poster.descEn,
      imageSrc: coconutMain.poster.src,
      badgeAr: '1 كجم · جوز هند طبيعي 100%',
      badgeEn: '1 kg · 100% Natural Coconut',
      linkTo: '/products/coconut',
    },
    inspectables,
    explodables,
    new THREE.Vector3(-0.48, 0.42, 0.16),
  );

  // Part 3: Hero 3D Product Pack #2 — Al Nakhla Incense Charcoal 80 Discs (1:1 square)
  const incenseMain = media.incensePhotos[0];
  const incenseBack = media.incensePhotos[1] ?? incenseMain;
  const incenseBox = createRetailProductBox(
    0.94,
    0.94,
    0.32,
    incenseMain.entry,
    incenseBack.entry,
    mats,
    geos,
    extraMats,
  );
  incenseBox.position.set(0.56, 0.24, -0.02);
  incenseBox.rotation.y = -0.22;
  root.add(incenseBox);
  registerPart(
    incenseBox,
    {
      id: 'hero-incense-pack',
      nameAr: 'فحم النخلة للبخور — 80 قرصاً',
      nameEn: 'Al Nakhla Incense Charcoal — 80 Discs',
      specAr: incenseMain.photo.alt.ar,
      specEn: incenseMain.photo.alt.en,
      imageSrc: incenseMain.src,
      badgeAr: 'سريع الاشتعال · 80 قرصاً',
      badgeEn: 'Quick-Light · 80 Discs',
      linkTo: '/products/al-nakhla-coal',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0.48, 0.42, 0.16),
  );

  // Part 4: Front Brass Ember Bowl with Glowing 26mm Cubes & Oud Chip
  const hearthGroup = new THREE.Group();
  const bowlGeo = new THREE.CylinderGeometry(0.46, 0.36, 0.11, 24);
  bowlGeo.translate(0, 0.055, 0);
  const slatePadGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.03, 24);
  slatePadGeo.translate(0, 0.11, 0);
  geos.push(bowlGeo, slatePadGeo);
  hearthGroup.add(new THREE.Mesh(bowlGeo, mats.agedBronze));
  hearthGroup.add(new THREE.Mesh(slatePadGeo, mats.matteBasalt));

  const cubeSpecs: Array<[number, number, number, number, number]> = [
    [-0.14, 0.23, 0.05, 0.21, 0.3],
    [0.14, 0.23, 0.03, 0.21, -0.45],
    [0.0, 0.24, -0.13, 0.2, 0.85],
    [0.0, 0.41, -0.01, 0.19, 0.55],
  ];
  cubeSpecs.forEach(([x, y, z, sz, ry], idx) => {
    const cg = createBeveledCharcoalCube(sz, idx * 2.9 + 1.1);
    geos.push(cg);
    const cm = new THREE.Mesh(cg, mats.charcoalGlowing);
    cm.position.set(x, y, z);
    cm.rotation.y = ry;
    hearthGroup.add(cm);
  });
  hearthGroup.position.set(0, 0.24, 0.78);
  root.add(hearthGroup);
  registerPart(
    hearthGroup,
    {
      id: 'gallery-embers',
      nameAr: 'جمر فحم النخلة المتوهج',
      nameEn: 'Glowing Palm Charcoal Embers',
      specAr: 'كربون ثابت عالٍ وحرارة متساوية بلا دخان أو رائحة دخيلة',
      specEn: 'High fixed carbon, steady heat with zero intrusive odor',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.32, 0.55),
  );

  // Parts 5–9: Semicircular Royal Arc of ALL 5 SAIP-Registered Trademarks
  const tmCount = media.trademarks.length;
  const arcRadius = 2.42;
  const startAngle = -Math.PI * 0.38;
  const endAngle = Math.PI * 0.38;

  media.trademarks.forEach((tm, idx) => {
    const t = tmCount > 1 ? idx / (tmCount - 1) : 0.5;
    const angle = startAngle + t * (endAngle - startAngle);
    const x = Math.sin(angle) * arcRadius;
    const z = -Math.cos(angle) * arcRadius + 0.15;

    const stand = createExhibitionStand(
      {
        frameW: 0.94,
        frameH: 0.94,
        frameCenterY: 1.56,
        pedestalRadius: 0.34,
        pedestalHeight: 0.3,
        entry: tm.entry,
        backingMat: mats.ivoryCard,
        innerPadding: 0.065,
        transparentArt: true,
      },
      mats,
      geos,
      extraMats,
      unsubs,
    );
    stand.position.set(x, 0, z);
    stand.rotation.y = -angle * 0.92;
    root.add(stand);

    const outDir = new THREE.Vector3(Math.sin(angle), 0.35, -Math.cos(angle)).normalize();
    registerPart(
      stand,
      {
        id: `trademark-${tm.id}`,
        nameAr: `${tm.nameAr} — علامة تجارية مسجلة`,
        nameEn: `${tm.nameEn} — Registered Trademark`,
        specAr: `رقم التسجيل: ${tm.registrationNo} · ${tm.niceClass} · ${tm.goodsAr}`,
        specEn: `SAIP Reg. #${tm.registrationNo} · Nice Class 4 · Saudi Arabia`,
        imageSrc: tm.src,
        badgeAr: `مسجلة #${tm.registrationNo}`,
        badgeEn: `Reg. #${tm.registrationNo}`,
        linkTo: '/trademarks',
      },
      inspectables,
      explodables,
      outDir.multiplyScalar(0.85),
    );
  });

  return {
    id: 'gallery',
    root,
    explodables,
    emberMaterials: [mats.charcoalGlowing],
    emberOrigin: new THREE.Vector3(0, 0.72, 0.78),
    emberSpread: 0.36,
    inspectables,
    dispose: () => {
      unsubs.forEach((fn) => fn());
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      mats.dispose();
    },
  };
}

/**
 * MODEL 1: Curved 3D Product Photography Exhibition Hall
 * Displays all 6 real Al Nakhla Incense Charcoal (80 discs) photos in an inner museum arc
 * and all 7 real Original Al Nakhla 1kg Coconut Charcoal posters in an elevated outer amphitheater arc.
 */
export function buildProductsWallModel(
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  const root = new THREE.Group();
  const mats = createSharedMaterials(textures);
  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const unsubs: Array<() => void> = [];
  const explodables: ExplodableEntry[] = [];
  const inspectables: THREE.Object3D[] = [];

  // Part 1: Center Glowing Charcoal Hearth Pedestal (illuminates the entire gallery!)
  const hearthGroup = new THREE.Group();
  const hexShape = createRegularPolygonShape(6, 0.78);
  const pedGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  pedGeo.rotateX(-Math.PI / 2);
  pedGeo.translate(0, 0.025, 0);
  const trayRimGeo = new THREE.TorusGeometry(0.62, 0.028, 12, 36);
  trayRimGeo.rotateX(Math.PI / 2);
  trayRimGeo.translate(0, 0.33, 0);
  const basaltPadGeo = new THREE.CylinderGeometry(0.58, 0.6, 0.05, 6);
  basaltPadGeo.translate(0, 0.33, 0);
  geos.push(pedGeo, trayRimGeo, basaltPadGeo);

  hearthGroup.add(new THREE.Mesh(pedGeo, mats.darkMarble));
  hearthGroup.add(new THREE.Mesh(trayRimGeo, mats.brushedBrass));
  hearthGroup.add(new THREE.Mesh(basaltPadGeo, mats.matteBasalt));

  const hearthCubes: Array<[number, number, number, number, number]> = [
    [-0.19, 0.49, 0.14, 0.28, 0.25],
    [0.19, 0.49, 0.12, 0.28, -0.35],
    [0.0, 0.49, -0.18, 0.27, 0.85],
    [0.0, 0.76, 0.02, 0.27, Math.PI / 4],
  ];
  hearthCubes.forEach(([x, y, z, sz, ry], idx) => {
    const cg = createBeveledCharcoalCube(sz, idx * 4.1 + 0.7);
    geos.push(cg);
    const cm = new THREE.Mesh(cg, mats.charcoalGlowing);
    cm.position.set(x, y, z);
    cm.rotation.y = ry;
    hearthGroup.add(cm);
  });
  hearthGroup.position.set(0, 0, 0.45);
  root.add(hearthGroup);
  registerPart(
    hearthGroup,
    {
      id: 'wall-hearth',
      nameAr: 'موقد جمر فحم النخلة المركزي',
      nameEn: 'Central Palm Charcoal Ember Hearth',
      specAr: 'يُضيء معرض صور المنتجات بوهج الجمر الطبيعي',
      specEn: 'Illuminates the 3D product gallery with natural ember firelight',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.25, 0.4),
  );

  // Inner Lower Arc: All 6 Real Al Nakhla Incense Charcoal (80 Discs) Product Photos (1:1)
  const incenseList = media.incensePhotos;
  const innerRadius = 2.15;
  const innerStart = -Math.PI * 0.44;
  const innerEnd = Math.PI * 0.44;

  incenseList.forEach((item, idx) => {
    const t = incenseList.length > 1 ? idx / (incenseList.length - 1) : 0.5;
    const angle = innerStart + t * (innerEnd - innerStart);
    const x = Math.sin(angle) * innerRadius;
    const z = -Math.cos(angle) * innerRadius + 0.45;

    const stand = createExhibitionStand(
      {
        frameW: 0.84,
        frameH: 0.84,
        frameCenterY: 0.96,
        pedestalRadius: 0.26,
        pedestalHeight: 0.22,
        entry: item.entry,
        backingMat: mats.obsidianPack,
        innerPadding: 0.025,
      },
      mats,
      geos,
      extraMats,
      unsubs,
    );
    stand.position.set(x, 0, z);
    stand.rotation.y = -angle * 0.92;
    root.add(stand);

    const outDir = new THREE.Vector3(Math.sin(angle), 0.15, -Math.cos(angle)).normalize();
    registerPart(
      stand,
      {
        id: `incense-photo-${item.photo.id}`,
        nameAr: `فحم النخلة للبخور — ${item.photo.label.ar}`,
        nameEn: `Al Nakhla Incense — ${item.photo.label.en}`,
        specAr: item.photo.alt.ar,
        specEn: item.photo.alt.en,
        imageSrc: item.src,
        badgeAr: '80 قرصاً للبخور',
        badgeEn: '80 Incense Discs',
        linkTo: '/products/al-nakhla-coal',
      },
      inspectables,
      explodables,
      outDir.multiplyScalar(0.55),
    );
  });

  // Outer Elevated Arc: All 7 Real Original Al Nakhla 1kg Coconut Charcoal Posters (3:4)
  const coconutList = media.coconutPosters;
  const outerRadius = 3.55;
  const outerStart = -Math.PI * 0.46;
  const outerEnd = Math.PI * 0.46;

  coconutList.forEach((item, idx) => {
    const t = coconutList.length > 1 ? idx / (coconutList.length - 1) : 0.5;
    const angle = outerStart + t * (outerEnd - outerStart);
    const x = Math.sin(angle) * outerRadius;
    const z = -Math.cos(angle) * outerRadius + 0.45;

    const stand = createExhibitionStand(
      {
        frameW: 0.98,
        frameH: 1.3,
        frameCenterY: 2.12,
        pedestalRadius: 0.34,
        pedestalHeight: 0.36,
        entry: item.entry,
        backingMat: mats.obsidianPack,
        innerPadding: 0.025,
      },
      mats,
      geos,
      extraMats,
      unsubs,
    );
    stand.position.set(x, 0, z);
    stand.rotation.y = -angle * 0.94;
    root.add(stand);

    const outDir = new THREE.Vector3(Math.sin(angle), 0.42, -Math.cos(angle)).normalize();
    registerPart(
      stand,
      {
        id: `coconut-poster-${item.poster.id}`,
        nameAr: item.poster.labelAr,
        nameEn: item.poster.labelEn,
        specAr: item.poster.descAr,
        specEn: item.poster.descEn,
        imageSrc: item.poster.src,
        badgeAr: 'فحم النخلة الأصلي · 1 كجم',
        badgeEn: 'Original Al Nakhla · 1 kg',
        linkTo: '/products/coconut',
      },
      inspectables,
      explodables,
      outDir.multiplyScalar(0.95),
    );
  });

  return {
    id: 'productsWall',
    root,
    explodables,
    emberMaterials: [mats.charcoalGlowing],
    emberOrigin: new THREE.Vector3(0, 0.9, 0.45),
    emberSpread: 0.45,
    inspectables,
    dispose: () => {
      unsubs.forEach((fn) => fn());
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      mats.dispose();
    },
  };
}

/**
 * MODEL 2: Royal Saudi Majlis Brass Mabkhara + Real Incense Pack & Registered Trademark Plaque
 * Grounded bottom-center at y = 0.
 */
export function buildMabkharaModel(
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  const root = new THREE.Group();
  const mats = createSharedMaterials(textures);
  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const unsubs: Array<() => void> = [];
  const explodables: ExplodableEntry[] = [];
  const inspectables: THREE.Object3D[] = [];

  // Part 1: Stepped Octagonal Dark-Marble Plinth (y: 0 -> 0.18)
  const plinthShape = createRegularPolygonShape(8, 1.05);
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.025,
    bevelSegments: 3,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  plinthGeo.translate(0, 0.025, 0);
  geos.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, mats.darkMarble);
  root.add(plinth);
  registerPart(
    plinth,
    {
      id: 'plinth',
      nameAr: 'قاعدة رخام أخضر داكن',
      nameEn: 'Veined Emerald-Marble Plinth',
      specAr: 'توزيع حراري آمن للأسطح الفاخرة',
      specEn: 'Heat-insulated octagonal stone plinth',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.35, 0),
  );

  // Part 2: Brushed Brass Base Collar + 4 Sculpted Feet
  const baseCollarGroup = new THREE.Group();
  const collarPoints = [
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.84, 0.16),
    new THREE.Vector2(0.86, 0.21),
    new THREE.Vector2(0.76, 0.25),
    new THREE.Vector2(0.68, 0.3),
    new THREE.Vector2(0.55, 0.34),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPoints, 40);
  geos.push(collarGeo);
  baseCollarGroup.add(new THREE.Mesh(collarGeo, mats.brushedBrass));

  const footGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.08, 16);
  geos.push(footGeo);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const foot = new THREE.Mesh(footGeo, mats.agedBronze);
    foot.position.set(Math.cos(a) * 0.72, 0.2, Math.sin(a) * 0.72);
    baseCollarGroup.add(foot);
  }
  root.add(baseCollarGroup);
  registerPart(
    baseCollarGroup,
    {
      id: 'brass-collar',
      nameAr: 'طوق النحاس المصقول',
      nameEn: 'Brushed Brass Base Collar',
      specAr: 'نحاس عالي النقاء بلمسة مصقولة',
      specEn: 'Anisotropic brushed brass pedestal ring',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.18, 0),
  );

  // Part 3: Fluted Emerald Lacquer Stem & Waist
  const stemGroup = new THREE.Group();
  const stemPoints = [
    new THREE.Vector2(0.54, 0.33),
    new THREE.Vector2(0.42, 0.48),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.37, 0.94),
    new THREE.Vector2(0.58, 1.15),
    new THREE.Vector2(0.66, 1.24),
  ];
  const stemGeo = new THREE.LatheGeometry(stemPoints, 48);
  geos.push(stemGeo);
  stemGroup.add(new THREE.Mesh(stemGeo, mats.emeraldLacquer));

  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.53, 0.36, 0),
    new THREE.Vector3(0.34, 0.72, 0),
    new THREE.Vector3(0.62, 1.2, 0),
  ]);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 20, 0.018, 8, false);
  geos.push(ribGeo);
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(ribGeo, mats.brushedBrass);
    rib.rotation.y = (i / 8) * Math.PI * 2;
    stemGroup.add(rib);
  }
  root.add(stemGroup);
  registerPart(
    stemGroup,
    {
      id: 'emerald-stem',
      nameAr: 'بدن المبخرة بالورنيش الزمردي',
      nameEn: 'Fluted Emerald-Lacquer Body',
      specAr: 'تباين ملمس ناعم مع أضلاع نحاسية ذهبية',
      specEn: 'Satin lacquer body with 8 brass ribs',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.02, 0),
  );

  // Part 4: Gold Filigree Waist Ring + Instanced Studs (24 rivets)
  const ringGroup = new THREE.Group();
  const ringGeo = new THREE.TorusGeometry(0.355, 0.036, 16, 48);
  ringGeo.rotateX(Math.PI / 2);
  ringGeo.translate(0, 0.74, 0);
  geos.push(ringGeo);
  ringGroup.add(new THREE.Mesh(ringGeo, mats.brushedBrass));

  const studGeo = new THREE.SphereGeometry(0.022, 10, 10);
  geos.push(studGeo);
  const studCount = 24;
  const studs = new THREE.InstancedMesh(studGeo, mats.agedBronze, studCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < studCount; i++) {
    const a = (i / studCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.39, 0.74, Math.sin(a) * 0.39);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    studs.setMatrixAt(i, dummy.matrix);
  }
  studs.instanceMatrix.needsUpdate = true;
  studs.computeBoundingSphere();
  ringGroup.add(studs);
  root.add(ringGroup);
  registerPart(
    ringGroup,
    {
      id: 'filigree-ring',
      nameAr: 'حزام الزخرفة الذهبية',
      nameEn: 'Gold Filigree Waist Ring',
      specAr: '٢٤ مسماراً نحاسياً منقوشاً بدقة',
      specEn: '24 instanced bronze studs on brass band',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.16, 0),
  );

  // Part 5: Hammered Brass Brazier Cup + Dual Curved Tube Handles
  const brazierGroup = new THREE.Group();
  const cupPoints = [
    new THREE.Vector2(0.01, 1.2),
    new THREE.Vector2(0.64, 1.22),
    new THREE.Vector2(0.76, 1.38),
    new THREE.Vector2(0.84, 1.56),
    new THREE.Vector2(0.78, 1.59),
    new THREE.Vector2(0.66, 1.36),
    new THREE.Vector2(0.56, 1.28),
    new THREE.Vector2(0.01, 1.28),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPoints, 48);
  geos.push(cupGeo);
  brazierGroup.add(new THREE.Mesh(cupGeo, mats.brushedBrass));

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, 1.48, 0),
    new THREE.Vector3(0.98, 1.44, 0),
    new THREE.Vector3(0.94, 1.18, 0),
    new THREE.Vector3(0.64, 1.24, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 24, 0.028, 10, false);
  geos.push(handleGeo);
  const handleR = new THREE.Mesh(handleGeo, mats.agedBronze);
  const handleL = new THREE.Mesh(handleGeo, mats.agedBronze);
  handleL.rotation.y = Math.PI;
  brazierGroup.add(handleR, handleL);

  root.add(brazierGroup);
  registerPart(
    brazierGroup,
    {
      id: 'brazier-cup',
      nameAr: 'وعاء الجمر النحاسي بمقابض جانبية',
      nameEn: 'Hammered Brass Brazier & Handles',
      specAr: 'حافة عريضة لتوزيع الهواء وحفظ الحرارة',
      specEn: 'Flared airflow brazier with twin curved handles',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.36, 0),
  );

  // Part 6: Perforated Steel Airflow Grate
  const grateGroup = new THREE.Group();
  const grateGeo = new THREE.CylinderGeometry(0.56, 0.52, 0.045, 32);
  grateGeo.translate(0, 1.34, 0);
  geos.push(grateGeo);
  grateGroup.add(new THREE.Mesh(grateGeo, mats.satinSteel));
  const barGeo = new THREE.BoxGeometry(1.04, 0.024, 0.045);
  geos.push(barGeo);
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(barGeo, mats.satinSteel);
    bar.position.y = 1.37;
    bar.rotation.y = (i / 4) * Math.PI;
    grateGroup.add(bar);
  }
  root.add(grateGroup);
  registerPart(
    grateGroup,
    {
      id: 'steel-grate',
      nameAr: 'شبكة تهوية فولاذية',
      nameEn: 'Stainless Airflow Grate',
      specAr: 'تسمح بمرور الأكسجين لاحتراق متوازن بدون دخان',
      specEn: 'Elevates embers for clean oxygen circulation',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.62, 0),
  );

  // Part 7: Glowing Palm Charcoal Bed (3 beveled organic cubes)
  const coalsGroup = new THREE.Group();
  const coalPositions: Array<[number, number, number, number, number]> = [
    [0, 1.54, 0.02, 0.34, 0.25],
    [-0.27, 1.5, -0.14, 0.29, 0.85],
    [0.26, 1.5, -0.12, 0.3, -0.62],
  ];
  coalPositions.forEach(([x, y, z, sz, rotY], idx) => {
    const cGeo = createBeveledCharcoalCube(sz, idx * 3.1 + 1.4);
    geos.push(cGeo);
    const cube = new THREE.Mesh(cGeo, mats.charcoalGlowing);
    cube.position.set(x, y, z);
    cube.rotation.set(idx * 0.14, rotY, (idx - 1) * 0.12);
    coalsGroup.add(cube);
  });
  root.add(coalsGroup);
  registerPart(
    coalsGroup,
    {
      id: 'palm-embers',
      nameAr: 'جمرات فحم النخلة النقية',
      nameEn: 'Glowing Palm Charcoal Cubes',
      specAr: 'كربون ثابت ٨٥٪ · حرارة ٧٥٠°م · رماد أقل من ٣٪',
      specEn: '85% fixed carbon · 750°C peak heat · <3% ash',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.96, 0),
  );

  // Part 8: Fragrant Oud Wood Chip resting atop the central glowing cube
  const oudShape = new THREE.Shape();
  oudShape.moveTo(-0.16, -0.05);
  oudShape.quadraticCurveTo(0, -0.09, 0.18, -0.03);
  oudShape.quadraticCurveTo(0.21, 0.03, 0.12, 0.07);
  oudShape.quadraticCurveTo(-0.04, 0.09, -0.17, 0.04);
  oudShape.closePath();
  const oudGeo = new THREE.ExtrudeGeometry(oudShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  oudGeo.center();
  oudGeo.rotateX(Math.PI / 2);
  geos.push(oudGeo);
  const oudChip = new THREE.Mesh(oudGeo, mats.oudWood);
  oudChip.position.set(0.01, 1.74, 0.03);
  oudChip.rotation.set(0.12, 0.45, -0.08);
  root.add(oudChip);
  registerPart(
    oudChip,
    {
      id: 'oud-chip',
      nameAr: 'كسرة عود طبيعي فاخر',
      nameEn: 'Natural Agarwood (Oud) Chip',
      specAr: 'احتراق نظيف بلا رائحة دخيلة يبرز نقاء العود',
      specEn: 'Odorless charcoal preserves pure oud aroma',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 1.32, 0),
  );

  // Part 9: Pierced Brass Crown Dome Lid & Finial
  const domeGroup = new THREE.Group();
  const domeRimGeo = new THREE.TorusGeometry(0.76, 0.032, 14, 48);
  domeRimGeo.rotateX(Math.PI / 2);
  domeRimGeo.translate(0, 1.62, 0);
  geos.push(domeRimGeo);
  domeGroup.add(new THREE.Mesh(domeRimGeo, mats.brushedBrass));

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, 1.62, 0),
    new THREE.Vector3(0.62, 2.02, 0),
    new THREE.Vector3(0.28, 2.34, 0),
    new THREE.Vector3(0.05, 2.48, 0),
  ]);
  const archGeo = new THREE.TubeGeometry(archCurve, 22, 0.022, 8, false);
  geos.push(archGeo);
  for (let i = 0; i < 8; i++) {
    const arch = new THREE.Mesh(archGeo, mats.brushedBrass);
    arch.rotation.y = (i / 8) * Math.PI * 2;
    domeGroup.add(arch);
  }
  const midCrownGeo = new THREE.TorusGeometry(0.55, 0.018, 10, 36);
  midCrownGeo.rotateX(Math.PI / 2);
  midCrownGeo.translate(0, 2.06, 0);
  geos.push(midCrownGeo);
  domeGroup.add(new THREE.Mesh(midCrownGeo, mats.agedBronze));

  const finialPts = [
    new THREE.Vector2(0.01, 2.45),
    new THREE.Vector2(0.11, 2.48),
    new THREE.Vector2(0.06, 2.58),
    new THREE.Vector2(0.09, 2.66),
    new THREE.Vector2(0.02, 2.82),
    new THREE.Vector2(0.001, 2.9),
  ];
  const finialGeo = new THREE.LatheGeometry(finialPts, 24);
  geos.push(finialGeo);
  domeGroup.add(new THREE.Mesh(finialGeo, mats.brushedBrass));

  root.add(domeGroup);
  registerPart(
    domeGroup,
    {
      id: 'crown-dome',
      nameAr: 'قبة التاج النحاسية المفرّغة',
      nameEn: 'Pierced Brass Crown Dome',
      specAr: 'قبة تهوية هندسية تحمي الجمر وتنشر العطر',
      specEn: '8-ribbed architectural filigree dome & spire',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 1.72, 0),
  );

  // Part 10: Authentic 3D Al Nakhla Incense Charcoal Pack (80 Discs) beside the Mabkhara
  const incenseMain = media.incensePhotos[0];
  const incenseDetails = media.incensePhotos[1] ?? incenseMain;
  const incensePack = createRetailProductBox(
    0.88,
    0.88,
    0.3,
    incenseMain.entry,
    incenseDetails.entry,
    mats,
    geos,
    extraMats,
  );
  incensePack.position.set(1.52, 0, 0.28);
  incensePack.rotation.y = -0.45;
  root.add(incensePack);
  registerPart(
    incensePack,
    {
      id: 'mabkhara-incense-pack',
      nameAr: 'عبوة فحم النخلة للبخور — 80 قرصاً',
      nameEn: 'Al Nakhla Incense Charcoal — 80 Discs',
      specAr: 'سريع الاشتعال ومخصص للمباخر والعود الأصيل',
      specEn: 'Quick-light 80-disc pack designed for oud & incense burners',
      imageSrc: incenseMain.src,
      badgeAr: 'المنتج الأصلي',
      badgeEn: 'Authentic Pack',
      linkTo: '/products/al-nakhla-coal',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0.55, 0.2, 0.25),
  );

  // Part 11: Official Palm Charcoal Registered Trademark Brass Desk Plaque
  const primaryTm = media.trademarks[0];
  const tmPlaque = createDeskTrademarkPlaque(0.72, 0.72, primaryTm.entry, mats, geos, extraMats, unsubs);
  tmPlaque.position.set(-1.42, 0, 0.42);
  tmPlaque.rotation.y = 0.42;
  root.add(tmPlaque);
  registerPart(
    tmPlaque,
    {
      id: 'mabkhara-trademark',
      nameAr: `علامة ${primaryTm.nameAr} المسجلة`,
      nameEn: `${primaryTm.nameEn} Registered Trademark`,
      specAr: `رقم التسجيل: ${primaryTm.registrationNo} · المملكة العربية السعودية`,
      specEn: `SAIP Registration #${primaryTm.registrationNo} · Saudi Arabia`,
      imageSrc: primaryTm.src,
      badgeAr: `#${primaryTm.registrationNo}`,
      badgeEn: `#${primaryTm.registrationNo}`,
      linkTo: '/trademarks',
    },
    inspectables,
    explodables,
    new THREE.Vector3(-0.55, 0.2, 0.35),
  );

  return {
    id: 'mabkhara',
    root,
    explodables,
    emberMaterials: [mats.charcoalGlowing],
    emberOrigin: new THREE.Vector3(0, 1.66, 0),
    emberSpread: 0.42,
    inspectables,
    dispose: () => {
      unsubs.forEach((fn) => fn());
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      mats.dispose();
    },
  };
}

/**
 * MODEL 3: Natural Coconut Hookah Charcoal Cubes Pyramid + Real 1kg Original Pack & Trademark
 * Grounded bottom-center at y = 0.
 */
export function buildHookahModel(
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  const root = new THREE.Group();
  const mats = createSharedMaterials(textures);
  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const unsubs: Array<() => void> = [];
  const explodables: ExplodableEntry[] = [];
  const inspectables: THREE.Object3D[] = [];

  // Part 1: Flared Hammered Bronze Serving Tray (y: 0 -> 0.16)
  const trayPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(1.18, 0.0),
    new THREE.Vector2(1.36, 0.09),
    new THREE.Vector2(1.48, 0.17),
    new THREE.Vector2(1.42, 0.19),
    new THREE.Vector2(1.26, 0.09),
    new THREE.Vector2(1.14, 0.055),
    new THREE.Vector2(0.01, 0.055),
  ];
  const trayGeo = new THREE.LatheGeometry(trayPts, 56);
  geos.push(trayGeo);
  const tray = new THREE.Mesh(trayGeo, mats.agedBronze);
  root.add(tray);
  registerPart(
    tray,
    {
      id: 'bronze-tray',
      nameAr: 'صينية التقديم البرونزية',
      nameEn: 'Hammered Bronze Serving Tray',
      specAr: 'حافة مرفوعة لعزل الحرارة وسهولة الحمل',
      specEn: 'Flared brushed bronze tray with heat rim',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.3, 0),
  );

  // Part 2: Hexagonal Matte Basalt Heat Slate
  const slateShape = createRegularPolygonShape(6, 0.96);
  const slateGeo = new THREE.ExtrudeGeometry(slateShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  slateGeo.rotateX(-Math.PI / 2);
  slateGeo.translate(0, 0.075, 0);
  geos.push(slateGeo);
  const slate = new THREE.Mesh(slateGeo, mats.matteBasalt);
  root.add(slate);
  registerPart(
    slate,
    {
      id: 'basalt-slate',
      nameAr: 'لوح البازلت المقاوم للحرارة',
      nameEn: 'Heat-Resistant Basalt Slate',
      specAr: 'سطح مسامي مطفي مقاوم لأعلى درجات الجمر',
      specEn: 'High-roughness volcanic basalt hearth pad',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.05, 0),
  );

  // Part 3: Official Palm Charcoal Trademark Plaque at Front-Right
  const primaryTm = media.trademarks[0];
  const tmPlaque = createDeskTrademarkPlaque(0.64, 0.64, primaryTm.entry, mats, geos, extraMats, unsubs);
  tmPlaque.position.set(1.42, 0, 0.82);
  tmPlaque.rotation.y = -0.52;
  root.add(tmPlaque);
  registerPart(
    tmPlaque,
    {
      id: 'hookah-trademark',
      nameAr: `علامة ${primaryTm.nameAr} المسجلة`,
      nameEn: `${primaryTm.nameEn} Registered Trademark`,
      specAr: `رقم التسجيل: ${primaryTm.registrationNo} · ١٠٠٪ قشر جوز هند طبيعي`,
      specEn: `SAIP #${primaryTm.registrationNo} · 100% natural coconut shell`,
      imageSrc: primaryTm.src,
      badgeAr: `#${primaryTm.registrationNo}`,
      badgeEn: `#${primaryTm.registrationNo}`,
      linkTo: '/trademarks',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0.45, 0.15, 0.48),
  );

  // Part 4: Bottom Layer — 3 Precision 26mm Coconut Charcoal Cubes
  const baseLayer = new THREE.Group();
  const cubeSize = 0.48;
  const baseOffsets: Array<[number, number, number]> = [
    [-0.31, 0.41, 0.22],
    [0.31, 0.41, 0.2],
    [0.0, 0.41, -0.32],
  ];
  baseOffsets.forEach(([x, y, z], i) => {
    const g = createBeveledCharcoalCube(cubeSize, i * 4.7 + 0.5);
    geos.push(g);
    const m = new THREE.Mesh(g, mats.charcoalGlowing);
    m.position.set(x, y, z);
    m.rotation.y = (i - 1) * 0.28;
    baseLayer.add(m);
  });
  root.add(baseLayer);
  registerPart(
    baseLayer,
    {
      id: 'cubes-base',
      nameAr: 'طبقة مكعبات جوز الهند ٢٦ مم',
      nameEn: '26mm Natural Coconut Cubes (Base)',
      specAr: 'كربون ٩٠٪ · رماد أبيض أقل من ١٫٥٪',
      specEn: '90% carbon · <1.5% white ash · 90+ min burn',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.35, 0),
  );

  // Part 5: Crown Cube (top of pyramid)
  const crownGeo = createBeveledCharcoalCube(cubeSize * 1.02, 12.3);
  geos.push(crownGeo);
  const crownCube = new THREE.Mesh(crownGeo, mats.charcoalGlowing);
  crownCube.position.set(0, 0.89, 0.02);
  crownCube.rotation.set(0.05, Math.PI / 4, -0.04);
  root.add(crownCube);
  registerPart(
    crownCube,
    {
      id: 'cube-crown',
      nameAr: 'المكعب القياسي — فحص الكثافة',
      nameEn: 'Hero 26mm Cube — High-Density Core',
      specAr: 'مقاومة ضغط عالية ٤٢ MPa لا يتفتت أثناء الجلسة',
      specEn: '42 MPa crush strength — zero cracking',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.92, 0),
  );

  // Part 6: Forged Satin-Steel Charcoal Tongs
  const tongsGroup = new THREE.Group();
  const arm1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.98, 0.23, 0.52),
    new THREE.Vector3(-0.92, 0.2, 0.04),
    new THREE.Vector3(-0.76, 0.16, -0.45),
    new THREE.Vector3(-0.62, 0.13, -0.78),
  ]);
  const arm2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.98, 0.23, 0.52),
    new THREE.Vector3(-1.04, 0.22, 0.04),
    new THREE.Vector3(-0.92, 0.18, -0.46),
    new THREE.Vector3(-0.76, 0.14, -0.79),
  ]);
  const arm1Geo = new THREE.TubeGeometry(arm1Curve, 24, 0.022, 8, false);
  const arm2Geo = new THREE.TubeGeometry(arm2Curve, 24, 0.022, 8, false);
  const pivotGeo = new THREE.SphereGeometry(0.042, 14, 14);
  geos.push(arm1Geo, arm2Geo, pivotGeo);
  tongsGroup.add(new THREE.Mesh(arm1Geo, mats.satinSteel));
  tongsGroup.add(new THREE.Mesh(arm2Geo, mats.satinSteel));
  const pivot = new THREE.Mesh(pivotGeo, mats.brushedBrass);
  pivot.position.set(-0.98, 0.23, 0.52);
  tongsGroup.add(pivot);
  root.add(tongsGroup);
  registerPart(
    tongsGroup,
    {
      id: 'steel-tongs',
      nameAr: 'ملقط فحم من الفولاذ المصقول',
      nameEn: 'Forged Satin-Steel Tongs',
      specAr: 'ذراعان متوازنان بمفصل نحاسي ذهبي',
      specEn: 'Anisotropic steel arms with brass hinge',
    },
    inspectables,
    explodables,
    new THREE.Vector3(-0.65, 0.35, 0.2),
  );

  // Part 7: Brass Heat-Management Vent Ring
  const hmdGroup = new THREE.Group();
  const hmdPts = [
    new THREE.Vector2(0.84, 0.18),
    new THREE.Vector2(0.88, 0.2),
    new THREE.Vector2(0.88, 0.34),
    new THREE.Vector2(0.82, 0.36),
    new THREE.Vector2(0.82, 0.2),
  ];
  const hmdGeo = new THREE.LatheGeometry(hmdPts, 48);
  geos.push(hmdGeo);
  hmdGroup.add(new THREE.Mesh(hmdGeo, mats.brushedBrass));
  root.add(hmdGroup);
  registerPart(
    hmdGroup,
    {
      id: 'heat-ring',
      nameAr: 'طوق تنظيم الحرارة النحاسي',
      nameEn: 'Brass Heat-Management Ring',
      specAr: 'يحفظ استقرار درجة الحرارة لأكثر من ٩٠ دقيقة',
      specEn: 'Stabilizes ember heat across 90+ minutes',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 1.38, 0),
  );

  // Part 8: Real-Textured 3D Original Al Nakhla 1kg Coconut Pack standing behind-left
  const coconutMain = media.coconutPosters[0];
  const coconutHookah = media.coconutPosters[1] ?? coconutMain;
  const coconutPack = createRetailProductBox(
    0.96,
    1.28,
    0.34,
    coconutMain.entry,
    coconutHookah.entry,
    mats,
    geos,
    extraMats,
  );
  coconutPack.position.set(-1.38, 0, -1.05);
  coconutPack.rotation.y = 0.42;
  root.add(coconutPack);
  registerPart(
    coconutPack,
    {
      id: 'hookah-coconut-pack',
      nameAr: coconutMain.poster.labelAr,
      nameEn: coconutMain.poster.labelEn,
      specAr: coconutMain.poster.descAr,
      specEn: coconutMain.poster.descEn,
      imageSrc: coconutMain.poster.src,
      badgeAr: '1 كجم · الأصلي',
      badgeEn: '1 kg · Original',
      linkTo: '/products/coconut',
    },
    inspectables,
    explodables,
    new THREE.Vector3(-0.62, 0.32, -0.52),
  );

  return {
    id: 'hookah',
    root,
    explodables,
    emberMaterials: [mats.charcoalGlowing],
    emberOrigin: new THREE.Vector3(0, 1.05, 0),
    emberSpread: 0.55,
    inspectables,
    dispose: () => {
      unsubs.forEach((fn) => fn());
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      mats.dispose();
    },
  };
}

/**
 * MODEL 4: Luxury Export Presentation Box & Hexagonal Briquettes
 * Upgraded with real Al Nakhla packaging inlay on lid + all 5 Official Trademarks inlaid on front fascia.
 */
export function buildExportBoxModel(
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  const root = new THREE.Group();
  const mats = createSharedMaterials(textures);
  const geos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const unsubs: Array<() => void> = [];
  const explodables: ExplodableEntry[] = [];
  const inspectables: THREE.Object3D[] = [];

  const boxLidMat = new THREE.MeshPhysicalMaterial({
    map: textures.boxLidAlbedo,
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  extraMats.push(boxLidMat);

  // Part 1: Matte Emerald-Noir Outer Presentation Box Base (y: 0 -> 0.56)
  const baseGroup = new THREE.Group();
  const baseFloorGeo = new THREE.BoxGeometry(2.16, 0.08, 1.65);
  baseFloorGeo.translate(0, 0.04, 0);
  const wallFrontGeo = new THREE.BoxGeometry(2.16, 0.54, 0.07);
  const wallSideGeo = new THREE.BoxGeometry(0.07, 0.54, 1.65);
  geos.push(baseFloorGeo, wallFrontGeo, wallSideGeo);

  baseGroup.add(new THREE.Mesh(baseFloorGeo, mats.emeraldLacquer));
  const wf = new THREE.Mesh(wallFrontGeo, mats.emeraldLacquer);
  wf.position.set(0, 0.27, 0.79);
  const wb = new THREE.Mesh(wallFrontGeo, mats.emeraldLacquer);
  wb.position.set(0, 0.27, -0.79);
  const wl = new THREE.Mesh(wallSideGeo, mats.emeraldLacquer);
  wl.position.set(-1.045, 0.27, 0);
  const wr = new THREE.Mesh(wallSideGeo, mats.emeraldLacquer);
  wr.position.set(1.045, 0.27, 0);
  baseGroup.add(wf, wb, wl, wr);
  root.add(baseGroup);
  registerPart(
    baseGroup,
    {
      id: 'export-base',
      nameAr: 'صندوق التصدير الفاخر المقاوم للرطوبة',
      nameEn: 'Moisture-Sealed Export Box Base',
      specAr: 'تصميم صلب مخصص للتصدير والضيافة الفاخرة',
      specEn: 'Rigid export carton engineered for sea & air freight',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.25, 0),
  );

  // Part 2: 4 Brushed-Brass Corner Guards
  const cornersGroup = new THREE.Group();
  const cornerGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14);
  geos.push(cornerGeo);
  const cornerCoords: Array<[number, number]> = [
    [-1.03, -0.78],
    [1.03, -0.78],
    [-1.03, 0.78],
    [1.03, 0.78],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const c = new THREE.Mesh(cornerGeo, mats.brushedBrass);
    c.position.set(cx, 0.28, cz);
    cornersGroup.add(c);
  });
  root.add(cornersGroup);
  registerPart(
    cornersGroup,
    {
      id: 'brass-corners',
      nameAr: 'حماية الزوايا النحاسية الذهبية',
      nameEn: 'Brushed-Brass Corner Reinforcements',
      specAr: 'دعامات معدنية تحمي العبوة أثناء التكديس',
      specEn: 'Precision metallic clasps for stacking durability',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, -0.1, 0),
  );

  // Part 3: Gold-Foil Inner Collar Trim
  const collarGroup = new THREE.Group();
  const trimXGeo = new THREE.BoxGeometry(2.04, 0.12, 0.03);
  const trimZGeo = new THREE.BoxGeometry(0.03, 0.12, 1.54);
  geos.push(trimXGeo, trimZGeo);
  const tf = new THREE.Mesh(trimXGeo, mats.brushedBrass);
  tf.position.set(0, 0.55, 0.75);
  const tb = new THREE.Mesh(trimXGeo, mats.brushedBrass);
  tb.position.set(0, 0.55, -0.75);
  const tl = new THREE.Mesh(trimZGeo, mats.brushedBrass);
  tl.position.set(-1.0, 0.55, 0);
  const tr = new THREE.Mesh(trimZGeo, mats.brushedBrass);
  tr.position.set(1.0, 0.55, 0);
  collarGroup.add(tf, tb, tl, tr);
  root.add(collarGroup);
  registerPart(
    collarGroup,
    {
      id: 'gold-collar',
      nameAr: 'إطار العنق الذهبي الداخلي',
      nameEn: 'Gold-Foil Inner Collar Frame',
      specAr: 'إحكام إغلاق يحفظ الرطوبة أقل من ٦٪',
      specEn: 'Precision collar locking moisture under 6%',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.22, 0),
  );

  // Part 4: Row of 4 Hollow-Core Hexagonal Compressed Briquettes
  const briquettesGroup = new THREE.Group();
  const hexShape = createRegularPolygonShape(6, 0.2);
  const holePath = new THREE.Path();
  holePath.absarc(0, 0, 0.055, 0, Math.PI * 2, true);
  hexShape.holes.push(holePath);
  const hexGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.018,
    bevelSegments: 2,
  });
  hexGeo.center();
  geos.push(hexGeo);

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(hexGeo, mats.charcoalGlowing);
    log.position.set(-0.69 + i * 0.46, 0.32, 0);
    log.rotation.z = (i % 2) * 0.08;
    briquettesGroup.add(log);
  }
  root.add(briquettesGroup);
  registerPart(
    briquettesGroup,
    {
      id: 'hex-briquettes',
      nameAr: 'قوالب الفحم السداسي المضغوط',
      nameEn: 'Hollow-Core Hexagonal Briquettes',
      specAr: 'قناة هواء مركزية لاحتراق +٤ ساعات بحرارة ٧٥٠°م',
      specEn: 'Central airflow core · 4+ hour burn · 750°C',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 0.68, 0),
  );

  // Part 5: Embossed Luxury Presentation Lid with Real Al Nakhla Product Artwork Inlay
  const lidGroup = new THREE.Group();
  const lidTopGeo = new THREE.BoxGeometry(2.2, 0.14, 1.69);
  geos.push(lidTopGeo);
  const lidMesh = new THREE.Mesh(lidTopGeo, [
    mats.emeraldLacquer,
    mats.emeraldLacquer,
    boxLidMat,
    mats.emeraldLacquer,
    mats.emeraldLacquer,
    mats.emeraldLacquer,
  ]);
  lidMesh.position.set(0, 0.68, 0);
  lidGroup.add(lidMesh);

  // Real product artwork brass-framed medallion inlaid onto the top lid
  const coconutMain = media.coconutPosters[0];
  const lidFrameGeo = new THREE.BoxGeometry(0.92, 0.025, 1.2);
  geos.push(lidFrameGeo);
  const lidFrame = new THREE.Mesh(lidFrameGeo, mats.brushedBrass);
  lidFrame.position.set(0, 0.755, 0);
  lidGroup.add(lidFrame);

  const lidArtGeo = new THREE.PlaneGeometry(0.84, 1.12);
  lidArtGeo.rotateX(-Math.PI / 2);
  geos.push(lidArtGeo);
  const lidArtMat = createArtworkMaterial(coconutMain.entry, extraMats, { emissiveBoost: 0.22 });
  const lidArtMesh = new THREE.Mesh(lidArtGeo, lidArtMat);
  lidArtMesh.position.set(0, 0.77, 0);
  lidGroup.add(lidArtMesh);

  root.add(lidGroup);
  registerPart(
    lidGroup,
    {
      id: 'branded-lid',
      nameAr: 'غطاء العرض بصورة فحم النخلة الأصلي',
      nameEn: 'Branded Presentation Lid — Original Al Nakhla',
      specAr: 'تخصيص العلامة التجارية للتصدير العالمي والضيافة',
      specEn: 'Export presentation lid showcasing authentic Al Nakhla artwork',
      imageSrc: coconutMain.poster.src,
      badgeAr: 'تصدير معتمد',
      badgeEn: 'Export Grade',
      linkTo: '/products/coconut',
    },
    inspectables,
    explodables,
    new THREE.Vector3(0, 1.48, -0.15),
  );

  // Part 6: Front Fascia Showcase — All 5 Official Registered Trademark Emblems inlaid in Brass
  const badgeW = 0.28;
  const badgeH = 0.28;
  const spacing = 0.36;
  const startX = -((media.trademarks.length - 1) * spacing) / 2;

  media.trademarks.forEach((tm, idx) => {
    const emblemGroup = new THREE.Group();
    const bx = startX + idx * spacing;

    const rimGeo = new THREE.BoxGeometry(badgeW + 0.03, badgeH + 0.03, 0.028);
    const backingGeo = new THREE.BoxGeometry(badgeW, badgeH, 0.012);
    const artGeo = new THREE.PlaneGeometry(1, 1);
    geos.push(rimGeo, backingGeo, artGeo);

    const rim = new THREE.Mesh(rimGeo, mats.brushedBrass);
    const backing = new THREE.Mesh(backingGeo, mats.ivoryCard);
    backing.position.z = 0.012;

    const artMat = createArtworkMaterial(tm.entry, extraMats, {
      transparent: true,
      emissiveBoost: 0.14,
    });
    const artMesh = new THREE.Mesh(artGeo, artMat);
    artMesh.position.z = 0.022;
    unsubs.push(fitPlaneToMediaEntry(artMesh, tm.entry, badgeW - 0.03, badgeH - 0.03));

    emblemGroup.add(rim, backing, artMesh);
    emblemGroup.position.set(bx, 0.28, 0.835);
    root.add(emblemGroup);

    registerPart(
      emblemGroup,
      {
        id: `export-tm-${tm.id}`,
        nameAr: `علامة ${tm.nameAr} المسجلة`,
        nameEn: `${tm.nameEn} Registered Trademark`,
        specAr: `رقم التسجيل: ${tm.registrationNo} · ${tm.niceClass}`,
        specEn: `SAIP Reg. #${tm.registrationNo} · Nice Class 4`,
        imageSrc: tm.src,
        badgeAr: `#${tm.registrationNo}`,
        badgeEn: `#${tm.registrationNo}`,
        linkTo: '/trademarks',
      },
      inspectables,
      explodables,
      new THREE.Vector3((idx - 2) * 0.14, 0.35, 0.62),
    );
  });

  return {
    id: 'exportBox',
    root,
    explodables,
    emberMaterials: [mats.charcoalGlowing],
    emberOrigin: new THREE.Vector3(0, 0.58, 0),
    emberSpread: 0.82,
    inspectables,
    dispose: () => {
      unsubs.forEach((fn) => fn());
      geos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
      mats.dispose();
    },
  };
}

export function buildShowroomModel(
  id: ShowroomModelId,
  textures: ProceduralTextureSet,
  media: ShowroomMediaTextures,
): BuiltShowroomModel {
  if (id === 'gallery') return buildGalleryPavilionModel(textures, media);
  if (id === 'productsWall') return buildProductsWallModel(textures, media);
  if (id === 'hookah') return buildHookahModel(textures, media);
  if (id === 'exportBox') return buildExportBoxModel(textures, media);
  return buildMabkharaModel(textures, media);
}
