/** Shared set pieces: diorama shell, rugs, lamps, plants, jars/bottles, doors, sinks, clocks. */
import * as THREE from 'three';
import { C, mat, glow, rbox, box, cyl, sph, cone, tor, plane, grp, softDot, softShadowTex, signMat, texCanvas, type SignOpts } from './kit';

export const WALL_H = 3.1;
export const FLOOR = { x1: -6.2, x2: 6.2, z1: -4.2, z2: 4.2 } as const;
/** Inner faces of the two cutaway walls. */
export const BACK_Z = -4.21;
export const LEFT_X = -6.21;

export interface ShellTheme {
  back: number;
  left: number;
  floor: number;
  floorMap?: THREE.Texture;
  skirt: number;
  cap: number;
  base: number;
  wallH?: number;
  band?: { color: number; h: number; trim?: number };
}
export function buildShell(g: THREE.Group, t: ShellTheme): void {
  const H = t.wallH ?? WALL_H;
  // soft contact shadow under the diorama slab
  plane(g, new THREE.MeshBasicMaterial({ map: softShadowTex(), transparent: true, depthWrite: false, opacity: 0.5 }), [18, 13], [0, -0.48, 0.15], {
    rx: -Math.PI / 2,
  });
  // slab base with a visible rim around the floor
  rbox(g, t.base, [13.3, 0.42, 9.6], [0, -0.23, 0.02], 0.2, { receive: true });
  // floor
  const fm = t.floorMap ? new THREE.MeshStandardMaterial({ map: t.floorMap, roughness: 0.95 }) : mat(t.floor, { rough: 0.95 });
  plane(g, fm, [12.4, 8.4], [0, 0.002, 0], { rx: -Math.PI / 2, receive: true });
  // walls
  rbox(g, t.back, [12.44, H, 0.24], [0, H / 2, -4.33], 0.05, { receive: true });
  rbox(g, t.left, [0.24, H, 8.66], [-6.33, H / 2, -0.11], 0.05, { receive: true });
  // cutaway top caps
  rbox(g, t.cap, [12.99, 0.09, 0.38], [0, H + 0.045, -4.35], 0.04);
  rbox(g, t.cap, [0.38, 0.09, 9.05], [-6.35, H + 0.045, -0.06], 0.04);
  // skirting boards
  box(g, t.skirt, [12.36, 0.17, 0.06], [0.02, 0.085, -4.18]);
  box(g, t.skirt, [0.06, 0.17, 8.4], [-6.18, 0.085, 0]);
  if (t.band) {
    const b = t.band;
    rbox(g, b.color, [12.36, b.h, 0.035], [0, b.h / 2 + 0.02, -4.2], 0.01, { receive: true });
    rbox(g, b.color, [0.035, b.h, 8.38], [-6.2, b.h / 2 + 0.02, 0], 0.01, { receive: true });
    const trim = b.trim ?? C.cream;
    rbox(g, trim, [12.37, 0.05, 0.07], [0, b.h + 0.04, -4.19], 0.02);
    rbox(g, trim, [0.07, 0.05, 8.38], [-6.19, b.h + 0.04, 0], 0.02);
  }
}

export function addRug(g: THREE.Object3D, x: number, z: number, w: number, d: number, color: number, accent?: number, map?: THREE.Texture): void {
  rbox(g, color, [w, 0.03, d], [x, 0.016, z], 0.12, { receive: true });
  if (map) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 1 });
    plane(g, m, [w - 0.16, d - 0.16], [x, 0.034, z], { rx: -Math.PI / 2, receive: true });
  } else if (accent !== undefined) {
    rbox(g, accent, [w - 0.26, 0.014, d - 0.26], [x, 0.036, z], 0.1, { receive: true });
  }
  // tassels on the short ends
  const n = Math.max(3, Math.round(d / 0.22));
  for (let i = 0; i < n; i++) {
    const zz = z - d / 2 + (i + 0.5) * (d / n);
    rbox(g, color, [0.1, 0.02, 0.045], [x - w / 2 - 0.05, 0.012, zz], 0.02);
    rbox(g, color, [0.1, 0.02, 0.045], [x + w / 2 + 0.05, 0.012, zz], 0.02);
  }
}

