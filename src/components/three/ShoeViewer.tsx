import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PartCode, PartColors } from '../../lib/model-meta';

/* ------------------------------------------------------------------------- *
 * Material handling
 *
 * glTF shares one material instance across every primitive that references it,
 * so recolouring must clone per mesh first — otherwise "sole" would paint the
 * upper too. Each mesh gets `userData.part` from its material/node name so the
 * rest of the app never needs to know the asset's internal naming.
 * ------------------------------------------------------------------------- */

export type PartMeshMap = Map<PartCode, THREE.Mesh[]>;

const NAME_ALIASES: Record<string, PartCode> = {
  mesh: 'mesh', upper: 'mesh', body: 'mesh',
  sole: 'sole', midsole: 'sole', outsole: 'sole',
  caps: 'capToe', captoe: 'capToe', 'toe-cap': 'capToe', toecap: 'capToe',
  stripes: 'stripes', stripe: 'stripes', overlay: 'stripes',
  band: 'band', heelcounters: 'band', 'heel-counter': 'band',
  laces: 'laces', lace: 'laces',
  eyelets: 'eyelets', eyelet: 'eyelets',
  patch: 'patch', label: 'patch', tongue: 'patch',
  inner: 'lining', lining: 'lining', sock: 'lining', interior: 'lining',
};

function normalisePart(raw: string | undefined, parts: PartCode[]): PartCode | null {
  if (!raw) return null;
  const k = raw.toLowerCase().replace(/[\s_]+/g, '');
  const mapped = NAME_ALIASES[k] ?? NAME_ALIASES[k.replace(/-/g, '')];
  if (mapped && parts.includes(mapped)) return mapped;
  // fall back to a direct match on the contract codes
  const direct = parts.find((p) => p.toLowerCase() === k);
  return direct ?? null;
}

export function prepareScene(scene: THREE.Object3D, parts: PartCode[]): { map: PartMeshMap; meshes: THREE.Mesh[] } {
  const map: PartMeshMap = new Map();
  const meshes: THREE.Mesh[] = [];
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const matName = Array.isArray(mesh.material)
      ? (mesh.material[0] as THREE.MeshStandardMaterial | undefined)?.name
      : (mesh.material as THREE.MeshStandardMaterial | undefined)?.name;
    const part = normalisePart(matName, parts) ?? normalisePart(mesh.name, parts);
    if (!part) return;

    // clone materials so parts stay independent
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map((m) => m.clone());
    else if (mesh.material) mesh.material = (mesh.material as THREE.Material).clone();

    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.userData.part = part;
    meshes.push(mesh);
    map.set(part, [...(map.get(part) ?? []), mesh]);
  });
  return { map, meshes };
}

function applyColors(map: PartMeshMap, colors: PartColors) {
  for (const [part, list] of map) {
    const hex = colors[part];
    if (!hex) continue;
    for (const mesh of list) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (!std?.isMeshStandardMaterial) continue;
        std.color.setStyle(hex, THREE.SRGBColorSpace);
        std.needsUpdate = true;
      }
    }
  }
}

/**
 * Centre the model on the origin and place it on y=0 so framing is stable.
 * `targetHeight` is the on-screen height in metres; the size picker varies it
 * so a 46 really does look bigger than a 40.
 */
function normaliseTransform(scene: THREE.Object3D, targetHeight = 0.13) {
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  scene.position.set(-centre.x, -box.min.y, -centre.z);
  const scale = targetHeight / Math.max(0.001, size.y);
  const wrapper = new THREE.Group();
  wrapper.add(scene);
  wrapper.scale.setScalar(scale);
  return { wrapper, size, scale };
}

/* ------------------------------------------------------------------------- *
 * Loader
 * ------------------------------------------------------------------------- */

