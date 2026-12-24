/** Shared low-poly modelling kit: palette, cached materials/geometries, small builders, canvas textures. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  paper: 0xf4efe4,
  cream: 0xfbf7ee,
  ink: 0x1e2b26,
  forest: 0x173b30,
  pine: 0x2e5e4e,
  sage: 0x8fae9b,
  coral: 0xe86a4a,
  mustard: 0xe9b44c,
  plum: 0x6b3f99,
  wood: 0xb9825a,
  amber: 0xd99a2b,
  steel: 0x9aa7a3,
  wallWarm: 0xf1e6d2,
  wallSage: 0xa9c0ae,
  creamDark: 0xe6dbc6,
  creamMid: 0xf6eedd,
  terracotta: 0xc9734f,
  coralDark: 0xc9553a,
  woodDark: 0x7a5236,
  woodLight: 0xd9b48a,
  woodPale: 0xe7cfa8,
  brass: 0xd2a24a,
  gold: 0xf0c96a,
  copper: 0xc47a3a,
  teal: 0x2f746b,
  tealDark: 0x235650,
  tealLight: 0x7fb0a6,
  navy: 0x24444f,
  navyDark: 0x1b343d,
  mint: 0xcfe2d8,
  mintWall: 0xe2ede6,
  mintFloor: 0xdbe5df,
  tile: 0xc4dad2,
  charcoal: 0x28322f,
  slate: 0x3b4a47,
  grey: 0x8d9894,
  greyLight: 0xcfd6d2,
  white: 0xffffff,
  glass: 0xc8e4e0,
  glassDark: 0x6fa6a2,
  skin: 0xe7b48c,
  skinDeep: 0xc98f68,
  hair: 0x2a2320,
  hairGrey: 0xbfc3bf,
  glowWarm: 0xffd98f,
  glowOrange: 0xff8a3c,
  glowGreen: 0x7ee0a8,
  glowRed: 0xff6a52,
  water: 0xd6ebe8,
  liquidYellow: 0xefe3a0,
  extract: 0x6b3f99,
  soapCream: 0xf2e8d2,
} as const;

// ── Materials ──────────────────────────────────────────────────────────────
export interface MatOpts {
  rough?: number;
  metal?: number;
  flat?: boolean;
  emissive?: number;
  ei?: number;
  opacity?: number;
  side?: THREE.Side;
}
const matCache = new Map<string, THREE.MeshStandardMaterial>();

export function mat(color: number, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${o.rough ?? 0.82}|${o.metal ?? 0}|${o.flat ? 1 : 0}|${o.emissive ?? ''}|${o.ei ?? 0}|${o.opacity ?? 1}|${o.side ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.82,
      metalness: o.metal ?? 0,
      flatShading: !!o.flat,
      transparent: (o.opacity ?? 1) < 1,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    });
    if (o.emissive !== undefined) {
      m.emissive.setHex(o.emissive);
      m.emissiveIntensity = o.ei ?? 0.6;
    }
    matCache.set(key, m);
  }
  return m;
}

/** Unique (uncached) material for state-driven colours. */
export function uniqMat(color: number, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.5,
    metalness: o.metal ?? 0,
    transparent: (o.opacity ?? 1) < 1,
    opacity: o.opacity ?? 1,
    emissive: o.emissive ?? color,
    emissiveIntensity: o.ei ?? 0.22,
  });
  return m;
}

/** Retint a state-driven material (colour + matching emissive). */
export function retint(m: THREE.MeshStandardMaterial, color: number, ei?: number): void {
  m.color.setHex(color);
  m.emissive.setHex(color);
  if (ei !== undefined) m.emissiveIntensity = ei;
}

const glowCache = new Map<string, THREE.MeshBasicMaterial>();
export function glow(color: number, opacity = 1, additive = false): THREE.MeshBasicMaterial {
  const key = `${color}|${opacity}|${additive ? 1 : 0}`;
  let m = glowCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color,
      transparent: opacity < 1 || additive,
      opacity,
      toneMapped: false,
      depthWrite: !additive,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
    });
    glowCache.set(key, m);
  }
  return m;
}

// ── Geometries ─────────────────────────────────────────────────────────────
const geoCache = new Map<string, THREE.BufferGeometry>();
function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}
const n = (v: number) => Math.round(v * 1000) / 1000;

