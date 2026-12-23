import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import trademarkLogoUrl from '@/assets/trademarks/trademark-0.webp';
import { COCONUT_ORIGINAL_POSTERS } from '@/data/coconutOriginalGallery';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { detectSoftwareWebGL } from './sceneEngine';

interface ExplodablePart {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

interface EmberSpark {
  angle: number;
  radius: number;
  speed: number;
  phase: number;
  maxHeight: number;
  baseScale: number;
  drift: number;
}

// Pre-allocated module-scope scratch objects (zero per-frame GC pressure)
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

/** Builds a beveled organic 26mm coconut-shell charcoal cube (never a sharp primitive box). */
function createOrganicCharcoalCubeGeometry(size: number, seed: number): THREE.BufferGeometry {
  const half = size * 0.42;
  const r = size * 0.08;
  const shape = new THREE.Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.78,
    bevelEnabled: true,
    bevelThickness: size * 0.095,
    bevelSize: size * 0.075,
    bevelSegments: 3,
    curveSegments: 5,
  });
  geo.center();

  // Subtle deterministic organic surface irregularity
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * 19.3 + seed * 4.1) *
      Math.cos(y * 17.7 + seed * 2.7) *
      Math.sin(z * 21.1 + seed * 3.3);
    const jitter = 1 + n * 0.026;
    pos.setXYZ(i, x * jitter, y * jitter, z * jitter);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Self-contained Three.js PBR studio showcase for Original Al Nakhla 1kg Coconut Charcoal.
 * Features:
 * - Stepped octagonal emerald-marble & brushed-brass plinth grounded at y = 0
 * - Hero 3D Al Nakhla 1kg lacquer box with live-swappable authentic poster artwork
 * - Hammered-bronze ember dish holding 4 glowing organic 26mm coconut charcoal cubes
 * - Natural halved coconut shell accent (fibrous brown shell + ivory inner rim)
 * - Official SAIP-registered Palm Charcoal trademark medallion easel
 * - Forged satin-steel charcoal tongs + 42 instanced rising golden ember sparks
 * - RoomEnvironment PMREM IBL, software-WebGL pacing, and IntersectionObserver offscreen pause
 */
export class CoconutHeroEngine {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private textures: ProceduralTextureSet;
  private texLoader = new THREE.TextureLoader();
  private posterTextureCache = new Map<string, THREE.Texture>();

  // Dynamic materials & refs
  private frontPosterMat: THREE.MeshStandardMaterial;
  private backPosterMat: THREE.MeshStandardMaterial;
  private emberMaterials: THREE.MeshStandardMaterial[] = [];
  private emberLight: THREE.PointLight;
  private emberOrigin = new THREE.Vector3(-0.44, 0.56, 0.44);

  // Rising spark particles
  private sparkMesh: THREE.InstancedMesh;
  private sparkGeo: THREE.BufferGeometry;
  private sparkMat: THREE.MeshBasicMaterial;
  private sparks: EmberSpark[] = [];

