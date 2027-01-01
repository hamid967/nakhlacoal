/**
 * Cinematic 3D intro: a charcoal cube ignites and cracks open, and the palm of
 * the registered logo grows out of it in gold, then turns into the official
 * colours. The palm and lettering are extruded from outlines traced from the
 * trademark artwork (logoShapes.json), not redrawn.
 *
 * World units: 100 px of the 800 px artwork = 1 unit, artwork centre = origin.
 * `render(ms)` is a pure function of time, so any frame can be reproduced.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createCharcoalPbrMaps } from '@/features/studio3d/proceduralTextures';
import { isSoftwareWebGLRendererName } from '@/features/studio3d/studioMath';
import shapes from './logoShapes.json';
import { fractureCube } from './fracture';
import { CINEMATIC as T, clamp01, ramp, sampleKeys, type Key } from './cinematicTimeline';

export type IntroScene = {
  render: (ms: number) => void;
  resize: () => void;
  dispose: () => void;
};

type Options = {
  canvas: HTMLCanvasElement;
  logoUrl: string;
  /** Where the page shows the official logo; the 3D medallion lands exactly on it. */
  getLogoRect: () => { x: number; y: number; width: number };
  /** Run even on software rendering (QA only). */
  force: boolean;
  onContextLost: () => void;
};

const CROWN = new THREE.Vector2(0, 1.32);
const CUBE = new THREE.Vector3(0, -0.62, 0);
const CUBE_SIZE = 1.9;
const FOV = 30;

function createRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cssColor(name: string): THREE.Color {
  const [h, s, l] = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/);
  return new THREE.Color(`hsl(${h}, ${s}, ${l})`);
}

/* ── logo geometry ─────────────────────────────────────────── */

function toPoints(ring: number[]): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < ring.length; i += 2) pts.push(new THREE.Vector2(ring[i] / 100 - 4, 4 - ring[i + 1] / 100));
  return pts;
}

