import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LAB_REAGENTS } from '../data/labExperiments';
import { LabApparatusType, LabReactionResult } from '../types/chemistry';
import {
  createBadgeSprite,
  createBeakerGraduationsTexture,
  createDynamicLcdScreen,
  createLabBenchTexture,
  createLabTileWallTexture,
  createRadialGlowTexture,
  createReagentBottleLabelTexture,
  detectSoftwareGl,
  disposeObject3D,
  scheduleAfterDraw,
  setupRendererAndEnv,
} from '../utils/threeHelpers';
import { RotateCcw, Sparkles } from 'lucide-react';

interface VirtualLab3DProps {
  reaction: LabReactionResult;
  apparatus: LabApparatusType;
  allowedReagentIds: string[] | null;
  beakerReagents: string[];
  burnerOn: boolean;
  isStirring: boolean;
  titrationMl?: number;
  dcPowerOn?: boolean;
  onToggleReagent?: (id: string) => void;
  onToggleBurner?: () => void;
  onToggleStir?: () => void;
  onTitrateStep?: () => void;
  onToggleDcPower?: () => void;
  fillHeight?: boolean;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _targetColor = new THREE.Color();
const _pointer = new THREE.Vector2();

const BUBBLE_COUNT = 56;
const PRECIP_COUNT = 64;
const STEAM_COUNT = 22;
const DROP_COUNT = 8;

type InteractiveTarget =
  | { kind: 'reagent'; id: string; formula: string; name: string; colorHex: string; anchor: THREE.Vector3 }
  | { kind: 'burner'; anchor: THREE.Vector3 }
  | { kind: 'stirrer'; anchor: THREE.Vector3 }
  | { kind: 'stopcock'; anchor: THREE.Vector3 }
  | { kind: 'dcpower'; anchor: THREE.Vector3 };

function shortBottleName(name: string): string {
  const clean = name.replace(/\s*\(.*?\)/g, '').trim();
  return clean.length > 15 ? clean.slice(0, 14) + '…' : clean;
}

export const VirtualLab3D: React.FC<VirtualLab3DProps> = ({
  reaction,
  apparatus,
  allowedReagentIds,
  beakerReagents,
  burnerOn,
  isStirring,
  titrationMl = 0,
  dcPowerOn = false,
  onToggleReagent,
  onToggleBurner,
  onToggleStir,
  onTitrateStep,
  onToggleDcPower,
  fillHeight = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fourDEnabled, setFourDEnabled] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    reaction,
    apparatus,
    allowedReagentIds,
    beakerReagents,
    burnerOn,
    isStirring,
    titrationMl,
    dcPowerOn,
    fourDEnabled,
  });
  stateRef.current = {
    reaction,
    apparatus,
    allowedReagentIds,
    beakerReagents,
    burnerOn,
    isStirring,
    titrationMl,
    dcPowerOn,
    fourDEnabled,
  };

  const callbacksRef = useRef({
    onToggleReagent,
    onToggleBurner,
    onToggleStir,
    onTitrateStep,
    onToggleDcPower,
  });
  callbacksRef.current = {
    onToggleReagent,
    onToggleBurner,
    onToggleStir,
    onTitrateStep,
    onToggleDcPower,
  };

  const resetCameraRef = useRef<(() => void) | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  // Trigger 3D pipette or burette drop animation
  const pourEventRef = useRef<{ colorHex: string; activeUntil: number } | null>(null);
  const prevReagentsRef = useRef<string[]>(beakerReagents);
  const prevTitrationRef = useRef<number>(titrationMl);

  useEffect(() => {
    const prev = prevReagentsRef.current;
    const addedId = beakerReagents.find((id) => !prev.includes(id));
    if (addedId) {
      const reagent = LAB_REAGENTS.find((r) => r.id === addedId);
      if (reagent) {
        pourEventRef.current = {
          colorHex: reagent.colorHex,
          activeUntil: performance.now() + 1050,
        };
      }
    }
    prevReagentsRef.current = beakerReagents;
  }, [beakerReagents]);

  useEffect(() => {
    if (apparatus === 'titration' && titrationMl > prevTitrationRef.current) {
      pourEventRef.current = {
        colorHex: beakerReagents.includes('kmno4') ? '#9333ea' : '#e0f2fe',
        activeUntil: performance.now() + 900,
      };
    }
    prevTitrationRef.current = titrationMl;
  }, [titrationMl, apparatus, beakerReagents]);

  useEffect(() => {
    renderNowRef.current?.();
  }, [apparatus, beakerReagents, burnerOn, isStirring, titrationMl, dcPowerOn, fourDEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let pmremEnv: THREE.Texture;
    try {
      const isSoftwareGl = detectSoftwareGl();
      const w = container.clientWidth || 840;
      const h = container.clientHeight || 540;
      const setup = setupRendererAndEnv(w, h, isSoftwareGl);
      renderer = setup.renderer;
      pmremEnv = setup.pmremEnv;
    } catch {
      setWebglError(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f1926');
    scene.fog = new THREE.Fog('#0f1926', 16, 38);
    scene.environment = pmremEnv;

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 840) / (container.clientHeight || 540),
      0.1,
      90
    );
    const defaultCamPos = new THREE.Vector3(2.8, 4.35, 8.6);
    const defaultTarget = new THREE.Vector3(1.15, 1.85, -0.35);
    camera.position.copy(defaultCamPos);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.copy(defaultTarget);
    controls.minDistance = 4.2;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    let isDraggingCamera = false;
    controls.addEventListener('start', () => {
      isDraggingCamera = true;
    });
    controls.addEventListener('end', () => {
      isDraggingCamera = false;
    });

    resetCameraRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    // Real-life school chemistry laboratory studio three-point lighting
    scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 1.05));

    const keyLight = new THREE.DirectionalLight(0xfff9ed, 2.25);
    keyLight.position.set(4.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -6.5;
      keyLight.shadow.camera.right = 7.0;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
    rimLight.position.set(-6.5, 5, -5.5);
    scene.add(rimLight);

    const shelfSpot = new THREE.DirectionalLight(0xf8fafc, 0.85);
    shelfSpot.position.set(5, 6, 4);
    scene.add(shelfSpot);

    const flameLight = new THREE.PointLight(0x38bdf8, 0, 8, 2);
    flameLight.position.set(0, 1.38, 0);
    scene.add(flameLight);

    // 4D Parallax anchor around the entire lab stage
    const worldStage = new THREE.Group();
    scene.add(worldStage);

    // 1. Real-Life Chemistry Lab Room: Chemical-Resistant Epoxy Benchtop + Ceramic Tiled Wall + Lab Props
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const benchTex = createLabBenchTexture(maxAniso);
    const wallTex = createLabTileWallTexture(maxAniso);
    const disposedTextures: THREE.Texture[] = [benchTex, wallTex];

    const roomGroup = new THREE.Group();

    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.34, 8.6),
      new THREE.MeshPhysicalMaterial({
        map: benchTex,
        color: 0xffffff,
        roughness: 0.36,
        metalness: 0.12,
        clearcoat: 0.45,
        clearcoatRoughness: 0.3,
      })
    );
    tableTop.position.set(1.2, -0.17, -0.2);
    tableTop.receiveShadow = true;
    roomGroup.add(tableTop);

    const frontTrim = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.14, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.24,
        metalness: 0.88,
      })
    );
    frontTrim.position.set(1.2, -0.08, 4.12);
    roomGroup.add(frontTrim);

    // Silicone heat-resistant safety mat beneath apparatus
    const safetyMat = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.025, 3.2),
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    safetyMat.position.set(-0.6, 0.012, -0.15);
    safetyMat.receiveShadow = true;
    roomGroup.add(safetyMat);

    // Ceramic lab backsplash wall
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(16.5, 7.2),
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.38,
        metalness: 0.08,
      })
    );
    backWall.position.set(1.2, 3.4, -3.75);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Brushed aluminum backsplash curb rail
    const wallTrim = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.14, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.72 })
    );
    wallTrim.position.set(1.2, 0.07, -3.66);
    roomGroup.add(wallTrim);

    // Real-life Bench Prop 1: LDPE Distilled Water Wash Bottle (Botol Semprot Akuades)
    const washBottle = new THREE.Group();
    washBottle.position.set(-3.55, 0.02, -1.65);
    const wbBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.78, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xf1f5f9,
        roughness: 0.42,
        clearcoat: 0.25,
        transparent: true,
        opacity: 0.88,
      })
    );
    wbBody.position.y = 0.39;
    wbBody.castShadow = true;
    washBottle.add(wbBody);
    const wbCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.16, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    wbCap.position.y = 0.85;
    washBottle.add(wbCap);
    const wbNozzle = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.92, 0),
          new THREE.Vector3(0.08, 1.08, 0.05),
          new THREE.Vector3(0.32, 0.98, 0.12),
        ]),
        12,
        0.02,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    washBottle.add(wbNozzle);
    roomGroup.add(washBottle);

    // Real-life Bench Prop 2: Lab Safety Goggles (Kacamata Pelindung)
    const gogglesGroup = new THREE.Group();
    gogglesGroup.position.set(2.35, 0.08, 1.85);
    gogglesGroup.rotation.y = -0.45;
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.52,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    const gVisor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.24), lensMat);
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.05, 0.26), frameMat);
    gFrame.position.y = 0.07;
    gogglesGroup.add(gVisor, gFrame);
    roomGroup.add(gogglesGroup);

    worldStage.add(roomGroup);

    // Master container for standard Beaker + Retort Stand + Bunsen + pH Meter + Stirrer rig
    const beakerRigGroup = new THREE.Group();
    worldStage.add(beakerRigGroup);

    // 2. Retort Stand, Tripod Support Ring & Digital Thermometer Probe (Real-Life Brushed Steel & Cast Iron)
    const standGroup = new THREE.Group();
    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x262f3d,
      roughness: 0.68,
      metalness: 0.55,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.88,
    });
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.32,
    });

    const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 2.05), castIronMat);
    standBase.position.set(-1.55, 0.08, -0.35);
    standBase.castShadow = true;
    standBase.receiveShadow = true;
    standGroup.add(standBase);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.1, 16), steelMat);
    rod.position.set(-1.82, 2.6, -0.82);
    rod.castShadow = true;
    standGroup.add(rod);

    const clampBoss = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), castIronMat);
    clampBoss.position.set(-1.82, 1.65, -0.82);
    standGroup.add(clampBoss);

    const ringArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.35, 12), steelMat);
    ringArm.rotation.z = Math.PI / 2;
    ringArm.rotation.y = -0.35;
    ringArm.position.set(-1.22, 1.65, -0.43);
    standGroup.add(ringArm);

    const supportRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.044, 10, 40),
      steelMat
    );
    supportRing.rotation.x = Math.PI / 2;
    supportRing.position.set(0, 1.65, 0);
    standGroup.add(supportRing);

    const gauzeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.07, 1.07, 0.032, 32),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.78,
        metalness: 0.35,
      })
    );
    gauzeMesh.position.set(0, 1.68, 0);
    standGroup.add(gauzeMesh);

    // Thermometer clamp + live 3D LCD display head
    const thermoBoss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), castIronMat);
    thermoBoss.position.set(-1.82, 4.35, -0.82);
    standGroup.add(thermoBoss);

    const thermoArm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.88, 10), steelMat);
    thermoArm.rotation.z = Math.PI / 2;
    thermoArm.rotation.y = -0.44;
    thermoArm.position.set(-0.96, 4.35, -0.43);
    standGroup.add(thermoArm);

    const probeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 2.35, 10), steelMat);
    probeRod.position.set(-0.28, 3.22, 0.08);
    standGroup.add(probeRod);

    const probeHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.38, 0.16),
      housingMat
    );
    probeHead.position.set(-0.28, 4.44, 0.08);
    standGroup.add(probeHead);

    const thermoLcd = createDynamicLcdScreen('#082f49', '#38bdf8');
    disposedTextures.push(thermoLcd.texture);
    const thermoScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.28),
      new THREE.MeshBasicMaterial({ map: thermoLcd.texture })
    );
    thermoScreenMesh.position.set(-0.28, 4.44, 0.168);
    standGroup.add(thermoScreenMesh);

    beakerRigGroup.add(standGroup);

    // 3. Benchtop Digital pH Meter + Electrode dipping into Beaker
    const phMeterGroup = new THREE.Group();
    phMeterGroup.position.set(-2.65, 0.03, 0.95);
    phMeterGroup.rotation.y = 0.42;

    const phBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.48, 0.72),
      housingMat
    );
    phBody.position.y = 0.24;
    phBody.castShadow = true;
    phMeterGroup.add(phBody);

    const phBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.36, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.25 })
    );
    phBezel.position.set(0, 0.28, 0.36);
    phBezel.rotation.x = -0.22;
    phMeterGroup.add(phBezel);

    const phLcd = createDynamicLcdScreen('#052e16', '#4ade80');
    disposedTextures.push(phLcd.texture);
    const phScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.74, 0.29),
      new THREE.MeshBasicMaterial({ map: phLcd.texture })
    );
    phScreenMesh.position.set(0, 0.285, 0.405);
    phScreenMesh.rotation.x = -0.22;
    phMeterGroup.add(phScreenMesh);
    beakerRigGroup.add(phMeterGroup);

    // pH electrode rod dipping into right side of beaker
    const phElectrode = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.025, 1.95, 10),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.4 })
    );
    phElectrode.position.set(0.45, 3.02, -0.15);
    beakerRigGroup.add(phElectrode);

    const phCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.4, 0.48, 0.8),
      new THREE.Vector3(-1.3, 3.9, 0.2),
      new THREE.Vector3(0.45, 4.02, -0.15),
    ]);
    const phCable = new THREE.Mesh(
      new THREE.TubeGeometry(phCableCurve, 24, 0.02, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 })
    );
    beakerRigGroup.add(phCable);

    // 4. Interactive Bunsen Burner & Gas Turret
    const interactiveMeshes: THREE.Object3D[] = [];

    const burnerGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.26,
      metalness: 0.86,
    });
    const burnerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 0.14, 24), castIronMat);
    burnerBase.position.y = 0.07;
    burnerBase.userData = { interactive: { kind: 'burner', anchor: new THREE.Vector3(0, 1.15, 0) } as InteractiveTarget };
    burnerGroup.add(burnerBase);
    interactiveMeshes.push(burnerBase);

    const burnerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 20), brassMat);
    burnerCollar.position.y = 0.26;
    burnerCollar.userData = { interactive: { kind: 'burner', anchor: new THREE.Vector3(0, 1.15, 0) } as InteractiveTarget };
    burnerGroup.add(burnerCollar);
    interactiveMeshes.push(burnerCollar);

    const burnerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.88, 20), steelMat);
    burnerTube.position.y = 0.78;
    burnerTube.userData = { interactive: { kind: 'burner', anchor: new THREE.Vector3(0, 1.15, 0) } as InteractiveTarget };
    burnerGroup.add(burnerTube);
    interactiveMeshes.push(burnerTube);

    // Gas hose from burner to back-left bench gas valve
    const gasValve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.35, 12), brassMat);
    gasValve.position.set(-2.6, 0.18, -2.0);
    beakerRigGroup.add(gasValve);

    const gasHoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.14, -0.15),
      new THREE.Vector3(-1.1, 0.06, -1.25),
      new THREE.Vector3(-2.6, 0.22, -2.0),
    ]);
    const gasHose = new THREE.Mesh(
      new THREE.TubeGeometry(gasHoseCurve, 20, 0.032, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 })
    );
    beakerRigGroup.add(gasHose);

    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.56, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    outerFlame.position.y = 1.48;
    outerFlame.visible = false;
    burnerGroup.add(outerFlame);

    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.32, 14),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.96 })
    );
    innerFlame.position.y = 1.37;
    innerFlame.visible = false;
    burnerGroup.add(innerFlame);
    beakerRigGroup.add(burnerGroup);

    // 5. Interactive Magnetic Stirrer Control Console (right-front of stand)
    const stirrerUnit = new THREE.Group();
    stirrerUnit.position.set(1.45, 0.03, 1.35);
    stirrerUnit.rotation.y = -0.32;

    const stirrerBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.24, 0.62),
      housingMat
    );
    stirrerBody.position.y = 0.12;
    stirrerBody.castShadow = true;
    stirrerBody.userData = {
      interactive: { kind: 'stirrer', anchor: new THREE.Vector3(1.45, 0.65, 1.35) } as InteractiveTarget,
    };
    stirrerUnit.add(stirrerBody);
    interactiveMeshes.push(stirrerBody);

    const stirDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 })
    );
    stirDial.position.set(0.16, 0.28, 0.05);
    stirDial.userData = {
      interactive: { kind: 'stirrer', anchor: new THREE.Vector3(1.45, 0.65, 1.35) } as InteractiveTarget,
    };
    stirrerUnit.add(stirDial);
    interactiveMeshes.push(stirDial);

    const stirLedMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0,
    });
    const stirLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), stirLedMat);
    stirLed.position.set(-0.24, 0.25, 0.16);
    stirrerUnit.add(stirLed);
    beakerRigGroup.add(stirrerUnit);

    // 6. Real-Life Borosilicate 250 mL Beaker Group
    const beakerY = 1.7;
    const beakerRadius = 0.92;
    const beakerHeight = 2.15;
    const beakerGroup = new THREE.Group();
    beakerGroup.position.set(0, beakerY, 0);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      roughness: 0.05,
      metalness: 0.0,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
    });

    const beakerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerRadius, beakerRadius, beakerHeight, 36, 1, true),
      glassMat
    );
    beakerWall.position.y = beakerHeight / 2;
    beakerWall.renderOrder = 6;
    beakerGroup.add(beakerWall);

    const beakerBottom = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerRadius, beakerRadius, 0.05, 36),
      glassMat
    );
    beakerBottom.position.y = 0.025;
    beakerBottom.renderOrder = 5;
    beakerGroup.add(beakerBottom);

    const beakerRim = new THREE.Mesh(
      new THREE.TorusGeometry(beakerRadius, 0.032, 10, 40),
      glassMat
    );
    beakerRim.rotation.x = Math.PI / 2;
    beakerRim.position.y = beakerHeight;
    beakerRim.renderOrder = 7;
    beakerGroup.add(beakerRim);

    // Glass pouring spout lip
    const spoutMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.18, 12, 1, true),
      glassMat
    );
    spoutMesh.rotation.z = -Math.PI / 2.2;
    spoutMesh.position.set(beakerRadius + 0.03, beakerHeight - 0.02, 0);
    spoutMesh.renderOrder = 7;
    beakerGroup.add(spoutMesh);

    const gradTex = createBeakerGraduationsTexture(maxAniso);
    disposedTextures.push(gradTex);
    const gradMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(beakerRadius + 0.006, beakerRadius + 0.006, beakerHeight * 0.85, 32, 1, true),
      new THREE.MeshBasicMaterial({
        map: gradTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    gradMesh.position.y = beakerHeight * 0.48;
    gradMesh.rotation.y = -Math.PI * 0.14;
    gradMesh.renderOrder = 8;
    beakerGroup.add(gradMesh);

    const stirBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.42, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
    );
    stirBar.rotation.z = Math.PI / 2;
    stirBar.position.y = 0.1;
    beakerGroup.add(stirBar);

    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#dbeafe'),
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const liquidGeo = new THREE.CylinderGeometry(beakerRadius - 0.04, beakerRadius - 0.04, 1, 32);
    liquidGeo.translate(0, 0.5, 0);
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.y = 0.05;
    liquidMesh.scale.y = 0.001;
    liquidMesh.visible = false;
    liquidMesh.renderOrder = 2;
    beakerGroup.add(liquidMesh);

    // Liquid top meniscus surface ring
    const meniscusMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      roughness: 0.1,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const meniscusMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.02, beakerRadius - 0.042, 32),
      meniscusMat
    );
    meniscusMesh.rotation.x = -Math.PI / 2;
    meniscusMesh.visible = false;
    meniscusMesh.renderOrder = 4;
    beakerGroup.add(meniscusMesh);

    // Bubbles InstancedMesh
    const bubbleInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.74 }),
      BUBBLE_COUNT
    );
    bubbleInst.frustumCulled = false;
    bubbleInst.renderOrder = 4;
    beakerGroup.add(bubbleInst);

    const bubbleSeeds = Array.from({ length: BUBBLE_COUNT }, (_, i) => ({
      angle: (i * 2.399) % (Math.PI * 2),
      radius: 0.12 + ((i * 37) % 100) / 140,
      speed: 0.78 + ((i * 19) % 100) / 80,
      phase: ((i * 53) % 100) / 100,
      size: 0.65 + ((i * 29) % 100) / 115,
    }));

    // Precipitate InstancedMesh
    const precipMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.32,
      metalness: 0.18,
    });
    const precipInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.062, 0),
      precipMat,
      PRECIP_COUNT
    );
    precipInst.frustumCulled = false;
    precipInst.renderOrder = 3;
    beakerGroup.add(precipInst);

    const precipSeeds = Array.from({ length: PRECIP_COUNT }, (_, i) => ({
      angle: (i * 2.399) % (Math.PI * 2),
      radius: 0.08 + ((i * 41) % 100) / 135,
      phase: ((i * 61) % 100) / 100,
      rotSpeed: 0.8 + ((i * 17) % 100) / 90,
      scale: 0.7 + ((i * 23) % 100) / 130,
    }));

    // Rising Steam / Vapor InstancedMesh
    const steamInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      new THREE.MeshBasicMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
      STEAM_COUNT
    );
    steamInst.frustumCulled = false;
    steamInst.renderOrder = 9;
    beakerGroup.add(steamInst);

    const steamSeeds = Array.from({ length: STEAM_COUNT }, (_, i) => ({
      angle: (i * 2.1) % (Math.PI * 2),
      radius: 0.08 + ((i * 31) % 100) / 210,
      phase: ((i * 47) % 100) / 100,
      speed: 0.45 + ((i * 13) % 100) / 220,
    }));

    // 3D Glass Pipette + Falling Pour Droplets
    const pipetteGroup = new THREE.Group();
    pipetteGroup.position.set(0.15, beakerHeight + 0.95, 0);
    pipetteGroup.visible = false;

    const pipBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.02, 0.95, 14),
      glassMat
    );
    pipetteGroup.add(pipBody);

    const pipBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 })
    );
    pipBulb.position.y = 0.52;
    pipetteGroup.add(pipBulb);
    beakerGroup.add(pipetteGroup);

    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.1,
    });
    const dropInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      dropMat,
      DROP_COUNT
    );
    dropInst.frustumCulled = false;
    dropInst.count = 0;
    beakerGroup.add(dropInst);

    // Exothermic surface glow sprite (e.g. Na + H2O)
    const glowTex = createRadialGlowTexture('rgba(253,224,71,0.95)', 'rgba(249,115,22,0.32)');
    disposedTextures.push(glowTex);
    const exoGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    exoGlow.scale.set(1.25, 1.25, 1.25);
    beakerGroup.add(exoGlow);
    beakerRigGroup.add(beakerGroup);

    // 6B. TITRATION APPARATUS RIG (Buret 50 mL + Kran + Statif Klem + Labu Erlenmeyer + Pelat Pengaduk Putih)
    const titrationRigGroup = new THREE.Group();
    titrationRigGroup.visible = false;

    const titBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.9), castIronMat);
    titBase.position.set(-0.85, 0.06, -0.5);
    titBase.castShadow = true;
    titBase.receiveShadow = true;
    titrationRigGroup.add(titBase);

    const titRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.15, 16), steelMat);
    titRod.position.set(-1.15, 2.1, -0.85);
    titRod.castShadow = true;
    titrationRigGroup.add(titRod);

    // Double Burette Clamp holding the 50 mL Burette at x = 0, z = 0
    const titClampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.45, 10), steelMat);
    titClampArm.rotation.z = Math.PI / 2;
    titClampArm.rotation.y = -0.62;
    titClampArm.position.set(-0.56, 3.12, -0.43);
    titrationRigGroup.add(titClampArm);

    const titClampJaw = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 8, 20),
      castIronMat
    );
    titClampJaw.rotation.x = Math.PI / 2;
    titClampJaw.position.set(0, 3.12, 0);
    titrationRigGroup.add(titClampJaw);

    // 50 mL Burette Glass Column + Tip
    const buretteBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1.9, 24, 1, true),
      glassMat
    );
    buretteBody.position.set(0, 3.3, 0);
    buretteBody.renderOrder = 7;
    titrationRigGroup.add(buretteBody);

    const buretteGradMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.114, 1.65, 20, 1, true),
      new THREE.MeshBasicMaterial({
        map: gradTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    buretteGradMesh.position.set(0, 3.28, 0);
    buretteGradMesh.rotation.y = -Math.PI * 0.15;
    buretteGradMesh.renderOrder = 8;
    titrationRigGroup.add(buretteGradMesh);

    const buretteLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const buretteLiqGeo = new THREE.CylinderGeometry(0.088, 0.088, 1, 18);
    buretteLiqGeo.translate(0, 0.5, 0);
    const buretteLiquidMesh = new THREE.Mesh(buretteLiqGeo, buretteLiquidMat);
    buretteLiquidMesh.position.set(0, 2.45, 0);
    buretteLiquidMesh.scale.y = 1.65;
    buretteLiquidMesh.renderOrder = 5;
    titrationRigGroup.add(buretteLiquidMesh);

    const buretteTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.018, 0.42, 14),
      glassMat
    );
    buretteTip.position.set(0, 2.16, 0);
    titrationRigGroup.add(buretteTip);

    // Interactive Burette PTFE Stopcock (Kran Buret)
    const stopcockHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    stopcockHousing.rotation.z = Math.PI / 2;
    stopcockHousing.position.set(0, 2.42, 0);
    titrationRigGroup.add(stopcockHousing);

    const stopcockHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.06, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    stopcockHandle.position.set(0.16, 2.42, 0);
    stopcockHandle.userData = {
      interactive: { kind: 'stopcock', anchor: new THREE.Vector3(0.35, 2.55, 0) } as InteractiveTarget,
    };
    titrationRigGroup.add(stopcockHandle);
    interactiveMeshes.push(stopcockHandle);

    // Titrant Drop Stream from Burette Tip into Erlenmeyer Neck
    const titrantDropInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.045, 10, 10),
      dropMat,
      DROP_COUNT
    );
    titrantDropInst.frustumCulled = false;
    titrantDropInst.count = 0;
    titrationRigGroup.add(titrantDropInst);

    // White Porcelain Magnetic Stir Plate underneath Erlenmeyer (for endpoint visibility)
    const stirPlateTit = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.22, 1.55),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, clearcoat: 0.8 })
    );
    stirPlateTit.position.set(0, 0.14, 0);
    stirPlateTit.castShadow = true;
    stirPlateTit.receiveShadow = true;
    titrationRigGroup.add(stirPlateTit);

    // Authentic Conical 250 mL Erlenmeyer Flask via LatheGeometry
    const erlPoints = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.84, 0),
      new THREE.Vector2(0.86, 0.12),
      new THREE.Vector2(0.28, 1.18),
      new THREE.Vector2(0.27, 1.58),
      new THREE.Vector2(0.33, 1.65),
    ];
    const erlenmeyerGlass = new THREE.Mesh(
      new THREE.LatheGeometry(erlPoints, 32),
      glassMat
    );
    erlenmeyerGlass.position.set(0, 0.26, 0);
    erlenmeyerGlass.renderOrder = 6;
    titrationRigGroup.add(erlenmeyerGlass);

    // Conical Liquid Core inside Erlenmeyer
    const erlLiqPoints = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.79, 0),
      new THREE.Vector2(0.81, 0.1),
      new THREE.Vector2(0.45, 0.72),
      new THREE.Vector2(0.001, 0.72),
    ];
    const erlenmeyerLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xec4899,
      roughness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const erlenmeyerLiquid = new THREE.Mesh(
      new THREE.LatheGeometry(erlLiqPoints, 28),
      erlenmeyerLiquidMat
    );
    erlenmeyerLiquid.position.set(0, 0.29, 0);
    erlenmeyerLiquid.renderOrder = 3;
    titrationRigGroup.add(erlenmeyerLiquid);

    const erlenmeyerStirBar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.36, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
    );
    erlenmeyerStirBar.rotation.z = Math.PI / 2;
    erlenmeyerStirBar.position.set(0, 0.35, 0);
    titrationRigGroup.add(erlenmeyerStirBar);

    // Burette Volume LCD Readout on Stand
    const buretteLcd = createDynamicLcdScreen('#082f49', '#38bdf8');
    disposedTextures.push(buretteLcd.texture);
    const buretteLcdHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.42, 0.14),
      housingMat
    );
    buretteLcdHead.position.set(-1.15, 2.25, -0.35);
    titrationRigGroup.add(buretteLcdHead);

    const buretteLcdScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.31),
      new THREE.MeshBasicMaterial({ map: buretteLcd.texture })
    );
    buretteLcdScreen.position.set(-1.15, 2.25, -0.27);
    titrationRigGroup.add(buretteLcdScreen);

    worldStage.add(titrationRigGroup);

    // 6C. ELECTROLYSIS CELL RIG (Catu Daya DC 6V + Voltmeter LCD + Kabel Buaya + Sel Bak Kaca + Anoda/Katoda Grafit)
    const electrolysisRigGroup = new THREE.Group();
    electrolysisRigGroup.visible = false;

    // DC Power Supply Console on left
    const dcUnit = new THREE.Group();
    dcUnit.position.set(-2.35, 0.03, 0.25);
    dcUnit.rotation.y = 0.28;

    const dcBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.95, 0.95),
      housingMat
    );
    dcBody.position.y = 0.48;
    dcBody.castShadow = true;
    dcUnit.add(dcBody);

    const dcLcd = createDynamicLcdScreen('#052e16', '#4ade80');
    disposedTextures.push(dcLcd.texture);
    const dcScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 0.38),
      new THREE.MeshBasicMaterial({ map: dcLcd.texture })
    );
    dcScreen.position.set(0, 0.66, 0.482);
    dcUnit.add(dcScreen);

    // Interactive DC Power Knob / Switch
    const dcSwitch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.14, 18),
      brassMat
    );
    dcSwitch.rotation.x = Math.PI / 2;
    dcSwitch.position.set(0, 0.25, 0.49);
    dcSwitch.userData = {
      interactive: { kind: 'dcpower', anchor: new THREE.Vector3(-2.15, 0.85, 0.75) } as InteractiveTarget,
    };
    dcUnit.add(dcSwitch);
    interactiveMeshes.push(dcSwitch);

    // Red (+) & Black (-) Binding Posts
    const posPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    posPost.rotation.x = Math.PI / 2;
    posPost.position.set(-0.38, 0.25, 0.49);
    dcUnit.add(posPost);

    const negPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    );
    negPost.rotation.x = Math.PI / 2;
    negPost.position.set(0.38, 0.25, 0.49);
    dcUnit.add(negPost);
    electrolysisRigGroup.add(dcUnit);

    // Electrolysis Glass Cell Tank at center (x = 0, z = 0)
    const elecTankWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.08, 1.95, 36, 1, true),
      glassMat
    );
    elecTankWall.position.set(0, 1.0, 0);
    elecTankWall.renderOrder = 6;
    electrolysisRigGroup.add(elecTankWall);

    const elecTankRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.036, 10, 40),
      glassMat
    );
    elecTankRim.rotation.x = Math.PI / 2;
    elecTankRim.position.set(0, 1.98, 0);
    electrolysisRigGroup.add(elecTankRim);

    const elecLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const elecLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 1.38, 32),
      elecLiquidMat
    );
    elecLiquid.position.set(0, 0.72, 0);
    elecLiquid.renderOrder = 2;
    electrolysisRigGroup.add(elecLiquid);

    // Insulating Bridge Holder across top of Electrolysis Cell
    const elecBridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.1, 0.34),
      castIronMat
    );
    elecBridge.position.set(0, 2.04, 0);
    electrolysisRigGroup.add(elecBridge);

    // Anode (+) Carbon Graphite Rod (Left, x = -0.55) & Cathode (-) Graphite Rod (Right, x = +0.55)
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.25 });
    const anodeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.15, 16), carbonMat);
    anodeRod.position.set(-0.55, 1.48, 0);
    electrolysisRigGroup.add(anodeRod);

    const cathodeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.15, 16), carbonMat);
    cathodeRod.position.set(0.55, 1.48, 0);
    electrolysisRigGroup.add(cathodeRod);

    // Red (+) & Black (-) Alligator Clips on Electrode Tops
    const posClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.2, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.25 })
    );
    posClip.position.set(-0.55, 2.6, 0);
    electrolysisRigGroup.add(posClip);

    const negClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.2, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.25 })
    );
    negClip.position.set(0.55, 2.6, 0);
    electrolysisRigGroup.add(negClip);

    // Copper Electroplating Sleeve (grows on Cathode during CuSO4 electrolysis)
    const cuPlatingSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 1.05, 18),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0x92400e,
        emissiveIntensity: 0.18,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    cuPlatingSleeve.position.set(0.55, 0.92, 0);
    cuPlatingSleeve.visible = false;
    electrolysisRigGroup.add(cuPlatingSleeve);

    // Curved Red (+) & Black (-) Wires connecting Power Supply binding posts to Electrodes without crossing the LCD
    const redWireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.58, 0.28, 0.82),
      new THREE.Vector3(-2.95, 0.55, 0.45),
      new THREE.Vector3(-1.95, 2.35, 0.15),
      new THREE.Vector3(-0.55, 2.65, 0),
    ]);
    electrolysisRigGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(redWireCurve, 28, 0.028, 8, false),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
      )
    );

    const blackWireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.85, 0.28, 0.61),
      new THREE.Vector3(-1.42, 0.22, 0.55),
      new THREE.Vector3(-0.65, 1.95, 0.35),
      new THREE.Vector3(0.55, 2.65, 0),
    ]);
    electrolysisRigGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(blackWireCurve, 28, 0.028, 8, false),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 })
      )
    );

    // Electrode Gas Bubbles (rising specifically at Anode -0.55 and Cathode +0.55)
    const elecBubbleInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.034, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.8 }),
      BUBBLE_COUNT
    );
    elecBubbleInst.frustumCulled = false;
    elecBubbleInst.renderOrder = 5;
    electrolysisRigGroup.add(elecBubbleInst);

    // Electrode 3D Badges ("ANODA (+)" & "KATODA (-)")
    const anodeBadge = createBadgeSprite('ANODA (+)', '#ef4444');
    anodeBadge.update('ANODA (+)', 'Oksidasi', '#ef4444');
    anodeBadge.sprite.scale.set(1.25, 0.38, 1);
    anodeBadge.sprite.position.set(-0.78, 3.02, 0);
    electrolysisRigGroup.add(anodeBadge.sprite);

    const cathodeBadge = createBadgeSprite('KATODA (-)', '#38bdf8');
    cathodeBadge.update('KATODA (-)', 'Reduksi', '#38bdf8');
    cathodeBadge.sprite.scale.set(1.25, 0.38, 1);
    cathodeBadge.sprite.position.set(0.78, 3.02, 0);
    electrolysisRigGroup.add(cathodeBadge.sprite);

    worldStage.add(electrolysisRigGroup);

    // 6D. CALORIMETER RIG (Kalorimeter Terisolasi + Termometer ΔT + Batang Pengaduk)
    const calorimeterRigGroup = new THREE.Group();
    calorimeterRigGroup.visible = false;

    const calOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.04, 2.05, 32, 1, true, 0.35, Math.PI * 1.65),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.08, side: THREE.DoubleSide })
    );
    calOuter.position.set(0, 1.04, 0);
    calOuter.castShadow = true;
    calorimeterRigGroup.add(calOuter);

    const calInnerGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 1.9, 32, 1, true),
      glassMat
    );
    calInnerGlass.position.set(0, 1.02, 0);
    calInnerGlass.renderOrder = 6;
    calorimeterRigGroup.add(calInnerGlass);

    const calLid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.16, 0.14, 32),
      housingMat
    );
    calLid.position.set(0, 2.08, 0);
    calorimeterRigGroup.add(calLid);

    const calLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      roughness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const calLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.86, 1.32, 28),
      calLiquidMat
    );
    calLiquid.position.set(0, 0.72, 0);
    calLiquid.renderOrder = 3;
    calorimeterRigGroup.add(calLiquid);

    const calStirRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 2.35, 10),
      steelMat
    );
    calStirRod.position.set(0.28, 1.85, 0.12);
    calorimeterRigGroup.add(calStirRod);

    const calThermoProbe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.022, 2.25, 10),
      steelMat
    );
    calThermoProbe.position.set(-0.26, 1.9, -0.08);
    calorimeterRigGroup.add(calThermoProbe);

    const calThermoHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.42, 0.16),
      housingMat
    );
    calThermoHead.position.set(-0.26, 3.12, -0.08);
    calorimeterRigGroup.add(calThermoHead);

    const calScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.31),
      new THREE.MeshBasicMaterial({ map: thermoLcd.texture })
    );
    calScreen.position.set(-0.26, 3.12, 0.008);
    calorimeterRigGroup.add(calScreen);

    worldStage.add(calorimeterRigGroup);

    // 4D Thermal & Reaction Ripple Rings around beaker/burner
    const thermalRippleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
    });
    const thermalRipple = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.025, 8, 48),
      thermalRippleMat
    );
    thermalRipple.rotation.x = Math.PI / 2;
    thermalRipple.position.set(0, 1.66, 0);
    thermalRipple.visible = false;
    worldStage.add(thermalRipple);

    const reactionRippleMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0,
    });
    const reactionRipple = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.022, 8, 48),
      reactionRippleMat
    );
    reactionRipple.rotation.x = Math.PI / 2;
    reactionRipple.position.set(0, 2.2, 0);
    reactionRipple.visible = false;
    worldStage.add(reactionRipple);

    // 7. Real-Life Two-Tier Epoxy & Steel Reagent Shelf + Authentic Borosilicate/Amber Reagent Bottles
    const rackGroup = new THREE.Group();
    rackGroup.position.set(3.55, 0, -0.85);
    rackGroup.rotation.y = -0.34;

    const shelfWoodMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.18,
    });
    const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.12, 0.92), shelfWoodMat);
    lowerShelf.position.set(0, 0.06, 0.48);
    lowerShelf.receiveShadow = true;
    rackGroup.add(lowerShelf);

    const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.12, 0.92), shelfWoodMat);
    upperShelf.position.set(0, 0.64, -0.46);
    upperShelf.castShadow = true;
    upperShelf.receiveShadow = true;
    rackGroup.add(upperShelf);

    // Side risers supporting upper shelf
    [-1.92, 1.92].forEach((sx) => {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.85), castIronMat);
      riser.position.set(sx, 0.34, -0.46);
      rackGroup.add(riser);
    });

    interface BottleVisual {
      id: string;
      group: THREE.Group;
      baseY: number;
      ringMat: THREE.MeshBasicMaterial;
      labelMesh: THREE.Mesh;
      reagentColor: string;
      shortLabel: string;
      formula: string;
    }

    const bottleVisuals: BottleVisual[] = [];
    const bottleGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.44, 18);
    const neckGeo = new THREE.CylinderGeometry(0.065, 0.11, 0.12, 16);
    const capGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.09, 16);
    const jarGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.36, 18);
    const jarCapGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.08, 18);
    const activeRingGeo = new THREE.RingGeometry(0.17, 0.215, 24);

    LAB_REAGENTS.forEach((reagent, idx) => {
      const isUpper = idx < 8;
      const col = idx % 8;
      const localX = -1.68 + col * 0.48;
      const localZ = isUpper ? -0.46 : 0.48;
      const baseY = isUpper ? 0.7 : 0.12;

      const bGroup = new THREE.Group();
      bGroup.position.set(localX, baseY, localZ);

      const isSolid = reagent.state === 'Padatan';
      const isAmberGlass =
        isSolid ||
        reagent.id === 'agno3' ||
        reagent.id === 'kmno4' ||
        reagent.id === 'ki' ||
        reagent.id === 'phenolphthalein';

      const accentColor =
        reagent.id === 'hcl' || reagent.id === 'ch3cooh'
          ? '#ef4444'
          : reagent.id === 'naoh'
            ? '#3b82f6'
            : reagent.id === 'kmno4'
              ? '#9333ea'
              : reagent.id === 'cuso4'
                ? '#0284c7'
                : reagent.state === 'Indikator'
                  ? '#10b981'
                  : '#64748b';

      const glassBottleMat = new THREE.MeshPhysicalMaterial({
        color: isAmberGlass ? 0x78350f : 0xeef6ff,
        roughness: 0.08,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: isAmberGlass ? 0.78 : 0.38,
      });

      const bodyMesh = new THREE.Mesh(isSolid ? jarGeo : bottleGeo, glassBottleMat);
      bodyMesh.position.y = isSolid ? 0.18 : 0.22;
      bodyMesh.castShadow = true;

      // World-space anchor computed after rack matrix
      const worldAnchor = new THREE.Vector3(localX, baseY + 0.85, localZ);
      worldAnchor.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.34);
      worldAnchor.add(rackGroup.position);

      const targetInfo: InteractiveTarget = {
        kind: 'reagent',
        id: reagent.id,
        formula: reagent.formula,
        name: reagent.name,
        colorHex: reagent.colorHex,
        anchor: worldAnchor,
      };
      bodyMesh.userData = { interactive: targetInfo };
      bGroup.add(bodyMesh);
      interactiveMeshes.push(bodyMesh);

      // Liquid/solid core visible inside real-life bottle
      const fillMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.125, isSolid ? 0.22 : 0.3, 14),
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(reagent.colorHex),
          roughness: isSolid ? 0.72 : 0.12,
          clearcoat: isSolid ? 0.1 : 0.8,
        })
      );
      fillMesh.position.y = isSolid ? 0.13 : 0.17;
      bGroup.add(fillMesh);

      if (!isSolid) {
        const neck = new THREE.Mesh(neckGeo, glassBottleMat);
        neck.position.y = 0.5;
        bGroup.add(neck);
      }

      const cap = new THREE.Mesh(
        isSolid ? jarCapGeo : capGeo,
        new THREE.MeshStandardMaterial({ color: new THREE.Color(accentColor), roughness: 0.45, metalness: 0.08 })
      );
      cap.position.y = isSolid ? 0.4 : 0.6;
      cap.userData = { interactive: targetInfo };
      bGroup.add(cap);
      interactiveMeshes.push(cap);

      // Front paper label on bottle
      const shortName = shortBottleName(reagent.name);
      const labelTex = createReagentBottleLabelTexture(reagent.formula, shortName, accentColor, false);
      disposedTextures.push(labelTex);
      const labelMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
          isSolid ? 0.168 : 0.153,
          isSolid ? 0.168 : 0.153,
          0.22,
          16,
          1,
          true,
          -Math.PI * 0.45,
          Math.PI * 0.9
        ),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      labelMesh.position.y = isSolid ? 0.18 : 0.22;
      labelMesh.userData = { interactive: targetInfo };
      bGroup.add(labelMesh);
      interactiveMeshes.push(labelMesh);

      // Active highlight ring beneath bottle
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const ring = new THREE.Mesh(activeRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      bGroup.add(ring);

      rackGroup.add(bGroup);
      bottleVisuals.push({
        id: reagent.id,
        group: bGroup,
        baseY,
        ringMat,
        labelMesh,
        reagentColor: accentColor,
        shortLabel: shortName,
        formula: reagent.formula,
      });
    });

    worldStage.add(rackGroup);

    // 8. Floating 3D Hover Badge Sprite in WebGL Space
    const hoverBadge = createBadgeSprite('', '#38bdf8');
    hoverBadge.sprite.scale.set(1.9, 0.56, 1);
    hoverBadge.sprite.visible = false;
    worldStage.add(hoverBadge.sprite);

    // Raycaster & Pointer Interaction + 4D Parallax tracking
    const raycaster = new THREE.Raycaster();
    let hoveredTarget: InteractiveTarget | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;
    const targetParallax = new THREE.Vector2(0, 0);
    const currentParallax = new THREE.Vector2(0, 0);

    const pickTarget = (clientX: number, clientY: number): InteractiveTarget | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (const hit of hits) {
        let visibleInHierarchy = true;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (!cur.visible) {
            visibleInHierarchy = false;
            break;
          }
          cur = cur.parent;
        }
        if (visibleInHierarchy && hit.object.userData.interactive) {
          return hit.object.userData.interactive as InteractiveTarget;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetParallax.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetParallax.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }
      const target = pickTarget(e.clientX, e.clientY);
      hoveredTarget = target;
      renderer.domElement.style.cursor = target ? 'pointer' : 'grab';
      if (target) {
        hoverBadge.sprite.visible = true;
        hoverBadge.sprite.position.copy(target.anchor);
        if (target.kind === 'reagent') {
          const active = stateRef.current.beakerReagents.includes(target.id);
          hoverBadge.update(
            `${target.formula} · ${shortBottleName(target.name)}`,
            active ? 'Klik untuk keluarkan' : 'Klik tuang ke wadah',
            active ? '#10b981' : '#38bdf8'
          );
        } else if (target.kind === 'burner') {
          const on = stateRef.current.burnerOn;
          hoverBadge.update(
            'Pembakar Bunsen',
            on ? 'Menyala · Klik matikan' : 'Mati · Klik nyalakan',
            on ? '#f59e0b' : '#38bdf8'
          );
        } else if (target.kind === 'stopcock') {
          hoverBadge.update(
            'Kran Buret 50 mL',
            'Klik untuk teteskan +5 mL titran',
            '#38bdf8'
          );
        } else if (target.kind === 'dcpower') {
          const on = stateRef.current.dcPowerOn;
          hoverBadge.update(
            'Catu Daya DC 6V',
            on ? 'Arus ON · Klik matikan' : 'Arus OFF · Klik nyalakan',
            on ? '#10b981' : '#f59e0b'
          );
        } else {
          const on = stateRef.current.isStirring;
          hoverBadge.update(
            'Pengaduk Magnetik',
            on ? 'Aktif · Klik matikan' : 'Mati · Klik aktifkan',
            on ? '#0ea5e9' : '#64748b'
          );
        }
      } else {
        hoverBadge.sprite.visible = false;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return; // Was an OrbitControls camera drag

      const target = pickTarget(e.clientX, e.clientY);
      if (!target) return;
      if (target.kind === 'reagent') {
        callbacksRef.current.onToggleReagent?.(target.id);
      } else if (target.kind === 'burner') {
        callbacksRef.current.onToggleBurner?.();
      } else if (target.kind === 'stirrer') {
        callbacksRef.current.onToggleStir?.();
      } else if (target.kind === 'stopcock') {
        callbacksRef.current.onTitrateStep?.();
      } else if (target.kind === 'dcpower') {
        callbacksRef.current.onToggleDcPower?.();
      }
    };

    const onPointerLeave = () => {
      hoveredTarget = null;
      hoverBadge.sprite.visible = false;
      targetParallax.set(0, 0);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let timerId = 0;
    let simTime = 0;
    let lastTime = performance.now();
    let currentLiquidHeight = 0.01;
    let currentOpacity = 0;
    let lastLcdKey = '';
    let lastSelectedKey = '';
    let disposed = false;

    const drawFrame = (dt: number, now: number) => {
      simTime += dt;

      const {
        reaction: rx,
        apparatus: app,
        allowedReagentIds: allowed,
        beakerReagents: reagents,
        burnerOn: heat,
        isStirring: stir,
        titrationMl: titMl,
        dcPowerOn: dcOn,
        fourDEnabled: is4D,
      } = stateRef.current;
      const count = reagents.length;

      // Switch 3D Rig Group visibility strictly to match the active practicum apparatus
      beakerRigGroup.visible = app === 'beaker';
      titrationRigGroup.visible = app === 'titration';
      electrolysisRigGroup.visible = app === 'electrolysis';
      calorimeterRigGroup.visible = app === 'calorimeter';

      // Filter 3D shelf bottles strictly to active practicum reagents (when set)
      for (const bv of bottleVisuals) {
        bv.group.visible = allowed === null || allowed.includes(bv.id);
      }

      // Update Titration Rig visuals (Buret level, Erlenmeyer color, Kran stopcock & drop stream)
      if (app === 'titration') {
        const isKmno4 = reagents.includes('kmno4');
        buretteLiquidMat.color.set(isKmno4 ? '#9333ea' : '#e0f2fe');
        buretteLiquidMat.opacity = isKmno4 ? 0.84 : 0.62;
        const fracLeft = Math.max(0.08, 1 - titMl / 55);
        buretteLiquidMesh.scale.y = 1.65 * fracLeft;

        _targetColor.set(rx.solutionColorHex);
        erlenmeyerLiquidMat.color.lerp(_targetColor, 1 - Math.exp(-5 * dt));
        erlenmeyerLiquidMat.opacity = count === 0 ? 0 : Math.max(0.45, rx.solutionOpacity);
        erlenmeyerLiquid.visible = count > 0;
        if (stir) {
          erlenmeyerStirBar.rotation.y += dt * 15;
        }
        const pourActive = pourEventRef.current && now < pourEventRef.current.activeUntil;
        stopcockHandle.rotation.z = THREE.MathUtils.damp(
          stopcockHandle.rotation.z,
          pourActive ? Math.PI / 2 : 0,
          12,
          dt
        );
        if (pourActive && pourEventRef.current) {
          const elapsed = 1 - (pourEventRef.current.activeUntil - now) / 900;
          dropMat.color.set(isKmno4 ? '#9333ea' : '#e0f2fe');
          titrantDropInst.count = DROP_COUNT;
          for (let i = 0; i < DROP_COUNT; i++) {
            const d = (elapsed * 2 + i / DROP_COUNT) % 1;
            const dy = THREE.MathUtils.lerp(1.96, 0.92, d);
            _pos.set(0, dy, 0);
            _quat.identity();
            _scale.set(0.85, 1.35, 0.85);
            _mat4.compose(_pos, _quat, _scale);
            titrantDropInst.setMatrixAt(i, _mat4);
          }
          titrantDropInst.instanceMatrix.needsUpdate = true;
        } else {
          titrantDropInst.count = 0;
        }
      }

      // Update Electrolysis Cell visuals (Electrolyte color, Anode/Cathode gas bubbles, Copper cathode plating)
      if (app === 'electrolysis') {
        _targetColor.set(rx.solutionColorHex);
        elecLiquidMat.color.lerp(_targetColor, 1 - Math.exp(-5 * dt));
        elecLiquidMat.opacity = count === 0 ? 0 : Math.max(0.45, rx.solutionOpacity);
        elecLiquid.visible = count > 0;

        const plating = dcOn && reagents.includes('cuso4');
        cuPlatingSleeve.visible = plating;

        const activeElecBubbles = dcOn && count > 0 ? Math.min(BUBBLE_COUNT, 42) : 0;
        elecBubbleInst.count = activeElecBubbles;
        if (activeElecBubbles > 0) {
          for (let i = 0; i < activeElecBubbles; i++) {
            const s = bubbleSeeds[i];
            const onCathode = i % 2 === 0;
            const centerX = onCathode ? 0.55 : -0.55;
            const t = (s.phase + simTime * (s.speed * 1.15)) % 1;
            const y = 0.48 + t * 0.92;
            const spread = 0.14 * Math.cos(s.angle);
            const zOff = 0.14 * Math.sin(s.angle);
            _pos.set(centerX + spread, y, zOff);
            _quat.identity();
            _scale.setScalar(s.size);
            _mat4.compose(_pos, _quat, _scale);
            elecBubbleInst.setMatrixAt(i, _mat4);
          }
          elecBubbleInst.instanceMatrix.needsUpdate = true;
        }
      }

      // Update Calorimeter Rig visuals
      if (app === 'calorimeter') {
        _targetColor.set(rx.solutionColorHex);
        calLiquidMat.color.lerp(_targetColor, 1 - Math.exp(-5 * dt));
        calLiquidMat.opacity = count === 0 ? 0 : Math.max(0.45, rx.solutionOpacity);
        calLiquid.visible = count > 0;
        if (stir) {
          calStirRod.position.y = 1.85 + Math.sin(simTime * 8) * 0.14;
        }
      }

      // Update live 3D LCD readouts on Thermometer, pH Meter, Burette & DC Power Supply
      const lcdKey = `${app}|${count}|${rx.temperatureC.toFixed(0)}|${rx.ph.toFixed(1)}|${titMl.toFixed(1)}|${dcOn}`;
      if (lcdKey !== lastLcdKey) {
        lastLcdKey = lcdKey;
        thermoLcd.update(
          `${rx.temperatureC.toFixed(0)} °C`,
          app === 'calorimeter' ? 'KALORIMETER ΔT' : 'TERMOMETER',
          rx.temperatureC >= 60 ? '#fbbf24' : rx.deltaTempC < 0 ? '#67e8f9' : '#38bdf8'
        );
        phLcd.update(
          count === 0 ? 'pH --' : `pH ${rx.ph.toFixed(1)}`,
          'METER pH',
          count === 0 ? '#94a3b8' : rx.ph < 6.5 ? '#fb7185' : rx.ph > 7.5 ? '#60a5fa' : '#4ade80'
        );
        buretteLcd.update(
          `${titMl.toFixed(1)} mL`,
          'VOL BURET',
          titMl >= 25 ? '#4ade80' : '#38bdf8'
        );
        dcLcd.update(
          dcOn ? '6.0V · 0.8A' : '0.0V · OFF',
          dcOn ? 'DC AKTIF' : 'CATU DAYA',
          dcOn ? '#4ade80' : '#94a3b8'
        );
      }

      // Highlight active reagent bottles on the 3D rack
      const selectedKey = `${reagents.join(',')}|${hoveredTarget?.kind === 'reagent' ? hoveredTarget.id : ''}`;
      if (selectedKey !== lastSelectedKey) {
        lastSelectedKey = selectedKey;
        for (const bv of bottleVisuals) {
          const active = reagents.includes(bv.id);
          const hovered = hoveredTarget?.kind === 'reagent' && hoveredTarget.id === bv.id;
          bv.ringMat.opacity = active ? 0.92 : hovered ? 0.55 : 0;
          bv.ringMat.color.set(active ? '#10b981' : '#38bdf8');
        }
      }

      // Subtle bottle lift for selected/hovered bottles
      for (const bv of bottleVisuals) {
        if (!bv.group.visible) continue;
        const active = reagents.includes(bv.id);
        const hovered = hoveredTarget?.kind === 'reagent' && hoveredTarget.id === bv.id;
        const targetY = bv.baseY + (hovered ? 0.14 : active ? 0.06 : 0);
        bv.group.position.y = THREE.MathUtils.damp(bv.group.position.y, targetY, 8, dt);
      }

      // Stirrer console visual state
      stirLedMat.emissiveIntensity = stir ? 1.5 : 0;
      stirLedMat.color.set(stir ? '#38bdf8' : '#475569');
      stirDial.rotation.y = THREE.MathUtils.damp(stirDial.rotation.y, stir ? 1.4 : 0, 8, dt);

      // Liquid column & meniscus
      const targetHeight = count === 0 ? 0.001 : Math.min(1.65, 0.5 + count * 0.25);
      const targetOpacity = count === 0 ? 0 : rx.solutionOpacity;

      currentLiquidHeight = THREE.MathUtils.damp(currentLiquidHeight, targetHeight, 5.5, dt);
      currentOpacity = THREE.MathUtils.damp(currentOpacity, targetOpacity, 5.5, dt);

      if (currentLiquidHeight > 0.02) {
        liquidMesh.visible = true;
        liquidMesh.scale.y = currentLiquidHeight;
        _targetColor.set(rx.solutionColorHex);
        liquidMat.color.lerp(_targetColor, 1 - Math.exp(-5 * dt));
        liquidMat.opacity = currentOpacity;

        meniscusMesh.visible = true;
        meniscusMesh.position.y = 0.052 + currentLiquidHeight;
        meniscusMesh.rotation.x = -Math.PI / 2 + (stir ? Math.sin(simTime * 11) * 0.035 : 0);
        meniscusMat.color.copy(liquidMat.color).lerp(new THREE.Color('#ffffff'), 0.35);
        meniscusMat.opacity = Math.min(0.65, currentOpacity + 0.12);
      } else {
        liquidMesh.visible = false;
        meniscusMesh.visible = false;
      }

      if (stir) {
        stirBar.rotation.y += dt * 15;
      }

      // Bunsen flame
      if (heat) {
        outerFlame.visible = true;
        innerFlame.visible = true;
        const flicker = 1 + Math.sin(simTime * 22) * 0.07 + Math.cos(simTime * 35) * 0.04;
        outerFlame.scale.set(1, flicker, 1);
        innerFlame.scale.set(1, 0.95 + Math.sin(simTime * 28) * 0.06, 1);
        flameLight.color.set('#38bdf8');
        flameLight.intensity = 2.1 + Math.sin(simTime * 18) * 0.25;
      } else {
        outerFlame.visible = false;
        innerFlame.visible = false;
        flameLight.intensity = 0;
      }

      // Exothermic surface flash (Na + H2O)
      if (rx.flameGlowColor && count > 0) {
        exoGlow.position.set(
          Math.sin(simTime * 5.2) * 0.28,
          currentLiquidHeight + 0.14,
          Math.cos(simTime * 4.5) * 0.24
        );
        (exoGlow.material as THREE.SpriteMaterial).opacity = 0.68 + Math.sin(simTime * 16) * 0.24;
        if (!heat) {
          flameLight.color.set(rx.flameGlowColor);
          flameLight.intensity = 1.85 + Math.sin(simTime * 14) * 0.4;
        }
      } else {
        (exoGlow.material as THREE.SpriteMaterial).opacity = 0;
      }

      // Pipette pouring droplets animation
      const pourEv = pourEventRef.current;
      if (pourEv && now < pourEv.activeUntil) {
        const elapsed = 1 - (pourEv.activeUntil - now) / 1050;
        pipetteGroup.visible = true;
        pipetteGroup.position.y = beakerHeight + 0.95 + Math.sin(elapsed * Math.PI) * 0.12;
        dropMat.color.set(pourEv.colorHex);
        dropInst.count = DROP_COUNT;
        const tipY = pipetteGroup.position.y - 0.5;
        const targetY = Math.max(0.15, currentLiquidHeight + 0.06);
        for (let i = 0; i < DROP_COUNT; i++) {
          const dtDrop = (elapsed * 1.8 + i / DROP_COUNT) % 1;
          const dy = THREE.MathUtils.lerp(tipY, targetY, dtDrop);
          _pos.set(0.15 + Math.sin(i * 2.1) * 0.04, dy, Math.cos(i * 1.7) * 0.04);
          _quat.identity();
          _scale.set(0.9, 1.35, 0.9);
          _mat4.compose(_pos, _quat, _scale);
          dropInst.setMatrixAt(i, _mat4);
        }
        dropInst.instanceMatrix.needsUpdate = true;
      } else {
        pipetteGroup.visible = false;
        dropInst.count = 0;
      }

      // Gas bubbles
      const bubbleActive = count > 0 && rx.gasType !== 'None' && rx.gasIntensity > 0;
      const activeBubbles = bubbleActive ? Math.floor(BUBBLE_COUNT * rx.gasIntensity) : 0;
      bubbleInst.count = activeBubbles;
      if (activeBubbles > 0) {
        const maxH = Math.max(0.25, currentLiquidHeight);
        for (let i = 0; i < activeBubbles; i++) {
          const s = bubbleSeeds[i];
          const t = (s.phase + simTime * s.speed * (rx.gasType === 'Uap Air' ? 0.65 : 1.0)) % 1;
          const y = 0.1 + t * (rx.gasType === 'Uap Air' ? maxH + 0.3 : maxH - 0.05);
          const swirl = stir ? simTime * 4 : 0;
          _pos.set(Math.cos(s.angle + swirl) * s.radius, y, Math.sin(s.angle + swirl) * s.radius);
          _quat.identity();
          _scale.setScalar(s.size);
          _mat4.compose(_pos, _quat, _scale);
          bubbleInst.setMatrixAt(i, _mat4);
        }
        bubbleInst.instanceMatrix.needsUpdate = true;
      }

      // Rising Steam / Vapor above liquid
      const steamActive = count > 0 && (rx.temperatureC >= 70 || rx.gasType === 'Uap Air');
      steamInst.count = steamActive ? STEAM_COUNT : 0;
      if (steamActive) {
        const baseSteamY = Math.max(0.45, currentLiquidHeight + 0.1);
        for (let i = 0; i < STEAM_COUNT; i++) {
          const s = steamSeeds[i];
          const t = (s.phase + simTime * s.speed) % 1;
          const y = baseSteamY + t * 1.45;
          const spread = 1 + t * 1.3;
          _pos.set(
            Math.cos(s.angle + simTime * 0.6) * s.radius * spread,
            y,
            Math.sin(s.angle + simTime * 0.6) * s.radius * spread
          );
          _quat.identity();
          _scale.setScalar((0.55 + t * 0.95) * (1 - t * 0.45));
          _mat4.compose(_pos, _quat, _scale);
          steamInst.setMatrixAt(i, _mat4);
        }
        steamInst.instanceMatrix.needsUpdate = true;
      }

      // Precipitate crystals
      const precipActive = count > 0 && rx.precipitateIntensity > 0 && rx.precipitateColorHex;
      const activePrecip = precipActive ? Math.floor(PRECIP_COUNT * rx.precipitateIntensity) : 0;
      precipInst.count = activePrecip;
      if (activePrecip > 0 && rx.precipitateColorHex) {
        precipMat.color.set(rx.precipitateColorHex);
        for (let i = 0; i < activePrecip; i++) {
          const s = precipSeeds[i];
          const swirlAngle = stir ? s.angle + simTime * 3.5 : s.angle;
          const y = stir
            ? 0.12 + ((s.phase + simTime * 0.35) % 1) * Math.max(0.2, currentLiquidHeight - 0.25)
            : 0.08 + s.phase * 0.1;
          _pos.set(Math.cos(swirlAngle) * s.radius, y, Math.sin(swirlAngle) * s.radius);
          _euler.set(simTime * s.rotSpeed, s.angle, 0);
          _quat.setFromEuler(_euler);
          _scale.setScalar(s.scale);
          _mat4.compose(_pos, _quat, _scale);
          precipInst.setMatrixAt(i, _mat4);
        }
        precipInst.instanceMatrix.needsUpdate = true;
      }

      // 4D Thermal / Reaction Ripple Waves & Responsive Pointer Spatial Parallax
      if (is4D) {
        if (heat || rx.deltaTempC >= 15) {
          thermalRipple.visible = true;
          const phase = (simTime * 0.9) % 1;
          thermalRipple.scale.setScalar(0.75 + phase * 0.85);
          thermalRippleMat.color.set(rx.flameGlowColor || '#38bdf8');
          thermalRippleMat.opacity = (1 - phase) * 0.65;
        } else {
          thermalRipple.visible = false;
        }

        if (count > 0 && (rx.hasReaction || stir)) {
          reactionRipple.visible = true;
          const phaseR = (simTime * 0.65 + 0.35) % 1;
          reactionRipple.position.y = beakerY + Math.max(0.25, currentLiquidHeight);
          reactionRipple.scale.setScalar(0.85 + phaseR * 0.7);
          reactionRippleMat.color.set(rx.hasReaction ? '#c084fc' : '#38bdf8');
          reactionRippleMat.opacity = (1 - phaseR) * 0.52;
        } else {
          reactionRipple.visible = false;
        }

        if (!isDraggingCamera) {
          currentParallax.x = THREE.MathUtils.damp(currentParallax.x, targetParallax.x, 5, dt);
          currentParallax.y = THREE.MathUtils.damp(currentParallax.y, targetParallax.y, 5, dt);
          worldStage.rotation.y = currentParallax.x * 0.08;
          worldStage.rotation.x = currentParallax.y * 0.045;
        }
      } else {
        thermalRipple.visible = false;
        reactionRipple.visible = false;
        worldStage.rotation.x = THREE.MathUtils.damp(worldStage.rotation.x, 0, 6, dt);
        worldStage.rotation.y = THREE.MathUtils.damp(worldStage.rotation.y, 0, 6, dt);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    renderNowRef.current = () => {
      if (!disposed) {
        drawFrame(0.016, performance.now());
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      drawFrame(dt, now);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 840;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      renderNowRef.current = null;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      hoverBadge.dispose();
      anodeBadge.dispose();
      cathodeBadge.dispose();
      disposeObject3D(scene);
      disposedTextures.forEach((t) => t.dispose());
      pmremEnv.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex flex-col items-center justify-center h-[460px] bg-slate-900 text-slate-200 rounded-xl p-6 text-center">
        <p className="font-display font-semibold text-base">{reaction.title}</p>
        <p className="font-mono text-sm text-sky-400 mt-2">{reaction.equation}</p>
      </div>
    );
  }

  const apparatusLabel =
    apparatus === 'titration'
      ? 'Set Titrasi (Buret & Erlenmeyer)'
      : apparatus === 'electrolysis'
        ? 'Sel Elektrolisis DC 6V'
        : apparatus === 'calorimeter'
          ? 'Kalorimeter Termokimia'
          : 'Gelas Kimia & Bunsen';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0c1526] ${
        fillHeight ? 'h-full min-h-[280px]' : 'h-[480px] lg:h-[540px]'
      }`}
      data-testid="virtual-lab-3d-viewport"
      data-apparatus={apparatus}
      data-reagent-count={beakerReagents.length}
      data-burner={burnerOn ? 'on' : 'off'}
      data-stirring={isStirring ? 'on' : 'off'}
      data-dc-power={dcPowerOn ? 'on' : 'off'}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Live Reaction & Apparatus Strip */}
      <div
        className="pointer-events-none absolute top-3 left-3 max-w-[min(600px,80%)] rounded-lg bg-slate-950/92 px-3 py-2 border border-slate-700/90 space-y-0.5"
        data-testid="lab-observation-panel"
      >
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-amber-300">{apparatusLabel}</span>
          <span className="text-slate-600">·</span>
          <span className="font-bold text-sky-400">{reaction.title}</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono font-semibold tabular-nums text-emerald-400">
            pH {beakerReagents.length === 0 ? '—' : reaction.ph.toFixed(1)}
          </span>
          <span className="text-slate-600">·</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              reaction.temperatureC >= 60 ? 'text-amber-400' : 'text-sky-300'
            }`}
          >
            {reaction.temperatureC.toFixed(0)} °C
          </span>
          {apparatus === 'titration' && (
            <>
              <span className="text-slate-600">·</span>
              <span className="font-mono font-semibold text-purple-300">
                Buret: {titrationMl.toFixed(1)} mL
              </span>
            </>
          )}
          {reaction.gasType !== 'None' && beakerReagents.length > 0 && (
            <>
              <span className="text-slate-600">·</span>
              <span className="font-mono font-semibold text-emerald-300">
                ↑ {reaction.gasType}
              </span>
            </>
          )}
        </div>
        <div className="font-mono text-xs sm:text-[13px] font-bold text-white truncate">
          {reaction.equation}
        </div>
      </div>

      {/* Bottom-Right 4D Depth Toggle & Camera Reset */}
      <div className="absolute bottom-3 right-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFourDEnabled((v) => !v)}
          className={`btn-3d inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold border border-b-[3px] cursor-pointer ${
            fourDEnabled
              ? 'bg-sky-600 border-sky-500 border-b-sky-800 text-white'
              : 'bg-slate-950/92 border-slate-700 border-b-slate-800 text-slate-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          4D {fourDEnabled ? 'Aktif' : 'Off'}
        </button>
        <button
          type="button"
          onClick={() => resetCameraRef.current?.()}
          aria-label="Reset sudut kamera laboratorium"
          className="btn-3d inline-flex items-center gap-1.5 rounded-lg bg-slate-950/92 hover:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 border border-slate-700 border-b-[3px] border-b-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Kamera
        </button>
      </div>
    </div>
  );
};