export function gRBox(w: number, h: number, d: number, r = 0.05): THREE.BufferGeometry {
  const rr = n(Math.max(0.004, Math.min(r, Math.min(w, h, d) / 2 - 0.002)));
  return cached(`rb|${n(w)}|${n(h)}|${n(d)}|${rr}`, () => new RoundedBoxGeometry(w, h, d, 2, rr));
}
export function gBox(w: number, h: number, d: number): THREE.BufferGeometry {
  return cached(`b|${n(w)}|${n(h)}|${n(d)}`, () => new THREE.BoxGeometry(w, h, d));
}
export function gCyl(rt: number, rb: number, h: number, seg = 14): THREE.BufferGeometry {
  return cached(`c|${n(rt)}|${n(rb)}|${n(h)}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
}
export function gSph(r: number, ws = 12, hs = 8): THREE.BufferGeometry {
  return cached(`s|${n(r)}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
}
export function gCap(r: number, len: number, rs = 8): THREE.BufferGeometry {
  return cached(`k|${n(r)}|${n(len)}|${rs}`, () => new THREE.CapsuleGeometry(r, len, 3, rs));
}
export function gCone(r: number, h: number, seg = 14, open = false): THREE.BufferGeometry {
  return cached(`o|${n(r)}|${n(h)}|${seg}|${open ? 1 : 0}`, () => new THREE.ConeGeometry(r, h, seg, 1, open));
}
export function gTor(r: number, tube: number, rs = 6, ts = 18): THREE.BufferGeometry {
  return cached(`t|${n(r)}|${n(tube)}|${rs}|${ts}`, () => new THREE.TorusGeometry(r, tube, rs, ts));
}
export function gPlane(w: number, h: number): THREE.BufferGeometry {
  return cached(`p|${n(w)}|${n(h)}`, () => new THREE.PlaneGeometry(w, h));
}

// ── Mesh helpers ───────────────────────────────────────────────────────────
export interface MeshOpts {
  cast?: boolean;
  receive?: boolean;
  rx?: number;
  ry?: number;
  rz?: number;
  s?: number | [number, number, number];
}
type P3 = [number, number, number];
type Col = number | THREE.Material;

export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: Col, x: number, y: number, z: number, o: MeshOpts = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color) : color);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.s !== undefined) {
    if (typeof o.s === 'number') m.scale.setScalar(o.s);
    else m.scale.set(o.s[0], o.s[1], o.s[2]);
  }
  if (o.cast) m.castShadow = true;
  if (o.receive) m.receiveShadow = true;
  parent.add(m);
  return m;
}