  // Explodables & tracked disposables
  private explodables: ExplodablePart[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  // Smooth kinematic state
  private targetExplode = 0;
  private currentExplode = 0;
  private targetHeat = 0.88;
  private currentHeat = 0.88;
  private autoRotate = true;

  // Lifecycle & visibility pausing
  private clock = new THREE.Clock();
  private frameId = 0;
  private isVisible = true;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(
    container: HTMLElement,
    initialPosterSrc: string,
    onFirstInteract?: () => void,
  ) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    // 1. Renderer with ACESFilmic tone mapping & software-GL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.cursor = 'grab';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(this.maxAnisotropy);

    // 2. Scene, horizon-matched obsidian-emerald fog & RoomEnvironment PMREM IBL
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b120f);
    this.scene.fog = new THREE.FogExp2(0x0b120f, 0.062);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3. Camera framed for 3:4 portrait hero silhouette
    this.camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 40);
    this.camera.position.set(1.55, 1.82, 3.35);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enableZoom = false; // Never trap page vertical scroll on Home!
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.475;
    this.controls.target.set(0.0, 0.84, 0.02);
    this.controls.autoRotate = !this.isSoftwareGl && this.autoRotate;
    this.controls.autoRotateSpeed = 0.62;

    let interacted = false;
    this.controls.addEventListener('start', () => {
      this.renderer.domElement.style.cursor = 'grabbing';
      if (!interacted) {
        interacted = true;
        onFirstInteract?.();
      }
    });
    this.controls.addEventListener('end', () => {
      this.renderer.domElement.style.cursor = 'grab';
    });

    // 4. Luxury 3-point warm/cool studio lighting + softboxes
    const hemi = new THREE.HemisphereLight(0x88adc8, 0x261a10, 0.78);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.55);
    keyLight.position.set(3.8, 5.4, 4.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ec7e8, 1.35);
    rimLight.position.set(-4.0, 3.2, -3.6);
    this.scene.add(rimLight);

    const fillGold = new THREE.DirectionalLight(0xf6c978, 0.65);
    fillGold.position.set(-2.6, 1.8, 3.2);
    this.scene.add(fillGold);

    this.emberLight = new THREE.PointLight(0xff6b1f, 2.8, 4.8, 1.7);
    this.emberLight.position.set(this.emberOrigin.x, this.emberOrigin.y + 0.14, this.emberOrigin.z);
    this.scene.add(this.emberLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxL = new THREE.RectAreaLight(0xffe7c4, 2.6, 2.8, 2.2);
      softboxL.position.set(-3.0, 2.6, 2.2);
      softboxL.lookAt(0, 0.9, 0);
      this.scene.add(softboxL);

      const softboxR = new THREE.RectAreaLight(0xcbe2ff, 1.8, 2.6, 2.0);
      softboxR.position.set(3.2, 2.2, -2.0);
      softboxR.lookAt(0, 0.9, 0);
      this.scene.add(softboxR);
    }

    // 5. Build studio floor + luxury composite coconut charcoal model
    this.frontPosterMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.34,
        metalness: 0.04,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.22,
      }),
    );
    this.backPosterMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.36,
        metalness: 0.04,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.18,
      }),
    );

    this.buildStudioStage();
    this.buildHeroAssembly();
    this.setPoster(initialPosterSrc);

    // 6. Instanced rising golden ember sparks (42 lightweight octahedra)
    const sparkCount = 42;
    this.sparkGeo = new THREE.OctahedronGeometry(0.017, 0);
    this.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkMesh = new THREE.InstancedMesh(this.sparkGeo, this.sparkMat, sparkCount);
    this.sparkMesh.frustumCulled = false;
    for (let i = 0; i < sparkCount; i++) {
      this.sparks.push({
        angle: (i / sparkCount) * Math.PI * 2 + (i % 5) * 0.45,
        radius: 0.06 + ((i * 37) % 100) / 140,
        speed: 0.34 + ((i * 53) % 100) / 180,
        phase: ((i * 71) % 100) / 100,
        maxHeight: 0.95 + ((i * 29) % 100) / 85,
        baseScale: 0.45 + ((i * 43) % 100) / 115,
        drift: (((i * 19) % 100) / 100 - 0.5) * 0.32,
      });
      _color.setHSL(0.045 + ((i * 13) % 100) / 1100, 0.98, 0.6);
      this.sparkMesh.setColorAt(i, _color);
    }
    if (this.sparkMesh.instanceColor) {
      this.sparkMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.sparkMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 7. ResizeObserver & IntersectionObserver (zero offscreen GPU load)
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const visibleNow = Boolean(entry?.isIntersecting);
          if (visibleNow === this.isVisible) return;
          this.isVisible = visibleNow;
          if (this.isVisible && !this.disposed) {
            this.clock.getDelta();
            this.scheduleNextTick();
          } else {
            cancelAnimationFrame(this.frameId);
            window.clearTimeout(this.frameId);
          }
        },
        { threshold: 0.05 },
      );
      this.intersectionObserver.observe(container);
    }

    this.clock.start();
    this.tick();
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private addExplodable(object: THREE.Object3D, explodeOffset: THREE.Vector3): void {
    this.explodables.push({
      object,
      basePos: object.position.clone(),
      explodeOffset,
    });
  }

  private loadCachedPosterTexture(src: string): THREE.Texture {
    const existing = this.posterTextureCache.get(src);
    if (existing) return existing;

    const tex = this.texLoader.load(src, (loaded) => {
      loaded.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.maxAnisotropy;
    this.posterTextureCache.set(src, tex);
    return tex;
  }

  public setPoster(src: string): void {
    const frontTex = this.loadCachedPosterTexture(src);
    this.frontPosterMat.map = frontTex;
    this.frontPosterMat.emissiveMap = frontTex;
    this.frontPosterMat.needsUpdate = true;

    const backSrc =
      src === COCONUT_ORIGINAL_POSTERS.main.src
        ? COCONUT_ORIGINAL_POSTERS.hookah.src
        : COCONUT_ORIGINAL_POSTERS.main.src;
    const backTex = this.loadCachedPosterTexture(backSrc);
    this.backPosterMat.map = backTex;
    this.backPosterMat.emissiveMap = backTex;
    this.backPosterMat.needsUpdate = true;
  }

  public setExplode(amount: number): void {
    this.targetExplode = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setHeat(amount: number): void {
    this.targetHeat = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = !this.isSoftwareGl && enabled;
  }

  private buildStudioStage(): void {
    // Matte obsidian-emerald studio floor
    const floorGeo = this.trackGeo(new THREE.CircleGeometry(18, 48));
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0e1713,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Soft radial contact shadow beneath plinth
    const shadowGeo = this.trackGeo(new THREE.PlaneGeometry(3.7, 3.7));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.y = 0.004;
    this.scene.add(shadowPlane);

    // Subtle brushed-brass studio perimeter ring on floor
    const ringGeo = this.trackGeo(new THREE.TorusGeometry(1.56, 0.011, 10, 72));
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcfa94f,
        metalness: 0.9,
        roughness: 0.26,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.018;
    this.scene.add(ring);
  }

  private buildHeroAssembly(): void {
    const root = new THREE.Group();
    this.scene.add(root);

    // Shared luxury PBR materials
    const marbleMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: this.textures.marbleAlbedo,
        roughnessMap: this.textures.marbleRoughness,
        roughness: 0.24,
        metalness: 0.08,
        clearcoat: 0.45,
        clearcoatRoughness: 0.16,
      }),
    );
    const brassMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4af5a,
        metalness: 0.92,
        roughness: 0.24,
        bumpMap: this.textures.brassBump,
        bumpScale: 0.008,
      }),
    );
    const bronzeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb8843b,
        metalness: 0.88,
        roughness: 0.28,
        bumpMap: this.textures.brassBump,
        bumpScale: 0.012,
      }),
    );
    const darkBronzeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2c1a,
        metalness: 0.82,
        roughness: 0.4,
      }),
    );
    const lacquerMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c110e,
        roughness: 0.24,
        metalness: 0.12,
        clearcoat: 0.6,
        clearcoatRoughness: 0.18,
      }),
    );
    const basaltMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1c1a,
        roughness: 0.92,
        metalness: 0.04,
        bumpMap: this.textures.charcoalBump,
        bumpScale: 0.015,
      }),
    );
    const steelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcfd4d8,
        metalness: 0.92,
        roughness: 0.22,
      }),
    );
    const charcoalEmberMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.charcoalAlbedo,
        bumpMap: this.textures.charcoalBump,
        bumpScale: 0.022,
        roughnessMap: this.textures.charcoalRoughness,
        roughness: 0.92,
        metalness: 0.04,
        emissive: new THREE.Color(0xff5a12),
        emissiveMap: this.textures.charcoalEmissive,
        emissiveIntensity: 2.2,
      }),
    );
    this.emberMaterials.push(charcoalEmberMat);

    // -----------------------------------------------------------------------
    // 1. Stepped Octagonal Emerald-Marble & Brushed-Brass Plinth (y: 0 -> 0.24)
    // -----------------------------------------------------------------------
    const plinth = new THREE.Group();
    const baseLower = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.18, 1.26, 0.12, 8)),
      marbleMat,
    );
    baseLower.position.y = 0.06;
    baseLower.castShadow = true;
    baseLower.receiveShadow = true;
    plinth.add(baseLower);

    const brassWaist = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.12, 1.15, 0.036, 8)),
      brassMat,
    );
    brassWaist.position.y = 0.138;
    brassWaist.castShadow = true;
    plinth.add(brassWaist);

    const baseUpper = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.06, 1.11, 0.088, 8)),
      marbleMat,
    );
    baseUpper.position.y = 0.198;
    baseUpper.castShadow = true;
    baseUpper.receiveShadow = true;
    plinth.add(baseUpper);

    const topInlay = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.92, 0.008, 8, 8)),
      brassMat,
    );
    topInlay.rotation.x = Math.PI / 2;
    topInlay.rotation.z = Math.PI / 8;
    topInlay.position.y = 0.244;
    plinth.add(topInlay);

    root.add(plinth);
    const plinthTopY = 0.242;

    // -----------------------------------------------------------------------
    // 2. Hero 3D Original Al Nakhla 1kg Packaging Box (exact 3:4 aspect ratio)
    // -----------------------------------------------------------------------
    const boxGroup = new THREE.Group();
    const boxW = 0.96;
    const boxH = 1.28;
    const boxD = 0.34;
    boxGroup.position.set(0.06, plinthTopY + boxH / 2, -0.2);
    boxGroup.rotation.y = -0.14;

    const boxBody = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(boxW, boxH, boxD)),
      lacquerMat,
    );
    boxBody.castShadow = true;
    boxBody.receiveShadow = true;
    boxGroup.add(boxBody);

    // Front artwork face (live-synced with selected poster)
    const posterGeo = this.trackGeo(new THREE.PlaneGeometry(boxW - 0.036, boxH - 0.036));
    const frontArt = new THREE.Mesh(posterGeo, this.frontPosterMat);
    frontArt.position.z = boxD / 2 + 0.004;
    boxGroup.add(frontArt);

    // Back artwork face (so 360° orbit always looks rich)
    const backArt = new THREE.Mesh(posterGeo, this.backPosterMat);
    backArt.rotation.y = Math.PI;
    backArt.position.z = -boxD / 2 - 0.004;
    boxGroup.add(backArt);

    // Precision brushed-brass top cap, bottom skirt, and slim vertical corner rails
    const topCap = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(boxW + 0.022, 0.024, boxD + 0.022)),
      brassMat,
    );
    topCap.position.y = boxH / 2 + 0.01;
    topCap.castShadow = true;
    boxGroup.add(topCap);

    const bottomSkirt = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(boxW + 0.026, 0.024, boxD + 0.026)),
      brassMat,
    );
    bottomSkirt.position.y = -boxH / 2 + 0.012;
    boxGroup.add(bottomSkirt);

    const railGeo = this.trackGeo(new THREE.BoxGeometry(0.018, boxH, 0.018));
    const corners: Array<[number, number]> = [
      [-boxW / 2, boxD / 2],
      [boxW / 2, boxD / 2],
      [-boxW / 2, -boxD / 2],
      [boxW / 2, -boxD / 2],
    ];
    for (const [cx, cz] of corners) {
      const rail = new THREE.Mesh(railGeo, brassMat);
      rail.position.set(cx, 0, cz);
      boxGroup.add(rail);
    }

    // Embossed gold seal medallion inset on top of the packaging box
    const topSealMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.sealAlbedo,
        metalness: 0.72,
        roughness: 0.28,
      }),
    );
    const topSeal = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.012, 32)),
      topSealMat,
    );
    topSeal.position.set(0, boxH / 2 + 0.026, 0);
    boxGroup.add(topSeal);
    this.addExplodable(topSeal, new THREE.Vector3(0, 0.34, 0));

    root.add(boxGroup);
    this.addExplodable(boxGroup, new THREE.Vector3(0.08, 0.32, -0.32));

    // -----------------------------------------------------------------------
    // 3. Hammered Bronze Ember Dish + 4 Beveled Glowing 26mm Coconut Cubes
    // -----------------------------------------------------------------------
    const dishGroup = new THREE.Group();
    dishGroup.position.set(-0.44, plinthTopY, 0.44);

    // Curved flared bronze bowl profile via LatheGeometry
    const dishPoints = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.27, 0.045),
      new THREE.Vector2(0.39, 0.125),
      new THREE.Vector2(0.42, 0.14),
      new THREE.Vector2(0.4, 0.158),
      new THREE.Vector2(0.36, 0.14),
      new THREE.Vector2(0.23, 0.065),
      new THREE.Vector2(0.0, 0.055),
    ];
    const dishMesh = new THREE.Mesh(
      this.trackGeo(new THREE.LatheGeometry(dishPoints, 40)),
      bronzeMat,
    );
    dishMesh.castShadow = true;
    dishMesh.receiveShadow = true;
    dishGroup.add(dishMesh);

    const dishFoot = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.23, 0.26, 0.024, 32)),
      darkBronzeMat,
    );
    dishFoot.position.y = 0.012;
    dishGroup.add(dishFoot);

    // Matte volcanic basalt hearth pad nested inside dish
    const hearthPad = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.25, 0.21, 0.024, 32)),
      basaltMat,
    );
    hearthPad.position.y = 0.068;
    hearthPad.receiveShadow = true;
    dishGroup.add(hearthPad);

    root.add(dishGroup);
    this.addExplodable(dishGroup, new THREE.Vector3(-0.28, 0.06, 0.22));

    // Pyramid of 4 beveled organic coconut charcoal cubes sitting inside the bronze dish
    const cubeSpecs: Array<{
      pos: [number, number, number];
      rot: [number, number, number];
      size: number;
      explode: [number, number, number];
      seed: number;
    }> = [
      { pos: [-0.55, plinthTopY + 0.165, 0.49], rot: [0.08, 0.35, -0.06], size: 0.19, explode: [-0.46, 0.42, 0.34], seed: 1 },
      { pos: [-0.34, plinthTopY + 0.165, 0.52], rot: [-0.05, -0.42, 0.08], size: 0.19, explode: [-0.18, 0.46, 0.44], seed: 2 },
      { pos: [-0.44, plinthTopY + 0.165, 0.33], rot: [0.04, 0.82, 0.05], size: 0.19, explode: [-0.34, 0.4, 0.06], seed: 3 },
      // Crowning glowing hero cube on top
      { pos: [-0.44, plinthTopY + 0.325, 0.44], rot: [0.16, 0.58, -0.18], size: 0.195, explode: [-0.36, 0.78, 0.28], seed: 4 },
    ];

    for (const c of cubeSpecs) {
      const geo = this.trackGeo(createOrganicCharcoalCubeGeometry(c.size, c.seed));
      const cube = new THREE.Mesh(geo, charcoalEmberMat);
      cube.position.set(...c.pos);
      cube.rotation.set(...c.rot);
      cube.castShadow = true;
      cube.receiveShadow = true;
      root.add(cube);
      this.addExplodable(cube, new THREE.Vector3(...c.explode));
    }

    // -----------------------------------------------------------------------
    // 4. Sculpted Natural Halved Coconut Shell Accent (100% Natural Signal!)
    // -----------------------------------------------------------------------
    const coconutGroup = new THREE.Group();
    coconutGroup.position.set(0.56, plinthTopY + 0.13, 0.36);
    coconutGroup.rotation.set(0.46, -0.58, -0.26);

    // Outer fibrous dark brown coconut shell
    const outerShellPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * (Math.PI * 0.52);
      outerShellPts.push(new THREE.Vector2(Math.sin(t) * 0.265, -Math.cos(t) * 0.22));
    }
    const coconutOuterMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x452817,
        roughness: 0.92,
        metalness: 0.02,
        bumpMap: this.textures.charcoalBump,
        bumpScale: 0.024,
        side: THREE.DoubleSide,
      }),
    );
    const outerShell = new THREE.Mesh(
      this.trackGeo(new THREE.LatheGeometry(outerShellPts, 36)),
      coconutOuterMat,
    );
    outerShell.castShadow = true;
    outerShell.receiveShadow = true;
    coconutGroup.add(outerShell);

    // Inner ivory-cream coconut meat lining + thick rounded edge rim
    const innerMeatPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * (Math.PI * 0.5);
      innerMeatPts.push(new THREE.Vector2(Math.sin(t) * 0.225, -Math.cos(t) * 0.185 + 0.015));
    }
    const coconutInnerMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1e6d2,
        roughness: 0.46,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    );
    const innerMeat = new THREE.Mesh(
      this.trackGeo(new THREE.LatheGeometry(innerMeatPts, 32)),
      coconutInnerMat,
    );
    innerMeat.receiveShadow = true;
    coconutGroup.add(innerMeat);

    const rimRing = new THREE.Mesh(
      this.trackGeo(new THREE.TorusGeometry(0.244, 0.024, 12, 36)),
      coconutInnerMat,
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.012;
    coconutGroup.add(rimRing);

    root.add(coconutGroup);
    this.addExplodable(coconutGroup, new THREE.Vector3(0.42, 0.36, 0.22));

    // Unlit matte pressed coconut cube resting right beside the halved coconut shell
    const rawCubeMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        map: this.textures.charcoalAlbedo,
        bumpMap: this.textures.charcoalBump,
        bumpScale: 0.02,
        roughnessMap: this.textures.charcoalRoughness,
        roughness: 0.94,
        metalness: 0.03,
      }),
    );
    const rawCube = new THREE.Mesh(
      this.trackGeo(createOrganicCharcoalCubeGeometry(0.165, 9)),
      rawCubeMat,
    );
    rawCube.position.set(0.42, plinthTopY + 0.082, 0.68);
    rawCube.rotation.set(0.02, 0.48, 0.01);
    rawCube.castShadow = true;
    rawCube.receiveShadow = true;
    root.add(rawCube);
    this.addExplodable(rawCube, new THREE.Vector3(0.32, 0.24, 0.42));

    // -----------------------------------------------------------------------
    // 5. Official Registered Trademark Medallion Stand (Front Center)
    // -----------------------------------------------------------------------
    const badgeStand = new THREE.Group();
    badgeStand.position.set(0.06, plinthTopY, 0.72);
    badgeStand.rotation.y = 0.08;

    const standFoot = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.24, 0.026, 0.14)),
      brassMat,
    );
    standFoot.position.y = 0.013;
    standFoot.castShadow = true;
    badgeStand.add(standFoot);

    const medallionGroup = new THREE.Group();
    medallionGroup.position.set(0, 0.15, -0.01);
    medallionGroup.rotation.x = -0.3;

    const bezel = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.142, 0.148, 0.022, 40)),
      brassMat,
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.castShadow = true;
    medallionGroup.add(bezel);

    const tmTex = this.loadCachedPosterTexture(trademarkLogoUrl);
    const tmFaceMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: tmTex,
        roughness: 0.2,
        metalness: 0.05,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tmTex,
        emissiveIntensity: 0.2,
      }),
    );
    const tmFace = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(0.128, 40)),
      tmFaceMat,
    );
    tmFace.position.z = 0.013;
    medallionGroup.add(tmFace);

    badgeStand.add(medallionGroup);
    root.add(badgeStand);
    this.addExplodable(badgeStand, new THREE.Vector3(0.04, 0.24, 0.44));

    // -----------------------------------------------------------------------
    // 6. Forged Satin-Steel Charcoal Tongs resting across plinth edge
    // -----------------------------------------------------------------------
    const tongsGroup = new THREE.Group();
    tongsGroup.position.set(-0.22, plinthTopY + 0.024, 0.82);
    tongsGroup.rotation.y = 0.42;

    const armGeo = this.trackGeo(new THREE.BoxGeometry(0.56, 0.016, 0.022));
    const armA = new THREE.Mesh(armGeo, steelMat);
    armA.position.set(0, 0, -0.032);
    armA.rotation.y = 0.085;
    armA.castShadow = true;
    tongsGroup.add(armA);

    const armB = new THREE.Mesh(armGeo, steelMat);
    armB.position.set(0, 0, 0.032);
    armB.rotation.y = -0.085;
    armB.castShadow = true;
    tongsGroup.add(armB);

    const hinge = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 18)),
      brassMat,
    );
    hinge.position.set(-0.26, 0, 0);
    tongsGroup.add(hinge);

    root.add(tongsGroup);
    this.addExplodable(tongsGroup, new THREE.Vector3(-0.22, 0.18, 0.48));
  }

  private applyExplode(t: number): void {
    for (const part of this.explodables) {
      part.object.position.copy(part.basePos).addScaledVector(part.explodeOffset, t);
    }
  }

  private updateSparks(elapsed: number, heat: number): void {
    this.sparkMat.opacity = THREE.MathUtils.clamp(heat * 1.15, 0, 0.92);
    this.sparkMesh.visible = heat > 0.05;
    if (!this.sparkMesh.visible) return;

    const explodeLift = this.currentExplode * 0.45;
    for (let i = 0; i < this.sparks.length; i++) {
      const p = this.sparks[i];
      const life = (elapsed * p.speed * (0.55 + heat * 0.72) + p.phase) % 1;
      const swirl = p.angle + elapsed * 0.65 + life * 2.0;
      const rad = p.radius * (0.35 + life * 1.15);

      _vec3.set(
        this.emberOrigin.x - this.currentExplode * 0.34 + Math.cos(swirl) * rad + p.drift * life,
        this.emberOrigin.y + explodeLift + life * p.maxHeight * (0.65 + heat * 0.5),
        this.emberOrigin.z + this.currentExplode * 0.24 + Math.sin(swirl) * rad,
      );

      const envelope = Math.sin(life * Math.PI);
      const s = p.baseScale * envelope * (0.45 + heat * 0.8);
      _scaleVec.set(s, s * 1.4, s);
      _quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, swirl);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.sparkMesh.setMatrixAt(i, _mat4);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 85);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || !this.isVisible) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 85);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (this.disposed || !this.isVisible) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed || !this.isVisible) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // Smooth exploded-view transition
    if (Math.abs(this.targetExplode - this.currentExplode) > 0.0005) {
      this.currentExplode = THREE.MathUtils.damp(
        this.currentExplode,
        this.targetExplode,
        6.2,
        delta,
      );
      this.applyExplode(this.currentExplode);
    }

    // Smooth ember thermal glow & organic flicker
    this.currentHeat = THREE.MathUtils.damp(this.currentHeat, this.targetHeat, 5.2, delta);
    const flicker =
      1 +
      Math.sin(elapsed * 5.0) * 0.08 +
      Math.sin(elapsed * 11.3 + 1.1) * 0.045;
    const emIntensity = this.currentHeat * 2.55 * flicker;
    for (const mat of this.emberMaterials) {
      mat.emissiveIntensity = emIntensity;
    }
    this.emberLight.position.set(
      this.emberOrigin.x - this.currentExplode * 0.34,
      this.emberOrigin.y + this.currentExplode * 0.45 + 0.16,
      this.emberOrigin.z + this.currentExplode * 0.24,
    );
    this.emberLight.intensity = this.currentHeat * 3.0 * flicker;

    this.updateSparks(elapsed, this.currentHeat);
    this.controls.update();

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.intersectionObserver?.disconnect();

    this.controls.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.posterTextureCache.forEach((t) => t.dispose());
    this.posterTextureCache.clear();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();

    const dom = this.renderer.domElement;
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
