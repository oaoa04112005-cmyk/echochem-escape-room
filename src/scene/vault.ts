/** Vault — finale treasure room: deep forest green, brass, glowing soap bar under a glass cloche. */
import * as THREE from 'three';
import type { GameState } from '../game/types';
import {
  C, mat, uniqMat, rbox, cyl, sph, cone, tor, plane, grp, plankTexture, softDot, col,
} from './kit';
import { buildShell, addRug, addShelf, addJar, addBottle, addPlant } from './props';
import type { RoomModule } from './room';

const PX = 0;
const PZ = -0.75;

export function buildVault(): RoomModule {
  const root = new THREE.Group();
  buildShell(root, {
    back: 0x173b30,
    left: 0x12332a,
    floor: 0x27352e,
    floorMap: plankTexture('#2c3d36', '#233029', 5),
    skirt: 0x0f261f,
    cap: 0x0f261f,
    base: 0x10231d,
    band: { color: 0x1e4a3c, h: 1.15, trim: C.brass },
  });
  addRug(root, 0, -0.55, 5.6, 3.6, 0x1f4a3c, 0xb88f3e);

  const stone = mat(0x2c5247, { rough: 0.65 });
  const brass = mat(C.brass, { rough: 0.3, metal: 0.75 });
  const gold = mat(C.gold, { rough: 0.28, metal: 0.8 });

  // ── Pedestal ──────────────────────────────────────────────────────────────
  cyl(root, mat(0x1c3d34, { rough: 0.7 }), 0.78, 0.84, 0.12, [PX, 0.06, PZ], { cast: true, receive: true });
  cyl(root, brass, 0.7, 0.74, 0.035, [PX, 0.135, PZ]);
  cyl(root, stone, 0.5, 0.62, 0.16, [PX, 0.235, PZ], { cast: true, receive: true });
  cyl(root, stone, 0.36, 0.44, 0.56, [PX, 0.595, PZ], { cast: true });
  tor(root, brass, 0.4, 0.025, [PX, 0.5, PZ], { rx: Math.PI / 2 });
  tor(root, brass, 0.39, 0.025, [PX, 0.7, PZ], { rx: Math.PI / 2 });
  cyl(root, brass, 0.46, 0.42, 0.05, [PX, 0.9, PZ]);
  cyl(root, stone, 0.5, 0.47, 0.075, [PX, 0.955, PZ], { cast: true, receive: true });
  // velvet cushion
  sph(root, mat(0xa8432f, { rough: 0.95 }), 0.32, [PX, 1.02, PZ], { s: [1, 0.22, 1], cast: true });

  // soap bar (glows and breathes)
  const soap = grp(root, PX, 1.085, PZ);
  soap.rotation.y = 0.42;
  const soapMat = uniqMat(C.cream, { rough: 0.32, ei: 0.85, emissive: 0xffe2a4 });
  rbox(soap, soapMat, [0.46, 0.145, 0.28], [0, 0.075, 0], 0.06, { cast: true });
  rbox(soap, mat(0xe3d3ae, { rough: 0.6 }), [0.2, 0.02, 0.11], [0, 0.15, 0], 0.01);
  sph(soap, mat(C.gold, { rough: 0.3, metal: 0.7 }), 0.03, [-0.16, 0.148, 0.05], { s: [1, 0.5, 1] });

  // glass cloche + brass rim & knob
  const clocheMat = new THREE.MeshStandardMaterial({ color: 0xdff3ea, roughness: 0.08, transparent: true, opacity: 0.2, depthWrite: false });
  sph(root, clocheMat, 0.46, [PX, 0.97, PZ], { s: [1, 1.08, 1] });
  tor(root, brass, 0.46, 0.03, [PX, 0.97, PZ], { rx: Math.PI / 2 });
  sph(root, brass, 0.065, [PX, 1.47, PZ]);

  // warm halo sprite + god rays + light
  const haloMat = new THREE.SpriteMaterial({ map: softDot(), color: 0xffdf9f, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(PX, 1.2, PZ + 0.05);
  halo.scale.set(2.4, 2.4, 1);
  root.add(halo);

  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xffe1a0, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
  cone(root, rayMat, 1.55, 3.6, [PX, 2.55, PZ], {}, true);
  cone(root, rayMat, 0.75, 3.5, [PX, 2.5, PZ], {}, true);

  const light = new THREE.PointLight(0xffd79a, 9, 9, 2);
  light.position.set(PX, 1.8, PZ + 0.3);
  root.add(light);

  // floating dust (≤ 16 sprites)
  const dust: { s: THREE.Sprite; x: number; y: number; z: number; ph: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.SpriteMaterial({ map: softDot(), color: 0xffe8bc, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m);
    const a = i * 2.39996;
    const r = 0.55 + (i % 5) * 0.3;
    const bx = PX + Math.cos(a) * r;
    const bz = PZ + Math.sin(a) * r * 0.8;
    const by = 0.75 + ((i * 0.37) % 1) * 1.9;
    const sc = 0.05 + (i % 3) * 0.022;
    s.position.set(bx, by, bz);
    s.scale.set(sc, sc, 1);
    root.add(s);
    dust.push({ s, x: bx, y: by, z: bz, ph: i * 1.31 });
  }

  // ── Back wall emblem ──────────────────────────────────────────────────────
  plane(
    root,
    new THREE.MeshBasicMaterial({ map: softDot(), color: 0xffdf9f, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }),
    [2.8, 2.8],
    [0, 2.3, -4.16],
  );
  tor(root, brass, 0.62, 0.05, [0, 2.3, -4.12]);
  // little sprout inside the ring
  sph(root, gold, 0.13, [-0.1, 2.38, -4.1], { s: [0.5, 1.15, 0.18], rz: 0.55 });
  sph(root, gold, 0.13, [0.1, 2.38, -4.1], { s: [0.5, 1.15, 0.18], rz: -0.55 });
  cyl(root, gold, 0.025, 0.03, 0.26, [0, 2.24, -4.1]);

  // ── Shelves with treasure clutter ─────────────────────────────────────────
  const bookCols = [C.coral, C.sage, C.mustard, C.tealLight, C.creamDark];
  const mkBooks = (x: number, y: number, n: number): void => {
    let bx = x;
    for (let i = 0; i < n; i++) {
      const w = 0.065 + ((i * 37) % 3) * 0.02;
      const h = 0.26 + ((i * 53) % 4) * 0.032;
      rbox(root, mat(bookCols[i % bookCols.length]!, { rough: 0.85 }), [w, h, 0.2], [bx + w / 2, y + h / 2, -4.06], 0.012);
      bx += w + 0.008;
    }
  };
  addShelf(root, -3.7, 2.36, -4.06, 2.5, C.woodDark);
  addShelf(root, -3.7, 1.62, -4.06, 2.5, C.woodDark);
  addJar(root, -4.6, 1.66, -4.06, C.amber, 0.26, 0.085, C.brass);
  addJar(root, -4.24, 1.66, -4.06, C.plum, 0.2, 0.075, C.brass);
  addJar(root, -3.9, 1.66, -4.06, C.tealLight, 0.24, 0.08, C.gold);
  mkBooks(-3.55, 1.65, 6);
  addBottle(root, -2.55, 1.65, -4.06, C.glassDark, 0.3, 0.07, C.brass, 0.3);
  addJar(root, -4.5, 2.39, -4.06, C.mustard, 0.24, 0.085, C.brass);
  addJar(root, -4.1, 2.39, -4.06, C.coral, 0.18, 0.075, C.brass);
  mkBooks(-3.75, 2.39, 7);
  sph(root, mat(C.gold, { rough: 0.3, metal: 0.75 }), 0.1, [-2.75, 2.49, -4.06]);
  cyl(root, mat(C.gold, { rough: 0.3, metal: 0.75 }), 0.03, 0.09, 0.07, [-2.75, 2.42, -4.06]);

  addShelf(root, 3.7, 2.36, -4.06, 2.5, C.woodDark);
  addShelf(root, 3.7, 1.62, -4.06, 2.5, C.woodDark);
  addJar(root, 2.62, 1.66, -4.06, C.cream, 0.22, 0.08, C.brass);
  addJar(root, 2.98, 1.66, -4.06, C.amber, 0.28, 0.085, C.gold);
  addBottle(root, 3.36, 1.65, -4.06, C.glassDark, 0.34, 0.075, C.brass, 0.3);
  mkBooks(3.62, 1.65, 6);
  addJar(root, 4.55, 1.66, -4.06, C.creamDark, 0.2, 0.075, C.brass);
  addJar(root, 2.65, 2.39, -4.06, C.plum, 0.22, 0.08, C.brass);
  mkBooks(3.0, 2.39, 7);
  sph(root, mat(C.mustard, { rough: 0.6 }), 0.11, [4.1, 2.5, -4.06], { s: [1, 0.85, 1] });
  sph(root, mat(C.sage, { rough: 0.7 }), 0.1, [4.36, 2.49, -4.06], { s: [1, 0.85, 1] });

  // left wall shelf
  const ws = grp(root, -6.04, 2.0, 0.9);
  ws.rotation.y = Math.PI / 2;
  addShelf(ws, 0, 0, 0, 2.0, C.woodDark);
  addJar(ws, -0.7, 0.03, 0, C.amber, 0.24, 0.08, C.brass);
  addJar(ws, -0.34, 0.03, 0, C.cream, 0.2, 0.075, C.brass);
  addBottle(ws, 0.05, 0.03, 0, C.glassDark, 0.32, 0.07, C.brass, 0.3);
  addJar(ws, 0.42, 0.03, 0, C.plum, 0.22, 0.08, C.gold);
  addJar(ws, 0.77, 0.03, 0, C.tealLight, 0.2, 0.075, C.brass);

  // ── Floor decor: lanterns & plants ────────────────────────────────────────
  const lampGlow = glowWarmSprite();
  const mkLantern = (x: number, z: number): void => {
    const l = grp(root, x, 0, z);
    cyl(l, brass, 0.17, 0.21, 0.05, [0, 0.025, 0]);
    cyl(l, brass, 0.032, 0.042, 0.62, [0, 0.36, 0]);
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + 0.4;
      cyl(l, brass, 0.012, 0.012, 0.3, [Math.cos(a) * 0.11, 0.78, Math.sin(a) * 0.11]);
    }
    sph(l, mat(0xffd98a, { emissive: 0xffc670, ei: 1.4, rough: 0.3 }), 0.085, [0, 0.8, 0]);
    tor(l, brass, 0.13, 0.02, [0, 0.93, 0], { rx: Math.PI / 2 });
    cone(l, brass, 0.15, 0.12, [0, 1.0, 0]);
    plane(l, lampGlow, [1.5, 1.5], [0, 0.04, 0], { rx: -Math.PI / 2 });
  };
  mkLantern(-2.7, 0.75);
  mkLantern(2.7, 0.75);

  addPlant(root, -5.45, 0, -1.2, 1.15, C.brass);
  addPlant(root, 5.35, 0, -0.9, 1.05, C.terracotta);
  addPlant(root, 5.6, 0, 3.2, 0.9, C.cream);

  const sync = (_state: GameState): void => {
    /* the vault's visuals depend only on time */
  };

  const tick = (_dt: number, time: number, _state: GameState): void => {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.5);
    soapMat.emissiveIntensity = 0.65 + pulse * 0.5;
    light.intensity = 8 + pulse * 2.4;
    rayMat.opacity = 0.05 + pulse * 0.022;
    haloMat.opacity = 0.34 + pulse * 0.12;
    const hs = 2.3 + pulse * 0.28;
    halo.scale.set(hs, hs, 1);
    for (const d of dust) {
      d.s.position.y = d.y + Math.sin(time * 0.45 + d.ph) * 0.16;
      d.s.position.x = d.x + Math.sin(time * 0.3 + d.ph * 1.7) * 0.12;
      d.s.position.z = d.z + Math.cos(time * 0.36 + d.ph) * 0.08;
      (d.s.material as THREE.SpriteMaterial).opacity = 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(time * 0.9 + d.ph * 2.1));
    }
  };

  const colliders = [
    col(PX, PZ, 0.8, 0.8), // pedestal
    col(-2.7, 0.75, 0.18, 0.18), // lantern
    col(2.7, 0.75, 0.18, 0.18), // lantern
    col(-5.45, -1.2, 0.22, 0.22), // plant
    col(5.35, -0.9, 0.22, 0.22), // plant
    col(5.6, 3.2, 0.2, 0.2), // plant
  ];

  return { group: root, colliders, spawn: [0, 2.1], sync, tick };
}

let lampTex: THREE.MeshBasicMaterial | null = null;
function glowWarmSprite(): THREE.MeshBasicMaterial {
  if (!lampTex) {
    lampTex = new THREE.MeshBasicMaterial({ map: softDot(), color: 0xffd58a, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  return lampTex;
}