export const grp = (parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

export const rbox = (p: THREE.Object3D, color: Col, size: P3, pos: P3, r = 0.05, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gRBox(size[0], size[1], size[2], r), color, pos[0], pos[1], pos[2], o);
export const box = (p: THREE.Object3D, color: Col, size: P3, pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gBox(size[0], size[1], size[2]), color, pos[0], pos[1], pos[2], o);
export const cyl = (p: THREE.Object3D, color: Col, rt: number, rb: number, h: number, pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gCyl(rt, rb, h, 14), color, pos[0], pos[1], pos[2], o);
export const sph = (p: THREE.Object3D, color: Col, r: number, pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gSph(r, 12, 8), color, pos[0], pos[1], pos[2], o);
export const cap = (p: THREE.Object3D, color: Col, r: number, len: number, pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gCap(r, len, 8), color, pos[0], pos[1], pos[2], o);
export const cone = (p: THREE.Object3D, color: Col, r: number, h: number, pos: P3, o: MeshOpts = {}, open = false): THREE.Mesh =>
  add(p, gCone(r, h, 14, open), color, pos[0], pos[1], pos[2], o);
export const tor = (p: THREE.Object3D, color: Col, r: number, tube: number, pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gTor(r, tube), color, pos[0], pos[1], pos[2], o);
export const plane = (p: THREE.Object3D, color: Col, size: [number, number], pos: P3, o: MeshOpts = {}): THREE.Mesh =>
  add(p, gPlane(size[0], size[1]), color, pos[0], pos[1], pos[2], o);

// ── Canvas textures ────────────────────────────────────────────────────────
export function texCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

let dotTex: THREE.CanvasTexture | null = null;
/** Soft white radial dot (steam sprites, floor spills, glows). */
export function softDot(): THREE.CanvasTexture {
  if (!dotTex) {
    dotTex = texCanvas(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }
  return dotTex;
}

let shadowTex: THREE.CanvasTexture | null = null;
export function softShadowTex(): THREE.CanvasTexture {
  if (!shadowTex) {
    shadowTex = texCanvas(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.12, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(30,40,34,0.55)');
      g.addColorStop(0.6, 'rgba(30,40,34,0.28)');
      g.addColorStop(1, 'rgba(30,40,34,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }
  return shadowTex;
}

export function checkerTexture(a: string, b: string, rx: number, ry: number): THREE.CanvasTexture {
  const t = texCanvas(64, 64, (ctx, w, h) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

export function plankTexture(a: string, b: string, rows = 5): THREE.CanvasTexture {
  const t = texCanvas(128, 128, (ctx, w, h) => {
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      ctx.fillStyle = i % 2 ? a : b;
      ctx.fillRect(0, i * rh, w, rh);
      ctx.fillStyle = 'rgba(60,36,18,0.22)';
      ctx.fillRect(0, i * rh, w, 2);
      const off = (i * 53) % w;
      ctx.fillRect(off, i * rh, 2, rh);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 7);
  return t;
}

export function tileTexture(base: string, line: string, rx: number, ry: number): THREE.CanvasTexture {
  const t = texCanvas(64, 64, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

export interface SignOpts {
  bg?: string;
  fg?: string;
  border?: string;
  sub?: string;
  w?: number;
  h?: number;
  radius?: number;
  transparent?: boolean;
}
export function signTexture(text: string, o: SignOpts = {}): THREE.CanvasTexture {
  const w = o.w ?? 256;
  const h = o.h ?? 128;
  return texCanvas(w, h, (ctx) => {
    if (!o.transparent) {
      ctx.fillStyle = o.bg ?? '#FBF7EE';
      roundRect(ctx, 4, 4, w - 8, h - 8, o.radius ?? 22);
      ctx.fill();
    }
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 6;
      roundRect(ctx, 8, 8, w - 16, h - 16, o.radius ?? 20);
      ctx.stroke();
    }
    ctx.fillStyle = o.fg ?? '#1E2B26';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sub = o.sub;
    const fs = Math.floor(h * (sub ? 0.34 : 0.46));
    ctx.font = `800 ${fs}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(text, w / 2, h * (sub ? 0.4 : 0.52), w - 28);
    if (sub) {
      ctx.font = `600 ${Math.floor(h * 0.17)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.globalAlpha = 0.8;
      ctx.fillText(sub, w / 2, h * 0.74, w - 28);
      ctx.globalAlpha = 1;
    }
  });
}

/** Trick: texture from an existing canvas (for live readouts). */
export function canvasTextures(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, ctx, texture };
}

export function signMat(text: string, o: SignOpts = {}): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map: signTexture(text, o), transparent: true, toneMapped: false });
}

// ── Colliders ──────────────────────────────────────────────────────────────
export interface Collider {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}
export const col = (cx: number, cz: number, hx: number, hz: number): Collider => ({ x1: cx - hx, z1: cz - hz, x2: cx + hx, z2: cz + hz });

// ── Steam / particles ──────────────────────────────────────────────────────
export interface SteamOpts {
  count?: number;
  color?: number;
  rise?: number;
  spread?: number;
  size?: number;
  speed?: number;
  opacity?: number;
}
export interface Steam {
  update(time: number, active: boolean): void;
}

export function createSteam(parent: THREE.Object3D, origin: P3, o: SteamOpts = {}): Steam {
  const count = o.count ?? 7;
  const rise = o.rise ?? 0.7;
  const spread = o.spread ?? 0.16;
  const size = o.size ?? 0.3;
  const speed = o.speed ?? 0.45;
  const baseOpacity = o.opacity ?? 0.5;
  const g = grp(parent, origin[0], origin[1], origin[2]);
  const sprites: THREE.Sprite[] = [];
  const phases: number[] = [];
  const seeds: number[] = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.SpriteMaterial({
      map: softDot(),
      color: o.color ?? 0xf3f6f2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const s = new THREE.Sprite(m);
    s.visible = false;
    g.add(s);
    sprites.push(s);
    phases.push(i / count + (i % 3) * 0.07);
    seeds.push((i * 0.618) % 1);
  }
  let wasActive = false;
  return {
    update(time: number, active: boolean): void {
      if (active !== wasActive) {
        wasActive = active;
        g.visible = active;
        if (!active) for (const s of sprites) s.visible = false;
      }
      if (!active) return;
      for (let i = 0; i < count; i++) {
        const s = sprites[i]!;
        const frac = (time * speed + phases[i]!) % 1;
        const seed = seeds[i]!;
        s.visible = true;
        s.position.set(
          Math.sin(time * 1.3 + seed * 6.28) * spread * (0.4 + frac),
          frac * rise,
          Math.cos(time * 1.1 + seed * 4.2) * spread * 0.6 * (0.4 + frac),
        );
        const sc = size * (0.55 + frac * 0.9);
        s.scale.set(sc, sc, 1);
        (s.material as THREE.SpriteMaterial).opacity = Math.sin(Math.PI * frac) * baseOpacity;
      }
    },
  };
}
