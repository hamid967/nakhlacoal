import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import { createProceduralTextures } from '@/features/three/textures';
import { detectSoftwareWebGL } from '@/features/three/sceneEngine';

type Face = 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom';

interface InspectionSpot {
  face: Face;
  label: string;
  value: string;
  desc: string;
  pinPos: [number, number, number];
  camPos: [number, number, number];
}

const inspectionSpots: InspectionSpot[] = [
  {
    face: 'front',
    label: 'نسبة الكربون',
    value: '٨٥٪',
    desc: 'كربون ثابت عالي يمنح احتراقاً نظيفاً وطويلاً.',
    pinPos: [0.18, 0.92, 0.56],
    camPos: [0.4, 1.05, 3.1],
  },
  {
    face: 'front',
    label: 'الكثافة',
    value: '١٫١ غ/سم³',
    desc: 'بنية مضغوطة تضمن ثبات الجمرة وعدم التفتت.',
    pinPos: [-0.22, 0.62, 0.56],
    camPos: [-0.6, 0.8, 3.1],
  },
  {
    face: 'right',
    label: 'السطح',
    value: 'مصقول',
    desc: 'سطح ناعم مغلق يقلل الرماد المتطاير.',
    pinPos: [0.56, 0.82, 0.1],
    camPos: [3.1, 1.05, 0.5],
  },
  {
    face: 'top',
    label: 'مقاومة الضغط',
    value: '٤٢ MPa',
    desc: 'يتحمل الشحن والتكديس دون كسر.',
    pinPos: [0.05, 1.32, 0.05],
    camPos: [0.4, 3.3, 1.2],
  },
  {
    face: 'back',
    label: 'المقاومة الحرارية',
    value: '٧٥٠°م',
    desc: 'يحافظ على الحرارة القصوى طوال جلسة الشواء.',
    pinPos: [0.0, 0.82, -0.56],
    camPos: [-0.4, 1.05, -3.1],
  },
  {
    face: 'left',
    label: 'الرماد',
    value: '٣٪',
    desc: 'رماد منخفض يعني نظافة أعلى وقيمة أكبر لكل كجم.',
    pinPos: [-0.56, 0.78, -0.08],
    camPos: [-3.1, 1.0, 0.4],
  },
];

const DEFAULT_CAM: [number, number, number] = [2.35, 1.75, 2.55];
const LOOK_TARGET: [number, number, number] = [0, 0.8, 0];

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

interface LabViewerHandle {
  focusCamera: (pos: [number, number, number]) => void;
  setAutoRotate: (enabled: boolean) => void;
  setActivePin: (index: number | null) => void;
}

