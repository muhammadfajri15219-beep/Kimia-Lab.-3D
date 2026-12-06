import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function setupRendererAndEnv(
  width: number,
  height: number,
  isSoftwareGl: boolean
): {
  renderer: THREE.WebGLRenderer;
  pmremEnv: THREE.Texture;
} {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.setSize(Math.max(1, width), Math.max(1, height));
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const pmremEnv = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  return { renderer, pmremEnv };
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    const t = window.setTimeout(cb, 80);
    registerTimer(t);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      const t = window.setTimeout(poll, 5);
      registerTimer(t);
    } else {
      if (sync) gl.deleteSync(sync);
      const t = window.setTimeout(cb, 80);
      registerTimer(t);
    }
  };
  const t = window.setTimeout(poll, 5);
  registerTimer(t);
}

export function createRadialGlowTexture(
  innerColor: string,
  outerColor: string
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBeakerGraduationsTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.88)';
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const marks = [
    { y: 210, label: '50 mL', major: true },
    { y: 170, label: '100', major: true },
    { y: 130, label: '150', major: true },
    { y: 90, label: '200', major: true },
    { y: 50, label: '250 mL', major: true },
  ];

  // Vertical spine line
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(215, 42);
  ctx.lineTo(215, 222);
  ctx.stroke();

  for (let y = 50; y <= 210; y += 20) {
    const found = marks.find((m) => m.y === y);
    ctx.lineWidth = found ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(215, y);
    ctx.lineTo(found ? 255 : 238, y);
    ctx.stroke();
    if (found) {
      ctx.fillText(found.label, 265, y);
    }
  }

  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('BOROSILIKAT 3.3', 215, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createLabBenchTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createLabTileWallTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#182438';
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const tw = size / cols;
  const th = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + offset;
      const y = r * th;
      const shade = ((r * 7 + c * 13) % 5) * 2;
      ctx.fillStyle = `rgb(${26 + shade}, ${40 + shade}, ${62 + shade})`;
      ctx.fillRect(x + 2, y + 2, tw - 4, th - 4);
      // subtle ceramic sheen top edge
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(x + 3, y + 3, tw - 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createReagentBottleLabelTexture(
  formula: string,
  shortName: string,
  accentHex: string,
  isSelected: boolean
): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Paper label background
  ctx.fillStyle = isSelected ? '#e0f2fe' : '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Top hazard/color bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 24);

  // Border frame
  ctx.strokeStyle = isSelected ? '#0284c7' : '#94a3b8';
  ctx.lineWidth = isSelected ? 8 : 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Formula centered bold
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formula, w / 2, 78, w - 24);

  // Short name below
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(shortName, w / 2, 128, w - 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDynamicLcdScreen(
  bgColor = '#062c22',
  textColor = '#34d399'
): {
  texture: THREE.CanvasTexture;
  update: (primary: string, secondary: string, highlightColor?: string) => void;
} {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const update = (primary: string, secondary: string, highlightColor?: string) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(secondary, 16, 14);

    ctx.fillStyle = highlightColor || textColor;
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(primary, w / 2, 78, w - 24);

    texture.needsUpdate = true;
  };

  update('--', 'SENSOR');
  return { texture, update };
}

export function createBadgeSprite(
  initialTitle: string,
  accentHex = '#38bdf8'
): {
  sprite: THREE.Sprite;
  update: (title: string, subtitle?: string, borderHex?: string) => void;
  dispose: () => void;
} {
  const w = 384;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const update = (title: string, subtitle?: string, borderHex = accentHex) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 22);
    ctx.fill();

    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w / 2, subtitle ? 44 : h / 2, w - 34);

    if (subtitle) {
      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 22px monospace';
      ctx.fillText(subtitle, w / 2, 82, w - 34);
    }

    tex.needsUpdate = true;
  };

  update(initialTitle);

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);

  return {
    sprite,
    update,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

export function createToonGradientMap(): THREE.DataTexture {
  const colors = new Uint8Array([80, 148, 212, 255]);
  const gradientMap = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

export function addInkOutline(
  mesh: THREE.Mesh,
  thickness = 1.045,
  color = 0x0f172a
): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(thickness);
  mesh.add(outline);
  return outline;
}

export function createAnimeLabBenchTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Stylized anime cerulean-slate lab benchtop
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#22334d');
  grad.addColorStop(1, '#1c2b42');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createAnimeLabTileWallTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm sunlit anime classroom ceramic wall
  const bgGrad = ctx.createLinearGradient(0, 0, 0, size);
  bgGrad.addColorStop(0, '#2e4a70');
  bgGrad.addColorStop(1, '#1d324f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const tw = size / cols;
  const th = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + offset;
      const y = r * th;
      const shade = ((r * 5 + c * 11) % 4) * 4;
      ctx.fillStyle = `rgb(${38 + shade}, ${64 + shade}, ${98 + shade})`;
      ctx.fillRect(x + 3, y + 3, tw - 6, th - 6);
      // Cel-shaded bright top-left highlight & dark comic ink border
      ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
      ctx.fillRect(x + 4, y + 4, tw - 8, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}
