/*
 * The 3D world behind the menus: a small voxel landscape (hills, a lake with sandy shores, trees, drifting clouds)
 * generated from seeded noise and textured with our own block textures (textures.ts). The camera turns slowly around
 * it, like looking round from a hilltop. Loaded on demand (it's the only thing that needs three.js), drawn at low
 * resolution and blurred by CSS, paused when the tab is hidden, and still for reduced motion.
 */
import * as THREE from 'three';
import { TEX } from './textures';

const N = 72; // the world is N×N columns
const SEA = 8;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value noise, a few octaves of it. */
function noise2(seed: number) {
  const r = rng(seed);
  const G = 16;
  const grid = Array.from({ length: G * G }, () => r());
  const at = (x: number, y: number) => grid[(((y % G) + G) % G) * G + (((x % G) + G) % G)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const one = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smooth(x - xi);
    const fy = smooth(y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
  return (x: number, y: number) => one(x / 14, y / 14) * 0.62 + one(x / 6, y / 6) * 0.28 + one(x / 2.5, y / 2.5) * 0.1;
}

type Kind = 'grass' | 'dirt' | 'stone' | 'sand' | 'log' | 'leaves';

function buildWorld() {
  const n = noise2(1234);
  const height: number[][] = [];
  for (let x = 0; x < N; x++) {
    height.push([]);
    for (let z = 0; z < N; z++) {
      // a bowl in the middle for a lake, hills around it
      const dx = x - N / 2;
      const dz = z - N / 2;
      const d = Math.sqrt(dx * dx + dz * dz) / (N / 2);
      const h = 4 + n(x, z) * 16 + d * 6 - (d < 0.35 ? (0.35 - d) * 14 : 0);
      height[x].push(Math.max(2, Math.round(h)));
    }
  }
  const blocks: Record<Kind, [number, number, number][]> = { grass: [], dirt: [], stone: [], sand: [], log: [], leaves: [] };
  const h = (x: number, z: number) => (x < 0 || z < 0 || x >= N || z >= N ? 99 : height[x][z]);
  for (let x = 0; x < N; x++)
    for (let z = 0; z < N; z++) {
      const top = height[x][z];
      const low = Math.min(top, h(x - 1, z), h(x + 1, z), h(x, z - 1), h(x, z + 1));
      const shore = top <= SEA + 1;
      for (let y = Math.max(0, low - 1); y <= top; y++) {
        const depth = top - y;
        const kind: Kind = shore ? (depth < 3 ? 'sand' : 'stone') : depth === 0 ? 'grass' : depth < 4 ? 'dirt' : 'stone';
        blocks[kind].push([x, y, z]);
      }
    }
  // trees on grass, away from each other
  const r = rng(77);
  const trees: [number, number][] = [];
  for (let k = 0; k < 400 && trees.length < 34; k++) {
    const x = 3 + Math.floor(r() * (N - 6));
    const z = 3 + Math.floor(r() * (N - 6));
    // none right by the camera in the middle, and not too close together
    const fromMid = Math.abs(x - N / 2) + Math.abs(z - N / 2);
    if (height[x][z] <= SEA + 1 || fromMid < 16 || trees.some(([a, b]) => Math.abs(a - x) + Math.abs(b - z) < 6)) continue;
    trees.push([x, z]);
    const base = height[x][z] + 1;
    const tall = 4 + Math.floor(r() * 2);
    for (let y = 0; y < tall; y++) blocks.log.push([x, base + y, z]);
    for (let y = tall - 2; y <= tall + 1; y++) {
      const rad = y >= tall ? 1 : 2;
      for (let a = -rad; a <= rad; a++)
        for (let b = -rad; b <= rad; b++) {
          if (a === 0 && b === 0 && y < tall) continue;
          if (Math.abs(a) === rad && Math.abs(b) === rad && (y === tall + 1 || r() < 0.5)) continue;
          blocks.leaves.push([x + a, base + y, z + b]);
        }
    }
  }
  return { blocks, height };
}

function texture(name: string): THREE.Texture {
  const img = new Image();
  img.src = TEX[name];
  const t = new THREE.Texture(img);
  img.onload = () => (t.needsUpdate = true);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function startWorld(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 200);
  const night = matchMedia('(prefers-color-scheme: dark)');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mat = (name: string) => new THREE.MeshLambertMaterial({ map: texture(name) });
  const grassTop = mat('grass-top');
  const grassSide = mat('grass-side');
  const dirt = mat('dirt');
  const logSide = mat('log');
  const logTop = mat('log-top');
  const leaves = mat('leaves');
  // faces in three.js order: +x, -x, +y, -y, +z, -z
  const MATERIALS: Record<Kind, THREE.Material | THREE.Material[]> = {
    grass: [grassSide, grassSide, grassTop, dirt, grassSide, grassSide],
    dirt,
    stone: mat('stone'),
    sand: mat('sand'),
    log: [logSide, logSide, logTop, logTop, logSide, logSide],
    leaves,
  };

  const { blocks, height } = buildWorld();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.Matrix4();
  const world = new THREE.Group();
  for (const kind of Object.keys(blocks) as Kind[]) {
    const list = blocks[kind];
    const mesh = new THREE.InstancedMesh(box, MATERIALS[kind], list.length);
    list.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x - N / 2, y, z - N / 2)));
    world.add(mesh);
  }
  // the lake
  const water = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshLambertMaterial({ color: 0x3f6fd8, transparent: true, opacity: 0.72 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(-0.5, SEA + 0.4, -0.5);
  world.add(water);
  scene.add(world);

  // flat blocky clouds, high up, drifting
  const clouds = new THREE.Group();
  const cr = rng(5);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const cloudBox = new THREE.BoxGeometry(1, 1, 1);
  for (let k = 0; k < 26; k++) {
    const w = 6 + Math.floor(cr() * 10);
    const d = 4 + Math.floor(cr() * 8);
    const c = new THREE.Mesh(cloudBox, cloudMat);
    c.scale.set(w, 1.2, d);
    c.position.set((cr() - 0.5) * N * 2, 34, (cr() - 0.5) * N * 2);
    clouds.add(c);
  }
  scene.add(clouds);

  const ambient = new THREE.AmbientLight(0xffffff, 0.75);
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(0.5, 1, 0.3);
  scene.add(ambient, sun);

  const mid = height[N / 2][N / 2];
  const lightFor = () => {
    const dark = night.matches;
    const fog = dark ? 0x0b1230 : 0xb8d4ff;
    scene.fog = new THREE.Fog(fog, 18, 52);
    ambient.intensity = dark ? 0.32 : 0.75;
    sun.intensity = dark ? 0.25 : 1.1;
    sun.color.set(dark ? 0x9fb4ff : 0xffffff);
    cloudMat.opacity = dark ? 0.12 : 0.8;
    water.material.color.set(dark ? 0x1d3577 : 0x3f6fd8);
  };
  lightFor();
  night.addEventListener('change', lightFor);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // it's blurred anyway, so a low resolution is plenty and keeps phones cool
    renderer.setPixelRatio(Math.min(1, window.devicePixelRatio) * (w < 700 ? 0.6 : 0.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  let raf = 0;
  let last = 0;
  const start = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || now - last < 33) return; // about 30 frames a second is plenty
    last = now;
    const t = still ? 20 : (now - start) / 1000;
    const yaw = t * 0.035;
    camera.position.set(Math.cos(yaw) * 3, Math.max(mid, SEA) + 11, Math.sin(yaw) * 3);
    camera.lookAt(Math.cos(yaw + 0.9) * 30, Math.max(mid, SEA) + 4, Math.sin(yaw + 0.9) * 30);
    clouds.position.x = ((t * 0.6) % (N * 2)) - N;
    renderer.render(scene, camera);
    // a still world only needs drawing until its textures have loaded
    if (still && now - start > 2000) cancelAnimationFrame(raf);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    night.removeEventListener('change', lightFor);
    renderer.dispose();
  };
}
