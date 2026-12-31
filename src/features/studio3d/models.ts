/**
 * Composite procedural 3D models (3–12 distinct parts each) for the Palm Charcoal 3D Studio.
 * Every hero prop pivots at bottom-center flush with y = 0 (pedestal top surface).
 */
import * as THREE from 'three';
import type { CharcoalPbrMaps, PackagingMaps, PedestalMaps } from './proceduralTextures';

/** Deterministic rounded cube built via ExtrudeGeometry with smooth bevels & organic surface relief. */
function createBeveledCubeGeometry(size: number, bevel: number, roughnessNoise: number): THREE.BufferGeometry {
  const half = (size - bevel * 2) / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, -half);
  shape.lineTo(half, -half);
  shape.lineTo(half, half);
  shape.lineTo(-half, half);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 4,
  });
  geo.center();

  // Subtle organic irregularity so it reads like real pressed coconut shell charcoal.
  if (roughnessNoise > 0) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const wobble =
        Math.sin(vx * 11.7 + vy * 7.3) * Math.cos(vz * 13.1) * roughnessNoise +
        Math.sin(vy * 19.3 - vz * 15.7) * roughnessNoise * 0.45;
      pos.setXYZ(i, vx + wobble * Math.sign(vx || 1), vy + wobble * 0.8 * Math.sign(vy || 1), vz + wobble * Math.sign(vz || 1));
    }
    geo.computeVertexNormals();
  }

  // Box-projected UVs so every face displays sharp pore/crack detail cleanly.
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);
  const invSize = 1 / size;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = x * invSize + 0.5;
      v = z * invSize + 0.5;
    } else if (nx >= ny && nx >= nz) {
      u = z * invSize + 0.5;
      v = y * invSize + 0.5;
    } else {
      u = x * invSize + 0.5;
      v = y * invSize + 0.5;
    }
    uvs[i * 2] = Math.max(0, Math.min(1, u));
    uvs[i * 2 + 1] = Math.max(0, Math.min(1, v));
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export interface CharcoalCubeAssembly {
  group: THREE.Group;
  cubeShell: THREE.Mesh;
  emberCore: THREE.Mesh;
  ashCap: THREE.Mesh;
  cubeMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  ashMat: THREE.MeshStandardMaterial;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

export function buildCharcoalCubeGroup(
  charcoalMaps: CharcoalPbrMaps,
  shadowDisc: THREE.CanvasTexture,
  castShadow: boolean,
): CharcoalCubeAssembly {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  const cubeSize = 0.78;
  const cubeGeo = createBeveledCubeGeometry(cubeSize, 0.065, 0.009);
  const cubeMat = new THREE.MeshStandardMaterial({
    map: charcoalMaps.albedo,
    bumpMap: charcoalMaps.bump,
    bumpScale: 0.024,
    roughnessMap: charcoalMaps.roughness,
    roughness: 0.96,
    metalness: 0.06,
    emissive: new THREE.Color(0xff6b24),
    emissiveMap: charcoalMaps.ember,
    emissiveIntensity: 0,
  });
  const cubeShell = new THREE.Mesh(cubeGeo, cubeMat);
  cubeShell.position.y = cubeSize / 2;
  cubeShell.castShadow = castShadow;
  cubeShell.receiveShadow = true;
  group.add(cubeShell);
  disposables.push(cubeGeo, cubeMat);

  // Inner glowing cracked ember heart revealed during Exploded mode
  const coreGeo = createBeveledCubeGeometry(cubeSize * 0.62, 0.08, 0.012);
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x2a0c04),
    emissive: new THREE.Color(0xff6f1c),
    emissiveMap: charcoalMaps.ember,
    emissiveIntensity: 0.45,
    roughness: 0.72,
    metalness: 0.04,
  });
  const emberCore = new THREE.Mesh(coreGeo, coreMat);
  emberCore.position.y = cubeSize / 2;
  group.add(emberCore);
  disposables.push(coreGeo, coreMat);

  // Subtle mineral ash veil sitting closely over the pressed cube faces
  const ashGeo = createBeveledCubeGeometry(cubeSize * 1.008, 0.066, 0.005);
  const ashMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xcfcac0),
    alphaMap: charcoalMaps.ashAlpha,
    transparent: true,
    opacity: 0,
    roughness: 0.99,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ashCap = new THREE.Mesh(ashGeo, ashMat);
  ashCap.position.y = cubeSize / 2;
  group.add(ashCap);
  disposables.push(ashGeo, ashMat);

  // Secondary companion coconut-charcoal shards grounded around the cube base
  const shardGeo = createBeveledCubeGeometry(0.16, 0.025, 0.014);
  const shardMat = new THREE.MeshStandardMaterial({
    map: charcoalMaps.albedo,
    bumpMap: charcoalMaps.bump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.04,
  });
  const shardSpecs: Array<[number, number, number, number, number]> = [
    [-0.50, 0.06, 0.34, 0.42, 0.85],
    [0.44, 0.045, 0.42, -0.55, 0.68],
    [-0.38, 0.05, -0.44, 1.12, 0.72],
  ];
  for (const [sx, sy, sz, rotY, sc] of shardSpecs) {
    const m = new THREE.Mesh(shardGeo, shardMat);
    m.position.set(sx, sy, sz);
    m.rotation.set(0.12, rotY, -0.08);
    m.scale.set(sc * 1.25, sc * 0.78, sc);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    group.add(m);
  }
  disposables.push(shardGeo, shardMat);

  // Contact shadow disc
  const shdGeo = new THREE.PlaneGeometry(1.75, 1.75);
  const shdMat = new THREE.MeshBasicMaterial({
    map: shadowDisc,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const shd = new THREE.Mesh(shdGeo, shdMat);
  shd.rotation.x = -Math.PI / 2;
  shd.position.y = 0.008;
  group.add(shd);
  disposables.push(shdGeo, shdMat);

  return { group, cubeShell, emberCore, ashCap, cubeMat, coreMat, ashMat, disposables };
}

export interface PackagingAssembly {
  group: THREE.Group;
  lidPivot: THREE.Group;
  foilPouch: THREE.Mesh;
  innerCubes: THREE.InstancedMesh;
  goldCollar: THREE.Mesh;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

export function buildPackagingGroup(
  packMaps: PackagingMaps,
  charcoalMaps: CharcoalPbrMaps,
  shadowDisc: THREE.CanvasTexture,
  castShadow: boolean,
): PackagingAssembly {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  const W = 1.06;
  const H = 1.56;
  const D = 0.56;

  // 1. Main printed luxury carton body (6 faces: +X, -X, +Y, -Y, +Z, -Z)
  const bodyGeo = new THREE.BoxGeometry(W, H, D);
  const sideMat = new THREE.MeshStandardMaterial({
    map: packMaps.sideAlbedo,
    roughness: 0.80,
    metalness: 0.10,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: packMaps.frontAlbedo,
    metalnessMap: packMaps.frontMetalness,
    metalness: 0.88,
    roughness: 0.56,
  });
  const topBottomMat = new THREE.MeshStandardMaterial({
    map: packMaps.topAlbedo,
    roughness: 0.82,
    metalness: 0.12,
  });
  const body = new THREE.Mesh(bodyGeo, [sideMat, sideMat, topBottomMat, topBottomMat, frontMat, frontMat]);
  body.position.y = H / 2;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);
  disposables.push(bodyGeo, sideMat, frontMat, topBottomMat);

  // 2. Brushed antique gold base plinth trim flush near carton foot (keeps 1 KG NET crisp)
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xcfa64c),
    metalness: 0.94,
    roughness: 0.24,
    anisotropy: 0.72,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  });
  const collarGeo = new THREE.BoxGeometry(W + 0.02, 0.044, D + 0.02);
  const goldCollar = new THREE.Mesh(collarGeo, brassMat);
  goldCollar.position.y = 0.026;
  goldCollar.castShadow = castShadow;
  group.add(goldCollar);
  disposables.push(collarGeo, brassMat);

  // 3. Corner brass emblem studs on the front face
  const studGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 16);
  studGeo.rotateX(Math.PI / 2);
  const studOffsets: Array<[number, number]> = [
    [-W * 0.41, H * 0.92],
    [W * 0.41, H * 0.92],
    [-W * 0.41, H * 0.16],
    [W * 0.41, H * 0.16],
  ];
  for (const [sx, sy] of studOffsets) {
    const stud = new THREE.Mesh(studGeo, brassMat);
    stud.position.set(sx, sy, D / 2 + 0.005);
    group.add(stud);
  }
  disposables.push(studGeo);

  // 4. Hinged top lid flap (swings open cleanly in Exploded mode)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H, -D / 2);
  const lidGeo = new THREE.BoxGeometry(W + 0.012, 0.032, D + 0.012);
  const lid = new THREE.Mesh(lidGeo, topBottomMat);
  lid.position.set(0, 0.016, D / 2);
  lid.castShadow = castShadow;
  lidPivot.add(lid);

  const lipGeo = new THREE.BoxGeometry(W * 0.44, 0.018, 0.06);
  const lip = new THREE.Mesh(lipGeo, brassMat);
  lip.position.set(0, 0.02, D + 0.012);
  lidPivot.add(lip);
  group.add(lidPivot);
  disposables.push(lidGeo, lipGeo);

  // 5. Inner brushed champagne-foil protective pouch (lifts out during Exploded mode)
  const pouchPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.30, 0.02),
    new THREE.Vector2(0.35, 0.14),
    new THREE.Vector2(0.32, 0.42),
    new THREE.Vector2(0.24, 0.54),
    new THREE.Vector2(0.0, 0.56),
  ];
  const pouchGeo = new THREE.LatheGeometry(pouchPts, 24);
  pouchGeo.scale(1.12, 1.0, 0.54);
  const pouchMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x9a8969),
    metalness: 0.78,
    roughness: 0.42,
    envMapIntensity: 0.72,
  });
  const foilPouch = new THREE.Mesh(pouchGeo, pouchMat);
  foilPouch.position.y = 0.88;
  foilPouch.visible = false;
  group.add(foilPouch);
  disposables.push(pouchGeo, pouchMat);

  // 6. Instanced mini coconut charcoal cubes stacked neatly inside (visible when exploded)
  const miniGeo = createBeveledCubeGeometry(0.185, 0.022, 0.004);
  const miniMat = new THREE.MeshStandardMaterial({
    map: charcoalMaps.albedo,
    bumpMap: charcoalMaps.bump,
    bumpScale: 0.012,
    roughness: 0.90,
    metalness: 0.05,
  });
  const innerCubes = new THREE.InstancedMesh(miniGeo, miniMat, 8);
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let iy = 0; iy < 2; iy++) {
    for (let ix = 0; ix < 2; ix++) {
      for (let iz = 0; iz < 2; iz++) {
        dummy.position.set((ix - 0.5) * 0.22, 0.14 + iy * 0.21, (iz - 0.5) * 0.22);
        dummy.rotation.set(0, (k * 0.18) % Math.PI, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        innerCubes.setMatrixAt(k++, dummy.matrix);
      }
    }
  }
  innerCubes.instanceMatrix.needsUpdate = true;
  innerCubes.computeBoundingSphere();
  innerCubes.position.y = 0.92;
  innerCubes.visible = false;
  group.add(innerCubes);
  disposables.push(miniGeo, miniMat);

  // 7. Grounded contact shadow disc
  const shdGeo = new THREE.PlaneGeometry(2.15, 1.45);
  const shdMat = new THREE.MeshBasicMaterial({
    map: shadowDisc,
    transparent: true,
    depthWrite: false,
    opacity: 0.8,
  });
  const shd = new THREE.Mesh(shdGeo, shdMat);
  shd.rotation.x = -Math.PI / 2;
  shd.position.y = 0.008;
  group.add(shd);
  disposables.push(shdGeo, shdMat);

  return { group, lidPivot, foilPouch, innerCubes, goldCollar, disposables };
}