function useShoeModel(url: string, parts: PartCode[], targetHeight: number) {
  const [state, setState] = useState<{ wrapper: THREE.Group | null; map: PartMeshMap; error: string | null; loadMs?: number }>({
    wrapper: null, map: new Map(), error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const started = performance.now();
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (cancelled) return;
        const { map } = prepareScene(gltf.scene, parts);
        const { wrapper } = normaliseTransform(gltf.scene, targetHeight);
        setState({ wrapper, map, error: null, loadMs: Math.round(performance.now() - started) });
      },
      undefined,
      (err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err ?? 'load failed');
        setState({ wrapper: null, map: new Map(), error: message });
      },
    );
    return () => { cancelled = true; };
  }, [url, parts, targetHeight]);

  useEffect(() => () => {
    state.wrapper?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) (m as THREE.Material | undefined)?.dispose();
    });
  }, [state.wrapper]);

  return state;
}

/* ------------------------------------------------------------------------- *
 * Interactive model
 * ------------------------------------------------------------------------- */

type Props = {
  url: string;
  parts: PartCode[];
  colors: PartColors;
  mode: 'view' | 'customize';
  activePart: PartCode | null;
  onPickPart?: (p: PartCode) => void;
  onLoaded?: (info: { loadMs: number; meshCount: number }) => void;
  onError?: (message: string) => void;
  spin?: boolean;
  /** on-screen height of the shoe in metres — grows with the selected size */
  targetHeight?: number;
};

function ShoeRig({ url, parts, colors, mode, activePart, onPickPart, onLoaded, onError, spin, targetHeight = 0.13 }: Props) {
  const { wrapper, map, error, loadMs } = useShoeModel(url, parts, targetHeight);
  const controls = useRef<any>(null);
  const { invalidate } = useThree();
  const [hovered, setHovered] = useState<PartCode | null>(null);

  useLayoutEffect(() => { applyColors(map, colors); invalidate(); }, [map, colors, invalidate]);

  useEffect(() => {
    if (wrapper) onLoaded?.({ loadMs: loadMs ?? 0, meshCount: map.size });
  }, [wrapper, loadMs, map.size, onLoaded]);

  // a model that fails to parse must not leave an unexplained empty stage:
  // the parent swaps in the product photo and says so
  useEffect(() => { if (error) onError?.(error); }, [error, onError]);

  // highlight the hovered/active part with a subtle emissive lift
  useLayoutEffect(() => {
    for (const [part, list] of map) {
      const on = mode === 'customize' && (part === hovered || part === activePart);
      for (const mesh of list) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (!std?.isMeshStandardMaterial) continue;
          std.emissive.setStyle(on ? '#ffffff' : '#000000', THREE.SRGBColorSpace);
          std.emissiveIntensity = on ? 0.14 : 0;
        }
      }
    }
    invalidate();
  }, [map, hovered, activePart, mode, invalidate]);

  // Track press position so an orbit drag is not mistaken for a part click.
  // Crucially we never stopPropagation on move/down: OrbitControls listens on
  // the same canvas and would stop rotating in customise mode.
  const pressRef = useRef<{ x: number; y: number; part?: PartCode } | null>(null);

  const handleMove = useCallback((e: any) => {
    if (mode !== 'customize') return;
    const part = e.object?.userData?.part as PartCode | undefined;
    if (part) setHovered(part);
  }, [mode]);

  const handleOut = useCallback(() => setHovered(null), []);

  const handleDown = useCallback((e: any) => {
    if (mode !== 'customize') return;
    pressRef.current = { x: e.clientX, y: e.clientY, part: e.object?.userData?.part };
  }, [mode]);

  const handleClick = useCallback((e: any) => {
    if (mode !== 'customize') return;
    const press = pressRef.current;
    pressRef.current = null;
    // a drag that travelled more than a few pixels was a rotation, not a tap
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) return;
    const part = e.object?.userData?.part as PartCode | undefined;
    if (part) onPickPart?.(part);
  }, [mode, onPickPart]);

  return (
    <>
      {wrapper && (
        <group
          onPointerMove={handleMove}
          onPointerOut={handleOut}
          onPointerDown={handleDown}
          onClick={handleClick}
        >
          <primitive object={wrapper} />
        </group>
      )}
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        autoRotate={!!spin}
        autoRotateSpeed={0.9}
        minDistance={0.12}
        maxDistance={0.46}
        minPolarAngle={Math.PI * 0.09}
        maxPolarAngle={Math.PI * 0.55}
        target={[0, 0.055, 0]}
      />
      <ContactShadows
        position={[0, 0.0005, 0]}
        opacity={0.34}
        scale={0.6}
        blur={2.6}
        far={0.25}
        resolution={512}
        color="#5c5445"
      />
      {/*
        Studio lighting built from local lightformers.

        This used to be <Environment preset="studio" />, which makes drei fetch a
        1–2 MB HDR from raw.githack.com at runtime. That request was the single
        biggest cause of the slow first paint (and it is a third-party origin, so
        it can also simply fail). Lightformers render inside the scene, need no
        network fetch, and give the same soft key/fill/rim setup.
      */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} position={[0, 1.2, 0.7]} scale={[3, 1.4, 1]} target={[0, 0, 0]} color="#fff8ee" />
        <Lightformer form="rect" intensity={1.1} position={[-1.4, 0.6, 0.4]} scale={[1.6, 1.6, 1]} target={[0, 0, 0]} color="#dbe6ff" />
        <Lightformer form="rect" intensity={0.9} position={[1.5, 0.5, -0.6]} scale={[1.4, 1.4, 1]} target={[0, 0, 0]} color="#ffffff" />
        <Lightformer form="circle" intensity={0.7} position={[0, -0.7, 0.2]} scale={[2, 2, 1]} target={[0, 0, 0]} color="#f4f1ea" />
      </Environment>
      <ambientLight intensity={0.32} />
      <directionalLight position={[0.4, 0.9, 0.5]} intensity={2.0} color="#fff8ee" />
      <directionalLight position={[-0.7, 0.4, -0.45]} intensity={0.7} color="#dbe6ff" />
      {error && null}
    </>
  );
}