export function addPendant(g: THREE.Object3D, x: number, z: number, shade: number, lampY = 2.42): number {
  const top = WALL_H + 0.12;
  const len = top - (lampY + 0.16);
  cyl(g, mat(C.ink, { rough: 0.6 }), 0.012, 0.012, len, [x, lampY + 0.16 + len / 2, z]);
  cyl(g, mat(C.ink, { rough: 0.6 }), 0.07, 0.09, 0.05, [x, top - 0.02, z]);
  cone(g, mat(shade, { rough: 0.5, side: THREE.DoubleSide }), 0.28, 0.25, [x, lampY + 0.05, z], {}, true);
  sph(g, glow(0xffe3a6), 0.075, [x, lampY - 0.015, z]);
  cyl(g, mat(C.brass, { rough: 0.4, metal: 0.5 }), 0.035, 0.045, 0.06, [x, lampY + 0.19, z]);
  return lampY;
}

export function addPlant(g: THREE.Object3D, x: number, y: number, z: number, s = 1, pot: number = C.terracotta): THREE.Group {
  const p = grp(g, x, y, z);
  cyl(p, mat(pot, { rough: 0.8 }), 0.16 * s, 0.115 * s, 0.24 * s, [0, 0.12 * s, 0]);
  cyl(p, mat(pot, { rough: 0.8 }), 0.175 * s, 0.175 * s, 0.055 * s, [0, 0.245 * s, 0]);
  cyl(p, C.slate, 0.145 * s, 0.145 * s, 0.03 * s, [0, 0.26 * s, 0]);
  cyl(p, C.pine, 0.018 * s, 0.026 * s, 0.3 * s, [0, 0.4 * s, 0]);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3;
    const col = i % 2 ? C.sage : C.pine;
    sph(
      p,
      mat(col, { flat: true, rough: 0.85 }),
      0.15 * s,
      [Math.cos(a) * 0.15 * s, (0.46 + (i % 3) * 0.085) * s, Math.sin(a) * 0.15 * s],
      { s: [1.25, 0.42, 0.72], ry: -a, rz: 0.3 },
    );
  }
  return p;
}

export function addJar(g: THREE.Object3D, x: number, y: number, z: number, color: number, h = 0.22, r = 0.075, lid: number = C.brass): THREE.Group {
  const j = grp(g, x, y, z);
  cyl(j, mat(color, { rough: 0.32 }), r, r * 0.94, h, [0, h / 2, 0]);
  cyl(j, mat(lid, { rough: 0.4, metal: 0.45 }), r * 0.98, r * 0.98, 0.045, [0, h + 0.02, 0]);
  return j;
}

export function addBottle(g: THREE.Object3D, x: number, y: number, z: number, color: number, h = 0.32, r = 0.075, capColor: number = C.ink, rough = 0.35): THREE.Group {
  const b = grp(g, x, y, z);
  cyl(b, mat(color, { rough }), r, r, h * 0.62, [0, h * 0.31, 0]);
  cyl(b, mat(color, { rough }), r * 0.44, r, h * 0.16, [0, h * 0.7, 0]);
  cyl(b, mat(color, { rough }), r * 0.44, r * 0.44, h * 0.14, [0, h * 0.85, 0]);
  cyl(b, mat(capColor, { rough: 0.5 }), r * 0.5, r * 0.5, h * 0.1, [0, h * 0.97, 0]);
  return b;
}

export function addCrate(g: THREE.Object3D, x: number, y: number, z: number, w = 0.7, d = 0.5, h = 0.26, color: number = C.wood): THREE.Group {
  const c = grp(g, x, y, z);
  rbox(c, color, [w, h, d], [0, h / 2, 0], 0.04);
  rbox(c, C.woodLight, [w + 0.03, 0.05, 0.05], [0, h - 0.03, d / 2], 0.02);
  rbox(c, C.woodLight, [w + 0.03, 0.05, 0.05], [0, h - 0.03, -d / 2], 0.02);
  rbox(c, C.woodLight, [0.05, 0.05, d + 0.03], [w / 2, h - 0.03, 0], 0.02);
  rbox(c, C.woodLight, [0.05, 0.05, d + 0.03], [-w / 2, h - 0.03, 0], 0.02);
  rbox(c, C.woodDark, [w * 0.82, 0.03, 0.02], [0, h * 0.45, d / 2 + 0.012], 0.01);
  rbox(c, C.woodDark, [0.02, 0.03, d * 0.82], [w / 2 + 0.012, h * 0.45, 0], 0.01);
  return c;
}