function extrude(polys: number[][][], depth: number, bevel: number): THREE.ExtrudeGeometry {
  const list = polys.map(([outer, ...holes]) => {
    const shape = new THREE.Shape(toPoints(outer));
    shape.holes.push(...holes.map((h) => new THREE.Path(toPoints(h))));
    return shape;
  });
  const geo = new THREE.ExtrudeGeometry(list, {
    depth,
    curveSegments: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  // Planar UVs: every vertex samples its own pixel of the official artwork.
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 8 + 0.5, pos.getY(i) / 8 + 0.5);
  return geo;
}

/** Round trunk: every height takes its exact left and right edge from the artwork. */
function roundTrunk(ring: number[]): THREE.BufferGeometry {
  const pts = toPoints(ring);
  const ys = pts.map((p) => p.y);
  const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
  const rows = 200;
  const cols = 36;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const y = bottom + ((top - bottom) * (0.001 + (r / rows) * 0.998));
    const xs: number[] = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a.y < y !== b.y < y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
    });
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const half = (right - left) / 2;
    for (let c = 0; c <= cols; c++) {
      const a = (c / cols) * Math.PI * 2;
      const x = (left + right) / 2 - Math.cos(a) * half;
      pos.push(x, y, Math.sin(a) * Math.min(half, 0.42));
      uv.push(x / 8 + 0.5, y / 8 + 0.5);
      if (r < rows && c < cols) {
        const k = r * (cols + 1) + c;
        index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

type Part = 'fronds' | 'trunk' | 'text' | 'ring';

/** Gold that is revealed along a hot edge and can turn into the official artwork. */
function createGold(part: Part, logo: THREE.Texture, shared: Record<string, THREE.IUniform>) {
  const own = { uReveal: { value: -1 }, uBend: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(1.0, 0.66, 0.26),
    metalness: 1,
    roughness: part === 'ring' ? 0.2 : 0.29,
    side: part === 'fronds' || part === 'trunk' ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (part === 'fronds' || part === 'trunk') {
    mat.bumpMap = logo;
    mat.bumpScale = part === 'trunk' ? 6 : 1.4;
  }
  // Distance along the growth direction of each part, in world units.
  const travel = {
    fronds: `distance(position.xy, vec2(${CROWN.x.toFixed(2)}, ${CROWN.y.toFixed(2)}))`,
    trunk: 'position.y + 1.3',
    text: '3.1 - position.x',
    ring: 'atan(-position.x, -position.y) + 3.1416',
  }[part];
  const bend =
    part === 'fronds'
      ? /* glsl */ `
        vec2 fromCrown = position.xy - vec2(${CROWN.x.toFixed(2)}, ${CROWN.y.toFixed(2)});
        float reach = length(fromCrown);
        float side = atan(fromCrown.x, fromCrown.y);
        float curl = uBend * reach * 0.34;
        transformed.xy = vec2(0.0, 1.32) + fromCrown * (1.0 - 0.26 * uBend);
        transformed.y += curl * 0.9;
        transformed.z += (sin(side * 5.0) * 0.42 * uDepth + curl) * reach * 0.62;
        transformed.z += sin(uTime * 1.3 + reach * 1.4 + side * 2.0) * 0.035 * reach * uDepth;`
      : '';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vTravel; varying vec3 vArt;
        uniform float uBend, uDepth, uTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTravel = ${travel}; vArt = position;${bend}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vTravel; varying vec3 vArt;
        uniform float uReveal, uMorph, uDepth, uTime; uniform sampler2D uLogo;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (vTravel > uReveal) discard;
        vec3 art = texture2D(uLogo, vArt.xy / 8.0 + 0.5).rgb;
        float official = ${part === 'ring' ? '0.0' : 'smoothstep(0.0, 1.0, uMorph * 2.0 - length(vArt.xy) / 4.0)'};
        diffuseColor.rgb = mix(diffuseColor.rgb, art * 0.12, official);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - official;\nroughnessFactor = mix(roughnessFactor, 0.9, official);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${part === 'text' ? 'normal = normalize(normal + vec3(vArt.x * 0.12, (vArt.y + 1.8) * 0.45, 0.0));' : ''}
        ${part === 'fronds' ? 'normal = normalize(normal + vec3(vArt.x * 0.5, (vArt.y - 1.32) * 0.35 + sin(atan(vArt.x, vArt.y - 1.32) * 11.0) * 0.45, 0.0) * (0.35 + 0.65 * uDepth));' : ''}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float edge = 1.0 - smoothstep(0.0, ${part === 'ring' ? '0.5' : '0.55'}, uReveal - vTravel);
        totalEmissiveRadiance += vec3(2.6, 1.05, 0.2) * edge * edge * (1.0 - official);
        totalEmissiveRadiance += art * official * 0.92;
        ${
          part === 'text'
            ? `float shine = vArt.x + vArt.y * 0.4 - 4.2 + (uTime - 9.9) * 6.5;
        totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * (0.16 + 1.3 * exp(-shine * shine * 2.2)) * (1.0 - official);`
            : ''
        }`,
      );
  };
  mat.customProgramCacheKey = () => `pc-gold-${part}`;
  return { mat, own };
}

/* ── particles and light ───────────────────────────────────── */

function radialTexture(stops: Array<[number, number]>): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  if (x) {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

function additivePoints(count: number, vertex: string, uniforms: Record<string, THREE.IUniform>) {
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 aSeed; attribute vec3 aGoal;
      uniform float uMs, uPx;
      varying float vA; varying float vHeat;
      void main() { ${vertex} }`,
    fragmentShader: `
      varying float vA; varying float vHeat;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.2) * vA;
        gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.2), vec3(2.2, 0.95, 0.22), vHeat), a);
      }`,
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

/* ── scene ─────────────────────────────────────────────────── */

export async function createIntroScene({ canvas, logoUrl, getLogoRect, force, onContextLost }: Options): Promise<IntroScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const trash: Array<{ dispose: () => void }> = [renderer];
  const keep = <D extends { dispose: () => void }>(d: D): D => {
    trash.push(d);
    return d;
  };
  const disposeAll = () => trash.splice(0).reverse().forEach((d) => d.dispose());

  try {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    if (!force && isSoftwareWebGLRendererName(gpu)) throw new Error('software WebGL');

    const compact = Math.min(window.innerWidth, window.innerHeight) < 700;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.75 : 2);
    renderer.toneMapping = THREE.NeutralToneMapping;
    const obsidian = cssColor('--obsidian');

    const scene = new THREE.Scene();
    scene.background = obsidian;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

    const logo = keep(await new THREE.TextureLoader().loadAsync(logoUrl));
    logo.colorSpace = THREE.SRGBColorSpace;
    logo.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Jewellery-style studio: a dark room with a few warm strip lights.
    const studio = new THREE.Scene();
    studio.background = new THREE.Color().setRGB(0.012, 0.014, 0.012);
    const panel = new THREE.PlaneGeometry(1, 1);
    const strips: Array<[number, number, number, number, number, number[]]> = [
      [-6, 3, 4, 2.2, 9, [9, 7.2, 4.8]],
      [6.5, 1, 3, 1.4, 10, [7, 5, 2.8]],
      [0, 8, 1, 9, 2.4, [8, 7, 5.4]],
      [0, -7, 3, 8, 2, [2.6, 0.9, 0.25]],
      [2, 1, 9, 2, 5, [1.3, 1.15, 0.9]],
      [-3, -2, -8, 8, 3, [1.9, 1.3, 0.7]],
    ];
    for (const [x, y, z, w, h, c] of strips) {
      const m = new THREE.Mesh(
        panel,
        new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2]), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.scale.set(w, h, 1);
      m.lookAt(0, 0, 0);
      studio.add(m);
      keep(m.material);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = keep(pmrem.fromScene(studio, 0.03)).texture;
    pmrem.dispose();
    panel.dispose();

    const key = new THREE.DirectionalLight(new THREE.Color().setRGB(1, 0.86, 0.66), 1.6);
    key.position.set(-4, 5, 7);
    const ember = new THREE.PointLight(new THREE.Color().setRGB(1, 0.36, 0.08), 0, 14, 1.6);
    ember.position.copy(CUBE).add(new THREE.Vector3(0, 0.3, 0.6));
    scene.add(key, ember);

    // Charcoal cube
    const maps = createCharcoalPbrMaps(4);
    Object.values(maps).forEach(keep);
    const skin = keep(
      new THREE.MeshStandardMaterial({
        map: maps.albedo,
        color: new THREE.Color().setRGB(0.5, 0.68, 0.92),
        bumpMap: maps.bump,
        bumpScale: 3,
        roughnessMap: maps.roughness,
        emissive: new THREE.Color().setRGB(1, 1.4, 0.9),
        emissiveMap: maps.ember,
        emissiveIntensity: 0,
      }),
    );
    const inside = keep(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(0.03, 0.012, 0.006),
        emissive: new THREE.Color().setRGB(1, 1.5, 1),
        emissiveMap: maps.ember,
        roughness: 1,
      }),
    );
    const rng = createRng(71);
    const cube = new THREE.Group();
    cube.position.copy(CUBE);
    const shards = fractureCube(CUBE_SIZE, 26, rng).map(({ geometry, center }) => {
      const mesh = new THREE.Mesh(keep(geometry), [skin, inside]);
      cube.add(mesh);
      const spin = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(4.5);
      const out = center.clone().normalize().multiplyScalar(1.9 + rng() * 2.4);
      return { mesh, center, spin, out };
    });
    scene.add(cube);

    // Logo in gold
    const shared = { uLogo: { value: logo }, uMorph: { value: 0 }, uDepth: { value: 1 }, uTime: { value: 0 } };
    const logoGroup = new THREE.Group();
    const addPart = (part: Part, geo: THREE.BufferGeometry) => {
      const gold = createGold(part, logo, shared);
      logoGroup.add(new THREE.Mesh(keep(geo), keep(gold.mat)));
      return gold.own;
    };
    const fronds = addPart('fronds', extrude(shapes.fronds, 0.07, 0));
    const trunk = addPart('trunk', roundTrunk(shapes.trunk[0][0]));
    const text = addPart('text', extrude([...shapes.arabic, ...shapes.latin], 0.2, 0.014));
    const ring = addPart('ring', new THREE.TorusGeometry(4.02, 0.085, 20, 220));
    scene.add(logoGroup);

    // Ivory medallion carrying the registered artwork itself
    const discMat = keep(
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { uLogo: shared.uLogo, uOpen: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          uniform sampler2D uLogo; uniform float uOpen; varying vec2 vUv;
          void main(){
            float r = length(vUv - 0.5) * 2.0;
            float a = 1.0 - smoothstep(uOpen - 0.25, uOpen, r);
            float rim = smoothstep(uOpen - 0.3, uOpen - 0.06, r) * step(uOpen, 1.15);
            gl_FragColor = vec4(texture2D(uLogo, vUv).rgb * 0.97 + vec3(1.2, 0.6, 0.15) * rim, a);
          }`,
      }),
    );
    const disc = new THREE.Mesh(keep(new THREE.CircleGeometry(4, 128)), discMat);
    disc.position.z = -0.4;
    scene.add(disc);

    // Soft halo behind everything, and smoke
    const halo = new THREE.Sprite(
      keep(
        new THREE.SpriteMaterial({
          map: keep(radialTexture([[0, 0.55], [0.3, 0.2], [0.65, 0.045], [1, 0]])),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    scene.add(halo);
    const puff = keep(radialTexture([[0, 0.34], [0.45, 0.14], [1, 0]]));
    const smoke = Array.from({ length: compact ? 9 : 16 }, (_, i) => {
      const s = new THREE.Sprite(
        keep(new THREE.SpriteMaterial({ map: puff, color: new THREE.Color().setRGB(0.5, 0.42, 0.36), transparent: true, depthWrite: false })),
      );
      scene.add(s);
      return { s, phase: i * 0.618, x: (rng() - 0.5) * 1.6, z: (rng() - 0.5) * 1.4 };
    });

    // Sparks rise from the cube; gold dust flies to the real outline of the logo.
    const clock = { uMs: { value: 0 }, uPx: { value: 1 } };
    const sparkCount = compact ? 260 : 520;
    const sparks = additivePoints(
      sparkCount,
      `float s = uMs / 1000.0;
       float life = fract(aSeed.x + s * (0.16 + aSeed.y * 0.2));
       float on = smoothstep(1.2, 4.2, s) * (1.0 - 0.9 * smoothstep(9.0, 12.0, s));
       vec3 p = vec3((aSeed.z - 0.5) * 1.8, -0.7, (aSeed.w - 0.5) * 1.8);
       p.y += life * (3.2 + aSeed.y * 4.6);
       p.x += sin(life * 7.0 + aSeed.w * 30.0) * 0.5 * life + (aSeed.z - 0.5) * life * 5.0;
       p.z += cos(life * 6.0 + aSeed.z * 30.0) * 0.5 * life + (aSeed.w - 0.5) * life * 4.0;
       vA = on * smoothstep(0.0, 0.08, life) * pow(1.0 - life, 1.3) * (0.6 + 0.4 * sin(s * 20.0 + aSeed.x * 60.0));
       vHeat = 1.0 - life;
       vec4 mv = modelViewMatrix * vec4(p, 1.0);
       gl_Position = projectionMatrix * mv;
       gl_PointSize = min(uPx * (0.05 + aSeed.y * aSeed.y * 0.1) / -mv.z, 60.0);`,
      clock,
    );
    const goals = [...shapes.trunk, ...shapes.fronds, ...shapes.arabic, ...shapes.latin].flatMap((p) => toPoints(p[0]));
    const stride = compact ? 3 : 1;
    const picked = goals.filter((_, i) => i % stride === 0);
    const dust = additivePoints(
      picked.length,
      `float start = position.x;
       float k = clamp((uMs - start + 1500.0) / 1500.0, 0.0, 1.0);
       float e = k * k * (3.0 - 2.0 * k);
       vec3 from = vec3(0.0, -0.62, 0.0) + (aSeed.xyz - 0.5) * 1.5;
       vec3 mid = (aSeed.wxy - 0.5) * vec3(7.0, 5.0, 7.0) + vec3(0.0, 0.8, 0.0);
       vec3 p = mix(mix(from, mid, e), mix(mid, aGoal, e), e);
       float after = clamp((uMs - start) / 900.0, 0.0, 1.0);
       vA = smoothstep(0.0, 0.15, k) * (1.0 - after) * 0.85;
       vHeat = 1.0 - e * 0.7;
       vec4 mv = modelViewMatrix * vec4(p, 1.0);
       gl_Position = projectionMatrix * mv;
       gl_PointSize = min(uPx * (0.04 + aSeed.w * 0.05) / -mv.z, 40.0);`,
      clock,
    );
    const seed = (points: THREE.Points, n: number) => {
      const a = new Float32Array(n * 4).map(() => rng());
      points.geometry.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
      if (!points.geometry.attributes.aGoal)
        points.geometry.setAttribute('aGoal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      keep(points.geometry);
      keep(points.material as THREE.Material);
      scene.add(points);
    };
    // Each grain lands when the growth front reaches its spot (stored in position.x).
    const goal = new Float32Array(picked.length * 3);
    picked.forEach((p, i) => {
      goal.set([p.x, p.y, 0.1], i * 3);
      const reach = Math.hypot(p.x - CROWN.x, p.y - CROWN.y);
      const at =
        p.y < -0.66
          ? T.textStart + ((3.1 - p.x) / 6.2) * (T.textEnd - T.textStart)
          : Math.abs(p.x) < 0.5 && p.y < 1.3
            ? T.trunkStart + ((p.y + 1.3) / 2.8) * (T.frondsStart - T.trunkStart)
            : T.frondsStart + (reach / 2.6) * (T.frondsEnd - T.frondsStart) * 0.8;
      dust.geometry.attributes.position.setX(i, at);
    });
    dust.geometry.setAttribute('aGoal', new THREE.BufferAttribute(goal, 3));
    seed(sparks, sparkCount);
    seed(dust, picked.length);

    // Post-processing
    const target = keep(new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    const composer = keep(new EffectComposer(renderer, target));
    const bloom = keep(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.65, 0.95));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    const output = keep(new OutputPass());
    // Vignette, plus sub-pixel noise so the dark gradients do not band on 8-bit screens.
    output.material.fragmentShader = output.material.fragmentShader.replace(
      /}\s*$/,
      `vec2 q = vUv - 0.5;
       gl_FragColor.rgb *= 1.0 - dot(q, q) * 0.55;
       gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
      }`,
    );
    composer.addPass(output);

    // Camera path; the last key is computed so the medallion lands on the page logo.
    let keys: Key[] = [];
    let shift = { x: 0, y: 0 };
    let size = { w: 1, h: 1 };
    const resize = () => {
      size = { w: Math.max(1, window.innerWidth), h: Math.max(1, window.innerHeight) };
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(size.w, size.h, false);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(size.w, size.h);
      camera.aspect = size.w / size.h;
      const rect = getLogoRect();
      shift = { x: size.w / 2 - rect.x, y: size.h / 2 - rect.y };
      const perUnit = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const landing = (8 * size.h) / (rect.width * perUnit) - disc.position.z * -1;
      const wide = Math.max(1, 1.02 / camera.aspect);
      const near = Math.sqrt(wide);
      clock.uPx.value = (size.h * pixelRatio) / perUnit;
      // position xyz, target xyz
      keys = [
        { t: 0, v: [3.6 * near, 0.9, 6.4 * near, 0, -0.55, 0] },
        { t: 3400, v: [1.5 * near, 0.35, 5.4 * near, 0, -0.55, 0] },
        { t: 5200, v: [-1.9 * near, -0.3, 7.6 * near, 0, -0.1, 0] },
        { t: 8200, v: [-5.4 * wide, 0.1, 8.6 * wide, 0, 0.95, 0] },
        { t: 10300, v: [4.4 * wide, -0.5, 14.2 * wide, 0, 0.1, 0] },
        { t: 12300, v: [0, 0, landing, 0, 0, 0] },
      ];
    };
    resize();

    const render = (ms: number) => {
      const s = ms / 1000;
      const ignite = ramp(ms, T.igniteStart, T.crackStart + 300);
      const crack = ramp(ms, T.crackStart, T.crackStart + 1500);
      const burst = Math.exp(-(((ms - T.crackStart - 700) / 520) ** 2));
      const spent = ramp(ms, 5600, 8600);
      const cooled = ramp(ms, T.crackStart + 700, T.crackStart + 2600);
      const morph = ramp(ms, T.morphStart, T.morphEnd);
      const flicker = 0.9 + 0.1 * Math.sin(s * 11) * Math.sin(s * 7.3);

      const [px, py, pz, tx, ty, tz] = sampleKeys(keys, ms);
      camera.position.set(px, py, pz);
      const settle = ramp(ms, 10300, 12300);
      camera.setViewOffset(size.w, size.h, shift.x * settle, shift.y * settle, size.w, size.h);
      camera.lookAt(tx, ty, tz);

      // cube
      cube.visible = spent < 1;
      cube.rotation.set(0.12, 0.35 + s * 0.16, 0);
      skin.emissiveIntensity = ignite * 2.1 * flicker * (1 - cooled * 0.72);
      inside.emissiveIntensity = (ignite * 1.6 + burst * 2.2) * flicker * (1 - cooled * 0.6);
      const drift = clamp01((ms - T.crackStart) / 5000);
      for (const { mesh, center, spin, out } of shards) {
        const seam = 1 + ignite * 0.025;
        mesh.position.copy(center).multiplyScalar(seam).addScaledVector(out, crack * (0.28 + drift * 1.5));
        mesh.position.y -= crack * drift * drift * 2.2;
        mesh.rotation.set(spin.x * crack * drift, spin.y * crack * drift, spin.z * crack * drift);
        mesh.scale.setScalar(1 - spent);
      }
      ember.intensity = (ignite * 9 + burst * 26) * flicker * (1 - morph) * (1 - cooled * 0.9);
      key.intensity = 2.6 * ramp(ms, 0, 1300) - 0.9 * ramp(ms, 3000, 6000) - 0.9 * ramp(ms, 5000, 7000);
      scene.environmentIntensity = 1.5 * ramp(ms, 0, 1300) - 0.62 * ramp(ms, 2200, 4200);

      // logo
      shared.uTime.value = s;
      shared.uMorph.value = morph;
      shared.uDepth.value = 1 - ramp(ms, 9600, 11800);
      trunk.uReveal.value = ramp(ms, T.trunkStart, T.frondsStart + 300) * 3.2;
      fronds.uReveal.value = ramp(ms, T.frondsStart, T.frondsEnd) * 3.4;
      fronds.uBend.value = 1 - ramp(ms, T.frondsStart + 300, T.frondsEnd + 700);
      text.uReveal.value = ramp(ms, T.textStart, T.textEnd) * 7;
      ring.uReveal.value = ramp(ms, T.ringStart, T.ringEnd) * 7 - 0.01;
      logoGroup.visible = ms > T.trunkStart;
      disc.visible = ms > T.morphStart;
      discMat.uniforms.uOpen.value = ramp(ms, T.morphStart, T.morphEnd) * 1.3;

      // atmosphere
      const warm = ignite * (1 - spent * 0.5) * (1 - morph);
      halo.position.set(0, -0.5 + ramp(ms, 5000, 9000) * 1.1, -3.2);
      halo.scale.setScalar(9 + burst * 7 + ramp(ms, 5000, 9000) * 9);
      halo.material.color.setRGB(1, 0.42, 0.12).multiplyScalar((warm * 0.07 + burst * 0.3) * flicker);
      for (const { s: sprite, phase, x, z } of smoke) {
        const life = (phase + s * 0.1) % 1;
        sprite.position.set(x + Math.sin(life * 5 + phase * 9) * 0.5, -0.3 + life * 5.5, z - 0.6);
        sprite.scale.setScalar(1.2 + life * 3.6);
        sprite.material.opacity = Math.sin(life * Math.PI) * 0.1 * ramp(ms, 500, 3000) * (1 - ramp(ms, 8000, 10500));
      }
      clock.uMs.value = ms;
      bloom.strength = (0.34 - 0.16 * cooled) * (1 - morph) + burst * 0.16;
      composer.render();
    };

    await renderer.compileAsync(scene, camera);
    // Warm up, then lower the resolution if this GPU cannot keep a smooth frame rate.
    render(7000);
    gl.finish();
    const started = performance.now();
    for (const t of [4400, 7000, 9000]) render(t);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const frame = (performance.now() - started) / 3;
    if (!force && frame > 90) throw new Error('GPU too slow');
    if (!force && frame > 18) {
      pixelRatio = Math.max(1, pixelRatio * Math.sqrt(16 / frame));
      resize();
    }
    render(0);

    const lost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    canvas.addEventListener('webglcontextlost', lost);
    return {
      render,
      resize,
      dispose: () => {
        canvas.removeEventListener('webglcontextlost', lost);
        disposeAll();
      },
    };
  } catch (err) {
    disposeAll();
    throw err;
  }
}
