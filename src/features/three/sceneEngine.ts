import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  createProceduralTextures,
  createShowroomMediaTextures,
  type ProceduralTextureSet,
  type ShowroomMediaTextures,
} from './textures';
import {
  buildShowroomModel,
  type BuiltShowroomModel,
  type InspectablePartMeta,
  type ShowroomModelId,
} from './models';

export type LightingMood = 'majlis' | 'warmGold' | 'lab';
export type CameraPresetId = 'hero' | 'front' | 'top' | 'detail';

export interface ShowroomEngineCallbacks {
  onPartInspect?: (part: InspectablePartMeta | null) => void;
}

interface MoodPalette {
  bg: THREE.Color;
  fogDensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  floorColor: THREE.Color;
}

const MOODS: Record<LightingMood, MoodPalette> = {
  majlis: {
    bg: new THREE.Color(0x0b120f),
    fogDensity: 0.048,
    keyColor: new THREE.Color(0xffdfa8),
    keyIntensity: 2.35,
    hemiSky: new THREE.Color(0x6d98b5),
    hemiGround: new THREE.Color(0x231910),
    hemiIntensity: 0.72,
    rimColor: new THREE.Color(0x9ec7e8),
    rimIntensity: 1.15,
    floorColor: new THREE.Color(0x101915),
  },
  warmGold: {
    bg: new THREE.Color(0x17120c),
    fogDensity: 0.044,
    keyColor: new THREE.Color(0xffcb82),
    keyIntensity: 2.85,
    hemiSky: new THREE.Color(0xffe1ba),
    hemiGround: new THREE.Color(0x301d10),
    hemiIntensity: 0.8,
    rimColor: new THREE.Color(0xffb56b),
    rimIntensity: 1.0,
    floorColor: new THREE.Color(0x1c150e),
  },
  lab: {
    bg: new THREE.Color(0x13191c),
    fogDensity: 0.036,
    keyColor: new THREE.Color(0xfff4e4),
    keyIntensity: 2.65,
    hemiSky: new THREE.Color(0xc5def0),
    hemiGround: new THREE.Color(0x282d30),
    hemiIntensity: 1.05,
    rimColor: new THREE.Color(0xd2e7ff),
    rimIntensity: 1.35,
    floorColor: new THREE.Color(0x1a2226),
  },
};

const CAMERA_PRESETS: Record<
  ShowroomModelId,
  Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }>
> = {
  gallery: {
    hero: { pos: [0.4, 2.55, 5.55], target: [0, 1.05, -0.35] },
    front: { pos: [0, 1.75, 5.4], target: [0, 1.05, -0.35] },
    top: { pos: [0.01, 6.4, 2.3], target: [0, 0.85, -0.45] },
    detail: { pos: [1.55, 1.35, 2.65], target: [0, 0.72, 0.35] },
  },
  productsWall: {
    hero: { pos: [0.5, 3.1, 7.1], target: [0, 1.25, -0.6] },
    front: { pos: [0, 2.1, 6.8], target: [0, 1.3, -0.6] },
    top: { pos: [0.01, 7.8, 3.2], target: [0, 0.9, -0.7] },
    detail: { pos: [1.8, 1.55, 2.8], target: [0, 0.85, 0.2] },
  },
  mabkhara: {
    hero: { pos: [3.35, 2.4, 3.95], target: [0, 1.22, 0.05] },
    front: { pos: [0, 1.55, 4.75], target: [0, 1.22, 0.05] },
    top: { pos: [0.01, 5.3, 1.75], target: [0, 1.15, 0] },
    detail: { pos: [1.75, 1.95, 1.85], target: [0, 1.48, 0] },
  },
  hookah: {
    hero: { pos: [3.05, 2.15, 3.55], target: [-0.08, 0.62, -0.05] },
    front: { pos: [0, 1.25, 4.1], target: [-0.05, 0.58, -0.05] },
    top: { pos: [0.01, 4.5, 1.4], target: [0, 0.48, -0.1] },
    detail: { pos: [1.45, 1.32, 1.55], target: [0, 0.72, 0] },
  },
  exportBox: {
    hero: { pos: [3.1, 2.25, 3.3], target: [0, 0.55, 0] },
    front: { pos: [0, 1.2, 3.85], target: [0, 0.48, 0.1] },
    top: { pos: [0.01, 4.3, 1.0], target: [0, 0.45, 0] },
    detail: { pos: [0.25, 1.05, 2.35], target: [0, 0.42, 0.65] },
  },
};