export function addShelf(g: THREE.Object3D, x: number, y: number, z: number, w: number, color: number = C.wood, depth = 0.26, bracket: number = C.brass): void {
  rbox(g, color, [w, 0.055, depth], [x, y, z], 0.025);
  const bx = w / 2 - 0.12;
  rbox(g, bracket, [0.045, 0.2, 0.05], [x - bx, y - 0.12, z], 0.02);
  rbox(g, bracket, [0.045, 0.2, 0.05], [x + bx, y - 0.12, z], 0.02);
}

export function addClock(g: THREE.Object3D, x: number, y: number, z: number, r = 0.27): void {
  const c = grp(g, x, y, z);
  cyl(c, C.cream, r, r, 0.06, [0, 0, 0.03], { rx: Math.PI / 2, cast: true });
  tor(c, mat(C.woodDark, { rough: 0.5 }), r, 0.045, [0, 0, 0.06]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    box(c, C.ink, [0.03, 0.07, 0.02], [Math.sin(a) * (r - 0.07), Math.cos(a) * (r - 0.07), 0.07], { rz: -a });
  }
  box(c, C.ink, [0.028, r * 0.6, 0.02], [0.07, 0.05, 0.08], { rz: -0.75 });
  box(c, C.coral, [0.022, r * 0.85, 0.02], [-0.13, 0.16, 0.085], { rz: 0.7 });
  sph(c, C.brass, 0.035, [0, 0, 0.095]);
}

export function addPoster(g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, text: string, o: SignOpts = {}, ry = 0): void {
  const p = grp(g, x, y, z);
  p.rotation.y = ry;
  rbox(p, C.cream , [w + 0.07, h + 0.07, 0.04], [0, 0, -0.012], 0.03);
  plane(p, signMat(text, { w: 256, h: 192, ...o }), [w, h], [0, 0, 0.016]);
}

export function addTowel(g: THREE.Object3D, x: number, y: number, z: number, color: number, w = 0.28, h = 0.42, ry = 0): void {
  const t = grp(g, x, y, z);
  t.rotation.y = ry;
  rbox(t, color, [w, h, 0.05], [0, 0, 0], 0.03);
  rbox(t, C.creamDark, [w + 0.02, 0.05, 0.07], [0, h / 2, 0], 0.02);
  rbox(t, C.cream, [w * 0.94, 0.035, 0.06], [0, -h * 0.3, 0], 0.015);
}

/** Basin + faucet on a counter top (faucet points along +x by default). */
export function addSinkTop(g: THREE.Object3D, x: number, y: number, z: number, w = 0.7, d = 0.55, ry = 0): THREE.Group {
  const s = grp(g, x, y, z);
  s.rotation.y = ry;
  rbox(s, C.cream, [w, 0.05, d], [0, 0.0, 0], 0.05);
  rbox(s, mat(C.greyLight, { rough: 0.4 }), [w * 0.68, 0.035, d * 0.64], [0, 0.012, 0.02], 0.06);
  rbox(s, mat(C.steel, { rough: 0.35, metal: 0.55 }), [w * 0.6, 0.045, d * 0.54], [0, 0.008, 0.02], 0.06);
  // faucet at the back edge of the basin (spout reaches towards +z)
  const brass = mat(C.brass, { rough: 0.3, metal: 0.7 });
  const f = grp(s, 0, 0.0, -d * 0.42);
  cyl(f, brass, 0.035, 0.045, 0.06, [0, 0.03, 0]);
  cyl(f, brass, 0.026, 0.026, 0.3, [0, 0.2, 0]);
  cyl(f, brass, 0.024, 0.024, 0.24, [0, 0.34, 0.11], { rx: Math.PI / 2 });
  cyl(f, brass, 0.024, 0.024, 0.09, [0, 0.3, 0.22]);
  rbox(f, brass, [0.09, 0.025, 0.03], [0.07, 0.09, 0.0], 0.01);
  return s;
}

let glowPlaneMat: THREE.MeshBasicMaterial | null = null;
function doorGlowMat(): THREE.MeshBasicMaterial {
  if (!glowPlaneMat) {
    const tex = texCanvas(64, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#FFE7B0');
      g.addColorStop(0.55, '#FFD78A');
      g.addColorStop(1, '#F3B45E');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(w * 0.46, 0, w * 0.08, h);
    });
    glowPlaneMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }
  return glowPlaneMat;
}

export interface DoorOpts {
  vault?: boolean;
  openAngle?: number;
}
export interface DoorModel {
  group: THREE.Group;
  setOpen(open: boolean): void;
  tick(dt: number): void;
}

