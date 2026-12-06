import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AtomicBondAnalysis } from '../types/chemistry';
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
import { Play, Pause, RotateCcw, ChevronDown, ChevronUp, Shapes, Sparkles } from 'lucide-react';

export type ReactionViewMode = 'reaction' | 'geometry';

interface ReactionSimulator3DProps {
  analysis: AtomicBondAnalysis;
  progress: number;
  isPlaying: boolean;
  viewMode?: ReactionViewMode;
  onViewModeChange?: (mode: ReactionViewMode) => void;
  onProgressChange: (val: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  fillHeight?: boolean;
}

interface AtomCluster {
  group: THREE.Group;
  nucleus: THREE.Mesh;
  valenceRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  chargeRing: THREE.Mesh;
  electrons: THREE.Mesh[];
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  recoilDir: THREE.Vector3;
  role: 'A' | 'B';
  radius: number;
  isDonor: boolean;
  isAcceptor: boolean;
}

interface BondBridge {
  meshes: THREE.Mesh[];
  fromIdx: number;
  toIdx: number;
  isDouble: boolean;
}

interface TransferCarrier {
  mesh: THREE.Mesh;
  fromAtom: number;
  toAtom: number;
  arcOffset: number;
  phase: number;
}

const SPARK_COUNT = 32;
const TRAIL_PER_CARRIER = 4;

const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();

function getCenterRole(an: AtomicBondAnalysis): 'A' | 'B' {
  if (an.countA === 1 && an.countB >= 1) return 'A';
  if (an.countB === 1 && an.countA > 1) return 'B';
  return 'A';
}

export const ReactionSimulator3D: React.FC<ReactionSimulator3DProps> = ({
  analysis,
  progress,
  isPlaying,
  viewMode,
  onViewModeChange,
  onProgressChange,
  onTogglePlay,
  onReset,
  fillHeight = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [internalMode, setInternalMode] = useState<ReactionViewMode>('reaction');
  const [fourDEnabled, setFourDEnabled] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const activeMode: ReactionViewMode = viewMode ?? internalMode;
  const setActiveMode = (next: ReactionViewMode) => {
    setInternalMode(next);
    onViewModeChange?.(next);
  };

  const stateRef = useRef({
    analysis,
    progress,
    isPlaying,
    activeMode,
    fourDEnabled,
  });
  stateRef.current = { analysis, progress, isPlaying, activeMode, fourDEnabled };

  const callbacksRef = useRef({ onProgressChange, onTogglePlay });
  callbacksRef.current = { onProgressChange, onTogglePlay };

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let pmremEnv: THREE.Texture;
    try {
      const isSoftwareGl = detectSoftwareGl();
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      const setup = setupRendererAndEnv(w, h, isSoftwareGl);
      renderer = setup.renderer;
      pmremEnv = setup.pmremEnv;
    } catch {
      setWebglError(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0d162b');
    scene.fog = new THREE.FogExp2('#0d162b', 0.014);
    scene.environment = pmremEnv;

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 800) / (container.clientHeight || 480),
      0.1,
      150
    );
    camera.position.set(0, 4.1, 11.4);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.enablePan = false;

    let isDraggingCamera = false;
    controls.addEventListener('start', () => {
      isDraggingCamera = true;
    });
    controls.addEventListener('end', () => {
      isDraggingCamera = false;
    });

    // Cel-shaded anime 3-point lighting
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x172554, 1.15));
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.3);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-7, -3, -6);
    scene.add(rimLight);

    // Subtle cosmic anime lab grid
    const stageGrid = new THREE.GridHelper(18, 18, 0x1d4ed8, 0x172554);
    stageGrid.position.y = -3.0;
    scene.add(stageGrid);

    // 4D Parallax anchor group
    const worldStage = new THREE.Group();
    scene.add(worldStage);

    const reactionGroup = new THREE.Group();
    worldStage.add(reactionGroup);

    // 4D Spacetime dimensional rings surrounding stage
    const spacetimeGroup = new THREE.Group();
    const waveRingGeo = new THREE.TorusGeometry(4.2, 0.024, 10, 72);
    const waveRing1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.15,
    });
    const waveRing2Mat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.13,
    });
    const waveRing1 = new THREE.Mesh(waveRingGeo, waveRing1Mat);
    waveRing1.rotation.x = Math.PI / 2.2;
    const waveRing2 = new THREE.Mesh(waveRingGeo, waveRing2Mat);
    waveRing2.rotation.y = Math.PI / 3;
    waveRing2.rotation.x = -Math.PI / 4;
    spacetimeGroup.add(waveRing1, waveRing2);
    worldStage.add(spacetimeGroup);

    const toonGrad = createToonGradientMap();
    const electronGlowTex = createRadialGlowTexture(
      'rgba(254,240,138,0.96)',
      'rgba(56,189,248,0.34)'
    );
    const flashTex = createRadialGlowTexture(
      'rgba(255,255,255,0.98)',
      'rgba(56,189,248,0.42)'
    );

    // Impact Flash Sprite
    const flashSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flashTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    flashSprite.scale.set(4.2, 4.2, 4.2);
    worldStage.add(flashSprite);

    // Collision Shockwave Torus
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });
    const shockwaveMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.09, 12, 48),
      shockwaveMat
    );
    shockwaveMesh.visible = false;
    worldStage.add(shockwaveMesh);

    // Collision 32-particle Spark Burst (InstancedMesh)
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.96,
    });
    const sparkInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.145, 0),
      sparkMat,
      SPARK_COUNT
    );
    sparkInst.frustumCulled = false;
    sparkInst.count = 0;
    worldStage.add(sparkInst);

    const sparkDirs = Array.from({ length: SPARK_COUNT }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / SPARK_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi)
      );
    });

    let atoms: AtomCluster[] = [];
    let sharedElectrons: TransferCarrier[] = [];
    let trailInst: THREE.InstancedMesh | null = null;
    let transferArcs: THREE.Mesh[] = [];
    let bondBridges: BondBridge[] = [];
    let geometryOverlayGroup: THREE.Group | null = null;
    let vseprBallStickGroup: THREE.Group | null = null;
    let labelDisposables: (() => void)[] = [];
    let productSprite: THREE.Sprite | null = null;
    let shapeSprite: THREE.Sprite | null = null;
    let collisionAnchor = new THREE.Vector3(0, 0, 0);

    const clearLabels = () => {
      labelDisposables.forEach((fn) => fn());
      labelDisposables = [];
      productSprite = null;
      shapeSprite = null;
    };

    const buildReaction = () => {
      clearLabels();
      while (reactionGroup.children.length > 0) {
        const ch = reactionGroup.children[0];
        reactionGroup.remove(ch);
        disposeObject3D(ch);
      }
      atoms = [];
      sharedElectrons = [];
      transferArcs = [];
      bondBridges = [];
      trailInst = null;
      geometryOverlayGroup = null;
      vseprBallStickGroup = null;

      const { analysis: an } = stateRef.current;
      const isIonic = an.bondType === 'Ionik';
      const isInert = an.bondType === 'Tidak Bereaksi';

      const centerRole = getCenterRole(an);
      const centerEl = centerRole === 'A' ? an.elementA : an.elementB;
      const satEl = centerRole === 'A' ? an.elementB : an.elementA;
      const satCount = centerRole === 'A' ? an.countB : an.countA;

      const en0 = an.elementA.electronegativity ?? 1.5;
      const en1 = an.elementB.electronegativity ?? 2.5;
      const donorRole: 'A' | 'B' = en0 <= en1 ? 'A' : 'B';

      const makeCluster = (
        el: typeof centerEl,
        role: 'A' | 'B',
        startPos: THREE.Vector3,
        endPos: THREE.Vector3
      ): AtomCluster => {
        const grp = new THREE.Group();
        grp.position.copy(startPos);

        const coreSize = Math.min(0.84, Math.max(0.46, 0.42 + el.shells.length * 0.07));
        const valenceRadius = Math.min(2.15, Math.max(1.22, 1.02 + el.shells.length * 0.21));

        // Anime cel-shaded nucleus + ink outline
        const nucMat = new THREE.MeshToonMaterial({
          color: new THREE.Color(el.cpkColor),
          gradientMap: toonGrad,
          emissive: new THREE.Color(el.cpkColor),
          emissiveIntensity: 0.22,
        });
        const nucleus = new THREE.Mesh(new THREE.SphereGeometry(coreSize, 24, 24), nucMat);
        addInkOutline(nucleus, 1.07, 0x090d16);
        grp.add(nucleus);

        // Anime equatorial collar
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(coreSize * 1.08, 0.036, 8, 32),
          new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: toonGrad })
        );
        collar.rotation.x = Math.PI / 2.6;
        grp.add(collar);

        // Inner core shell ring
        const innerRing = new THREE.Mesh(
          new THREE.TorusGeometry(valenceRadius * 0.62, 0.018, 8, 48),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: el.shells.length > 1 ? 0.38 : 0,
          })
        );
        innerRing.rotation.x = Math.PI / 3;
        grp.add(innerRing);

        // Valence ring
        const valenceRing = new THREE.Mesh(
          new THREE.TorusGeometry(valenceRadius, 0.028, 10, 64),
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.72,
          })
        );
        valenceRing.rotation.x = -Math.PI / 6;
        grp.add(valenceRing);

        // Charge aura ring (appears after ionic electron transfer)
        const isDonor = isIonic && role === donorRole;
        const isAcceptor = isIonic && role !== donorRole;
        const chargeRing = new THREE.Mesh(
          new THREE.TorusGeometry(valenceRadius * 1.12, 0.04, 10, 56),
          new THREE.MeshBasicMaterial({
            color: isDonor ? 0x38bdf8 : 0xf43f5e,
            transparent: true,
            opacity: 0,
          })
        );
        chargeRing.rotation.x = Math.PI / 2;
        grp.add(chargeRing);

        // Valence electrons (anime toon spheres + outlines)
        const electrons: THREE.Mesh[] = [];
        const eCount = el.valenceElectrons;
        const eGeo = new THREE.SphereGeometry(0.125, 12, 12);
        for (let i = 0; i < eCount; i++) {
          const eMat = new THREE.MeshToonMaterial({
            color: 0xfde047,
            gradientMap: toonGrad,
            emissive: 0xd97706,
            emissiveIntensity: 0.75,
          });
          const eMesh = new THREE.Mesh(eGeo, eMat);
          addInkOutline(eMesh, 1.18, 0x090d16);
          const spr = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: electronGlowTex,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          spr.scale.set(0.55, 0.55, 0.55);
          eMesh.add(spr);
          grp.add(eMesh);
          electrons.push(eMesh);
        }

        // Atom badge sprite
        const atomBadge = createBadgeSprite(
          `${el.symbol} · ${el.valenceElectrons}e⁻`,
          el.cpkColor
        );
        atomBadge.update(`${el.symbol} · ${el.valenceElectrons}e⁻`, el.name, el.cpkColor);
        atomBadge.sprite.scale.set(1.75, 0.52, 1);
        atomBadge.sprite.position.set(0, valenceRadius + 0.55, 0);
        grp.add(atomBadge.sprite);
        labelDisposables.push(atomBadge.dispose);

        const recoilDir = startPos.clone().sub(endPos);
        if (recoilDir.lengthSq() > 0.0001) {
          recoilDir.normalize();
        } else {
          recoilDir.set(0, 1, 0);
        }

        reactionGroup.add(grp);
        return {
          group: grp,
          nucleus,
          valenceRing,
          innerRing,
          chargeRing,
          electrons,
          startPos,
          endPos,
          recoilDir,
          role,
          radius: valenceRadius,
          isDonor,
          isAcceptor,
        };
      };

      // Center & satellite end/start positions matched strictly to VSEPR electron-domain geometry
      const centerEnd =
        satCount === 1
          ? new THREE.Vector3(-1.4, 0, 0)
          : an.molecularShapeKey === 'trigonal-pyramidal'
            ? new THREE.Vector3(0, 0.25, 0)
            : new THREE.Vector3(0, 0, 0);
      const centerStart =
        satCount === 1 ? new THREE.Vector3(-3.8, 0, 0) : new THREE.Vector3(0, 0.7, 0);

      atoms.push(makeCluster(centerEl, centerRole, centerStart, centerEnd));

      const satOffsetsEnd: THREE.Vector3[] = [];
      const satOffsetsStart: THREE.Vector3[] = [];

      if (satCount === 1) {
        satOffsetsEnd.push(new THREE.Vector3(1.4, 0, 0));
        satOffsetsStart.push(new THREE.Vector3(3.8, 0, 0));
        collisionAnchor.set(0, 0, 0);
      } else if (satCount === 2) {
        if (an.molecularShapeKey === 'bent' || an.molecularShapeKey === 'bent-trigonal') {
          const deg = an.molecularShapeKey === 'bent' ? 104.5 : 119;
          const halfAngle = THREE.MathUtils.degToRad(deg / 2);
          const dist = 2.45;
          satOffsetsEnd.push(
            new THREE.Vector3(-Math.sin(halfAngle) * dist, -Math.cos(halfAngle) * dist, 0)
          );
          satOffsetsEnd.push(
            new THREE.Vector3(Math.sin(halfAngle) * dist, -Math.cos(halfAngle) * dist, 0)
          );
          satOffsetsStart.push(new THREE.Vector3(-4.3, -2.3, 0.8));
          satOffsetsStart.push(new THREE.Vector3(4.3, -2.3, -0.8));
        } else {
          satOffsetsEnd.push(new THREE.Vector3(-2.5, 0, 0));
          satOffsetsEnd.push(new THREE.Vector3(2.5, 0, 0));
          satOffsetsStart.push(new THREE.Vector3(-4.9, 0.45, 0));
          satOffsetsStart.push(new THREE.Vector3(4.9, -0.45, 0));
        }
        collisionAnchor.set(0, 0, 0);
      } else if (satCount === 3) {
        if (an.molecularShapeKey === 'trigonal-pyramidal') {
          // AX3E (107 deg pyramidal angle around elevated center N at y=0.25)
          const r = 2.28;
          const dropY = -0.82;
          for (let i = 0; i < 3; i++) {
            const ang = (i / 3) * Math.PI * 2;
            satOffsetsEnd.push(new THREE.Vector3(Math.cos(ang) * r, dropY, Math.sin(ang) * r));
            satOffsetsStart.push(
              new THREE.Vector3(Math.cos(ang) * 4.5, dropY - 0.5, Math.sin(ang) * 4.5)
            );
          }
        } else {
          // AX3 Segitiga Planar (120 deg coplanar in XY plane)
          const r = 2.42;
          for (let i = 0; i < 3; i++) {
            const ang = Math.PI / 2 + (i * Math.PI * 2) / 3;
            satOffsetsEnd.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, 0));
            satOffsetsStart.push(
              new THREE.Vector3(Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, 0)
            );
          }
        }
        collisionAnchor.set(0, 0, 0);
      } else if (satCount === 4) {
        // AX4 Exact Regular Tetrahedron (109.5 deg: cos(109.5) = -1/3)
        const R = 2.42;
        const ringR = R * Math.sqrt(8 / 9);
        const lowY = -R / 3;
        const tet = [
          new THREE.Vector3(0, R, 0),
          new THREE.Vector3(ringR, lowY, 0),
          new THREE.Vector3(ringR * Math.cos((2 * Math.PI) / 3), lowY, ringR * Math.sin((2 * Math.PI) / 3)),
          new THREE.Vector3(ringR * Math.cos((4 * Math.PI) / 3), lowY, ringR * Math.sin((4 * Math.PI) / 3)),
        ];
        tet.forEach((v) => {
          satOffsetsEnd.push(v);
          satOffsetsStart.push(v.clone().multiplyScalar(1.92));
        });
        collisionAnchor.set(0, 0, 0);
      } else if (satCount === 5) {
        // AX5 Bipiramida Trigonal (2 axial +/-Y at 90 deg, 3 equatorial at 120 deg)
        const axialR = 2.35;
        const eqR = 2.35;
        const bipyramid = [
          new THREE.Vector3(0, axialR, 0),
          new THREE.Vector3(0, -axialR, 0),
          new THREE.Vector3(eqR, 0, 0),
          new THREE.Vector3(eqR * Math.cos((2 * Math.PI) / 3), 0, eqR * Math.sin((2 * Math.PI) / 3)),
          new THREE.Vector3(eqR * Math.cos((4 * Math.PI) / 3), 0, eqR * Math.sin((4 * Math.PI) / 3)),
        ];
        bipyramid.forEach((v) => {
          satOffsetsEnd.push(v);
          satOffsetsStart.push(v.clone().multiplyScalar(1.9));
        });
        collisionAnchor.set(0, 0, 0);
      } else {
        // AX6 Oktahedral (6 symmetric vertices +/-X, +/-Y, +/-Z at 90 deg)
        const octR = 2.38;
        const oct = [
          new THREE.Vector3(octR, 0, 0),
          new THREE.Vector3(-octR, 0, 0),
          new THREE.Vector3(0, octR, 0),
          new THREE.Vector3(0, -octR, 0),
          new THREE.Vector3(0, 0, octR),
          new THREE.Vector3(0, 0, -octR),
        ];
        oct.forEach((v) => {
          satOffsetsEnd.push(v);
          satOffsetsStart.push(v.clone().multiplyScalar(1.88));
        });
        collisionAnchor.set(0, 0, 0);
      }

      for (let i = 0; i < satCount; i++) {
        atoms.push(
          makeCluster(
            satEl,
            centerRole === 'A' ? 'B' : 'A',
            satOffsetsStart[i],
            satOffsetsEnd[i]
          )
        );
      }

      // Bond bridges (single & double bond support) + Electron Transfer / Shared Carriers
      const bridgeGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 14);
      const isDoubleBondMolecule =
        !isIonic && !isInert && satCount === 2 && an.molecularShapeKey === 'linear-triatomic';

      if (!isInert) {
        for (let i = 1; i < atoms.length; i++) {
          const bridgeMat = new THREE.MeshToonMaterial({
            color: isIonic ? 0xf59e0b : 0x38bdf8,
            gradientMap: toonGrad,
            emissive: isIonic ? 0xb45309 : 0x0284c7,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0,
          });
          const m1 = new THREE.Mesh(bridgeGeo, bridgeMat);
          reactionGroup.add(m1);
          const meshes = [m1];

          if (isDoubleBondMolecule) {
            const m2 = new THREE.Mesh(bridgeGeo, bridgeMat.clone());
            reactionGroup.add(m2);
            meshes.push(m2);
          }

          bondBridges.push({
            meshes,
            fromIdx: 0,
            toIdx: i,
            isDouble: isDoubleBondMolecule,
          });

          // Create carriers: if ionic single pair (satCount===1), spawn up to electronsTransferredOrShared
          const carrierCount =
            isIonic && satCount === 1
              ? Math.max(1, Math.min(3, an.electronsTransferredOrShared))
              : 1;

          for (let c = 0; c < carrierCount; c++) {
            const seMat = new THREE.MeshToonMaterial({
              color: isIonic ? 0xfde047 : 0x67e8f9,
              gradientMap: toonGrad,
              emissive: isIonic ? 0xf59e0b : 0x06b6d4,
              emissiveIntensity: 0.95,
            });
            const seMesh = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), seMat);
            addInkOutline(seMesh, 1.15, 0x090d16);
            const spr = new THREE.Sprite(
              new THREE.SpriteMaterial({
                map: electronGlowTex,
                transparent: true,
                opacity: 0.96,
                depthWrite: false,
              })
            );
            spr.scale.set(1.2, 1.2, 1.2);
            seMesh.add(spr);
            reactionGroup.add(seMesh);

            sharedElectrons.push({
              mesh: seMesh,
              fromAtom: 0,
              toAtom: i,
              arcOffset: (c - (carrierCount - 1) / 2) * 0.55,
              phase: i * 1.4 + c * 1.1,
            });

            // Luminous arched path guide for ionic electron transfer (high above valence shells)
            if (isIonic) {
              const fromPos = atoms[0].isDonor ? atoms[0].endPos : atoms[i].endPos;
              const toPos = atoms[0].isDonor ? atoms[i].endPos : atoms[0].endPos;
              const midCurve = fromPos.clone().lerp(toPos, 0.5);
              midCurve.y += 2.45 + Math.abs(c) * 0.35;
              midCurve.z += (c - (carrierCount - 1) / 2) * 0.45;

              const curve = new THREE.QuadraticBezierCurve3(fromPos, midCurve, toPos);
              const arcGeo = new THREE.TubeGeometry(curve, 28, 0.055, 8, false);
              const arcMat = new THREE.MeshBasicMaterial({
                color: 0xfde047,
                transparent: true,
                opacity: 0,
              });
              const arcMesh = new THREE.Mesh(arcGeo, arcMat);
              reactionGroup.add(arcMesh);
              transferArcs.push(arcMesh);
            }
          }
        }

        // Electron transfer trail sparkles InstancedMesh
        if (sharedElectrons.length > 0) {
          trailInst = new THREE.InstancedMesh(
            new THREE.SphereGeometry(0.065, 8, 8),
            new THREE.MeshBasicMaterial({
              color: isIonic ? 0xfde047 : 0x67e8f9,
              transparent: true,
              opacity: 0.72,
            }),
            sharedElectrons.length * TRAIL_PER_CARRIER
          );
          trailInst.frustumCulled = false;
          trailInst.count = 0;
          reactionGroup.add(trailInst);
        }
      }

      // 3D Molecular Geometry Overlay (VSEPR Polyhedron / Bond Angle Sector / Lone Pair PEB Domains / Ionic Crystal Lattice)
      if (!isInert) {
        const gGroup = new THREE.Group();
        gGroup.visible = false;

        // Polyhedral wireframe connecting outer bonded atoms (for octahedral / trigonal-bipyramidal, connect nearest shell neighbors cleanly)
        if (satOffsetsEnd.length >= 2) {
          const pts: THREE.Vector3[] = [];
          if (an.molecularShapeKey === 'octahedral') {
            // 12 edges of regular octahedron (indices 0,1 = +/-X; 2,3 = +/-Y; 4,5 = +/-Z)
            const axesPairs = [
              [0, 2], [0, 3], [0, 4], [0, 5],
              [1, 2], [1, 3], [1, 4], [1, 5],
              [2, 4], [4, 3], [3, 5], [5, 2],
            ];
            axesPairs.forEach(([a, b]) => {
              if (satOffsetsEnd[a] && satOffsetsEnd[b]) {
                pts.push(satOffsetsEnd[a], satOffsetsEnd[b]);
              }
            });
          } else if (an.molecularShapeKey === 'trigonal-bipyramidal') {
            // 9 edges: axial 0,1 connect to equatorial 2,3,4 + equatorial triangle 2-3-4
            [2, 3, 4].forEach((eq) => {
              pts.push(satOffsetsEnd[0], satOffsetsEnd[eq], satOffsetsEnd[1], satOffsetsEnd[eq]);
            });
            pts.push(
              satOffsetsEnd[2], satOffsetsEnd[3],
              satOffsetsEnd[3], satOffsetsEnd[4],
              satOffsetsEnd[4], satOffsetsEnd[2]
            );
          } else {
            for (let i = 0; i < satOffsetsEnd.length; i++) {
              for (let j = i + 1; j < satOffsetsEnd.length; j++) {
                pts.push(satOffsetsEnd[i], satOffsetsEnd[j]);
              }
            }
          }
          const cageGeo = new THREE.BufferGeometry().setFromPoints(pts);
          const cageMat = new THREE.LineBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.72,
          });
          gGroup.add(new THREE.LineSegments(cageGeo, cageMat));
        }

        // Translucent lone-pair (PEB) orbital lobes + paired electron spheres along exact VSEPR domain axes
        if (an.lonePairsOnCenter > 0) {
          const lobeGeo = new THREE.SphereGeometry(0.42, 16, 14);
          lobeGeo.scale(0.66, 1.38, 0.66);
          const lobeMat = new THREE.MeshToonMaterial({
            color: 0xc084fc,
            gradientMap: toonGrad,
            transparent: true,
            opacity: 0.45,
            emissive: 0x9333ea,
            emissiveIntensity: 0.4,
          });
          const pebDotGeo = new THREE.SphereGeometry(0.095, 10, 10);
          const pebDotMat = new THREE.MeshBasicMaterial({ color: 0xf5d0fe });

          const pebVectors: THREE.Vector3[] = [];
          if (an.molecularShapeKey === 'bent') {
            // AX2E2 (H2O): 2 PEB lobes in YZ plane at +/-54.75 deg from +Y (completing Tetrahedral domain)
            const halfTet = THREE.MathUtils.degToRad(54.75);
            pebVectors.push(
              new THREE.Vector3(0, Math.cos(halfTet), Math.sin(halfTet)),
              new THREE.Vector3(0, Math.cos(halfTet), -Math.sin(halfTet))
            );
          } else {
            // AX2E (SO2) or AX3E (NH3): 1 PEB lobe straight along +Y axis
            pebVectors.push(new THREE.Vector3(0, 1, 0));
          }

          const domainPts: THREE.Vector3[] = [];
          const pebTipDist = 2.05;
          pebVectors.forEach((dirVec) => {
            const lobe = new THREE.Mesh(lobeGeo, lobeMat);
            const lobeCenter = centerEnd.clone().addScaledVector(dirVec, 1.35);
            lobe.position.copy(lobeCenter);
            lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);

            // Two paired electrons representing the PEB inside the lobe
            const e1 = new THREE.Mesh(pebDotGeo, pebDotMat);
            e1.position.set(-0.14, 0.12, 0);
            const e2 = new THREE.Mesh(pebDotGeo, pebDotMat);
            e2.position.set(0.14, 0.12, 0);
            lobe.add(e1, e2);
            gGroup.add(lobe);

            // Connect PEB domain tip to bonded satellite vertices to visualize full VSEPR domain geometry
            const tip = centerEnd.clone().addScaledVector(dirVec, pebTipDist);
            satOffsetsEnd.forEach((satPos) => {
              domainPts.push(tip, satPos);
            });
          });
          if (pebVectors.length === 2) {
            domainPts.push(
              centerEnd.clone().addScaledVector(pebVectors[0], pebTipDist),
              centerEnd.clone().addScaledVector(pebVectors[1], pebTipDist)
            );
          }
          if (domainPts.length > 0) {
            gGroup.add(
              new THREE.LineSegments(
                new THREE.BufferGeometry().setFromPoints(domainPts),
                new THREE.LineBasicMaterial({
                  color: 0xc084fc,
                  transparent: true,
                  opacity: 0.48,
                })
              )
            );
          }
        }

        // Yellow VSEPR bond-angle arc ring
        if (
          an.molecularShapeKey === 'bent' ||
          an.molecularShapeKey === 'bent-trigonal' ||
          an.molecularShapeKey === 'linear-triatomic' ||
          an.molecularShapeKey === 'trigonal-planar' ||
          an.molecularShapeKey === 'octahedral'
        ) {
          const arcRadius = 1.42;
          let span = Math.PI;
          let startAng = 0;
          if (an.molecularShapeKey === 'bent') {
            span = THREE.MathUtils.degToRad(104.5);
            startAng = -Math.PI / 2 - span / 2;
          } else if (an.molecularShapeKey === 'bent-trigonal') {
            span = THREE.MathUtils.degToRad(119);
            startAng = -Math.PI / 2 - span / 2;
          } else if (an.molecularShapeKey === 'trigonal-planar') {
            span = THREE.MathUtils.degToRad(120);
            startAng = Math.PI / 2;
          } else if (an.molecularShapeKey === 'octahedral') {
            span = Math.PI / 2;
            startAng = 0;
          }
          const angleArcGeo = new THREE.RingGeometry(
            arcRadius - 0.045,
            arcRadius + 0.045,
            32,
            1,
            startAng,
            span
          );
          const angleArc = new THREE.Mesh(
            angleArcGeo,
            new THREE.MeshBasicMaterial({
              color: 0xfde047,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.88,
            })
          );
          gGroup.add(angleArc);
        }

        // 2x2x2 Ionic Crystal Lattice Grid (NaCl / MgO)
        if (an.molecularShapeKey === 'ionic-lattice') {
          const step = 1.45;
          const half = step * 0.5;
          const smallCationGeo = new THREE.SphereGeometry(0.24, 14, 14);
          const bigAnionGeo = new THREE.SphereGeometry(0.32, 14, 14);
          const cationMat = new THREE.MeshToonMaterial({
            color: new THREE.Color(
              (en0 <= en1 ? an.elementA : an.elementB).cpkColor
            ),
            gradientMap: toonGrad,
            transparent: true,
            opacity: 0.72,
          });
          const anionMat = new THREE.MeshToonMaterial({
            color: new THREE.Color(
              (en0 <= en1 ? an.elementB : an.elementA).cpkColor
            ),
            gradientMap: toonGrad,
            transparent: true,
            opacity: 0.72,
          });

          const latticePts: THREE.Vector3[] = [];
          for (let ix = 0; ix < 2; ix++) {
            for (let iy = 0; iy < 2; iy++) {
              for (let iz = 0; iz < 2; iz++) {
                const pos = new THREE.Vector3(
                  (ix === 0 ? -1 : 1) * half * 2.1,
                  (iy === 0 ? -1 : 1) * half * 1.9,
                  (iz === 0 ? -1 : 1) * half * 2.1
                );
                const isCationNode = (ix + iy + iz) % 2 === 0;
                const node = new THREE.Mesh(
                  isCationNode ? smallCationGeo : bigAnionGeo,
                  isCationNode ? cationMat : anionMat
                );
                node.position.copy(pos);
                gGroup.add(node);

                if (ix === 0) {
                  latticePts.push(pos, pos.clone().setX(half * 2.1));
                }
                if (iy === 0) {
                  latticePts.push(pos, pos.clone().setY(half * 1.9));
                }
                if (iz === 0) {
                  latticePts.push(pos, pos.clone().setZ(half * 2.1));
                }
              }
            }
          }
          gGroup.add(
            new THREE.LineSegments(
              new THREE.BufferGeometry().setFromPoints(latticePts),
              new THREE.LineBasicMaterial({
                color: 0xfbbf24,
                transparent: true,
                opacity: 0.5,
              })
            )
          );
        }

        reactionGroup.add(gGroup);
        geometryOverlayGroup = gGroup;
      }

      // Dedicated 3D Ball-and-Stick VSEPR Structure Group (for "Visualize Molecular Geometry" mode)
      const vsGroup = new THREE.Group();
      vsGroup.visible = false;

      if (!isInert) {
        if (an.molecularShapeKey === 'ionic-lattice') {
          // Authentic 3x3x3 Ionic Rock-Salt Crystal Unit Lattice
          const gridN = 3;
          const spacing = 1.05;
          const catEl = en0 <= en1 ? an.elementA : an.elementB;
          const aniEl = en0 <= en1 ? an.elementB : an.elementA;
          const catGeo = new THREE.SphereGeometry(0.28, 22, 22);
          const aniGeo = new THREE.SphereGeometry(0.38, 22, 22);
          const catMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(catEl.cpkColor),
            roughness: 0.2,
            metalness: 0.15,
            clearcoat: 0.85,
          });
          const aniMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(aniEl.cpkColor),
            roughness: 0.25,
            metalness: 0.1,
            clearcoat: 0.75,
          });
          const latticeStickPts: THREE.Vector3[] = [];
          const offset = ((gridN - 1) * spacing) / 2;
          for (let ix = 0; ix < gridN; ix++) {
            for (let iy = 0; iy < gridN; iy++) {
              for (let iz = 0; iz < gridN; iz++) {
                const pos = new THREE.Vector3(
                  ix * spacing - offset,
                  iy * spacing - offset,
                  iz * spacing - offset
                );
                const isCat = (ix + iy + iz) % 2 === 0;
                const ionMesh = new THREE.Mesh(isCat ? catGeo : aniGeo, isCat ? catMat : aniMat);
                ionMesh.position.copy(pos);
                addInkOutline(ionMesh, 1.06, 0x090d16);
                vsGroup.add(ionMesh);

                if (ix + 1 < gridN) {
                  latticeStickPts.push(pos, pos.clone().setX((ix + 1) * spacing - offset));
                }
                if (iy + 1 < gridN) {
                  latticeStickPts.push(pos, pos.clone().setY((iy + 1) * spacing - offset));
                }
                if (iz + 1 < gridN) {
                  latticeStickPts.push(pos, pos.clone().setZ((iz + 1) * spacing - offset));
                }
              }
            }
          }
          vsGroup.add(
            new THREE.LineSegments(
              new THREE.BufferGeometry().setFromPoints(latticeStickPts),
              new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.78 })
            )
          );
        } else {
          // Standard Covalent VSEPR Ball-and-Stick + Lathe Teardrop PEB Lobes + Bond Angle Sector
          const cSphereGeo = new THREE.SphereGeometry(0.68, 28, 28);
          const cSphereMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(centerEl.cpkColor),
            roughness: 0.22,
            metalness: 0.1,
            clearcoat: 0.9,
          });
          const cMesh = new THREE.Mesh(cSphereGeo, cSphereMat);
          cMesh.position.copy(centerEnd);
          addInkOutline(cMesh, 1.06, 0x090d16);
          vsGroup.add(cMesh);

          const cLbl = createBadgeSprite(centerEl.symbol, centerEl.cpkColor);
          cLbl.update(centerEl.symbol, `Pusat · ${an.vseprNotation}`, centerEl.cpkColor);
          cLbl.sprite.scale.set(1.35, 0.44, 1);
          cLbl.sprite.position.copy(centerEnd).add(new THREE.Vector3(0, 0.92, 0.4));
          cLbl.sprite.renderOrder = 21;
          vsGroup.add(cLbl.sprite);
          labelDisposables.push(cLbl.dispose);

          const satSphereGeo = new THREE.SphereGeometry(0.46, 24, 24);
          const satSphereMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(satEl.cpkColor),
            roughness: 0.24,
            metalness: 0.08,
            clearcoat: 0.85,
          });
          const bondCylGeo = new THREE.CylinderGeometry(0.115, 0.115, 1, 18);
          const bondCylMat = new THREE.MeshPhysicalMaterial({
            color: 0xe2e8f0,
            roughness: 0.2,
            metalness: 0.35,
            clearcoat: 0.7,
          });
          const isDoubleMol =
            an.molecularShapeKey === 'linear-triatomic' ||
            an.molecularShapeKey === 'bent-trigonal';

          satOffsetsEnd.forEach((satPos) => {
            const sMesh = new THREE.Mesh(satSphereGeo, satSphereMat);
            sMesh.position.copy(satPos);
            addInkOutline(sMesh, 1.07, 0x090d16);
            vsGroup.add(sMesh);

            const sLbl = createBadgeSprite(satEl.symbol, satEl.cpkColor);
            sLbl.update(satEl.symbol, satEl.name, satEl.cpkColor);
            sLbl.sprite.scale.set(1.15, 0.36, 1);
            sLbl.sprite.position.copy(satPos).add(new THREE.Vector3(0, 0.68, 0.2));
            sLbl.sprite.renderOrder = 21;
            vsGroup.add(sLbl.sprite);
            labelDisposables.push(sLbl.dispose);

            const dir = satPos.clone().sub(centerEnd);
            const len = dir.length();
            const mid = centerEnd.clone().add(satPos).multiplyScalar(0.5);
            const q = new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              dir.clone().normalize()
            );

            if (isDoubleMol) {
              const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
              if (side.lengthSq() < 0.001) side.set(0, 0, 1);
              side.normalize().multiplyScalar(0.15);
              [-1, 1].forEach((sgn) => {
                const rod = new THREE.Mesh(bondCylGeo, bondCylMat);
                rod.position.copy(mid).addScaledVector(side, sgn);
                rod.quaternion.copy(q);
                rod.scale.set(0.76, Math.max(0.2, len - 0.55), 0.76);
                addInkOutline(rod, 1.06, 0x090d16);
                vsGroup.add(rod);
              });
            } else {
              const rod = new THREE.Mesh(bondCylGeo, bondCylMat);
              rod.position.copy(mid);
              rod.quaternion.copy(q);
              rod.scale.set(1, Math.max(0.2, len - 0.55), 1);
              addInkOutline(rod, 1.06, 0x090d16);
              vsGroup.add(rod);
            }
          });

          // VSEPR Electron-Domain Polyhedral Wireframe
          if (satOffsetsEnd.length >= 2) {
            const pts: THREE.Vector3[] = [];
            if (an.molecularShapeKey === 'octahedral') {
              const axesPairs = [
                [0, 2], [0, 3], [0, 4], [0, 5],
                [1, 2], [1, 3], [1, 4], [1, 5],
                [2, 4], [4, 3], [3, 5], [5, 2],
              ];
              axesPairs.forEach(([a, b]) => {
                if (satOffsetsEnd[a] && satOffsetsEnd[b]) {
                  pts.push(satOffsetsEnd[a], satOffsetsEnd[b]);
                }
              });
            } else if (an.molecularShapeKey === 'trigonal-bipyramidal') {
              [2, 3, 4].forEach((eq) => {
                pts.push(satOffsetsEnd[0], satOffsetsEnd[eq], satOffsetsEnd[1], satOffsetsEnd[eq]);
              });
              pts.push(
                satOffsetsEnd[2], satOffsetsEnd[3],
                satOffsetsEnd[3], satOffsetsEnd[4],
                satOffsetsEnd[4], satOffsetsEnd[2]
              );
            } else {
              for (let i = 0; i < satOffsetsEnd.length; i++) {
                for (let j = i + 1; j < satOffsetsEnd.length; j++) {
                  pts.push(satOffsetsEnd[i], satOffsetsEnd[j]);
                }
              }
            }
            vsGroup.add(
              new THREE.LineSegments(
                new THREE.BufferGeometry().setFromPoints(pts),
                new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62 })
              )
            );
          }

          // Sculpted LatheGeometry Teardrop Lone-Pair (PEB) Orbital Lobes + Paired Electrons
          if (an.lonePairsOnCenter > 0) {
            const profile: THREE.Vector2[] = [];
            for (let t = 0; t <= 12; t++) {
              const u = t / 12;
              const y = u * 1.85;
              const r = Math.sin(u * Math.PI) * Math.pow(u, 0.55) * 0.68;
              profile.push(new THREE.Vector2(Math.max(0.001, r), y));
            }
            const teardropGeo = new THREE.LatheGeometry(profile, 22);
            const lobeMat = new THREE.MeshPhysicalMaterial({
              color: 0xc084fc,
              roughness: 0.18,
              metalness: 0.05,
              transparent: true,
              opacity: 0.42,
              emissive: 0x7e22ce,
              emissiveIntensity: 0.35,
              depthWrite: false,
            });
            const pebDotGeo = new THREE.SphereGeometry(0.105, 12, 12);
            const pebDotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

            const pebVectors: THREE.Vector3[] = [];
            if (an.molecularShapeKey === 'bent') {
              const halfTet = THREE.MathUtils.degToRad(54.75);
              pebVectors.push(
                new THREE.Vector3(0, Math.cos(halfTet), Math.sin(halfTet)),
                new THREE.Vector3(0, Math.cos(halfTet), -Math.sin(halfTet))
              );
            } else {
              pebVectors.push(new THREE.Vector3(0, 1, 0));
            }

            const pebDomainPts: THREE.Vector3[] = [];
            pebVectors.forEach((dirVec) => {
              const lobe = new THREE.Mesh(teardropGeo, lobeMat);
              lobe.position.copy(centerEnd);
              lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec);

              const e1 = new THREE.Mesh(pebDotGeo, pebDotMat);
              e1.position.set(-0.15, 1.32, 0);
              const e2 = new THREE.Mesh(pebDotGeo, pebDotMat);
              e2.position.set(0.15, 1.32, 0);
              lobe.add(e1, e2);
              vsGroup.add(lobe);

              const tip = centerEnd.clone().addScaledVector(dirVec, 1.95);
              satOffsetsEnd.forEach((satPos) => pebDomainPts.push(tip, satPos));
            });
            if (pebVectors.length === 2) {
              pebDomainPts.push(
                centerEnd.clone().addScaledVector(pebVectors[0], 1.95),
                centerEnd.clone().addScaledVector(pebVectors[1], 1.95)
              );
            }
            if (pebDomainPts.length > 0) {
              vsGroup.add(
                new THREE.LineSegments(
                  new THREE.BufferGeometry().setFromPoints(pebDomainPts),
                  new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.52 })
                )
              );
            }
          }

          // Translucent Yellow Bond-Angle Wedge + Outer Arc + Degree Badge
          if (
            an.molecularShapeKey === 'bent' ||
            an.molecularShapeKey === 'bent-trigonal' ||
            an.molecularShapeKey === 'linear-triatomic' ||
            an.molecularShapeKey === 'trigonal-planar' ||
            an.molecularShapeKey === 'octahedral'
          ) {
            const arcR = 1.32;
            let span = Math.PI;
            let startAng = 0;
            if (an.molecularShapeKey === 'bent') {
              span = THREE.MathUtils.degToRad(104.5);
              startAng = -Math.PI / 2 - span / 2;
            } else if (an.molecularShapeKey === 'bent-trigonal') {
              span = THREE.MathUtils.degToRad(119);
              startAng = -Math.PI / 2 - span / 2;
            } else if (an.molecularShapeKey === 'trigonal-planar') {
              span = THREE.MathUtils.degToRad(120);
              startAng = Math.PI / 2;
            } else if (an.molecularShapeKey === 'octahedral') {
              span = Math.PI / 2;
              startAng = 0;
            }
            const wedge = new THREE.Mesh(
              new THREE.CircleGeometry(arcR, 28, startAng, span),
              new THREE.MeshBasicMaterial({
                color: 0xfde047,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.16,
                depthWrite: false,
              })
            );
            vsGroup.add(wedge);
            const arc = new THREE.Mesh(
              new THREE.RingGeometry(arcR - 0.04, arcR + 0.04, 32, 1, startAng, span),
              new THREE.MeshBasicMaterial({
                color: 0xfde047,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.92,
              })
            );
            vsGroup.add(arc);
          }
        }
      } else {
        const inertSphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 24, 24),
          new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(centerEl.cpkColor),
            roughness: 0.25,
            clearcoat: 0.85,
          })
        );
        addInkOutline(inertSphere, 1.06, 0x090d16);
        vsGroup.add(inertSphere);
      }

      reactionGroup.add(vsGroup);
      vseprBallStickGroup = vsGroup;

      const isBulkyShape = satCount >= 5;
      const inGeomMode = stateRef.current.activeMode === 'geometry';

      const prodBadge = createBadgeSprite(an.formula, isIonic ? '#f59e0b' : '#38bdf8');
      prodBadge.update(an.formula, an.bondType, isIonic ? '#f59e0b' : '#38bdf8');
      prodBadge.sprite.scale.set(2.2, 0.64, 1);
      prodBadge.sprite.position.set(0, isBulkyShape ? 3.9 : 3.05, 0);
      prodBadge.sprite.renderOrder = 20;
      prodBadge.sprite.visible = false;
      reactionGroup.add(prodBadge.sprite);
      productSprite = prodBadge.sprite;
      labelDisposables.push(prodBadge.dispose);

      const geomBadge = createBadgeSprite(an.molecularGeometryName, '#c084fc');
      geomBadge.update(
        an.molecularGeometryName,
        `VSEPR ${an.vseprNotation} · ${an.bondingPairs} PEI, ${an.lonePairsOnCenter} PEB · ${an.bondAngleLabel}`,
        '#c084fc'
      );
      geomBadge.sprite.scale.set(2.9, 0.74, 1);
      geomBadge.sprite.position.set(0, isBulkyShape ? -3.35 : -2.65, isBulkyShape ? 2.5 : 0.4);
      geomBadge.sprite.renderOrder = 20;
      geomBadge.sprite.visible = false;
      reactionGroup.add(geomBadge.sprite);
      shapeSprite = geomBadge.sprite;
      labelDisposables.push(geomBadge.dispose);

      camera.position.set(
        0,
        inGeomMode ? 2.8 : isBulkyShape ? 4.6 : 4.1,
        inGeomMode ? (isBulkyShape ? 10.6 : 8.8) : isBulkyShape ? 13.4 : 11.4
      );
      controls.target.set(0, 0, 0);
      controls.update();
    };

    rebuildSceneRef.current = buildReaction;
    resetCameraRef.current = () => {
      const { analysis: an, activeMode: mode } = stateRef.current;
      const isBulky = Math.max(an.countA, an.countB) >= 5;
      const isGeom = mode === 'geometry';
      camera.position.set(
        0,
        isGeom ? 2.8 : isBulky ? 4.6 : 4.1,
        isGeom ? (isBulky ? 10.6 : 8.8) : isBulky ? 13.4 : 11.4
      );
      controls.target.set(0, 0, 0);
      controls.update();
    };

    buildReaction();

    // Pointer 4D parallax tracking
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
    let orbitClock = 0;
    let lastTime = performance.now();
    let disposed = false;

    const applyFrame = (dt: number) => {
      if (disposed) return;
      orbitClock += dt;

      let {
        progress: prog,
        isPlaying: playing,
        analysis: an,
        activeMode: mode,
        fourDEnabled: is4D,
      } = stateRef.current;

      const isGeometryMode = mode === 'geometry';

      if (!isGeometryMode && playing && dt > 0) {
        if (prog < 1) {
          prog = Math.min(1, prog + dt * 0.22);
          stateRef.current.progress = prog;
          callbacksRef.current.onProgressChange(prog);
          if (prog >= 1) {
            callbacksRef.current.onTogglePlay();
          }
        }
      }

      const isInert = an.bondType === 'Tidak Bereaksi';
      const isIonic = an.bondType === 'Ionik';
      const effectiveProg = isGeometryMode ? 1 : prog;

      // Hide Bohr shell collision actors when showing dedicated VSEPR Ball-and-Stick mode
      atoms.forEach((a) => {
        a.group.visible = !isGeometryMode;
      });
      bondBridges.forEach((bb) => {
        bb.meshes.forEach((m) => {
          if (isGeometryMode) m.visible = false;
        });
      });
      sharedElectrons.forEach((se) => {
        if (isGeometryMode) se.mesh.visible = false;
      });
      transferArcs.forEach((arc) => {
        if (isGeometryMode) arc.visible = false;
      });
      if (trailInst && isGeometryMode) {
        trailInst.count = 0;
      }

      // Approach curve: if inert, approach up to 0.5 then bounce back
      const approachT = isInert
        ? effectiveProg < 0.5
          ? effectiveProg * 2 * 0.55
          : (1 - effectiveProg) * 2 * 0.55
        : THREE.MathUtils.smoothstep(effectiveProg, 0, 0.5);

      const bondT = isInert ? 0 : THREE.MathUtils.smoothstep(effectiveProg, 0.44, 0.92);
      const transferT = isInert ? 0 : THREE.MathUtils.smoothstep(effectiveProg, 0.32, 0.80);

      // Collision impact recoil at t = 0.42..0.60
      const collisionPhase = THREE.MathUtils.clamp((effectiveProg - 0.42) / 0.18, 0, 1);
      const recoilMag =
        collisionPhase > 0 && collisionPhase < 1
          ? Math.sin(collisionPhase * Math.PI) * 0.24
          : 0;

      for (let i = 0; i < atoms.length; i++) {
        const atom = atoms[i];
        atom.group.position.lerpVectors(atom.startPos, atom.endPos, approachT);
        atom.group.position.addScaledVector(atom.recoilDir, recoilMag);

        // Donor shrinks on electron loss; acceptor expands on electron gain
        let atomScale = 1;
        if (isIonic && transferT > 0.05) {
          if (atom.isDonor) atomScale = THREE.MathUtils.lerp(1, 0.84, transferT);
          else if (atom.isAcceptor) atomScale = THREE.MathUtils.lerp(1, 1.16, transferT);
        }
        atom.group.scale.setScalar(atomScale);

        // Ionic charge halo ring fades in as transfer completes
        const cMat = atom.chargeRing.material as THREE.MeshBasicMaterial;
        cMat.opacity = isIonic ? transferT * 0.78 : 0;
        atom.chargeRing.rotation.z += dt * 0.8;

        atom.nucleus.rotation.y += dt * 0.65;
        atom.valenceRing.rotation.z += dt * 0.32;

        const r = atom.radius;
        for (let e = 0; e < atom.electrons.length; e++) {
          const ang =
            (e / Math.max(1, atom.electrons.length)) * Math.PI * 2 + orbitClock * 1.45;
          atom.electrons[e].position.set(
            Math.cos(ang) * r,
            Math.sin(ang) * r * Math.cos(-Math.PI / 6),
            Math.sin(ang) * r * Math.sin(-Math.PI / 6)
          );
          // Hide donor's transferred outer valence electrons as they travel along the arc
          if (isIonic && atom.isDonor && e < an.electronsTransferredOrShared) {
            atom.electrons[e].visible = transferT < 0.18;
          } else {
            atom.electrons[e].visible = true;
          }
        }
      }

      // Collision Shockwave & 32-particle radial spark burst (around prog 0.40..0.68)
      const hitWindow = THREE.MathUtils.clamp((effectiveProg - 0.40) / 0.26, 0, 1);
      if (hitWindow > 0 && hitWindow < 1) {
        shockwaveMesh.visible = true;
        shockwaveMesh.position.copy(collisionAnchor);
        shockwaveMesh.scale.setScalar(0.25 + hitWindow * 3.8);
        shockwaveMat.color.set(isInert ? 0xf43f5e : isIonic ? 0xfbbf24 : 0x38bdf8);
        shockwaveMat.opacity = (1 - hitWindow) * 0.88;

        sparkInst.count = SPARK_COUNT;
        const burstRadius = hitWindow * 3.1;
        const sparkScale = (1 - hitWindow * 0.7) * 1.15;
        sparkMat.color.set(isInert ? 0xfb7185 : isIonic ? 0xfde047 : 0x67e8f9);
        for (let i = 0; i < SPARK_COUNT; i++) {
          _pos.copy(collisionAnchor).addScaledVector(sparkDirs[i], burstRadius);
          _quat.setFromEuler(
            new THREE.Euler(orbitClock * 3 + i, orbitClock * 2 + i, 0)
          );
          _scale.setScalar(sparkScale);
          _mat4.compose(_pos, _quat, _scale);
          sparkInst.setMatrixAt(i, _mat4);
        }
        sparkInst.instanceMatrix.needsUpdate = true;
      } else {
        shockwaveMesh.visible = false;
        sparkInst.count = 0;
      }

      // Update bond bridges (single & double bond offsets)
      for (let i = 0; i < bondBridges.length; i++) {
        const b = bondBridges[i];
        const aFrom = atoms[b.fromIdx];
        const aTo = atoms[b.toIdx];
        if (!aFrom || !aTo) continue;
        _p1.copy(aFrom.group.position);
        _p2.copy(aTo.group.position);
        _mid.addVectors(_p1, _p2).multiplyScalar(0.5);
        _dir.subVectors(_p2, _p1);
        const dist = _dir.length();
        if (dist > 0.001) {
          _dir.normalize();
          _quat.setFromUnitVectors(_up, _dir);
          _side.crossVectors(_dir, _up);
          if (_side.lengthSq() < 0.001) _side.set(0, 0, 1);
          _side.normalize();
        }
        b.meshes.forEach((mesh, mIdx) => {
          const offsetMag = b.isDouble ? (mIdx === 0 ? -0.16 : 0.16) : 0;
          mesh.position.copy(_mid).addScaledVector(_side, offsetMag);
          mesh.scale.set(1, Math.max(0.1, dist * 0.85), 1);
          mesh.quaternion.copy(_quat);
          const mat = mesh.material as THREE.MeshToonMaterial;
          mat.opacity = isIonic ? bondT * 0.32 : bondT * 0.85;
        });
      }

      // Update glowing arched transfer conduits
      transferArcs.forEach((arcMesh) => {
        const mat = arcMesh.material as THREE.MeshBasicMaterial;
        mat.opacity =
          transferT > 0.05 && transferT < 0.98
            ? Math.sin(transferT * Math.PI) * 0.82
            : 0;
      });

      // Update transferred / shared electrons + trailing particles
      let trailWriteIdx = 0;
      for (let i = 0; i < sharedElectrons.length; i++) {
        const se = sharedElectrons[i];
        const aFrom = atoms[se.fromAtom];
        const aTo = atoms[se.toAtom];
        if (!aFrom || !aTo) continue;

        if (isIonic) {
          const donorPos = aFrom.isDonor ? aFrom.group.position : aTo.group.position;
          const acceptorPos = aFrom.isDonor ? aTo.group.position : aFrom.group.position;
          const visibleCarrier = effectiveProg > 0.15;
          se.mesh.visible = visibleCarrier;

          const computeArcPos = (tVal: number, out: THREE.Vector3) => {
            out.lerpVectors(donorPos, acceptorPos, tVal);
            out.y += Math.sin(tVal * Math.PI) * (2.45 + Math.abs(se.arcOffset) * 0.5);
            out.z += Math.sin(tVal * Math.PI) * se.arcOffset;
          };

          computeArcPos(transferT, se.mesh.position);

          if (trailInst && visibleCarrier && transferT > 0.05 && transferT < 0.98) {
            for (let tr = 1; tr <= TRAIL_PER_CARRIER; tr++) {
              const tBack = Math.max(0, transferT - tr * 0.055);
              computeArcPos(tBack, _pos);
              _quat.identity();
              _scale.setScalar(1 - tr * 0.18);
              _mat4.compose(_pos, _quat, _scale);
              trailInst.setMatrixAt(trailWriteIdx++, _mat4);
            }
          }
        } else {
          // Figure-8 covalent sharing loop between central and satellite atoms
          _p1.copy(aFrom.group.position);
          _p2.copy(aTo.group.position);
          _mid.addVectors(_p1, _p2).multiplyScalar(0.5);
          const osc = Math.sin(orbitClock * 3.4 + se.phase);
          const perp = Math.sin((orbitClock * 3.4 + se.phase) * 2) * 0.34;
          _dir.subVectors(_p2, _p1).multiplyScalar(0.35 * osc * bondT);
          se.mesh.position.copy(_mid).add(_dir);
          se.mesh.position.y += perp * bondT;
          se.mesh.visible = effectiveProg > 0.25;
        }
      }
      if (trailInst) {
        trailInst.count = trailWriteIdx;
        if (trailWriteIdx > 0) {
          trailInst.instanceMatrix.needsUpdate = true;
        }
      }

      // 3D Molecular Geometry Overlay (Reaction completion) vs Dedicated VSEPR Ball-and-Stick Model
      const showReactionOverlay = !isGeometryMode && !isInert && effectiveProg >= 0.78;
      if (geometryOverlayGroup) {
        geometryOverlayGroup.visible = showReactionOverlay;
        if (showReactionOverlay && an.molecularShapeKey === 'ionic-lattice') {
          geometryOverlayGroup.rotation.y += dt * 0.32;
        }
      }
      if (vseprBallStickGroup) {
        vseprBallStickGroup.visible = isGeometryMode;
        if (isGeometryMode) {
          vseprBallStickGroup.rotation.y += dt * 0.32;
        }
      }
      if (shapeSprite) {
        shapeSprite.visible = !isInert && (isGeometryMode || showReactionOverlay);
      }

      // Impact Flash Sprite
      const flashAlpha =
        !isGeometryMode && !isInert && effectiveProg > 0.42 && effectiveProg < 0.72
          ? Math.sin(((effectiveProg - 0.42) / 0.3) * Math.PI) * 0.75
          : 0;
      flashSprite.position.copy(collisionAnchor);
      (flashSprite.material as THREE.SpriteMaterial).opacity = flashAlpha;

      if (productSprite) {
        productSprite.visible = !isInert && (isGeometryMode || effectiveProg >= 0.80);
      }

      // 4D Spacetime Sensory Waves + Responsive Pointer Spatial Parallax
      if (is4D) {
        spacetimeGroup.visible = true;
        const pulse = 1 + Math.sin(orbitClock * 2.2) * 0.045;
        waveRing1.scale.setScalar(pulse);
        waveRing1.rotation.z += dt * 0.25;
        waveRing2.scale.setScalar(1 + Math.cos(orbitClock * 1.9) * 0.045);
        waveRing2.rotation.z -= dt * 0.2;

        if (!isDraggingCamera) {
          currentParallax.x = THREE.MathUtils.damp(currentParallax.x, targetParallax.x, 5, dt);
          currentParallax.y = THREE.MathUtils.damp(currentParallax.y, targetParallax.y, 5, dt);
          worldStage.rotation.y = currentParallax.x * 0.16;
          worldStage.rotation.x = currentParallax.y * 0.1;
        }
      } else {
        spacetimeGroup.visible = false;
        worldStage.rotation.x = THREE.MathUtils.damp(worldStage.rotation.x, 0, 6, dt);
        worldStage.rotation.y = THREE.MathUtils.damp(worldStage.rotation.y, 0, 6, dt);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    renderNowRef.current = () => {
      applyFrame(0);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      applyFrame(dt);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      applyFrame(0);
      scheduleAfterDraw(renderer, tick, (id) => {
        timerId = id;
      });
    } else {
      rafId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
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
      electronGlowTex.dispose();
      flashTex.dispose();
      toonGrad.dispose();
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildSceneRef.current?.();
    renderNowRef.current?.();
  }, [analysis]);

  useEffect(() => {
    if (!isPlaying) {
      renderNowRef.current?.();
    }
  }, [progress, activeMode, fourDEnabled, isPlaying]);

  useEffect(() => {
    resetCameraRef.current?.();
    renderNowRef.current?.();
  }, [activeMode]);

  if (webglError) {
    return (
      <div className="flex flex-col items-center justify-center h-[480px] bg-slate-900 text-slate-200 rounded-xl p-6 text-center">
        <p className="font-display font-semibold text-lg">{analysis.equation}</p>
        <p className="text-sm text-slate-400 mt-2">{analysis.summary}</p>
      </div>
    );
  }

  const isGeometryMode = activeMode === 'geometry';
  const effectiveProg = isGeometryMode ? 1 : progress;
  const stageLabel = isGeometryMode
    ? `Visualize Molecular Geometry · VSEPR ${analysis.vseprNotation}`
    : effectiveProg < 0.25
      ? 'Tahap 1: Keadaan Reaktan Awal'
      : effectiveProg < 0.44
        ? 'Tahap 2: Pendekatan Energi Aktivasi'
        : effectiveProg < 0.62
          ? 'Tahap 3: Tumbukan Partikel 3D'
          : effectiveProg < 0.84
            ? analysis.bondType === 'Ionik'
              ? 'Tahap 4: Transfer Elektron Valensi'
              : analysis.bondType === 'Tidak Bereaksi'
                ? 'Tahap 4: Tolakan Stabil Gas Mulia'
                : 'Tahap 4: Pemakaian Elektron Bersama'
            : `Tahap 5: Geometri ${analysis.molecularGeometryName}`;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0d162b] ${
        fillHeight ? 'h-full min-h-[280px]' : 'h-[460px] lg:h-[520px]'
      }`}
      data-testid="reaction-3d-viewport"
      data-mode={activeMode}
      data-formula={analysis.formula}
      data-shape={analysis.molecularShapeKey}
      data-progress={Math.round(progress * 100)}
    >
      {/* WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Stage & Molecular Geometry Plaque */}
      <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-slate-950/92 px-3.5 py-2 border border-slate-800 max-w-[min(460px,65%)]">
        <p className="text-[11px] text-sky-400 font-semibold truncate">{stageLabel}</p>
        <p className="font-mono text-sm font-bold text-white mt-0.5 truncate">
          {analysis.equation}
        </p>
        <p className="text-[11px] text-purple-300 font-medium mt-0.5 truncate">
          VSEPR {analysis.vseprNotation}: {analysis.molecularGeometryName} · {analysis.bondingPairs} PEI, {analysis.lonePairsOnCenter} PEB · {analysis.bondAngleLabel}
        </p>
      </div>

      {/* Top-Right Mode Switch ("Visualize Molecular Geometry" vs Reaction) & Atom Key */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
        <div className="pointer-events-none hidden sm:flex items-center gap-2.5 rounded-lg bg-slate-950/92 px-3 py-1.5 border border-slate-800 text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full border border-white/40"
              style={{ backgroundColor: analysis.elementA.cpkColor }}
            />
            <span className="font-semibold">{analysis.elementA.symbol}</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full border border-white/40"
              style={{ backgroundColor: analysis.elementB.cpkColor }}
            />
            <span className="font-semibold">{analysis.elementB.symbol}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            data-testid="toggle-vsepr-mode"
            onClick={() => setActiveMode(isGeometryMode ? 'reaction' : 'geometry')}
            aria-pressed={isGeometryMode}
            className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
              isGeometryMode
                ? 'bg-purple-600 border-purple-500 border-b-purple-800 text-white'
                : 'bg-slate-950/92 border-slate-700 border-b-slate-800 text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Shapes className="w-3.5 h-3.5" />
            Visualize Molecular Geometry
          </button>
          <button
            type="button"
            onClick={() => setFourDEnabled((v) => !v)}
            className={`btn-3d inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
              fourDEnabled
                ? 'bg-sky-600 border-sky-500 border-b-sky-800 text-white'
                : 'bg-slate-950/92 border-slate-700 border-b-slate-800 text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            4D {fourDEnabled ? 'Aktif' : 'Off'}
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(740px,95%)] flex flex-col items-end">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-md bg-slate-950/92 px-2.5 py-1 text-[11px] font-medium text-slate-300 border border-slate-800 hover:text-white transition-colors cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {dockCollapsed ? 'Tampilkan Kontrol 3D' : 'Sembunyikan Kontrol'}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-slate-950/94 px-4 py-2.5 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isGeometryMode) setActiveMode('reaction');
                  onTogglePlay();
                }}
                className="btn-3d inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 border-b-sky-800 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying && !isGeometryMode ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying && !isGeometryMode ? 'Jeda' : progress >= 0.99 ? 'Putar Ulang' : 'Mulai Simulasi'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMode('reaction');
                  onReset();
                  resetCameraRef.current?.();
                }}
                className="btn-3d inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border-b-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <label className="flex-1 min-w-[180px] flex items-center gap-2.5 text-xs text-slate-300">
              <span className="whitespace-nowrap">Progres</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={progress}
                onChange={(e) => onProgressChange(Number(e.target.value))}
                aria-label="Progres simulasi reaksi atom"
                className="w-full accent-sky-500"
              />
              <span className="font-mono tabular-nums text-white w-9 text-right">
                {Math.round(progress * 100)}%
              </span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