const STAGE_RING_SCALE: Record<ShowroomModelId, number> = {
  gallery: 1.55,
  productsWall: 2.05,
  mabkhara: 1.18,
  hookah: 1.25,
  exportBox: 1.05,
};

// Pre-allocated scratch helpers at module scope (zero per-frame GC)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();
const _pointerNdc = new THREE.Vector2();

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface EmberParticle {
  angle: number;
  radius: number;
  speed: number;
  phase: number;
  maxHeight: number;
  baseScale: number;
  drift: number;
}

export class PalmShowroomEngine {
  private container: HTMLElement;
  private callbacks: ShowroomEngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private textures: ProceduralTextureSet;
  private mediaTextures: ShowroomMediaTextures;

  // Lighting
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private emberLight: THREE.PointLight;
  private floorMat: THREE.MeshStandardMaterial;
  private fog: THREE.FogExp2;

  // Active model & embers
  private activeModel: BuiltShowroomModel | null = null;
  private activeModelId: ShowroomModelId = 'gallery';
  private emberMesh: THREE.InstancedMesh;
  private emberGeo: THREE.BufferGeometry;
  private emberMat: THREE.MeshBasicMaterial;
  private emberParticles: EmberParticle[] = [];

  // Shared static stage geometry for disposal
  private stageRing: THREE.Mesh;
  private contactShadowPlane: THREE.Mesh;
  private stageGeos: THREE.BufferGeometry[] = [];
  private stageMats: THREE.Material[] = [];

  // Damped kinematic state
  private targetExplode = 0;
  private currentExplode = 0;
  private targetHeat = 0.78;
  private currentHeat = 0.78;
  private targetMood: LightingMood = 'majlis';
  private autoRotate = true;

  // Camera transition target (cleared on arrival or user drag)
  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;
  private pointerDownPos = { x: 0, y: 0 };

  // Loop
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Bound event listeners
  private resizeObserver: ResizeObserver;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;