export default function InspectionCube() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<LabViewerHandle | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1411);
    scene.fog = new THREE.FogExp2(0x0c1411, 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(...DEFAULT_CAM);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.9;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...LOOK_TARGET);
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.9;

    // 3-point warm/cool lab lighting
    const hemi = new THREE.HemisphereLight(0x8db9d8, 0x261d14, 0.8);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe4bc, 2.5);
    key.position.set(3.8, 5.5, 3.6);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -2.8;
    key.shadow.camera.right = 2.8;
    key.shadow.camera.top = 2.8;
    key.shadow.camera.bottom = -2.8;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xaad0f5, 1.2);
    rim.position.set(-4.0, 3.2, -3.6);
    scene.add(rim);

    const emberGlow = new THREE.PointLight(0xff6b21, 1.8, 4.5, 2);
    emberGlow.position.set(0, 0.95, 0);
    scene.add(emberGlow);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    // Ground floor & soft radial contact shadow
    const floorGeo = new THREE.CircleGeometry(14, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x101915, roughness: 0.8, metalness: 0.06 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);
    geos.push(floorGeo);
    mats.push(floorMat);

    const shadowGeo = new THREE.PlaneGeometry(2.6, 2.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);
    geos.push(shadowGeo);
    mats.push(shadowMat);

    // Composite 5-part laboratory charcoal inspection rig (grounded at y = 0)
    const rig = new THREE.Group();

    // 1. Turned marble laboratory base
    const basePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.95, 0),
      new THREE.Vector2(0.98, 0.08),
      new THREE.Vector2(0.84, 0.14),
      new THREE.Vector2(0.74, 0.18),
      new THREE.Vector2(0.01, 0.18),
    ];
    const baseGeo = new THREE.LatheGeometry(basePts, 40);
    const marbleMat = new THREE.MeshStandardMaterial({
      map: textures.marbleAlbedo,
      roughnessMap: textures.marbleRoughness,
      roughness: 0.28,
      metalness: 0.06,
    });
    const baseMesh = new THREE.Mesh(baseGeo, marbleMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    rig.add(baseMesh);
    geos.push(baseGeo);
    mats.push(marbleMat);

    // 2. Brushed-brass measurement ring & 4 corner support prongs
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4ae57,
      metalness: 0.94,
      roughness: 0.2,
      bumpMap: textures.brassBump,
      bumpScale: 0.008,
      anisotropy: 0.8,
    });
    mats.push(brassMat);

    const caliperRingGeo = new THREE.TorusGeometry(0.8, 0.024, 14, 48);
    caliperRingGeo.rotateX(Math.PI / 2);
    caliperRingGeo.translate(0, 0.195, 0);
    const caliperRing = new THREE.Mesh(caliperRingGeo, brassMat);
    caliperRing.castShadow = true;
    rig.add(caliperRing);
    geos.push(caliperRingGeo);

    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.68, 0.19, 0),
      new THREE.Vector3(0.56, 0.28, 0),
      new THREE.Vector3(0.51, 0.34, 0),
    ]);
    const prongGeo = new THREE.TubeGeometry(prongCurve, 14, 0.022, 8, false);
    geos.push(prongGeo);
    for (let i = 0; i < 4; i++) {
      const prong = new THREE.Mesh(prongGeo, brassMat);
      prong.rotation.y = (i / 4) * Math.PI * 2 + Math.PI / 4;
      prong.castShadow = true;
      rig.add(prong);
    }

    // 3. Beveled high-density Palm Charcoal hero specimen cube
    const cubeShape = createRoundedSquareShape(0.86, 0.11);
    const cubeGeo = new THREE.ExtrudeGeometry(cubeShape, {
      depth: 0.82,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 2,
      bevelSize: 0.07,
      bevelThickness: 0.08,
    });
    cubeGeo.center();
    const posAttr = cubeGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const n = Math.sin(x * 14) * Math.cos(y * 17) * Math.sin(z * 13) * 0.015;
      posAttr.setXYZ(i, x + n, y + n * 0.8, z + n);
    }
    posAttr.needsUpdate = true;
    cubeGeo.computeVertexNormals();
    geos.push(cubeGeo);

    const charcoalMat = new THREE.MeshStandardMaterial({
      map: textures.charcoalAlbedo,
      bumpMap: textures.charcoalBump,
      bumpScale: 0.036,
      roughnessMap: textures.charcoalRoughness,
      roughness: 0.92,
      metalness: 0.04,
      emissive: new THREE.Color(0xff5a12),
      emissiveMap: textures.charcoalEmissive,
      emissiveIntensity: 1.45,
    });
    mats.push(charcoalMat);

    const cubeMesh = new THREE.Mesh(cubeGeo, charcoalMat);
    cubeMesh.position.y = 0.8;
    cubeMesh.castShadow = true;
    cubeMesh.receiveShadow = true;
    rig.add(cubeMesh);

    // 4. 6 Interactive gold lab inspection marker pins (layer 1 raycastable)
    const pinGeo = new THREE.SphereGeometry(0.048, 16, 16);
    geos.push(pinGeo);
    const pinMeshes: THREE.Mesh[] = [];
    const pinMats: THREE.MeshStandardMaterial[] = [];

    inspectionSpots.forEach((spot, idx) => {
      const pMat = new THREE.MeshStandardMaterial({
        color: 0xe6c985,
        metalness: 0.88,
        roughness: 0.22,
        emissive: new THREE.Color(0xcfa94f),
        emissiveIntensity: 0.35,
      });
      pinMats.push(pMat);
      mats.push(pMat);
      const pin = new THREE.Mesh(pinGeo, pMat);
      pin.position.set(...spot.pinPos);
      pin.layers.enable(1);
      pin.userData.spotIndex = idx;
      rig.add(pin);
      pinMeshes.push(pin);
    });

    scene.add(rig);

    let camGoal: THREE.Vector3 | null = null;
    controls.addEventListener('start', () => {
      camGoal = null;
    });

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pinMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.spotIndex as number;
        setActive(idx);
        setAuto(false);
        controls.autoRotate = false;
        camGoal = new THREE.Vector3(...inspectionSpots[idx].camPos);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
    renderer.domElement.addEventListener('pointerup', onPointerUp, { passive: true });

    viewerRef.current = {
      focusCamera: (pos) => {
        camGoal = new THREE.Vector3(...pos);
      },
      setAutoRotate: (enabled) => {
        controls.autoRotate = !isSoftwareGl && enabled;
      },
      setActivePin: (idx) => {
        pinMats.forEach((m, i) => {
          const isSel = idx === i;
          m.emissive.setHex(isSel ? 0xff7b29 : 0xcfa94f);
          m.emissiveIntensity = isSel ? 1.8 : 0.35;
          pinMeshes[i].scale.setScalar(isSel ? 1.38 : 1);
        });
      },
    };

    const ro = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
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
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      charcoalMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 4.2) * 0.15;
      emberGlow.intensity = 1.7 + Math.sin(elapsed * 4.2) * 0.22;

      if (camGoal) {
        const alpha = 1 - Math.exp(-5.5 * delta);
        camera.position.lerp(camGoal, alpha);
        if (camera.position.distanceToSquared(camGoal) < 0.0005) {
          camera.position.copy(camGoal);
          camGoal = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      disposed = true;
      viewerRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    viewerRef.current?.setActivePin(active);
  }, [active]);

  const focusSpot = (i: number) => {
    setActive(i);
    setAuto(false);
    viewerRef.current?.setAutoRotate(false);
    viewerRef.current?.focusCamera(inspectionSpots[i].camPos);
  };

  const toggleAuto = () => {
    setAuto((prev) => {
      const next = !prev;
      viewerRef.current?.setAutoRotate(next);
      return next;
    });
  };

  const reset = () => {
    setActive(null);
    setAuto(true);
    viewerRef.current?.setAutoRotate(true);
    viewerRef.current?.focusCamera(DEFAULT_CAM);
  };

  return (
    <div className="grid lg:grid-cols-[1.05fr,1fr] gap-10 items-center">
      <div className="relative">
        <div className="relative h-[440px] w-full overflow-hidden rounded-2xl border border-gold/30 bg-[#0C1411] shadow-luxe">
          {/* Isolated WebGL canvas mount */}
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label="نموذج فحص فحم النخلة ثلاثي الأبعاد"
          />
          <Link
            to="/showroom"
            className="absolute top-3 end-3 inline-flex items-center gap-1.5 rounded-sm border border-[#CFA94F]/40 bg-[#0C1411]/95 px-3 py-1.5 text-xs font-medium text-[#EBD293] transition-colors hover:bg-[#172820]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
            <span>المعرض ثلاثي الأبعاد الكامل</span>
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-arabic text-sm">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-foreground text-background hover:bg-jade transition"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            <span>إعادة ضبط</span>
          </button>
          <button
            type="button"
            onClick={toggleAuto}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gold/40 hover:bg-gold/10 transition"
          >
            {auto ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
            <span>{auto ? 'إيقاف الدوران' : 'تشغيل الدوران'}</span>
          </button>
        </div>
        <p className="mt-2.5 text-center text-xs text-muted-foreground font-arabic">
          اسحب للتدوير بزاوية ٣٦٠° • عجلة الفأرة للتقريب • انقر النقاط الذهبية أو البطاقات للتركيز
        </p>
      </div>

      <ul className="space-y-3 font-arabic">
        {inspectionSpots.map((s, i) => (
          <motion.li
            key={s.label}
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            onMouseEnter={() => setActive(i)}
            onClick={() => focusSpot(i)}
            className={`group cursor-pointer p-4 rounded-2xl border transition-all ${
              active === i
                ? 'bg-foreground text-background border-gold shadow-gold scale-[1.01]'
                : 'bg-surface border-border hover:border-gold/50'
            }`}
          >
            <div className="flex items-center gap-4">
              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors ${
                  active === i ? 'bg-gold-hi text-foreground' : 'bg-gold/15 text-gold-ink'
                }`}
              >
                {i + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h4 className="font-bold">{s.label}</h4>
                  <span className={`text-lg font-semibold ${active === i ? 'text-gold-hi' : 'text-jade'}`}>
                    {s.value}
                  </span>
                </div>
                <p className={`text-sm leading-relaxed mt-1 ${active === i ? 'text-background/75' : 'text-muted-foreground'}`}>
                  {s.desc}
                </p>
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