/** Door set on the back wall. `z` is the slab plane (≈ −4.09). Swings inward into the wall, with a warm glow in the opening. */
export function buildDoor(parent: THREE.Object3D, x: number, z: number, w: number, h: number, color: number, trim: number, o: DoorOpts = {}): DoorModel {
  const g = grp(parent, 0, 0, 0);
  const openAngle = o.openAngle ?? 0.4;
  // frame
  rbox(g, trim, [0.12, h + 0.1, 0.17], [x - w / 2 - 0.06, (h + 0.1) / 2, z - 0.05], 0.035);
  rbox(g, trim, [0.12, h + 0.1, 0.17], [x + w / 2 + 0.06, (h + 0.1) / 2, z - 0.05], 0.035);
  rbox(g, trim, [w + 0.36, 0.14, 0.17], [x, h + 0.07, z - 0.05], 0.035);
  rbox(g, trim, [w + 0.1, 0.05, 0.1], [x, 0.025, z - 0.02], 0.02);
  // glow in the doorway
  const glowMesh = plane(g, doorGlowMat(), [w - 0.03, h - 0.03], [x, h / 2, z - 0.095]);
  glowMesh.visible = false;
  const spill = plane(
    g,
    new THREE.MeshBasicMaterial({ map: softDot(), color: 0xffd58a, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }),
    [w * 1.9, 1.7],
    [x, 0.04, z + 0.62],
    { rx: -Math.PI / 2 },
  );
  spill.visible = false;
  // slab hinged at its left edge
  const hinge = grp(g, x - w / 2, 0, z);
  hinge.rotation.order = 'YXZ';
  const slab = grp(hinge, w / 2, 0, 0);
  rbox(slab, color, [w, h, 0.075], [0, h / 2, 0], 0.045, { cast: true });
  if (o.vault) {
    // heavy brass vault door
    rbox(slab, C.forest, [w - 0.2, h - 0.2, 0.03], [0, h / 2, 0.045], 0.08);
    tor(slab, mat(C.brass, { rough: 0.32, metal: 0.75 }), 0.31, 0.055, [0, h * 0.56, 0.075]);
    cyl(slab, mat(C.brass, { rough: 0.3, metal: 0.8 }), 0.11, 0.11, 0.07, [0, h * 0.56, 0.09], { rx: Math.PI / 2 });
    cyl(slab, mat(C.forest, { rough: 0.5 }), 0.06, 0.06, 0.03, [0, h * 0.56, 0.13], { rx: Math.PI / 2 });
    for (let i = 0; i < 3; i++) {
      box(slab, mat(C.brass, { rough: 0.3, metal: 0.8 }), [0.24, 0.035, 0.03], [0, h * 0.56, 0.105], { rz: (i * Math.PI) / 3 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      sph(slab, mat(C.brass, { rough: 0.3, metal: 0.8 }), 0.032, [Math.cos(a) * (w / 2 - 0.16), h / 2 + Math.sin(a) * (h / 2 - 0.18), 0.05]);
    }
    rbox(slab, mat(C.brass, { rough: 0.35, metal: 0.7 }), [0.14, 0.22, 0.06], [w / 2 - 0.1, h * 0.3, 0.05], 0.03);
  } else {
    rbox(slab, mat(color, { rough: 0.7 }), [w - 0.24, h * 0.34, 0.025], [0, h * 0.3, 0.043], 0.05);
    rbox(slab, mat(color, { rough: 0.7 }), [w - 0.24, h * 0.34, 0.025], [0, h * 0.7, 0.043], 0.05);
    rbox(slab, trim, [w - 0.16, 0.035, 0.03], [0, h * 0.5, 0.05], 0.015);
    sph(slab, mat(C.brass, { rough: 0.3, metal: 0.75 }), 0.06, [w / 2 - 0.14, h * 0.47, 0.085]);
    rbox(slab, mat(C.brass, { rough: 0.35, metal: 0.7 }), [0.07, 0.16, 0.025], [w / 2 - 0.14, h * 0.47, 0.05], 0.02);
  }
  let target = 0;
  return {
    group: g,
    setOpen(open: boolean): void {
      target = open ? openAngle : 0;
      glowMesh.visible = open;
      spill.visible = open;
    },
    tick(dt: number): void {
      const d = target - hinge.rotation.y;
      if (Math.abs(d) > 0.0005) hinge.rotation.y += d * (1 - Math.exp(-dt * 5));
    },
  };
}