  constructor(container: HTMLElement, callbacks: ShowroomEngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    // 1. Modern WebGLRenderer with ACESFilmic & software-GL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, horizon-matched fog, and mandatory RoomEnvironment IBL
    const initMood = MOODS.majlis;
    this.scene = new THREE.Scene();
    this.scene.background = initMood.bg.clone();
    this.fog = new THREE.FogExp2(initMood.bg.getHex(), initMood.fogDensity);
    this.scene.fog = this.fog;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. Camera & damped OrbitControls
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    const initialPreset = CAMERA_PRESETS.gallery.hero;
    this.camera.position.set(...initialPreset.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 12.0;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.18;
    this.controls.target.set(...initialPreset.target);
    this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
    this.controls.autoRotateSpeed = 0.55;

    // Cancel any scripted camera move the instant the user interacts
    this.controls.addEventListener('start', () => {
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });

    // 4. Studio 3-point warm/cool lighting rig + RectAreaLight softboxes
    this.hemiLight = new THREE.HemisphereLight(
      initMood.hemiSky,
      initMood.hemiGround,
      initMood.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(initMood.keyColor, initMood.keyIntensity);
    this.keyLight.position.set(4.6, 6.8, 5.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    this.keyLight.shadow.camera.left = -5.8;
    this.keyLight.shadow.camera.right = 5.8;
    this.keyLight.shadow.camera.top = 5.8;
    this.keyLight.shadow.camera.bottom = -5.8;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.radius = 3;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(initMood.rimColor, initMood.rimIntensity);
    this.rimLight.position.set(-4.8, 3.8, -4.4);
    this.scene.add(this.rimLight);

    this.emberLight = new THREE.PointLight(0xff6b1f, 2.2, 6.5, 1.8);
    this.emberLight.position.set(0, 1.8, 0);
    this.scene.add(this.emberLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxL = new THREE.RectAreaLight(0xffe7c4, 2.4, 3.6, 2.4);
      softboxL.position.set(-3.8, 3.2, 2.6);
      softboxL.lookAt(0, 1.0, 0);
      this.scene.add(softboxL);

      const softboxR = new THREE.RectAreaLight(0xcbe2ff, 1.6, 3.2, 2.2);
      softboxR.position.set(4.0, 2.6, -2.5);
      softboxR.lookAt(0, 1.0, 0);
      this.scene.add(softboxR);
    }

    // 5. Procedural textures + real trademark & product media texture pool
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAnisotropy);
    this.mediaTextures = createShowroomMediaTextures(maxAnisotropy);

    const floorGeo = new THREE.CircleGeometry(32, 64);
    floorGeo.rotateX(-Math.PI / 2);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: initMood.floorColor,
      roughness: 0.78,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.stageGeos.push(floorGeo);
    this.stageMats.push(this.floorMat);

    // Soft radial contact shadow plane directly beneath the hero assembly
    const shadowPlaneGeo = new THREE.PlaneGeometry(4.2, 4.2);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.contactShadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    this.contactShadowPlane.position.y = 0.004;
    this.scene.add(this.contactShadowPlane);
    this.stageGeos.push(shadowPlaneGeo);
    this.stageMats.push(shadowPlaneMat);

    // Subtle inset brass studio stage ring (offset >= 0.02 from floor to avoid Z-fighting)
    const stageRingGeo = new THREE.TorusGeometry(1.92, 0.014, 10, 72);
    stageRingGeo.rotateX(Math.PI / 2);
    const stageRingMat = new THREE.MeshStandardMaterial({
      color: 0xcfa94f,
      metalness: 0.9,
      roughness: 0.28,
    });
    this.stageRing = new THREE.Mesh(stageRingGeo, stageRingMat);
    this.stageRing.position.y = 0.02;
    this.scene.add(this.stageRing);
    this.stageGeos.push(stageRingGeo);
    this.stageMats.push(stageRingMat);

    // 6. Instanced rising ember sparks (72 particles, zero per-frame allocations)
    const emberCount = 72;
    this.emberGeo = new THREE.OctahedronGeometry(0.02, 0);
    this.emberMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.emberMesh = new THREE.InstancedMesh(this.emberGeo, this.emberMat, emberCount);
    this.emberMesh.frustumCulled = false;
    for (let i = 0; i < emberCount; i++) {
      this.emberParticles.push({
        angle: (i / emberCount) * Math.PI * 2 + (i % 7) * 0.41,
        radius: 0.08 + ((i * 37) % 100) / 100,
        speed: 0.35 + ((i * 53) % 100) / 160,
        phase: ((i * 71) % 100) / 100,
        maxHeight: 1.15 + ((i * 29) % 100) / 70,
        baseScale: 0.5 + ((i * 43) % 100) / 110,
        drift: (((i * 19) % 100) / 100 - 0.5) * 0.45,
      });
      _color.setHSL(0.04 + ((i * 13) % 100) / 1200, 0.98, 0.58);
      this.emberMesh.setColorAt(i, _color);
    }
    if (this.emberMesh.instanceColor) {
      this.emberMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.emberMesh);

    // 7. Raycaster scoped to layer 1 (inspectable parts only)
    this.raycaster.layers.set(1);

    // 8. Build initial model (Brands & Products Pavilion) & pre-warm shaders on GPU
    this.setModel('gallery');
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 9. ResizeObserver + throttled pointer raycasting
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.boundPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
    this.boundPointerDown = (e: PointerEvent) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this.boundPointerUp = (e: PointerEvent) => this.handlePointerUp(e);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.boundPointerMove, { passive: true });
    dom.addEventListener('pointerdown', this.boundPointerDown, { passive: true });
    dom.addEventListener('pointerup', this.boundPointerUp, { passive: true });

    // 10. Start render loop
    this.clock.start();
    this.tick();
  }

  public setModel(id: ShowroomModelId): void {
    if (this.activeModel) {
      this.scene.remove(this.activeModel.root);
      this.activeModel.dispose();
      this.activeModel = null;
    }
    this.activeModelId = id;
    this.activeModel = buildShowroomModel(id, this.textures, this.mediaTextures);
    this.scene.add(this.activeModel.root);

    const ringScale = STAGE_RING_SCALE[id];
    this.stageRing.scale.set(ringScale, 1, ringScale);
    this.contactShadowPlane.scale.set(ringScale, 1, ringScale);

    this.currentExplode = this.targetExplode;
    this.applyExplode(this.currentExplode);
    this.setCameraPreset('hero');
    this.callbacks.onPartInspect?.(null);
  }

  public setExplode(amount: number): void {
    this.targetExplode = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setHeat(amount: number): void {
    this.targetHeat = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setMood(mood: LightingMood): void {
    this.targetMood = mood;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = !this.isSoftwareGl && enabled;
  }

  public setCameraPreset(preset: CameraPresetId): void {
    const cfg = CAMERA_PRESETS[this.activeModelId][preset];
    this.camGoalPos = new THREE.Vector3(...cfg.pos);
    this.camGoalTarget = new THREE.Vector3(...cfg.target);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private raycastAt(clientX: number, clientY: number): InspectablePartMeta | null {
    if (!this.activeModel) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    _pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeModel.inspectables, false);
    if (hits.length === 0) return null;
    return (hits[0].object.userData.inspectMeta as InspectablePartMeta | undefined) ?? null;
  }

  private handlePointerMove(e: PointerEvent): void {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;
    const hit = this.raycastAt(e.clientX, e.clientY);
    this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  }

  private handlePointerUp(e: PointerEvent): void {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    // Ignore drag-orbit releases; only inspect on clean click/tap
    if (dist > 6) return;
    const hit = this.raycastAt(e.clientX, e.clientY);
    this.callbacks.onPartInspect?.(hit);
  }

  private applyExplode(t: number): void {
    if (!this.activeModel) return;
    for (const entry of this.activeModel.explodables) {
      entry.object.position.copy(entry.basePos).addScaledVector(entry.explodeOffset, t);
    }
  }

  private updateEmbers(elapsed: number, heat: number): void {
    const origin = this.activeModel ? this.activeModel.emberOrigin : _vec3.set(0, 1.2, 0);
    const spread = this.activeModel ? this.activeModel.emberSpread : 0.45;
    const explodeLift = this.currentExplode * 0.72;

    this.emberMat.opacity = THREE.MathUtils.clamp(heat * 1.15, 0, 0.92);
    this.emberMesh.visible = heat > 0.04;
    if (!this.emberMesh.visible) return;

    for (let i = 0; i < this.emberParticles.length; i++) {
      const p = this.emberParticles[i];
      const life = (elapsed * p.speed * (0.55 + heat * 0.75) + p.phase) % 1;
      const swirl = p.angle + elapsed * 0.65 + life * 2.1;
      const rad = p.radius * spread * (0.35 + life * 1.15);

      _vec3.set(
        origin.x + Math.cos(swirl) * rad + p.drift * life,
        origin.y + explodeLift + life * p.maxHeight * (0.65 + heat * 0.55),
        origin.z + Math.sin(swirl) * rad,
      );

      // Smooth fade-in and taper-out
      const envelope = Math.sin(life * Math.PI);
      const s = p.baseScale * envelope * (0.45 + heat * 0.85);
      _scaleVec.set(s, s * 1.45, s);
      _quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, swirl);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.emberMesh.setMatrixAt(i, _mat4);
    }
    this.emberMesh.instanceMatrix.needsUpdate = true;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();
    const dampAlpha = 1 - Math.exp(-6.5 * delta);

    // 1. Damped Exploded-View Separation
    if (Math.abs(this.targetExplode - this.currentExplode) > 0.0005) {
      this.currentExplode = THREE.MathUtils.damp(
        this.currentExplode,
        this.targetExplode,
        6.5,
        delta,
      );
      this.applyExplode(this.currentExplode);
    }

    // 2. Damped Ember Heat + Organic Thermal Flicker
    this.currentHeat = THREE.MathUtils.damp(this.currentHeat, this.targetHeat, 5.5, delta);
    const flicker =
      1 +
      Math.sin(elapsed * 5.2) * 0.08 +
      Math.sin(elapsed * 11.7 + 1.3) * 0.045;
    if (this.activeModel) {
      const emIntensity = this.currentHeat * 2.55 * flicker;
      for (const m of this.activeModel.emberMaterials) {
        m.emissiveIntensity = emIntensity;
      }
      this.emberLight.position.set(
        this.activeModel.emberOrigin.x,
        this.activeModel.emberOrigin.y + this.currentExplode * 0.6 + 0.18,
        this.activeModel.emberOrigin.z,
      );
      this.emberLight.intensity = this.currentHeat * 3.1 * flicker;
    }

    // 3. Smooth Lighting Mood Interpolation
    const mood = MOODS[this.targetMood];
    const bgColor = this.scene.background as THREE.Color;
    bgColor.lerp(mood.bg, dampAlpha);
    this.fog.color.copy(bgColor);
    this.fog.density = THREE.MathUtils.damp(this.fog.density, mood.fogDensity, 4.5, delta);
    this.keyLight.color.lerp(mood.keyColor, dampAlpha);
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      mood.keyIntensity,
      5.0,
      delta,
    );
    this.hemiLight.color.lerp(mood.hemiSky, dampAlpha);
    this.hemiLight.groundColor.lerp(mood.hemiGround, dampAlpha);
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      mood.hemiIntensity,
      5.0,
      delta,
    );
    this.rimLight.color.lerp(mood.rimColor, dampAlpha);
    this.rimLight.intensity = THREE.MathUtils.damp(
      this.rimLight.intensity,
      mood.rimIntensity,
      5.0,
      delta,
    );
    this.floorMat.color.lerp(mood.floorColor, dampAlpha);

    // 4. Damped Camera Preset Transition (clears on arrival so it never fights user)
    if (this.camGoalPos && this.camGoalTarget) {
      const camAlpha = 1 - Math.exp(-5.8 * delta);
      this.camera.position.lerp(this.camGoalPos, camAlpha);
      this.controls.target.lerp(this.camGoalTarget, camAlpha);
      if (
        this.camera.position.distanceToSquared(this.camGoalPos) < 0.0004 &&
        this.controls.target.distanceToSquared(this.camGoalTarget) < 0.0004
      ) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    // 5. Update rising instanced embers & controls
    this.updateEmbers(elapsed, this.currentHeat);
    this.controls.update();

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.boundPointerMove);
    dom.removeEventListener('pointerdown', this.boundPointerDown);
    dom.removeEventListener('pointerup', this.boundPointerUp);

    this.controls.dispose();
    if (this.activeModel) {
      this.scene.remove(this.activeModel.root);
      this.activeModel.dispose();
      this.activeModel = null;
    }

    this.emberGeo.dispose();
    this.emberMat.dispose();
    this.stageGeos.forEach((g) => g.dispose());
    this.stageMats.forEach((m) => m.dispose());
    this.textures.dispose();
    this.mediaTextures.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
