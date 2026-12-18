/**
 * Cinematic 3D intro scene (lazy chunk — the only place three.js / R3F load
 * on the home route). Storyboard: design.md §3.3, ~4.2 s, driven by its own
 * clock measured from `startAt` (performance.now() at overlay mount).
 *
 * No remote assets: the palm mark is parsed from the brand SVG at build time
 * (?raw), the environment is a tiny procedural PMREM bake, everything else is
 * analytic lights + small shaders.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import palmSvg from '@/assets/brand/icons/palm-mark.svg?raw';
import { INTRO_PALETTE } from './palette';
import { FINAL_CAM_Z, INTRO_FOV, MARK_H, MARK_LIFT, MARK_Y, PILE_Y, RING_R, introLayout } from './layout';

export type IntroScene3DProps = {
  /** performance.now() timestamp the timeline is measured from */
  startAt: number;
  /** called once, after the first frame has been rendered */
  onReady?: () => void;
};

/* ───────────────────────── timeline helpers ───────────────────────── */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const inQuart = (x: number) => x * x * x * x;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const DEG = Math.PI / 180;

/** seconds since the overlay mounted */
function sceneTime(startAt: number) {
  return (performance.now() - startAt) / 1000;
}

/* ───────────────────────── camera rig ───────────────────────── */
function Rig({ startAt }: { startAt: number }) {
  const { camera, size, scene } = useThree();
  useFrame(() => {
    const t = sceneTime(startAt);
    const cam = camera as THREE.PerspectiveCamera;
    const L = introLayout(size.width, size.height);

    // distance: 9 → 7 (wake) → 6.4 (lock-up push) → 3 (fly-through)
    let z = lerp(9.8, 7.6, outCubic(seg(t, 0.4, 1.4)));
    z = lerp(z, FINAL_CAM_Z, inOutCubic(seg(t, 2.3, 3.3)));
    const fly = inQuart(seg(t, 3.65, 4.25));
    z = lerp(z, 2.8, fly);
    const fov = lerp(INTRO_FOV, 52, fly);

    // orbit 18° → 0 and crane up during the rise
    const rise = inOutCubic(seg(t, 1.3, 2.5));
    const orbit = lerp(18, 0, rise) * DEG;

    const d = z * L.k;
    // lock-up framing without tilt: camera and target share the height that puts the mark at L.markNdc
    const hh = d * Math.tan((fov / 2) * DEG);
    const framedY = MARK_Y - L.markNdc * hh;
    const camY = lerp(-0.6 * L.k, framedY, rise);
    cam.position.set(Math.sin(orbit) * d, camY, Math.cos(orbit) * d);
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // early: look slightly up at the pile; then level out on the framed height
    const lookY = lerp(PILE_Y, framedY, rise);
    cam.lookAt(0, lookY + fly * 0.2, 0);

    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = 4.5 * L.k;
      fog.far = 12.5 * L.k;
    }
  });
  return null;
}

