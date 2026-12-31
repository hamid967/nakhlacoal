/**
 * Three.js Studio Engine for the Palm Charcoal 3D Showcase (/studio-3d).
 *
 * Follows studio PBR standards:
 *   - ACESFilmicToneMapping + SRGBColorSpace + RoomEnvironment (PMREMGenerator)
 *   - Warm directional key light + cool HemisphereLight fill + horizon-matched FogExp2
 *   - RectAreaLight softboxes on hardware GPUs (skipped on software WebGL)
 *   - Software WebGL detection from GPU renderer string ONLY for render cost
 *   - Coalesced requestRender() for idle efficiency + afterDraw(tick) pacing on software WebGL
 *   - Pre-allocated scratch math helpers (zero GC inside animation loop)
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CAMERA_PRESETS,
  computeExplodeOffsets,
  computeIgnitionState,
  damp,
  isSoftwareWebGLRendererName,
  portraitDistanceScale,
  type CameraPresetId,
  type StudioMode,
} from './studioMath';
import {
  createCharcoalPbrMaps,
  createPackagingMaps,
  createPedestalMaps,
} from './proceduralTextures';
import {
  buildCharcoalCubeGroup,
  buildPackagingGroup,
  buildPedestalGroup,
  buildSparkField,
} from './models';

export interface StudioController {
  setMode: (mode: StudioMode) => void;
  setIgnition: (progress: number) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setAutoRotate: (enabled: boolean) => void;
  resetView: () => void;
  getDebugState: () => {
    mode: StudioMode;
    ignition: number;
    tempC: number;
    isSoftwareGl: boolean;
    camPos: [number, number, number];
    explode: number;
  };
  dispose: () => void;
}

// Pre-allocated scratch helpers (zero GC in frame loop)
const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoftwareWebGLRendererName(gpu);
  } catch {
    return true;
  }
}

export function createStudioScene(
  mount: HTMLElement,
  initial: {
    mode: StudioMode;
    ignition: number;
    preset: CameraPresetId;
    autoRotate: boolean;
  },
): StudioController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(1, mount.clientWidth || window.innerWidth);
  const height = Math.max(1, mount.clientHeight || window.innerHeight);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  const sceneBgHex = 0x070d0a;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sceneBgHex);
  scene.fog = new THREE.FogExp2(sceneBgHex, 0.068);

  // Studio environment reflections (RoomEnvironment) on every device
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmremGenerator.dispose();

  // Camera (automatically pulls back on portrait mobile viewports so cube & box both fit)
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 80);
  const initPreset = CAMERA_PRESETS[initial.preset];
  const initScale = portraitDistanceScale(width / height);
  camera.position.set(
    initPreset.target.x + (initPreset.position.x - initPreset.target.x) * initScale,
    initPreset.target.y + (initPreset.position.y - initPreset.target.y) * initScale,
    initPreset.target.z + (initPreset.position.z - initPreset.target.z) * initScale,
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(initPreset.target.x, initPreset.target.y, initPreset.target.z);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.45;
  controls.maxDistance = 8.2;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.autoRotate = isSoftwareGl ? false : initial.autoRotate;
  controls.autoRotateSpeed = 0.85;
  controls.update();

  // Lighting rig: warm key + cool Hemisphere fill + rim + dynamic ember point light
  const hemi = new THREE.HemisphereLight(0xaec4d8, 0x1a1510, 0.58);
  hemi.position.set(0, 8, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe4bc, 2.35);
  keyLight.position.set(3.8, 5.4, 3.6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.8;
  keyLight.shadow.camera.far = 16;
  const d = 3.6;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd8b46d, 0.95);
  rimLight.position.set(-4.2, 2.6, -3.5);
  scene.add(rimLight);

  const emberLight = new THREE.PointLight(0xff6b22, 0, 5.5, 1.8);
  emberLight.position.set(-0.65, 0.65, 0.25);
  scene.add(emberLight);

  // Soft studio box strip lights (skipped on software WebGL for speed)
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softboxRight = new THREE.RectAreaLight(0xfff0d4, 2.2, 2.6, 4.0);
    softboxRight.position.set(4.6, 2.4, 1.2);
    softboxRight.lookAt(0, 0.7, 0);
    scene.add(softboxRight);

    const softboxTop = new THREE.RectAreaLight(0xdbe8f5, 1.1, 4.0, 2.4);
    softboxTop.position.set(-1.5, 4.8, 0.2);
    softboxTop.lookAt(0, 0.4, 0);
    scene.add(softboxTop);
  }

  // Procedural PBR textures
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const charcoalMaps = createCharcoalPbrMaps(maxAniso);
  const packMaps = createPackagingMaps(maxAniso);
  const pedestalMaps = createPedestalMaps(maxAniso);

  // Composite procedural 3D hero assemblies
  const pedestal = buildPedestalGroup(pedestalMaps, !isSoftwareGl);
  scene.add(pedestal.group);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const cube = buildCharcoalCubeGroup(charcoalMaps, pedestalMaps.shadowDisc, !isSoftwareGl);
  stageGroup.add(cube.group);

  const pack = buildPackagingGroup(packMaps, charcoalMaps, pedestalMaps.shadowDisc, !isSoftwareGl);
  stageGroup.add(pack.group);

  const sparks = buildSparkField(64);
  cube.group.add(sparks.mesh);

  // Dynamic state
  let mode: StudioMode = initial.mode;
  let ignitionProgress = initial.ignition;
  let autoRotate = isSoftwareGl ? false : initial.autoRotate;
  let explodeCurrent = mode === 'exploded' ? 1 : 0;
  let explodeTarget = mode === 'exploded' ? 1 : 0;

  let camLerpActive = false;
  let disposed = false;
  let frameId = 0;
  let loopActive = false;
  let renderBusy = false;
  let renderDirty = false;
  let lastNow = performance.now();
  let simTime = 0;

  // Target layout positions per mode
  const layoutState = {
    cubeX: -0.68,
    cubeZ: 0.26,
    cubeScale: 1,
    packX: 0.62,
    packZ: -0.14,
    packRotY: -0.34,
    packScale: 1,
  };

  function getModeLayout(m: StudioMode) {
    if (m === 'cube') {
      return { cubeX: 0, cubeZ: 0, cubeScale: 1.32, packX: 0.8, packZ: -0.4, packRotY: -0.3, packScale: 0 };
    }
    if (m === 'pack') {
      return { cubeX: -0.8, cubeZ: 0.4, cubeScale: 0, packX: 0, packZ: 0, packRotY: -0.18, packScale: 1.08 };
    }
    if (m === 'exploded') {
      return { cubeX: -0.78, cubeZ: 0.28, cubeScale: 1.02, packX: 0.72, packZ: -0.12, packRotY: -0.28, packScale: 0.96 };
    }
    return { cubeX: -0.68, cubeZ: 0.26, cubeScale: 1.0, packX: 0.62, packZ: -0.14, packRotY: -0.34, packScale: 1.0 };
  }

  // Apply initial layout instantaneously (zero snap glitch on mount)
  Object.assign(layoutState, getModeLayout(mode));
  cube.group.position.set(layoutState.cubeX, 0, layoutState.cubeZ);
  cube.group.scale.setScalar(Math.max(0.001, layoutState.cubeScale));
  cube.group.visible = layoutState.cubeScale > 0.02;
  pack.group.position.set(layoutState.packX, 0, layoutState.packZ);
  pack.group.rotation.y = layoutState.packRotY;
  pack.group.scale.setScalar(Math.max(0.001, layoutState.packScale));
  pack.group.visible = layoutState.packScale > 0.02;

  function applyIgnitionAndSparks(tSec: number) {
    const ig = computeIgnitionState(ignitionProgress);
    const pulse = 0.9 + 0.1 * Math.sin(tSec * 3.2);

    cube.cubeMat.emissiveIntensity = ig.emberIntensity * 2.35 * pulse;
    cube.coreMat.emissiveIntensity = 0.25 + ig.emberIntensity * 3.1 * pulse;
    // Fade ash cap during exploded view so it never appears like an opaque ghost box.
    cube.ashMat.opacity = ig.ashCoverage * 0.72 * (1 - explodeCurrent * 0.65);

    emberLight.intensity = ig.emberIntensity * 3.0 * pulse;
    emberLight.position.set(
      layoutState.cubeX,
      0.68 + computeExplodeOffsets(explodeCurrent).cubeY,
      layoutState.cubeZ + 0.18,
    );

    const activeSparks = ig.sparkRate > 0.02 && cube.group.visible;
    sparks.mesh.visible = activeSparks;
    if (activeSparks) {
      const baseY = 0.62 + computeExplodeOffsets(explodeCurrent).cubeY;
      for (let i = 0; i < sparks.seeds.length; i++) {
        const s = sparks.seeds[i];
        const life = (tSec * s.speed + s.phase) % 1;
        const rise = life * 1.25;
        const swayX = Math.sin(tSec * 1.9 + s.angle) * (0.04 + life * 0.10);
        const swayZ = Math.cos(tSec * 1.6 + s.angle) * (0.04 + life * 0.10);
        _vec3.set(
          Math.cos(s.angle) * s.radius + swayX,
          baseY + rise,
          Math.sin(s.angle) * s.radius + swayZ,
        );
        const fade = Math.sin(life * Math.PI) * ig.sparkRate;
        const sc = s.scale * fade * 1.05;
        _scale.set(Math.max(0.0001, sc * 0.85), Math.max(0.0001, sc * 1.65), Math.max(0.0001, sc * 0.85));
        _euler.set(tSec * 1.2 + i * 0.4, tSec * 1.4, 0);
        _quat.setFromEuler(_euler);
        _mat4.compose(_vec3, _quat, _scale);
        sparks.mesh.setMatrixAt(i, _mat4);
        _color.setHSL(0.065 + life * 0.035, 0.96, 0.56 + (1 - life) * 0.24);
        sparks.mesh.setColorAt(i, _color);
      }
      sparks.mesh.instanceMatrix.needsUpdate = true;
      if (sparks.mesh.instanceColor) sparks.mesh.instanceColor.needsUpdate = true;
    }
  }

  function stepSimulation(dt: number): boolean {
    const safeDt = Math.min(dt, 0.08);
    simTime += safeDt;

    const targetLayout = getModeLayout(mode);
    let moving = false;

    const eps = 0.003;
    const dampField = (key: keyof typeof layoutState) => {
      const next = damp(layoutState[key], targetLayout[key], 6.5, safeDt);
      if (Math.abs(next - targetLayout[key]) > eps) moving = true;
      layoutState[key] = next;
    };
    dampField('cubeX');
    dampField('cubeZ');
    dampField('cubeScale');
    dampField('packX');
    dampField('packZ');
    dampField('packRotY');
    dampField('packScale');

    cube.group.position.set(layoutState.cubeX, 0, layoutState.cubeZ);
    cube.group.scale.setScalar(Math.max(0.001, layoutState.cubeScale));
    cube.group.visible = layoutState.cubeScale > 0.02;

    pack.group.position.set(layoutState.packX, 0, layoutState.packZ);
    pack.group.rotation.y = layoutState.packRotY;
    pack.group.scale.setScalar(Math.max(0.001, layoutState.packScale));
    pack.group.visible = layoutState.packScale > 0.02;

    // Exploded view offsets
    const nextExplode = damp(explodeCurrent, explodeTarget, 6.2, safeDt);
    if (Math.abs(nextExplode - explodeTarget) > eps) moving = true;
    explodeCurrent = nextExplode;
    const ex = computeExplodeOffsets(explodeCurrent);

    cube.cubeShell.position.y = 0.39 + ex.cubeY;
    cube.emberCore.position.y = 0.39 + ex.coreY;
    cube.emberCore.scale.setScalar(ex.coreScale);
    cube.emberCore.visible = explodeCurrent > 0.03;
    cube.ashCap.position.y = 0.39 + ex.ashCapY;

    pack.lidPivot.rotation.x = -ex.packLidAngle;
    pack.goldCollar.position.y = 0.026 + ex.packCollarY;
    pack.foilPouch.position.y = 1.40 + ex.packPouchY;
    pack.foilPouch.visible = explodeCurrent > 0.03;
    pack.innerCubes.position.y = 1.24 + ex.packCubesY;
    pack.innerCubes.visible = explodeCurrent > 0.03;
    pedestal.brassRing.position.y = -0.008 + ex.pedestalRingY;

    // Smooth camera preset lerp (cancels on arrival or user drag)
    if (camLerpActive) {
      camera.position.x = damp(camera.position.x, _targetPos.x, 5.2, safeDt);
      camera.position.y = damp(camera.position.y, _targetPos.y, 5.2, safeDt);
      camera.position.z = damp(camera.position.z, _targetPos.z, 5.2, safeDt);
      controls.target.x = damp(controls.target.x, _targetLook.x, 5.2, safeDt);
      controls.target.y = damp(controls.target.y, _targetLook.y, 5.2, safeDt);
      controls.target.z = damp(controls.target.z, _targetLook.z, 5.2, safeDt);
      if (
        camera.position.distanceTo(_targetPos) < 0.015 &&
        controls.target.distanceTo(_targetLook) < 0.015
      ) {
        camLerpActive = false;
      } else {
        moving = true;
      }
    }

    const ig = computeIgnitionState(ignitionProgress);
    applyIgnitionAndSparks(simTime);
    controls.update();

    return moving || autoRotate || ig.emberIntensity > 0.02 || ig.sparkRate > 0.02;
  }

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function requestRender() {
    if (disposed || loopActive) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = (now - lastNow) / 1000;
      lastNow = now;
      const needsLoop = stepSimulation(dt);
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (disposed) return;
        if (needsLoop && !isSoftwareGl) {
          startLoop();
        } else if (renderDirty) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  }

  function startLoop() {
    if (disposed || loopActive || isSoftwareGl) return;
    loopActive = true;
    lastNow = performance.now();
    const tick = () => {
      if (disposed || !loopActive) return;
      const now = performance.now();
      const dt = (now - lastNow) / 1000;
      lastNow = now;
      const keepGoing = stepSimulation(dt);
      renderer.render(scene, camera);
      if (keepGoing) {
        frameId = requestAnimationFrame(tick);
      } else {
        loopActive = false;
      }
    };
    frameId = requestAnimationFrame(tick);
  }

  function wake() {
    if (isSoftwareGl) requestRender();
    else if (!loopActive) startLoop();
  }

  // Cancel any camera preset glide immediately when the user drags/zooms manually
  const onControlsStart = () => {
    camLerpActive = false;
  };
  const onControlsChange = () => {
    if (isSoftwareGl) requestRender();
    else if (!loopActive) startLoop();
  };
  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('change', onControlsChange);

  // Resize observer (adapts camera distance when crossing between landscape & portrait)
  let currentPreset: CameraPresetId = initial.preset;
  const ro = new ResizeObserver((entries) => {
    if (disposed) return;
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(1, Math.round(entry.contentRect.width));
    const h = Math.max(1, Math.round(entry.contentRect.height));
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (aspect < 1.05) {
      const p = CAMERA_PRESETS[currentPreset];
      const sc = portraitDistanceScale(aspect) * (mode === 'exploded' ? 1.16 : 1);
      camera.position.set(
        p.target.x + (p.position.x - p.target.x) * sc,
        p.target.y + (p.position.y - p.target.y) * sc,
        p.target.z + (p.position.z - p.target.z) * sc,
      );
      controls.target.set(p.target.x, p.target.y + (mode === 'exploded' ? 0.25 : 0), p.target.z);
      controls.update();
    }
    requestRender();
  });
  ro.observe(mount);

  // Compile shaders once on hardware GPU to avoid first-interaction stutter
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Initial frame
  applyIgnitionAndSparks(0);
  renderer.render(scene, camera);
  if (
    !isSoftwareGl &&
    (autoRotate || computeIgnitionState(ignitionProgress).emberIntensity > 0.02)
  ) {
    startLoop();
  }

  const setCameraPreset = (preset: CameraPresetId) => {
    currentPreset = preset;
    const p = CAMERA_PRESETS[preset];
    const aspect = Math.max(0.4, (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight));
    const sc = portraitDistanceScale(aspect) * (mode === 'exploded' ? 1.18 : 1);
    const lookY = p.target.y + (mode === 'exploded' ? 0.26 : 0);
    _targetPos.set(
      p.target.x + (p.position.x - p.target.x) * sc,
      lookY + (p.position.y - p.target.y) * sc,
      p.target.z + (p.position.z - p.target.z) * sc,
    );
    _targetLook.set(p.target.x, lookY, p.target.z);
    if (isSoftwareGl) {
      camera.position.copy(_targetPos);
      controls.target.copy(_targetLook);
      controls.update();
      camLerpActive = false;
      requestRender();
    } else {
      camLerpActive = true;
      wake();
    }
  };

  return {
    setMode(nextMode: StudioMode) {
      mode = nextMode;
      explodeTarget = nextMode === 'exploded' ? 1 : 0;
      if (isSoftwareGl) {
        explodeCurrent = explodeTarget;
        Object.assign(layoutState, getModeLayout(mode));
        stepSimulation(0.016);
        requestRender();
      } else {
        wake();
      }
    },
    setIgnition(progress: number) {
      ignitionProgress = Math.max(0, Math.min(1, progress));
      applyIgnitionAndSparks(simTime);
      wake();
    },
    setCameraPreset,
    setAutoRotate(enabled: boolean) {
      autoRotate = isSoftwareGl ? false : enabled;
      controls.autoRotate = autoRotate;
      if (autoRotate) wake();
    },
    resetView() {
      setCameraPreset('hero');
    },
    getDebugState() {
      const ig = computeIgnitionState(ignitionProgress);
      return {
        mode,
        ignition: ignitionProgress,
        tempC: ig.tempC,
        isSoftwareGl,
        camPos: [
          Number(camera.position.x.toFixed(2)),
          Number(camera.position.y.toFixed(2)),
          Number(camera.position.z.toFixed(2)),
        ],
        explode: Number(explodeCurrent.toFixed(2)),
      };
    },
    dispose() {
      disposed = true;
      loopActive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();

      // Dispose all geometries, materials, procedural textures, and env map
      [...cube.disposables, ...pack.disposables, ...pedestal.disposables, ...sparks.disposables].forEach(
        (d) => d.dispose(),
      );
      [
        charcoalMaps.albedo,
        charcoalMaps.bump,
        charcoalMaps.roughness,
        charcoalMaps.ember,
        charcoalMaps.ashAlpha,
        packMaps.frontAlbedo,
        packMaps.frontMetalness,
        packMaps.sideAlbedo,
        packMaps.topAlbedo,
        pedestalMaps.albedo,
        pedestalMaps.roughness,
        pedestalMaps.shadowDisc,
        envRT.texture,
      ].forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    },
  };
}
