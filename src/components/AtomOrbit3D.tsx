import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChemicalElement } from '../types/chemistry';
import { calculateAtomCameraDistance } from '../utils/chemistryEngine';
import {
  addInkOutline,
  createBadgeSprite,
  createRadialGlowTexture,
  createToonGradientMap,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
  setupRendererAndEnv,
} from '../utils/threeHelpers';
import { Pause, Play, RotateCcw, Layers, Eye, EyeOff, Sparkles } from 'lucide-react';

interface AtomOrbit3DProps {
  element: ChemicalElement;
  compact?: boolean;
  fillHeight?: boolean;
}

type AtomViewMode = 'bohr-3d' | 'bohr-planar' | 'quantum-cloud';

interface ElectronNode {
  mesh: THREE.Mesh;
  shellPivot: THREE.Group;
  radius: number;
  baseAngle: number;
  speed: number;
}

const _vec3 = new THREE.Vector3();

export const AtomOrbit3D: React.FC<AtomOrbit3DProps> = ({
  element,
  compact = false,
  fillHeight = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [viewMode, setViewMode] = useState<AtomViewMode>('bohr-3d');
  const [showOrbits, setShowOrbits] = useState(true);
  const [fourDEnabled, setFourDEnabled] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    element,
    isPlaying,
    speedMultiplier,
    viewMode,
    showOrbits,
    fourDEnabled,
  });
  stateRef.current = { element, isPlaying, speedMultiplier, viewMode, showOrbits, fourDEnabled };

  const rebuildAtomRef = useRef<(() => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let pmremEnv: THREE.Texture;
    try {
      const isSoftwareGl = detectSoftwareGl();
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 420;
      const setup = setupRendererAndEnv(width, height, isSoftwareGl);
      renderer = setup.renderer;
      pmremEnv = setup.pmremEnv;
    } catch {
      setWebglError(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1120');
    scene.fog = new THREE.FogExp2('#0b1120', 0.018);
    scene.environment = pmremEnv;

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.1,
      150
    );
    const initialDist = calculateAtomCameraDistance(stateRef.current.element.shells.length);
    camera.position.set(0, initialDist * 0.42, initialDist);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3;
    controls.maxDistance = 36;
    controls.enablePan = false;

    let targetCamDist = initialDist;
    let camTransitionActive = false;
    let isDraggingCamera = false;

    controls.addEventListener('start', () => {
      camTransitionActive = false;
      isDraggingCamera = true;
    });
    controls.addEventListener('end', () => {
      isDraggingCamera = false;
    });

    // Anime cel-shaded 3-point lighting
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.35);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-7, -4, -6);
    scene.add(rimLight);

    // Subtle floor reference ring
    const floorRingGeo = new THREE.RingGeometry(4.8, 4.94, 64);
    floorRingGeo.rotateX(-Math.PI / 2);
    const floorRingMat = new THREE.MeshBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
    floorRing.position.y = -4.2;
    scene.add(floorRing);

    // 4D Parallax anchor group
    const worldStage = new THREE.Group();
    scene.add(worldStage);

    const atomGroup = new THREE.Group();
    worldStage.add(atomGroup);

    // 4D Radiating Quantum Pulse Wave Rings
    const pulseMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
    const pulseMat2 = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0 });
    const pulseWave1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 8, 56), pulseMat1);
    const pulseWave2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 8, 56), pulseMat2);
    pulseWave1.rotation.x = Math.PI / 2.2;
    pulseWave2.rotation.y = Math.PI / 3;
    pulseWave2.rotation.x = -Math.PI / 4;
    worldStage.add(pulseWave1, pulseWave2);

    // Shared cel-shading toon gradient & glow textures
    const toonGrad = createToonGradientMap();
    const glowTex = createRadialGlowTexture('rgba(186,230,253,0.95)', 'rgba(56,189,248,0.22)');
    const valenceGlowTex = createRadialGlowTexture('rgba(254,240,138,0.95)', 'rgba(245,158,11,0.25)');

    const protonMat = new THREE.MeshToonMaterial({
      color: 0xef4444,
      gradientMap: toonGrad,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
    });
    const neutronMat = new THREE.MeshToonMaterial({
      color: 0x94a3b8,
      gradientMap: toonGrad,
    });
    const coreElectronMat = new THREE.MeshToonMaterial({
      color: 0x38bdf8,
      gradientMap: toonGrad,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
    });
    const valenceElectronMat = new THREE.MeshToonMaterial({
      color: 0xfde047,
      gradientMap: toonGrad,
      emissive: 0xd97706,
      emissiveIntensity: 0.85,
    });

    let electronNodes: ElectronNode[] = [];
    let nucleusGroup: THREE.Group | null = null;
    let orbitRings: THREE.Mesh[] = [];
    let labelDisposables: (() => void)[] = [];

    const clearLabels = () => {
      labelDisposables.forEach((fn) => fn());
      labelDisposables = [];
    };

    const buildAtom = () => {
      // Clear previous atom group cleanly
      clearLabels();
      while (atomGroup.children.length > 0) {
        const child = atomGroup.children[0];
        atomGroup.remove(child);
        disposeObject3D(child);
      }
      electronNodes = [];
      orbitRings = [];

      const { element: el, viewMode: mode, showOrbits: orbitsVisible } = stateRef.current;

      // 1. Build multi-part nucleus (protons + neutrons)
      nucleusGroup = new THREE.Group();
      const nucleonGeo = new THREE.SphereGeometry(0.19, 14, 14);
      const protons = el.atomicNumber;
      const neutrons = Math.max(0, Math.round(el.atomicMass) - protons);
      const totalActual = protons + neutrons;
      const maxVisualNucleons = 42;
      const visualCount = Math.min(totalActual, maxVisualNucleons);
      const visualProtons = Math.max(1, Math.round((protons / Math.max(1, totalActual)) * visualCount));

      if (visualCount === 1) {
        const pMesh = new THREE.Mesh(nucleonGeo, protonMat.clone());
        addInkOutline(pMesh, 1.14, 0x090d16);
        nucleusGroup.add(pMesh);
      } else {
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const clusterRadius = 0.18 + Math.cbrt(visualCount) * 0.14;
        for (let i = 0; i < visualCount; i++) {
          const isProton = i % 2 === 0 ? i / 2 < visualProtons : i > visualProtons * 2;
          const t = (i + 0.5) / visualCount;
          const phi = Math.acos(1 - 2 * t);
          const theta = goldenAngle * i;
          const r = clusterRadius * Math.cbrt((i + 1) / visualCount) * 0.88;

          const mesh = new THREE.Mesh(
            nucleonGeo,
            (isProton ? protonMat : neutronMat).clone()
          );
          mesh.position.set(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
          );
          addInkOutline(mesh, 1.12, 0x090d16);
          nucleusGroup.add(mesh);
        }
      }

      // Subtle core halo
      const coreGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: valenceGlowTex,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      );
      coreGlow.scale.set(1.6, 1.6, 1.6);
      nucleusGroup.add(coreGlow);
      atomGroup.add(nucleusGroup);

      // In-scene 3D Nucleus Badge
      const nucBadge = createBadgeSprite(`Inti ${el.symbol}`, '#ef4444');
      nucBadge.update(`Inti ${el.symbol}`, `${protons}p⁺ · ${neutrons}n⁰`, '#ef4444');
      nucBadge.sprite.scale.set(1.9, 0.56, 1);
      nucBadge.sprite.position.set(0, 0.92, 0);
      atomGroup.add(nucBadge.sprite);
      labelDisposables.push(nucBadge.dispose);

      // 2. Build electron shells
      const electronGeo = new THREE.SphereGeometry(0.13, 14, 14);
      const shellCount = el.shells.length;

      el.shells.forEach((count, shellIdx) => {
        const isValence = shellIdx === shellCount - 1;
        const radius = 1.45 + shellIdx * 0.82;

        const shellPivot = new THREE.Group();
        if (mode === 'bohr-3d') {
          shellPivot.rotation.x = (shellIdx % 2 === 0 ? 1 : -1) * (0.45 + shellIdx * 0.22);
          shellPivot.rotation.y = shellIdx * 0.68;
          shellPivot.rotation.z = shellIdx * 0.34;
        } else if (mode === 'bohr-planar') {
          shellPivot.rotation.set(-Math.PI / 6, 0, 0);
        } else {
          shellPivot.rotation.x = shellIdx * 0.55;
          shellPivot.rotation.y = shellIdx * 0.85;
        }

        // Orbit ring torus
        const ringGeo = new THREE.TorusGeometry(radius, isValence ? 0.022 : 0.015, 8, 72);
        const ringMat = new THREE.MeshBasicMaterial({
          color: isValence ? 0xf59e0b : 0x38bdf8,
          transparent: true,
          opacity: orbitsVisible ? (isValence ? 0.65 : 0.32) : 0,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        shellPivot.add(ringMesh);
        orbitRings.push(ringMesh);

        // Quantum probability translucent shell if mode === 'quantum-cloud'
        if (mode === 'quantum-cloud') {
          const cloudGeo = new THREE.SphereGeometry(radius, 24, 18);
          const cloudMat = new THREE.MeshPhysicalMaterial({
            color: isValence ? 0xfbbf24 : 0x38bdf8,
            transparent: true,
            opacity: isValence ? 0.14 : 0.07,
            roughness: 0.4,
            metalness: 0.0,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
          shellPivot.add(cloudMesh);
        }

        // Electrons on this shell
        const speed = (1.55 / (1 + shellIdx * 0.48)) * (shellIdx % 2 === 0 ? 1 : -1);
        for (let eIdx = 0; eIdx < count; eIdx++) {
          const angle = (eIdx / count) * Math.PI * 2;
          const eMesh = new THREE.Mesh(
            electronGeo,
            (isValence ? valenceElectronMat : coreElectronMat).clone()
          );
          eMesh.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
          addInkOutline(eMesh, 1.16, 0x090d16);

          const eGlow = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: isValence ? valenceGlowTex : glowTex,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          eGlow.scale.set(0.58, 0.58, 0.58);
          eMesh.add(eGlow);

          shellPivot.add(eMesh);
          electronNodes.push({
            mesh: eMesh,
            shellPivot,
            radius,
            baseAngle: angle,
            speed,
          });
        }

        if (isValence) {
          const valBadge = createBadgeSprite(`Kulit Valensi`, '#f59e0b');
          valBadge.update(`Kulit Valensi`, `${el.valenceElectrons}e⁻ luar`, '#f59e0b');
          valBadge.sprite.scale.set(1.95, 0.56, 1);
          valBadge.sprite.position.set(radius * 0.78, -radius * 0.78, 0.35);
          atomGroup.add(valBadge.sprite);
          labelDisposables.push(valBadge.dispose);
        }

        atomGroup.add(shellPivot);
      });

      targetCamDist = calculateAtomCameraDistance(shellCount);
      camTransitionActive = true;
    };

    rebuildAtomRef.current = buildAtom;
    resetCameraRef.current = () => {
      targetCamDist = calculateAtomCameraDistance(stateRef.current.element.shells.length);
      controls.target.set(0, 0, 0);
      _vec3.set(0, targetCamDist * 0.42, targetCamDist);
      camera.position.copy(_vec3);
      controls.update();
    };

    buildAtom();

    const targetParallax = new THREE.Vector2(0, 0);
    const currentParallax = new THREE.Vector2(0, 0);
    const onPointerMoveParallax = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetParallax.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetParallax.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeaveParallax = () => {
      targetParallax.set(0, 0);
    };
    renderer.domElement.addEventListener('pointermove', onPointerMoveParallax);
    renderer.domElement.addEventListener('pointerleave', onPointerLeaveParallax);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let timerId = 0;
    let simTime = 0;
    let fourDClock = 0;
    let lastTime = performance.now();
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      fourDClock += dt;

      const { isPlaying: playing, speedMultiplier: spd, viewMode: mode, fourDEnabled: is4D, element: el } = stateRef.current;

      if (playing) {
        simTime += dt * spd;
        if (nucleusGroup) {
          nucleusGroup.rotation.y += dt * 0.35 * spd;
          nucleusGroup.rotation.x += dt * 0.18 * spd;
        }
        for (let i = 0; i < electronNodes.length; i++) {
          const node = electronNodes[i];
          const a = node.baseAngle + simTime * node.speed;
          node.mesh.position.set(
            Math.cos(a) * node.radius,
            Math.sin(a) * node.radius,
            mode === 'quantum-cloud' ? Math.sin(a * 2 + simTime) * (node.radius * 0.18) : 0
          );
        }
      }

      if (is4D) {
        const maxOrbitR = 1.45 + Math.max(0, el.shells.length - 1) * 0.82;
        const t1 = (fourDClock * 0.45) % 1;
        const t2 = (fourDClock * 0.45 + 0.5) % 1;
        pulseWave1.visible = true;
        pulseWave2.visible = true;
        pulseWave1.scale.setScalar(0.6 + t1 * (maxOrbitR + 0.5));
        pulseMat1.opacity = (1 - t1) * 0.35;
        pulseWave2.scale.setScalar(0.6 + t2 * (maxOrbitR + 0.5));
        pulseMat2.opacity = (1 - t2) * 0.3;

        if (!isDraggingCamera) {
          currentParallax.x = THREE.MathUtils.damp(currentParallax.x, targetParallax.x, 5, dt);
          currentParallax.y = THREE.MathUtils.damp(currentParallax.y, targetParallax.y, 5, dt);
          worldStage.rotation.y = currentParallax.x * 0.14;
          worldStage.rotation.x = currentParallax.y * 0.08;
        }
      } else {
        pulseWave1.visible = false;
        pulseWave2.visible = false;
        worldStage.rotation.x = THREE.MathUtils.damp(worldStage.rotation.x, 0, 6, dt);
        worldStage.rotation.y = THREE.MathUtils.damp(worldStage.rotation.y, 0, 6, dt);
      }

      if (camTransitionActive) {
        const curDist = camera.position.length();
        const nextDist = THREE.MathUtils.damp(curDist, targetCamDist, 4.5, dt);
        if (Math.abs(nextDist - targetCamDist) < 0.04) {
          camTransitionActive = false;
        } else if (curDist > 0.001) {
          camera.position.multiplyScalar(nextDist / curDist);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      scheduleAfterDraw(renderer, tick, (id) => {
        timerId = id;
      });
    } else {
      rafId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMoveParallax);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeaveParallax);
      clearLabels();
      controls.dispose();
      disposeObject3D(scene);
      toonGrad.dispose();
      glowTex.dispose();
      valenceGlowTex.dispose();
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, []);

  // Trigger atom rebuild whenever element, viewMode, or orbit visibility changes
  useEffect(() => {
    rebuildAtomRef.current?.();
  }, [element.atomicNumber, viewMode, showOrbits]);

  if (webglError) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[320px] bg-slate-900 text-slate-200 rounded-xl p-6 text-center">
        <p className="font-display font-semibold text-base">
          Visualisasi 3D Orbit Elektron ({element.symbol})
        </p>
        <p className="text-sm text-slate-400 mt-1">
          Kulit elektron: {element.shells.join(' · ')} ({element.electronConfiguration})
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120] ${
        fillHeight ? 'h-full min-h-[240px]' : compact ? 'h-[360px]' : 'h-[440px]'
      }`}
      data-testid="atom-orbit-3d-container"
      data-element={element.symbol}
      data-view-mode={viewMode}
    >
      {/* Dedicated WebGL Mount Node */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-left subtle legend (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-950/85 px-3 py-1.5 text-xs text-slate-200 border border-slate-800">
        <span className="font-semibold text-white">
          {element.symbol} · Z={element.atomicNumber}
        </span>
        <span className="text-slate-400">·</span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
          Valensi ({element.valenceElectrons})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400" />
          Inti/Dalam ({element.atomicNumber - element.valenceElectrons})
        </span>
      </div>

      {/* Bottom control dock */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/90 px-3 py-2 border border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Jeda rotasi orbit' : 'Putar rotasi orbit'}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 hover:bg-sky-500 px-2.5 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Jeda' : 'Putar'}
          </button>

          <button
            type="button"
            onClick={() => resetCameraRef.current?.()}
            aria-label="Reset sudut kamera atom"
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => setShowOrbits((s) => !s)}
            aria-label={showOrbits ? 'Sembunyikan garis orbit' : 'Tampilkan garis orbit'}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            {showOrbits ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            Lintasan
          </button>

          <button
            type="button"
            onClick={() => setFourDEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fourDEnabled
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            4D
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-md bg-slate-900 p-0.5 border border-slate-800">
            {(
              [
                ['bohr-3d', 'Bohr 3D'],
                ['bohr-planar', 'Planar'],
                ['quantum-cloud', 'Orbital'],
              ] as [AtomViewMode, string][]
            ).map(([modeKey, label]) => (
              <button
                key={modeKey}
                type="button"
                onClick={() => setViewMode(modeKey)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === modeKey
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {modeKey === 'quantum-cloud' && <Layers className="w-3 h-3" />}
                {label}
              </button>
            ))}
          </div>

          <label className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 pl-1">
            <span>Kecepatan</span>
            <input
              type="range"
              min={0.25}
              max={2.5}
              step={0.25}
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
              aria-label="Kecepatan orbit elektron"
              className="w-16 accent-sky-500"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
