/** Room 3 — Ventilasi & Lemari Asam: cool lab, mint/steel surfaces, navy-teal cabinets, glass + brass. */
import * as THREE from 'three';
import type { GameState } from '../game/types';
import { isRoomTargetDone } from '../game/content';
import {
  C, mat, uniqMat, glow, rbox, cyl, sph, cap, tor, plane, grp, tileTexture, signMat, col,
} from './kit';
import { buildShell, addRug, addPendant, addPlant, addJar, addBottle, addShelf, addPoster, buildDoor } from './props';
import { buildMizou } from './characters';
import { tag, type RoomModule } from './room';

export function buildRoom3(): RoomModule {
  const root = new THREE.Group();
  buildShell(root, {
    back: C.mintWall,
    left: 0xcddfd5,
    floor: C.mintFloor,
    floorMap: tileTexture('#e2ebe5', '#c3d6cd', 14, 10),
    skirt: C.cream,
    cap: C.cream,
    base: C.creamDark,
    band: { color: 0xd2e3da, h: 1.2, trim: C.navy },
  });
  addRug(root, 0.5, 1.5, 3.2, 1.9, 0x8fbcaa, C.creamMid);
  rbox(root, mat(0x517b70, { rough: 0.95 }), [2.4, 0.024, 0.72], [-2.1, 0.014, -2.62], 0.08, { receive: true });
  rbox(root, mat(0x517b70, { rough: 0.95 }), [2.46, 0.026, 0.78], [-2.1, 0.013, -2.62], 0.1, { receive: true });

  const glassM = mat(C.glass, { rough: 0.12, opacity: 0.35 });
  const brassM = mat(C.brass, { rough: 0.32, metal: 0.7 });
  const steelM = mat(C.steel, { rough: 0.32, metal: 0.55 });

  // ── Fume hood (x ≈ −2.1, spans −3.86 … −0.34) ─────────────────────────────
  const hood = grp(root, -2.1, 0, -3.72);
  // base cabinet (front face at world z ≈ −3.18)
  rbox(hood, mat(C.navy, { rough: 0.75 }), [3.4, 0.86, 1.06], [0, 0.45, 0], 0.04, { cast: true, receive: true });
  rbox(hood, C.navyDark, [3.28, 0.1, 0.96], [0, 0.05, 0], 0.02);
  for (let i = 0; i < 4; i++) {
    const dx = -1.23 + i * 0.82;
    rbox(hood, mat(0x2f5a66, { rough: 0.7 }), [0.76, 0.6, 0.035], [dx, 0.49, 0.535], 0.035);
    rbox(hood, brassM, [0.24, 0.035, 0.04], [dx, 0.68, 0.56], 0.015);
  }
  // dark worktop + interior back/sides
  rbox(hood, mat(0x2c3a38, { rough: 0.5 }), [3.46, 0.07, 1.1], [0, 0.885, 0], 0.03, { cast: true, receive: true });
  rbox(hood, mat(0x384c4d, { rough: 0.6 }), [3.3, 1.52, 0.06], [0, 1.68, -0.49], 0.02);
  for (const s of [-1, 1]) {
    rbox(hood, mat(C.navy, { rough: 0.7 }), [0.09, 1.52, 1.02], [s * 1.66, 1.68, 0], 0.03);
    rbox(hood, mat(C.glass, { rough: 0.12, opacity: 0.2 }), [0.03, 1.44, 0.86], [s * 1.62, 1.68, 0.02], 0.01);
  }
  // canopy + duct + brass trim
  rbox(hood, mat(C.navy, { rough: 0.7 }), [3.52, 0.46, 1.12], [0, 2.63, 0.0], 0.05, { cast: true });
  rbox(hood, mat(C.navyDark, { rough: 0.7 }), [3.5, 0.34, 0.05], [0, 2.63, 0.575], 0.02);
  rbox(hood, brassM, [3.54, 0.055, 1.14], [0, 2.405, 0.0], 0.02);
  cyl(hood, steelM, 0.2, 0.2, 0.46, [0.85, 3.05, -0.12]);
  cyl(hood, mat(C.navyDark, { rough: 0.7 }), 0.25, 0.25, 0.06, [0.85, 2.86, -0.12]);
  plane(hood, glow(0xd8f2ee, 0.55), [2.9, 0.05], [0, 2.39, 0.12], { rx: Math.PI / 2 });
  // interior glassware on the dark worktop
  addBottle(hood, -1.25, 0.92, -0.22, C.amber, 0.34, 0.08, C.ink, 0.3);
  cyl(hood, glassM, 0.11, 0.1, 0.26, [-0.92, 1.05, -0.2]);
  cyl(hood, uniqMat(0x6db7c9, { rough: 0.25, ei: 0.2 }), 0.09, 0.08, 0.12, [-0.92, 0.99, -0.2]);
  sph(hood, glassM, 0.11, [0.95, 1.03, -0.22]);
  cyl(hood, glassM, 0.03, 0.04, 0.12, [0.95, 1.18, -0.22]);

  // fan / ventilation indicator on the canopy front
  plane(hood, signMat('FUME HOOD', { w: 256, h: 64, bg: '#16272d', fg: '#FBF7EE', radius: 14 }), [0.92, 0.23], [-0.82, 2.64, 0.598]);
  cyl(hood, mat(0x16272d, { rough: 0.5 }), 0.215, 0.215, 0.07, [0.92, 2.63, 0.585], { rx: Math.PI / 2 });
  tor(hood, brassM, 0.215, 0.026, [0.92, 2.63, 0.61]);
  const fan = grp(hood, 0.92, 2.63, 0.625);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    rbox(fan, mat(C.greyLight, { rough: 0.5 }), [0.085, 0.17, 0.02], [Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0], 0.012, { rz: -a + 0.35 });
  }
  sph(fan, brassM, 0.05, [0, 0, 0.01]);
  const fanLedMat = new THREE.MeshBasicMaterial({ color: 0xf0a63c, toneMapped: false });
  sph(hood, fanLedMat, 0.052, [0.56, 2.63, 0.61]);
  sph(hood, mat(0x16272d, { rough: 0.5 }), 0.07, [0.56, 2.63, 0.595], { s: [1, 1, 0.5] });

  // glass sash (slides vertically; pane is base-anchored and scaled)
  const paneGeo = new THREE.BoxGeometry(3.32, 1, 0.024);
  paneGeo.translate(0, 0.5, 0);
  const sashMat = new THREE.MeshStandardMaterial({ color: 0xbfe2df, transparent: true, opacity: 0.26, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const sash = grp(hood, 0, 1.96, 0.545);
  const sashPane = new THREE.Mesh(paneGeo, sashMat);
  sashPane.scale.y = 0.44;
  sash.add(sashPane);
  rbox(sash, brassM, [3.44, 0.11, 0.1], [0, 0.055, 0], 0.03);
  rbox(sash, brassM, [0.3, 0.05, 0.07], [-0.9, 0.14, 0.07], 0.02);
  rbox(sash, brassM, [0.3, 0.05, 0.07], [0.9, 0.14, 0.07], 0.02);
  tag(hood, 'hood');

  // ── Cleaner bottle shelf (x ≈ 1.35) ───────────────────────────────────────
  const shelfG = grp(root, 1.35, 0, -4.05);
  rbox(shelfG, mat(C.navy, { rough: 0.75 }), [2.34, 1.5, 0.1], [0, 1.9, -0.13], 0.03, { cast: true });
  for (const s of [-1, 1]) rbox(shelfG, mat(C.navy, { rough: 0.75 }), [0.08, 1.5, 0.38], [s * 1.16, 1.9, 0.02], 0.025);
  rbox(shelfG, mat(C.woodLight, { rough: 0.55 }), [2.32, 0.06, 0.38], [0, 1.18, 0.02], 0.025, { cast: true, receive: true });
  rbox(shelfG, mat(C.woodLight, { rough: 0.55 }), [2.32, 0.055, 0.36], [0, 1.72, 0.01], 0.025, { receive: true });
  rbox(shelfG, mat(C.navyDark, { rough: 0.7 }), [2.46, 0.09, 0.42], [0, 2.69, 0.02], 0.03);
  rbox(shelfG, brassM, [2.4, 0.04, 0.04], [0, 2.32, 0.2], 0.02);

  const labeledBottle = (x: number, y: number, z: number, color: number, label: string, bg: string, fg: string, h = 0.48, r = 0.115): THREE.Group => {
    const b = grp(shelfG, x, y, z);
    cyl(b, mat(color, { rough: 0.35 }), r, r, h * 0.62, [0, h * 0.31, 0], { cast: true });
    cyl(b, mat(color, { rough: 0.35 }), r * 0.42, r, h * 0.16, [0, h * 0.7, 0]);
    cyl(b, mat(color, { rough: 0.35 }), r * 0.42, r * 0.42, h * 0.14, [0, h * 0.85, 0]);
    cyl(b, mat(C.ink, { rough: 0.5 }), r * 0.5, r * 0.5, h * 0.1, [0, h * 0.97, 0]);
    plane(b, signMat(label, { w: 192, h: 112, bg, fg, radius: 16 }), [r * 1.86, r * 1.08], [0, h * 0.34, r + 0.012]);
    return b;
  };
  const bleachShelf = labeledBottle(-0.7, 1.21, 0.03, C.mustard, 'NaOCl', '#F3CF6C', '#3B2A08', 0.5, 0.12);
  const acidShelf = labeledBottle(-0.22, 1.21, 0.03, 0xd6453d, 'HCl', '#E8755C', '#FBF7EE', 0.46, 0.115);
  const unknownShelf = labeledBottle(0.28, 1.21, 0.03, 0xd3dbd7, '?', '#E9ECE8', '#59635F', 0.48, 0.115);
  // upper shelf glassware + small labelled card
  sph(shelfG, glassM, 0.1, [-0.78, 1.86, 0.02]);
  cyl(shelfG, glassM, 0.03, 0.04, 0.13, [-0.78, 2.0, 0.02]);
  cyl(shelfG, glassM, 0.085, 0.075, 0.2, [-0.42, 1.85, 0.02]);
  addJar(shelfG, 0.02, 1.78, 0.02, C.mint, 0.2, 0.08, C.brass);
  addBottle(shelfG, 0.4, 1.78, 0.02, C.glassDark, 0.28, 0.065, C.ink, 0.3);
  addJar(shelfG, 0.76, 1.78, 0.02, C.plum, 0.22, 0.08, C.brass);
  tag(shelfG, 'bottles');

  // ── Mixing bench island (x ≈ −2.2, z ≈ 0.0) ───────────────────────────────
  const mix = grp(root, -2.2, 0, -0.1);
  rbox(mix, mat(C.navy, { rough: 0.75 }), [1.5, 0.84, 1.0], [0, 0.42, 0], 0.05, { cast: true, receive: true });
  rbox(mix, C.navyDark, [1.4, 0.1, 0.9], [0, 0.05, 0], 0.03);
  rbox(mix, mat(C.greyLight, { rough: 0.35, metal: 0.2 }), [1.62, 0.075, 1.12], [0, 0.8775, 0], 0.035, { cast: true, receive: true });
  for (const zz of [-0.505, 0.505]) {
    for (const xx of [-0.36, 0.36]) {
      rbox(mix, mat(0x2f5661, { rough: 0.7 }), [0.62, 0.56, 0.035], [xx, 0.47, zz], 0.035);
      rbox(mix, brassM, [0.2, 0.035, 0.04], [xx, 0.68, zz + Math.sign(zz) * 0.025], 0.015);
    }
  }
  const MIT = 0.915;
  // beaker
  cyl(mix, glassM, 0.15, 0.135, 0.34, [-0.28, MIT + 0.17, 0.1]);
  cyl(mix, uniqMat(0xbfdfe8, { rough: 0.25, ei: 0.16 }), 0.128, 0.118, 0.17, [-0.28, MIT + 0.095, 0.1]);
  cyl(mix, glassM, 0.157, 0.157, 0.025, [-0.28, MIT + 0.335, 0.1]);
  cap(mix, mat(C.glass, { rough: 0.12, opacity: 0.5 }), 0.014, 0.32, [-0.18, MIT + 0.24, 0.14], { rz: -0.35 });
  // decanters on a small tray
  rbox(mix, mat(C.woodDark, { rough: 0.6 }), [0.66, 0.028, 0.46], [0.28, MIT + 0.014, 0.06], 0.02, { ry: -0.2 });
  const decanter = (x: number, z: number, color: number, label: string, border: string, s: number): void => {
    const d = grp(mix, x, MIT + 0.03, z);
    sph(d, mat(color, { rough: 0.3 }), 0.135 * s, [0, 0.135 * s, 0], { cast: true });
    cyl(d, mat(color, { rough: 0.3 }), 0.045 * s, 0.06 * s, 0.13 * s, [0, 0.29 * s, 0]);
    sph(d, mat(C.glass, { rough: 0.15, opacity: 0.7 }), 0.05 * s, [0, 0.38 * s, 0]);
    plane(d, signMat(label, { w: 160, h: 96, bg: '#FBF7EE', fg: '#1E2B26', border, radius: 14 }), [0.17, 0.105], [0, 0.13 * s, 0.14 * s + 0.006]);
  };
  decanter(0.16, -0.06, C.mustard, 'NaOCl', '#D9A441', 1);
  decanter(0.44, 0.2, 0xd6453d, 'HCl', '#D6453D', 0.9);
  tag(mix, 'mixBench');

  // ── Labelling bench (west wall near front, z ≈ 1.8) ───────────────────────
  const lab = grp(root, -5.72, 0, 1.8);
  rbox(lab, mat(C.navy, { rough: 0.75 }), [0.86, 0.8, 1.14], [0, 0.44, 0], 0.04, { cast: true, receive: true });
  rbox(lab, C.navyDark, [0.78, 0.1, 1.04], [0, 0.05, 0], 0.02);
  rbox(lab, mat(C.woodLight, { rough: 0.55 }), [0.96, 0.07, 1.26], [0.02, 0.88, 0], 0.035, { cast: true, receive: true });
  for (const zz of [-0.28, 0.28]) {
    rbox(lab, mat(0x2f5661, { rough: 0.7 }), [0.035, 0.52, 0.48], [0.445, 0.42, zz], 0.03);
    rbox(lab, brassM, [0.04, 0.035, 0.17], [0.47, 0.6, zz], 0.015);
  }
  const LIT = 0.915;
  const leftBottle = grp(lab, 0.0, LIT, -0.16);
  addBottle(leftBottle, 0, 0, 0, 0xa8bbb4, 0.38, 0.09, C.charcoal, 0.3);
  rbox(leftBottle, C.creamDark, [0.11, 0.075, 0.014], [0, 0.115, 0.093], 0.01, { rz: 0.16 });
  const newLabel = grp(leftBottle, 0, 0.13, 0);
  rbox(newLabel, C.white, [0.21, 0.16, 0.018], [0, 0, 0.1], 0.012);
  for (let i = 0; i < 3; i++) rbox(newLabel, C.ink, [0.15 - i * 0.03, 0.016, 0.012], [-i * 0.012, 0.045 - i * 0.045, 0.112], 0.006);
  rbox(newLabel, mat(C.coral, { rough: 0.6 }), [0.2, 0.03, 0.02], [0, 0.068, 0.102], 0.008);
  // label roll + sheet + marker
  rbox(lab, C.white, [0.18, 0.014, 0.34], [0.02, LIT + 0.008, 0.22], 0.01);
  cyl(lab, C.cream, 0.07, 0.07, 0.16, [0.02, LIT + 0.072, 0.4], { rx: Math.PI / 2 });
  cyl(lab, C.woodDark, 0.025, 0.025, 0.19, [0.02, LIT + 0.072, 0.4], { rx: Math.PI / 2 });
  cap(lab, mat(C.coral, { rough: 0.5 }), 0.02, 0.14, [-0.16, LIT + 0.025, 0.16], { rz: Math.PI / 2, ry: 0.5 });
  tag(lab, 'labelStation');

  // ── Separate storage racks bench (x ≈ 3.94, z ≈ 0.2; narrow along x so the vault-door corridor stays open) ──
  const stor = grp(root, 3.94, 0, 0.2);
  stor.rotation.y = -Math.PI / 2;
  rbox(stor, mat(C.navy, { rough: 0.75 }), [1.46, 0.78, 0.46], [0, 0.4, 0], 0.05, { cast: true, receive: true });
  rbox(stor, C.navyDark, [1.38, 0.1, 0.4], [0, 0.05, 0], 0.03);
  rbox(stor, mat(C.greyLight, { rough: 0.35, metal: 0.2 }), [1.54, 0.06, 0.52], [0, 0.79, 0], 0.03, { cast: true, receive: true });
  for (const xx of [-0.37, 0.37]) {
    rbox(stor, mat(0x2f5661, { rough: 0.7 }), [0.66, 0.5, 0.035], [xx, 0.41, 0.24], 0.03);
    rbox(stor, brassM, [0.2, 0.035, 0.04], [xx, 0.58, 0.265], 0.015);
  }
  const SIT = 0.82;
  const mkBin = (xl: number, tint: number, label: string, border: string, bottleColor: number): { g: THREE.Group; bottle: THREE.Group } => {
    const b = grp(stor, xl, SIT, 0);
    rbox(b, mat(tint, { rough: 0.7 }), [0.64, 0.04, 0.42], [0, 0.02, 0], 0.02);
    rbox(b, mat(tint, { rough: 0.7 }), [0.64, 0.13, 0.045], [0, 0.085, 0.19], 0.02);
    rbox(b, mat(tint, { rough: 0.7 }), [0.64, 0.13, 0.045], [0, 0.085, -0.19], 0.02);
    rbox(b, mat(tint, { rough: 0.7 }), [0.045, 0.13, 0.42], [-0.3, 0.085, 0], 0.02);
    rbox(b, mat(tint, { rough: 0.7 }), [0.045, 0.13, 0.42], [0.3, 0.085, 0], 0.02);
    plane(b, signMat(label, { w: 224, h: 96, bg: '#FBF7EE', fg: '#1E2B26', border, radius: 16 }), [0.46, 0.19], [0, 0.12, 0.222]);
    const bottle = grp(b, 0.03, 0.05, 0.0);
    addBottle(bottle, 0, 0, 0, bottleColor, 0.4, 0.095, C.ink, 0.35);
    plane(bottle, signMat(label, { w: 192, h: 112, bg: '#FBF7EE', fg: '#1E2B26', border, radius: 16 }), [0.19, 0.11], [0, 0.14, 0.105]);
    return { g: b, bottle };
  };
  const binA = mkBin(-0.37, 0xdcb25a, 'NaOCl', '#D9A441', C.mustard);
  const binB = mkBin(0.37, 0xd98068, 'HCl', '#D6453D', 0xd6453d);
  tag(stor, 'storage');

  // ── Vault door, decor, Mizou ──────────────────────────────────────────────
  const door = buildDoor(root, 4.65, -4.09, 1.2, 2.18, C.forest, C.brass, { vault: true, openAngle: 0.5 });
  tag(door.group, 'vaultDoor');
  rbox(root, mat(C.brass, { rough: 0.9 }), [1.2, 0.025, 0.42], [4.65, 0.014, -3.66], 0.1, { receive: true });

  // safety shower + eyewash on the west wall
  const shower = grp(root, -6.1, 0, -0.75);
  cyl(shower, mat(0xd9b25a, { rough: 0.32, metal: 0.6 }), 0.042, 0.042, 1.95, [0.02, 0.975, 0]);
  cyl(shower, mat(0xd9b25a, { rough: 0.32, metal: 0.6 }), 0.035, 0.035, 0.32, [0.15, 1.98, 0], { rz: Math.PI / 2 });
  cyl(shower, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.06, 0.17, 0.12, [0.31, 1.9, 0]);
  cyl(shower, mat(0xd9b25a, { rough: 0.32, metal: 0.6 }), 0.014, 0.014, 0.52, [0.12, 1.25, 0.03]);
  tor(shower, mat(C.coral, { rough: 0.5 }), 0.075, 0.018, [0.12, 0.97, 0.03], { ry: 0.4 });
  cyl(shower, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.155, 0.1, 0.08, [0.26, 1.02, 0]);
  cyl(shower, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.025, 0.025, 0.08, [0.26, 1.1, 0.05]);
  cyl(shower, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.025, 0.025, 0.08, [0.26, 1.1, -0.05]);
  const showerSign = grp(shower, 0.05, 2.36, 0);
  showerSign.rotation.y = Math.PI / 2;
  plane(showerSign, signMat('EYEWASH', { w: 256, h: 96, bg: '#2E7D6B', fg: '#FBF7EE', radius: 14 }), [0.62, 0.23], [0, 0, 0.02]);

  const shelfN = grp(root, -5.0, 2.12, -4.06);
  addShelf(root, -5.0, 2.12, -4.06, 1.6, C.woodLight);
  addJar(shelfN, 0, 0.03, 0, C.tealLight, 0.22, 0.08, C.brass);
  addJar(shelfN, 0.34, 0.03, 0, C.mint, 0.2, 0.08, C.woodDark);
  sph(shelfN, glassM, 0.1, [-0.38, 0.13, 0]);
  cyl(shelfN, glassM, 0.03, 0.04, 0.13, [-0.38, 0.27, 0]);
  addPoster(root, -4.95, 1.5, -4.19, 0.78, 0.56, 'CEK LABEL', { w: 256, h: 192, bg: '#FBF7EE', fg: '#1E2B26', border: '#2F746B', sub: 'sebelum mencampur' });

  addPendant(root, -2.1, -1.5, C.teal, 2.5);
  addPendant(root, 1.45, 1.0, C.mustard, 2.62);
  addPlant(root, -5.75, 0, 3.2, 0.95, C.cream);

  const mizou = buildMizou(4.4, 2.2, -0.42);
  root.add(mizou.group);
  tag(mizou.group, 'mizou');

  // ── State sync ────────────────────────────────────────────────────────────
  const sync = (s: GameState): void => {
    const r3 = s.room3;
    bleachShelf.visible = !r3.bleachStored;
    acidShelf.visible = !r3.acidStored;
    unknownShelf.visible = true;
    binA.bottle.visible = r3.bleachStored;
    binB.bottle.visible = r3.acidStored;
    newLabel.visible = r3.leftoverLabeled;
    fanLedMat.color.setHex(r3.ventilationOn ? C.glowGreen : 0xf0a63c);
    door.setOpen(isRoomTargetDone(s, 'room3') && r3.quizPassed);
  };

  const tick = (dt: number, time: number, s: GameState): void => {
    const r3 = s.room3;
    const ty = r3.sash === 'open' ? 1.96 : r3.sash === 'working' ? 1.42 : 0.95;
    const d = ty - sash.position.y;
    if (Math.abs(d) > 0.0008) sash.position.y += d * (1 - Math.exp(-dt * 7));
    sashPane.scale.y = Math.max(0.05, 2.4 - sash.position.y);
    if (r3.ventilationOn) fan.rotation.z -= dt * 9;
    door.tick(dt);
    mizou.update(time);
  };

  const colliders = [
    col(-2.1, -3.72, 1.76, 0.56), // fume hood
    col(1.35, -4.0, 1.16, 0.2), // bottle shelf
    col(-2.2, -0.1, 0.82, 0.57), // mixing bench
    col(-5.72, 1.8, 0.46, 0.6), // labelling bench
    col(3.94, 0.2, 0.24, 0.77), // storage bench
    col(-6.02, -0.75, 0.22, 0.24), // safety shower
    col(-5.75, 3.2, 0.22, 0.22), // plant
    col(4.4, 2.2, 0.36, 0.36), // Mizou
  ];

  return { group: root, colliders, spawn: [0.3, 2.5], sync, tick };
}