/* ------------------------------------------------------------------------- *
 * Canvas shell with fallback
 * ------------------------------------------------------------------------- */

export default function ShoeViewer({
  url, parts, colors, mode, activePart, onPickPart, onLoaded, onError, spin, targetHeight, fallbackImage,
}: {
  url: string;
  parts: PartCode[];
  colors: PartColors;
  mode: 'view' | 'customize';
  activePart: PartCode | null;
  onPickPart?: (p: PartCode) => void;
  onLoaded?: (info: { loadMs: number; meshCount: number }) => void;
  onError?: (message: string) => void;
  spin?: boolean;
  targetHeight?: number;
  /** shown if the model cannot be loaded, so the stage is never blank */
  fallbackImage?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const handleError = useCallback((message: string) => {
    setFailed(message);
    onError?.(message);
  }, [onError]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    if (!gl) handleError('webgl-unavailable');
  }, [handleError]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="max-w-xs text-sm text-muted">
          نمایش سه‌بعدی در این مرورگر بارگذاری نشد — تصویر محصول نمایش داده می‌شود.
        </p>
        {fallbackImage && (
          <img src={fallbackImage} alt="" width="1200" height="900" className="max-h-64 rounded-lg object-contain" />
        )}
        <code className="rounded-xs bg-paper-2 px-2 py-1 font-mono text-[10px] text-muted">{failed}</code>
      </div>
    );
  }

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: [0.28, 0.15, 0.30], fov: 32, near: 0.01, far: 8 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
    >
      <Suspense fallback={null}>
        <ShoeRig
          url={url}
          parts={parts}
          colors={colors}
          mode={mode}
          activePart={activePart}
          onPickPart={onPickPart}
          onLoaded={onLoaded}
          onError={handleError}
          spin={spin}
          targetHeight={targetHeight}
        />
      </Suspense>
    </Canvas>
  );
}