/* ───────────────────────── procedural environment ───────────────────────── */
function useWarmEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const env = new THREE.Scene();
    const skyGeo = new THREE.SphereGeometry(10, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `varying vec3 vDir;
        void main(){
          float y = vDir.y;
          vec3 top = vec3(0.020,0.016,0.012);
          vec3 band = vec3(0.30,0.17,0.06);
          vec3 low = vec3(0.55,0.16,0.04);
          vec3 c = mix(band, top, smoothstep(0.0, 0.55, y));
          c = mix(c, low, smoothstep(0.0, -0.6, y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    env.add(new THREE.Mesh(skyGeo, skyMat));
    const boxGeo = new THREE.PlaneGeometry(1, 1);
    const boxes: THREE.MeshBasicMaterial[] = [];
    const softbox = (color: [number, number, number], pos: [number, number, number], scale: [number, number]) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), side: THREE.DoubleSide });
      boxes.push(m);
      const mesh = new THREE.Mesh(boxGeo, m);
      mesh.position.set(...pos);
      mesh.scale.set(scale[0], scale[1], 1);
      mesh.lookAt(0, 0, 0);
      env.add(mesh);
    };
    softbox([6.2, 5.6, 4.4], [-4, 5, 4], [5, 1.4]); // key softbox, top-left front
    softbox([3.2, 2.2, 1.1], [5, 1.5, 3], [0.8, 6]); // warm strip, right
    softbox([1.5, 0.55, 0.16], [0, -5, 2], [6, 2]); // ember bounce from below
    softbox([1.4, 1.1, 0.7], [0, 3, -6], [6, 2]); // faint back
    softbox([1.5, 1.25, 0.85], [0, 1.2, 8], [9, 5]); // broad frontal fill so camera-facing gold reads as gold

    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(env, 0.035);
    scene.environment = rt.texture;
    pmrem.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    boxGeo.dispose();
    boxes.forEach((m) => m.dispose());
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene]);
}

/* ───────────────────────── gold palm mark ───────────────────────── */
// the mark is clipped below this plane, so it grows out of the coals instead of hanging under them
const EMERGE_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(PILE_Y + 0.12));
const SVG_SCALE = MARK_H / 44; // the mark spans y 14..58 in the 64-unit viewBox
const SVG_CX = 32;
const SVG_CY = 36;

function buildPalmGeometries() {
  const data = new SVGLoader().parse(palmSvg.replace(/currentColor/g, 'black'));
  const S = SVG_SCALE;
  // map SVG (y down) to world (y up) *before* building, so winding/normals stay correct
  const toWorld2 = (p: THREE.Vector2) => new THREE.Vector2((p.x - SVG_CX) * S, -(p.y - SVG_CY) * S);
  const wires: THREE.BufferGeometry[] = [];
  const fills: THREE.BufferGeometry[] = [];
  let dot = new THREE.Vector3(0, -(20 - SVG_CY) * S, 0);
  let frond = 0;
  for (const path of data.paths) {
    const node = (path.userData as { node?: Element } | undefined)?.node;
    if (node?.nodeName?.toLowerCase() === 'circle') {
      const cx = Number(node.getAttribute('cx'));
      const cy = Number(node.getAttribute('cy'));
      dot = new THREE.Vector3((cx - SVG_CX) * S, -(cy - SVG_CY) * S, 2.4 * S);
      continue;
    }
    for (const sub of path.subPaths) {
      const pts = sub.getPoints(48).map(toWorld2);
      const closed = pts.length > 2 && (sub.autoClose || pts[0].distanceTo(pts[pts.length - 1]) < 1e-4);
      if (!closed) {
        const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0.4 * S)));
        wires.push(new THREE.TubeGeometry(curve, 24, 0.85 * S, 10, false));
        continue;
      }
      const tier = Math.floor(frond / 2); // 0 = lowest fronds, 2 = crown
      const zFront = tier * 0.9 * S;
      const ring = pts[0].distanceTo(pts[pts.length - 1]) < 1e-4 ? pts.slice(0, -1) : pts;
      // body: thin bevelled extrusion of the frond shape
      const fill = new THREE.ExtrudeGeometry(new THREE.Shape(ring), {
        depth: 0.5 * S,
        bevelEnabled: true,
        bevelThickness: 0.25 * S,
        bevelSize: 0.22 * S,
        bevelSegments: 2,
        curveSegments: 24,
      });
      fill.translate(0, 0, zFront - 0.9 * S);
      fills.push(fill);
      // rim: the brand's stroke as a polished gold wire around the frond
      const loop = new THREE.CatmullRomCurve3(
        ring.map((p) => new THREE.Vector3(p.x, p.y, zFront)),
        true,
        'centripetal',
      );
      wires.push(new THREE.TubeGeometry(loop, 96, 0.62 * S, 8, true));
      frond++;
    }
  }
  return { wires, fills, dot };
}

function PalmGold({ startAt }: { startAt: number }) {
  const group = useRef<THREE.Group>(null);
  const sheen = useRef<THREE.PointLight>(null);
  const { wires, fills, dot } = useMemo(buildPalmGeometries, []);
  const dotGeo = useMemo(() => new THREE.SphereGeometry(1.75 * SVG_SCALE, 24, 16), []);
  const gold = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: INTRO_PALETTE.goldPolished,
        metalness: 1,
        roughness: 0.24,
        clearcoat: 0.4,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.2,
        clippingPlanes: [EMERGE_PLANE],
      }),
    [],
  );
  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: INTRO_PALETTE.goldSatin,
        metalness: 1,
        roughness: 0.4,
        clearcoat: 0.15,
        envMapIntensity: 0.9,
        clippingPlanes: [EMERGE_PLANE],
      }),
    [],
  );
  useEffect(
    () => () => {
      wires.forEach((g) => g.dispose());
      fills.forEach((g) => g.dispose());
      dotGeo.dispose();
      gold.dispose();
      body.dispose();
    },
    [wires, fills, dotGeo, gold, body],
  );

  useFrame(() => {
    const t = sceneTime(startAt);
    const g = group.current;
    if (!g) return;
    const rise = outCubic(seg(t, 1.35, 2.45));
    g.position.y = lerp(PILE_Y - MARK_H * 0.62, MARK_Y + MARK_LIFT, rise);
    const sway = Math.sin((t - 2.4) * 1.6) * 1.5 * DEG * seg(t, 2.4, 3.0);
    g.rotation.y = lerp(25 * DEG, 0, inOutCubic(seg(t, 1.35, 2.55))) + sway;
    g.rotation.x = lerp(-8 * DEG, 0, rise);
    g.visible = t > 1.2;
    // the sheen: a hot specular light crossing the mark left → right
    const s = sheen.current;
    if (s) {
      const p = inOutCubic(seg(t, 1.75, 2.55));
      s.position.set(lerp(-3.2, 3.2, p), MARK_Y + 1.1, 2.4);
      s.intensity = Math.sin(Math.PI * p) * 38 + 4 * seg(t, 2.55, 3.0);
    }
  });

  return (
    <>
      <pointLight ref={sheen} color={INTRO_PALETTE.sheen} intensity={0} distance={9} decay={2} />
      <group ref={group}>
        {fills.map((geo, i) => (
          <mesh key={`f${i}`} geometry={geo} material={body} />
        ))}
        {wires.map((geo, i) => (
          <mesh key={`w${i}`} geometry={geo} material={gold} />
        ))}
        <mesh geometry={dotGeo} material={gold} position={dot} />
      </group>
      {/* the ring is fixed in space; the mark rises into it */}
      <group position={[0, MARK_Y, 0]}>
        <GoldRing startAt={startAt} />
      </group>
    </>
  );
}

/* ───────────────────────── gold ring (self-drawing) ───────────────────────── */
const ringVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ringFrag = /* glsl */ `
  uniform float uProgress; uniform float uOpacity;
  varying vec2 vUv;
  void main(){
    float u = vUv.x;
    if (u > uProgress) discard;
    vec3 gold = mix(vec3(0.81,0.66,0.31), vec3(0.90,0.79,0.52), 0.5 + 0.5*sin(u*6.2831*2.0));
    float head = smoothstep(uProgress - 0.05, uProgress, u) * step(uProgress, 0.999);
    vec3 col = mix(gold, vec3(1.0,0.93,0.78), head);
    gl_FragColor = vec4(col * (uOpacity + head*1.2), 1.0);
  }`;

function GoldRing({ startAt }: { startAt: number }) {
  const outer = useRef<THREE.ShaderMaterial>(null);
  const inner = useRef<THREE.ShaderMaterial>(null);
  const geoA = useMemo(() => new THREE.TorusGeometry(RING_R, 0.0075, 6, 320), []);
  const geoB = useMemo(() => new THREE.TorusGeometry(RING_R + 0.075, 0.004, 6, 320), []);
  const uA = useMemo(() => ({ uProgress: { value: 0 }, uOpacity: { value: 1 } }), []);
  const uB = useMemo(() => ({ uProgress: { value: 0 }, uOpacity: { value: 0.45 } }), []);
  useEffect(() => () => { geoA.dispose(); geoB.dispose(); }, [geoA, geoB]);
  useFrame(() => {
    const t = sceneTime(startAt);
    uA.uProgress.value = inOutCubic(seg(t, 2.25, 3.15));
    uB.uProgress.value = inOutCubic(seg(t, 2.45, 3.35));
  });
  return (
    <group position={[0, 0, -0.06]}>
      <mesh geometry={geoA} rotation={[0, 0, Math.PI / 2]}>
        <shaderMaterial ref={outer} uniforms={uA} vertexShader={ringVert} fragmentShader={ringFrag} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh geometry={geoB} rotation={[0, Math.PI, Math.PI / 2]}>
        <shaderMaterial ref={inner} uniforms={uB} vertexShader={ringVert} fragmentShader={ringFrag} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── charcoal bed with ember cracks ───────────────────────── */
const NOISE_GLSL = /* glsl */ `
  vec3 pc_hash3(vec3 p){
    p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6)));
    return -1.0 + 2.0*fract(sin(p)*43758.5453123);
  }
  float pc_noise(vec3 p){
    vec3 i = floor(p); vec3 f = fract(p);
    vec3 u = f*f*(3.0-2.0*f);
    return mix(mix(mix(dot(pc_hash3(i+vec3(0,0,0)),f-vec3(0,0,0)), dot(pc_hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),
                   mix(dot(pc_hash3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(pc_hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
               mix(mix(dot(pc_hash3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(pc_hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),
                   mix(dot(pc_hash3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(pc_hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);
  }`;

/** a hand-cut charcoal cube (the brand's hookah cube), lightly irregular */
function makeChunkGeometry() {
  const geo = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const h = (x: number, y: number, z: number, k: number) => {
    const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + k * 19.19) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // same displacement for coincident vertices → no cracks between faces
    const kx = Math.round(v.x * 100), ky = Math.round(v.y * 100), kz = Math.round(v.z * 100);
    const edge = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z); // corners get chipped more
    const amt = 0.035 + 0.03 * (edge > 1.4 ? 1 : 0);
    pos.setXYZ(i, v.x + h(kx, ky, kz, 1) * amt, v.y + h(kx, ky, kz, 2) * amt, v.z + h(kx, ky, kz, 3) * amt);
  }
  const ni = geo.toNonIndexed();
  geo.dispose();
  ni.computeVertexNormals();
  return ni;
}

type ChunkSpec = { p: [number, number, number]; s: number; r: [number, number, number] };
const Y0 = PILE_Y - 0.12; // lower layer
const Y1 = PILE_Y + 0.17; // upper layer
const CHUNKS: ChunkSpec[] = [
  // lower course
  { p: [-0.02, Y0, 0.22], s: 0.3, r: [0.04, 0.35, 0.02] },
  { p: [-0.36, Y0, 0.1], s: 0.29, r: [-0.03, -0.22, 0.05] },
  { p: [0.34, Y0, 0.12], s: 0.3, r: [0.05, 0.6, -0.04] },
  { p: [-0.68, Y0 - 0.02, -0.08], s: 0.27, r: [0.08, 0.9, 0.06] },
  { p: [0.67, Y0 - 0.02, -0.06], s: 0.28, r: [-0.06, -0.5, 0.04] },
  { p: [-0.16, Y0, -0.24], s: 0.29, r: [0.0, 1.2, 0.03] },
  { p: [0.2, Y0, -0.26], s: 0.28, r: [0.04, 0.15, -0.05] },
  { p: [-0.92, Y0 - 0.05, 0.22], s: 0.22, r: [0.3, 0.4, 0.25] },
  { p: [0.94, Y0 - 0.05, 0.2], s: 0.21, r: [-0.25, 1.1, -0.3] },
  // upper course
  { p: [-0.18, Y1, 0.02], s: 0.28, r: [0.1, 0.75, 0.12] },
  { p: [0.17, Y1 - 0.01, -0.02], s: 0.27, r: [-0.12, -0.35, -0.08] },
  { p: [-0.5, Y1 - 0.05, -0.04], s: 0.24, r: [0.35, 0.2, 0.4] },
  { p: [0.5, Y1 - 0.05, 0.0], s: 0.24, r: [-0.3, 1.0, -0.35] },
  { p: [0.0, Y1 + 0.02, 0.32], s: 0.22, r: [0.5, 0.4, -0.2] },
];

function EmberBed({ startAt }: { startAt: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(makeChunkGeometry, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uReveal: { value: 0 }, uHeat: { value: 0 } }), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: INTRO_PALETTE.charcoal, roughness: 0.92, metalness: 0, flatShading: true, envMapIntensity: 0.35 });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCrackP;\nvarying vec3 vBedP;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             vec4 pcW = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
             vCrackP = transformed * 1.7 + instanceMatrix[3].xyz * 9.0;
           #else
             vec4 pcW = modelMatrix * vec4(transformed, 1.0);
             vCrackP = transformed * 1.7;
           #endif
           vBedP = pcW.xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float uTime; uniform float uReveal; uniform float uHeat;\nvarying vec3 vCrackP;\nvarying vec3 vBedP;\n${NOISE_GLSL}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           {
             float n1 = abs(pc_noise(vCrackP));
             float n2 = abs(pc_noise(vCrackP * 2.1 + 7.1));
             // sparse seams: thin ridged lines, gated by a low-frequency mask
             float gate = smoothstep(-0.05, 0.25, pc_noise(vCrackP * 0.55 + 3.3));
             float crack = (1.0 - smoothstep(0.0, 0.035, n1)) * gate;
             crack = max(crack, (1.0 - smoothstep(0.0, 0.022, n2)) * 0.5 * gate);
             float halo = (1.0 - smoothstep(0.0, 0.16, n1)) * gate;
             float r = length((vBedP.xz) * vec2(1.0, 1.3));
             float front = 1.0 - smoothstep(uReveal - 0.35, uReveal, r);
             float flicker = 0.75 + 0.25 * pc_noise(vec3(vCrackP.xy * 0.8, uTime * 1.9));
             // the core of the pile and the undersides run hotter
             float core = 1.0 - smoothstep(0.1, 1.0, r);
             float under = smoothstep(${(PILE_Y + 0.05).toFixed(2)}, ${(PILE_Y - 0.3).toFixed(2)}, vBedP.y);
             vec3 hot = vec3(1.0, 0.55, 0.22);
             vec3 ember = vec3(0.78, 0.2, 0.04);
             vec3 col = mix(ember, hot, crack);
             float e = crack * (0.55 + 0.9 * core) + halo * 0.07 + under * core * 0.22;
             totalEmissiveRadiance += col * e * front * flicker * uHeat;
           }`,
        );
    };
    return m;
  }, [uniforms]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    CHUNKS.forEach((c, i) => {
      o.position.set(c.p[0] * 0.88, c.p[1], c.p[2] * 0.88);
      o.rotation.set(...c.r);
      o.scale.setScalar(c.s * 0.86);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  useFrame(() => {
    const t = sceneTime(startAt);
    uniforms.uTime.value = t;
    uniforms.uReveal.value = lerp(0, 1.8, outCubic(seg(t, 0.45, 1.6)));
    // 0 → 1.6, breathe, dip for the tagline, flare on the fly-through
    const heat = lerp(0, 1.6, inOutCubic(seg(t, 0.4, 1.5))) * (1 - 0.3 * seg(t, 3.1, 3.5)) + 1.2 * seg(t, 3.7, 4.2);
    uniforms.uHeat.value = heat * (0.92 + 0.08 * Math.sin(t * 5.3));
  });

  return <instancedMesh ref={mesh} args={[geo, mat, CHUNKS.length]} />;
}

/* ───────────────────────── glows (spark, heat bloom) ───────────────────────── */
const glowVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const glowFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uAmount; uniform float uFalloff;
  varying vec2 vUv;
  void main(){
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(clamp(1.0 - d, 0.0, 1.0), uFalloff);
    gl_FragColor = vec4(uColor * a * uAmount, 1.0);
  }`;

function Glow({
  startAt,
  position,
  scale,
  color,
  falloff,
  amount,
}: {
  startAt: number;
  position: [number, number, number];
  scale: [number, number];
  color: [number, number, number];
  falloff: number;
  amount: (t: number) => number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Vector3(...color) }, uAmount: { value: 0 }, uFalloff: { value: falloff } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const { camera } = useThree();
  useFrame(() => {
    const t = sceneTime(startAt);
    uniforms.uAmount.value = amount(t);
    ref.current?.quaternion.copy(camera.quaternion); // billboard
  });
  return (
    <mesh ref={ref} position={position} scale={[scale[0], scale[1], 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial uniforms={uniforms} vertexShader={glowVert} fragmentShader={glowFrag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

/* ───────────────────────── rising embers ───────────────────────── */
const emberVert = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uBase; uniform float uAge; uniform float uSpawn; uniform float uPart; uniform float uSize; uniform float uPixelRatio; uniform float uStretch;
  varying float vLife; varying float vSeed; varying float vAlive;
  void main(){
    float life = 2.4 + aSeed.x * 2.2;
    float age = fract((uAge + aSeed.y * life) / life);
    float ang = aSeed.z * 6.2831853;
    float rad = pow(aSeed.w, 0.7) * (0.95 + age * 1.4);
    vec3 p = vec3(cos(ang) * rad, uBase + age * 4.4, sin(ang) * rad * 0.7);
    p.x += sin(age * 5.0 + aSeed.z * 23.0) * 0.32 * age + sin(uAge * 0.8 + aSeed.w * 11.0) * 0.06;
    p.z += cos(age * 4.0 + aSeed.y * 17.0) * 0.22 * age;
    // part around the rising mark
    float band = smoothstep(-0.7, -0.2, p.y) * (1.0 - smoothstep(1.2, 1.9, p.y));
    float inside = 1.0 - smoothstep(0.15, 1.0, abs(p.x));
    p.x += sign(p.x + 1e-3) * inside * band * uPart * 0.75;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlive = step(aSeed.x * 0.999, uSpawn);
    float sz = uSize * (0.45 + aSeed.x * aSeed.x * 1.4) * (1.0 - 0.55 * age) * (1.0 + uStretch * 2.0);
    gl_PointSize = vAlive * sz * uPixelRatio * (6.0 / -mv.z);
    vLife = age; vSeed = aSeed.z;
  }`;
const emberFrag = /* glsl */ `
  uniform float uIntensity; uniform float uStretch;
  varying float vLife; varying float vSeed; varying float vAlive;
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    q.x *= 1.0 + uStretch * 4.0;
    float d = length(q) * 2.0;
    float core = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
    if (core <= 0.001) discard;
    vec3 gold = vec3(0.98, 0.86, 0.58);
    vec3 em3 = vec3(0.91, 0.51, 0.31);
    vec3 em5 = vec3(0.77, 0.33, 0.12);
    vec3 col = mix(gold, em3, smoothstep(0.05, 0.4, vLife));
    col = mix(col, em5, smoothstep(0.4, 0.85, vLife));
    float a = smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.62, 1.0, vLife));
    a *= 0.75 + 0.25 * sin(vLife * 40.0 + vSeed * 60.0);
    gl_FragColor = vec4(col * core * a * uIntensity * vAlive, 1.0);
  }`;

function Embers({ startAt, count }: { startAt: number; count: number }) {
  const { gl } = useThree();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) seeds[i] = Math.random();
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 6);
    return g;
  }, [count]);
  const uniforms = useMemo(
    () => ({
      uBase: { value: PILE_Y - 0.1 },
      uAge: { value: 0 },
      uSpawn: { value: 0 },
      uPart: { value: 0 },
      uSize: { value: 7 },
      uPixelRatio: { value: 1 },
      uIntensity: { value: 1.25 },
      uStretch: { value: 0 },
    }),
    [],
  );
  const age = useRef(0);
  const last = useRef<number | null>(null);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const t = sceneTime(startAt);
    const dt = last.current == null ? 0 : Math.min(0.1, t - last.current);
    last.current = t;
    // speed: wake → normal → slow for lock-up → rush on fly-through
    const speed = lerp(1, 0.45, seg(t, 2.4, 3.2)) + 2.6 * seg(t, 3.65, 4.1);
    // pre-warm so the column is already populated when it appears
    if (age.current === 0) age.current = 3;
    age.current += dt * speed;
    uniforms.uAge.value = age.current;
    uniforms.uSpawn.value = seg(t, 0.55, 1.7);
    uniforms.uPart.value = seg(t, 1.3, 2.2);
    uniforms.uStretch.value = seg(t, 3.65, 4.15);
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uIntensity.value = 1.25 * (1 - 0.35 * seg(t, 3.1, 3.5)) + 0.6 * seg(t, 3.65, 4.0);
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} vertexShader={emberVert} fragmentShader={emberFrag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ───────────────────────── lights ───────────────────────── */
function Lights({ startAt }: { startAt: number }) {
  const key = useRef<THREE.PointLight>(null);
  const rim = useRef<THREE.SpotLight>(null);
  const rimTarget = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (rim.current) rim.current.target = rimTarget;
  }, [rimTarget]);
  useFrame(() => {
    const t = sceneTime(startAt);
    if (key.current) {
      const breathe = 0.9 + 0.1 * Math.sin(t * 4.1) + 0.05 * Math.sin(t * 11.3);
      key.current.intensity = lerp(0, 7, inOutCubic(seg(t, 0.4, 1.5))) * breathe * (1 - 0.3 * seg(t, 3.1, 3.5));
    }
    if (rim.current) rim.current.intensity = lerp(0, 60, seg(t, 1.3, 2.2));
    rimTarget.position.set(0, MARK_Y, 0);
  });
  return (
    <>
      <ambientLight intensity={0.08} color={INTRO_PALETTE.parchment} />
      <pointLight ref={key} position={[0, PILE_Y + 0.12, 0.05]} color={INTRO_PALETTE.emberHi} intensity={0} distance={6} decay={2} />
      <spotLight ref={rim} position={[0.6, 3.6, -3]} color={INTRO_PALETTE.goldHi} intensity={0} angle={0.55} penumbra={0.8} distance={12} decay={2} />
      <primitive object={rimTarget} />
    </>
  );
}

/* ───────────────────────── frame / readiness / visibility ───────────────────────── */
function Ready({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    frames.current++;
    if (!done.current && frames.current >= 2) {
      done.current = true;
      onReady?.();
    }
  });
  return null;
}

function World({ startAt, onReady, mobile }: IntroScene3DProps & { mobile: boolean }) {
  useWarmEnvironment();
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color(INTRO_PALETTE.coal);
    scene.fog = new THREE.Fog(INTRO_PALETTE.coal, 4.5, 12.5);
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [scene]);
  return (
    <>
      <Rig startAt={startAt} />
      <Lights startAt={startAt} />
      {/* back atmosphere: warm haze rising behind the bed */}
      <Glow
        startAt={startAt}
        position={[0, -0.6, -2.2]}
        scale={[9, 6]}
        color={[0.42, 0.15, 0.04]}
        falloff={1.6}
        amount={(t) => outCubic(seg(t, 0.3, 1.6)) * (1 - 0.25 * seg(t, 3.1, 3.5)) * 0.9}
      />
      {/* the first spark, then the heat at the heart of the bed */}
      <Glow
        startAt={startAt}
        position={[0, PILE_Y + 0.05, 0.75]}
        scale={[1.6, 1.6]}
        color={[1.0, 0.62, 0.3]}
        falloff={3}
        amount={(t) => outCubic(seg(t, 0.0, 0.4)) * (1.2 - 0.5 * seg(t, 0.4, 1.4)) + 0.25 * Math.sin(t * 9) * seg(t, 0.05, 0.4) * (1 - seg(t, 0.4, 0.8))}
      />
      {/* halo behind the mark that warms up with the lock-up */}
      <Glow
        startAt={startAt}
        position={[0, MARK_Y, -0.6]}
        scale={[4.6, 4.6]}
        color={[0.55, 0.38, 0.14]}
        falloff={2.2}
        amount={(t) => 0.55 * outCubic(seg(t, 1.6, 2.8))}
      />
      <EmberBed startAt={startAt} />
      <PalmGold startAt={startAt} />
      <Embers startAt={startAt} count={mobile ? 220 : 400} />
      <Ready onReady={onReady} />
    </>
  );
}

export default function IntroScene3D({ startAt, onReady }: IntroScene3DProps) {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  const mobile = useMemo(() => Math.min(window.innerWidth, window.innerHeight) < 700, []);
  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <Canvas
      // R3F disposes the scene graph, calls renderer.dispose() and forceContextLoss() on unmount.
      frameloop={visible ? 'always' : 'never'}
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: INTRO_FOV, near: 0.1, far: 60, position: [0, -0.6, 9] }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(INTRO_PALETTE.coal, 1);
      }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <World startAt={startAt} onReady={onReady} mobile={mobile} />
    </Canvas>
  );
}