export interface PedestalAssembly {
  group: THREE.Group;
  brassRing: THREE.Mesh;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

export function buildPedestalGroup(pedestalMaps: PedestalMaps, castShadow: boolean): PedestalAssembly {
  const group = new THREE.Group();
  const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  // Stepped dark basalt cylindrical dais rim (top surface sits precisely at y = 0)
  const profile = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(2.42, -0.34),
    new THREE.Vector2(2.38, -0.22),
    new THREE.Vector2(2.22, -0.20),
    new THREE.Vector2(2.16, -0.05),
    new THREE.Vector2(2.08, -0.002),
    new THREE.Vector2(0.0, -0.002),
  ];
  const daisGeo = new THREE.LatheGeometry(profile, 64);
  const daisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x111714),
    roughness: 0.90,
    metalness: 0.06,
    envMapIntensity: 0.25,
  });
  const dais = new THREE.Mesh(daisGeo, daisMat);
  dais.receiveShadow = true;
  dais.castShadow = castShadow;
  group.add(dais);
  disposables.push(daisGeo, daisMat);

  // Planar-UV honed volcanic basalt cap disc (avoids polar UV stretching from LatheGeometry)
  const capGeo = new THREE.CircleGeometry(2.075, 64);
  capGeo.rotateX(-Math.PI / 2);
  const capMat = new THREE.MeshStandardMaterial({
    map: pedestalMaps.albedo,
    roughnessMap: pedestalMaps.roughness,
    roughness: 0.92,
    metalness: 0.05,
    envMapIntensity: 0.22,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 0.0;
  cap.receiveShadow = true;
  group.add(cap);
  disposables.push(capGeo, capMat);

  // Brushed antique brass inlay bezel hugging the top rim
  const ringGeo = new THREE.TorusGeometry(2.06, 0.024, 18, 96);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xcfa64c),
    metalness: 0.96,
    roughness: 0.22,
    anisotropy: 0.8,
    clearcoat: 0.35,
  });
  const brassRing = new THREE.Mesh(ringGeo, ringMat);
  brassRing.position.y = -0.008;
  group.add(brassRing);
  disposables.push(ringGeo, ringMat);

  // Lower architectural shadow plate beneath the pedestal
  const plateGeo = new THREE.CircleGeometry(3.0, 64);
  plateGeo.rotateX(-Math.PI / 2);
  const plateMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x070d0a),
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.y = -0.345;
  plate.receiveShadow = true;
  group.add(plate);
  disposables.push(plateGeo, plateMat);

  // Wide seamless dark obsidian studio floor melting effortlessly into FogExp2
  const floorGeo = new THREE.PlaneGeometry(54, 54);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x060b09),
    roughness: 0.99,
    metalness: 0.0,
    envMapIntensity: 0.05,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.36;
  floor.receiveShadow = true;
  group.add(floor);
  disposables.push(floorGeo, floorMat);

  return { group, brassRing, disposables };
}

export interface SparkSeed {
  angle: number;
  radius: number;
  speed: number;
  phase: number;
  scale: number;
}

export interface SparkField {
  mesh: THREE.InstancedMesh;
  seeds: SparkSeed[];
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
}

export function buildSparkField(count = 56): SparkField {
  const geo = new THREE.OctahedronGeometry(0.011, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffb35c),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const seeds: SparkSeed[] = [];
  for (let i = 0; i < count; i++) {
    const f = (i * 0.61803398875) % 1;
    seeds.push({
      angle: i * 2.399963,
      radius: 0.08 + f * 0.42,
      speed: 0.32 + ((i * 37) % 100) / 150,
      phase: (i * 0.173) % 1,
      scale: 0.55 + ((i * 19) % 100) / 110,
    });
  }

  return { mesh, seeds, disposables: [geo, mat] };
}
