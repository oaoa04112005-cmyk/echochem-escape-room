/** Room 1 — Dapur Indikator: warm kitchen-lab, sage cabinets, terracotta checker floor, coral accents. */
import * as THREE from 'three';
import type { GameState, IndicatorKey } from '../game/types';
import { INDICATOR_STYLE } from '../game/chem';
import {
  C, mat, uniqMat, retint, glow, rbox, cyl, sph, cap, tor, plane, grp, checkerTexture, signMat, softDot, createSteam, col,
} from './kit';
import { buildShell, addRug, addPendant, addPlant, addJar, addCrate, addShelf, addClock, buildDoor } from './props';
import { buildMizou } from './characters';
import { tag, type RoomModule } from './room';

const indicatorHex = (key: IndicatorKey): number => parseInt(INDICATOR_STYLE[key].liquid.slice(1), 16);

export function buildRoom1(): RoomModule {
  const root = new THREE.Group();
  buildShell(root, {
    back: C.wallWarm,
    left: C.wallSage,
    floor: C.cream,
    floorMap: checkerTexture('#E2AC8B', '#F8EEDC', 12, 8),
    skirt: C.cream,
    cap: C.cream,
    base: C.creamDark,
    band: { color: 0xf8f0e2, h: 1.05, trim: C.coral },
  });
  addRug(root, 0.2, 1.5, 3.2, 2.0, C.terracotta, undefined, checkerTexture('#E7B79D', '#F9EEDC', 10, 6));

  // ── West wall: locker, window, shelf ─────────────────────────────────────
  const locker = grp(root, -5.86, 0, -1.15);
  rbox(locker, mat(C.pine, { rough: 0.7 }), [0.56, 2.1, 1.36], [0, 1.05, 0], 0.06, { cast: true });
  rbox(locker, C.ink, [0.5, 0.1, 1.3], [0, 0.05, 0], 0.03);
  rbox(locker, C.cream, [0.6, 0.07, 1.42], [0, 2.135, 0], 0.03);
  rbox(locker, 0x21443c, [0.04, 1.82, 1.22], [0.06, 1.02, 0], 0.02);
  for (let i = 0; i < 3; i++) rbox(locker, C.creamDark, [0.025, 0.035, 0.42], [0.29, 1.96 - i * 0.075, 0], 0.015);

  // coat hanging inside (visible until worn)
  const coatInside = grp(locker, 0.16, 0, 0);
  const coatMat = mat(C.cream, { rough: 0.9 });
  tor(coatInside, mat(C.brass, { rough: 0.35, metal: 0.6 }), 0.055, 0.016, [0, 1.66, 0], { ry: Math.PI / 2 });
  cyl(coatInside, mat(C.brass, { rough: 0.35, metal: 0.6 }), 0.02, 0.02, 0.5, [0, 1.56, 0], { rx: Math.PI / 2 });
  rbox(coatInside, coatMat, [0.16, 0.88, 0.44], [0, 1.1, 0], 0.06, { cast: true });
  rbox(coatInside, coatMat, [0.16, 0.14, 0.62], [0, 1.48, 0], 0.06);
  for (const s of [-1, 1]) rbox(coatInside, coatMat, [0.13, 0.62, 0.13], [0, 1.17, s * 0.33], 0.05);
  rbox(coatInside, C.creamMid, [0.17, 0.09, 0.3], [0, 1.54, 0], 0.04);
  rbox(coatInside, C.creamDark, [0.02, 0.14, 0.15], [0.088, 0.94, 0.1], 0.02);

  const lockerHinge = grp(locker, 0.31, 0, -0.62);
  const doorSlab = grp(lockerHinge, 0, 0, 0.61);
  rbox(doorSlab, mat(0x9dbea8, { rough: 0.65 }), [0.05, 1.8, 1.2], [0, 1.02, 0], 0.035, { cast: true });
  rbox(doorSlab, mat(C.brass, { rough: 0.35, metal: 0.6 }), [0.05, 0.2, 0.05], [0.045, 1.0, 0.46], 0.022);
  rbox(doorSlab, C.cream, [0.02, 0.11, 0.34], [0.032, 1.3, 0], 0.015);
  for (let i = 0; i < 3; i++) rbox(doorSlab, C.creamDark, [0.02, 0.03, 0.42], [0.03, 1.62 - i * 0.07, 0], 0.015);
  tag(locker, 'locker');

  // window with warm light (west wall)
  const win = grp(root, -6.17, 1.86, 0.85);
  win.rotation.y = Math.PI / 2;
  plane(win, glow(0xffe3ae), [1.42, 1.08], [0, 0, 0.02]);
  const frameMat = mat(C.cream, { rough: 0.7 });
  rbox(win, frameMat, [1.62, 0.1, 0.12], [0, 0.59, 0.04], 0.03);
  rbox(win, frameMat, [1.62, 0.1, 0.12], [0, -0.59, 0.04], 0.03);
  rbox(win, frameMat, [0.1, 1.18, 0.12], [-0.76, 0, 0.04], 0.03);
  rbox(win, frameMat, [0.1, 1.18, 0.12], [0.76, 0, 0.04], 0.03);
  rbox(win, frameMat, [0.05, 1.08, 0.06], [0, 0, 0.05], 0.015);
  rbox(win, frameMat, [1.42, 0.05, 0.06], [0, 0, 0.05], 0.015);
  rbox(win, mat(C.woodLight, { rough: 0.6 }), [1.76, 0.08, 0.2], [0, -0.68, 0.1], 0.03);
  cyl(win, mat(C.brass, { rough: 0.35, metal: 0.55 }), 0.025, 0.025, 2.0, [0, 0.68, 0.13], { rz: Math.PI / 2 });
  for (const s of [-1, 1]) rbox(win, mat(C.terracotta, { rough: 0.85 }), [0.26, 1.18, 0.07], [s * 0.82, 0.04, 0.11], 0.05);
  plane(
    root,
    new THREE.MeshBasicMaterial({ map: softDot(), color: 0xffdf9a, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }),
    [3.0, 2.6],
    [-4.9, 0.035, 0.85],
    { rx: -Math.PI / 2 },
  );

  // small shelf near the front of the west wall
  const wallShelf = grp(root, -6.02, 1.5, 2.95);
  wallShelf.rotation.y = Math.PI / 2;
  addShelf(wallShelf, 0, 0, 0, 1.25, C.wood);
  addJar(wallShelf, -0.38, 0.03, 0, C.sage, 0.2, 0.075, C.woodDark);
  addJar(wallShelf, -0.05, 0.03, 0, C.mustard, 0.24, 0.08, C.brass);
  addJar(wallShelf, 0.3, 0.03, 0, C.coral, 0.19, 0.07, C.woodDark);

  // ── Back counter ─────────────────────────────────────────────────────────
  const TOP = 0.94;
  rbox(root, mat(C.sage, { rough: 0.8 }), [7.72, 0.82, 0.74], [-1.44, 0.45, -3.87], 0.04, { cast: true, receive: true });
  rbox(root, C.creamDark, [7.56, 0.1, 0.64], [-1.44, 0.05, -3.9], 0.02);
  rbox(root, mat(C.woodLight, { rough: 0.55 }), [7.9, 0.075, 0.88], [-1.44, TOP - 0.0375, -3.86], 0.035, { cast: true, receive: true });
  for (let i = 0; i < 6; i++) {
    const dx = -5.16 + i * 1.26;
    rbox(root, mat(i % 2 ? 0x9dbfa9 : 0x86a892, { rough: 0.75 }), [1.14, 0.62, 0.035], [dx + 0.57, 0.48, -3.49], 0.035);
    sph(root, mat(C.coral, { rough: 0.5 }), 0.038, [dx + 0.57, 0.66, -3.46]);
  }

  // crate of purple cabbages (x ≈ −4.1)
  const crateG = grp(root, -4.1, TOP, -3.8);
  addCrate(crateG, 0.42, 0, -0.02, 0.66, 0.5, 0.25);
  addCrate(crateG, -0.18, 0, 0.02, 0.66, 0.5, 0.25);
  for (const [x, z, r] of [[-0.2, 0.04, 0.14], [0.2, 0.0, 0.13], [0.02, -0.16, 0.13], [-0.3, -0.14, 0.12]] as const) {
    sph(crateG, mat(C.plum, { flat: true, rough: 0.7 }), r, [x, 0.28, z], { s: [1.05, 0.92, 1] });
  }
  tag(crateG, 'cabbage');
  const whole = grp(root, -4.1, TOP + 0.44, -3.6);
  sph(whole, mat(C.plum, { flat: true, rough: 0.7 }), 0.17, [0, 0, 0], { s: [1.05, 0.94, 1], cast: true });
  sph(whole, mat(C.pine, { flat: true, rough: 0.8 }), 0.15, [0.07, 0.1, 0.02], { s: [1.1, 0.3, 0.8], rz: 0.4, ry: 0.4 });
  sph(whole, mat(C.sage, { flat: true, rough: 0.8 }), 0.12, [-0.07, 0.1, 0.06], { s: [1.0, 0.3, 0.7], rz: -0.5 });
  tag(whole, 'cabbage');

  // cutting board + knife + chopped bowl (x ≈ −2.3)
  const boardG = grp(root, -2.3, TOP, -3.76);
  rbox(boardG, mat(C.woodLight, { rough: 0.6 }), [0.72, 0.05, 0.46], [0, 0.025, 0], 0.03, { cast: true });
  rbox(boardG, mat(C.woodLight, { rough: 0.6 }), [0.2, 0.05, 0.14], [0.43, 0.025, -0.05], 0.03);
  rbox(boardG, mat(C.woodPale, { rough: 0.6 }), [0.52, 0.014, 0.31], [0, 0.056, 0], 0.012);
  const knife = grp(boardG, 0.26, 0.08, -0.07);
  knife.rotation.y = 0.36;
  rbox(knife, mat(C.steel, { rough: 0.22, metal: 0.7 }), [0.36, 0.022, 0.085], [-0.12, 0, 0], 0.012);
  rbox(knife, mat(C.ink, { rough: 0.5 }), [0.16, 0.036, 0.055], [0.13, 0.004, 0], 0.02);
  const bowl = grp(boardG, -0.02, 0.055, 0.02);
  cyl(bowl, mat(C.woodPale, { rough: 0.6 }), 0.19, 0.125, 0.09, [0, 0.045, 0], { cast: true });
  cyl(bowl, mat(C.woodDark, { rough: 0.6 }), 0.2, 0.2, 0.02, [0, 0.092, 0]);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3;
    sph(bowl, mat(C.plum, { flat: true, rough: 0.7 }), 0.05, [Math.cos(a) * 0.075, 0.108, Math.sin(a) * 0.075]);
  }
  sph(bowl, mat(C.plum, { flat: true, rough: 0.7 }), 0.052, [0.01, 0.13, 0]);
  tag(boardG, 'board');

  // stove + pot (x ≈ −0.35)
  const stove = grp(root, -0.35, 0, -3.84);
  rbox(stove, mat(C.charcoal, { rough: 0.55 }), [0.88, 0.075, 0.64], [0, TOP + 0.0375, 0], 0.03, { cast: true });
  rbox(stove, mat(C.steel, { rough: 0.35, metal: 0.5 }), [0.86, 0.03, 0.05], [0, TOP + 0.058, 0.325], 0.015);
  for (const x of [-0.26, 0, 0.26]) cyl(stove, mat(C.ink, { rough: 0.5 }), 0.045, 0.05, 0.05, [x, TOP + 0.06, 0.36], { rx: Math.PI / 2 });
  tor(stove, mat(C.ink, { rough: 0.5 }), 0.3, 0.024, [0, TOP + 0.084, -0.02], { rx: Math.PI / 2 });
  const burner = cyl(stove, glow(0xff9648, 0.95), 0.27, 0.27, 0.014, [0, TOP + 0.084, -0.02]);
  const pot = grp(stove, 0, TOP + 0.065, -0.02);
  cyl(pot, mat(C.coral, { rough: 0.42 }), 0.2, 0.18, 0.25, [0, 0.14, 0], { cast: true });
  cyl(pot, mat(C.coralDark, { rough: 0.45 }), 0.215, 0.205, 0.04, [0, 0.275, 0]);
  tor(pot, mat(C.coralDark, { rough: 0.45 }), 0.205, 0.024, [0, 0.28, 0], { rx: Math.PI / 2 });
  for (const s of [-1, 1]) rbox(pot, mat(C.ink, { rough: 0.5 }), [0.1, 0.04, 0.055], [s * 0.245, 0.23, 0], 0.02);
  rbox(pot, mat(C.ink, { rough: 0.5 }), [0.14, 0.035, 0.05], [0.02, 0.34, -0.02], 0.02, { ry: 0.4 });
  const potLiqMat = uniqMat(C.water, { rough: 0.25, ei: 0.16 });
  const potLiquid = cyl(pot, potLiqMat, 0.178, 0.168, 0.022, [0, 0.262, 0]);
  const steam = createSteam(root, [-0.35, 1.36, -3.86], { count: 7, rise: 0.78, spread: 0.14, size: 0.36, speed: 0.42, opacity: 0.5 });
  tag(stove, 'stove');

  // folded kitchen cloth (x ≈ 1.55)
  const clothPile = grp(root, 1.55, TOP, -3.72);
  rbox(clothPile, C.woodPale, [0.36, 0.06, 0.28], [0, 0.03, 0], 0.025, { cast: true });
  rbox(clothPile, C.cream, [0.32, 0.055, 0.24], [0.01, 0.085, 0], 0.025);
  rbox(clothPile, mat(C.coral, { rough: 0.85 }), [0.33, 0.02, 0.245], [0.01, 0.062, 0], 0.01);
  tag(clothPile, 'cloth');

  // herb pot + wall shelves + utensil rail + clock
  addPlant(root, 0.62, TOP, -3.98, 0.55, C.mustard);
  addShelf(root, -3.05, 1.78, -4.06, 1.62, C.wood);
  addShelf(root, -3.05, 2.28, -4.06, 1.62, C.wood);
  addJar(root, -3.62, 1.81, -4.05, C.mustard, 0.22, 0.08, C.woodDark);
  addJar(root, -3.3, 1.81, -4.05, C.plum, 0.26, 0.075, C.brass);
  addJar(root, -2.97, 1.81, -4.05, C.sage, 0.2, 0.085, C.woodDark);
  addJar(root, -2.62, 1.81, -4.05, C.coral, 0.24, 0.075, C.brass);
  addJar(root, -3.45, 2.31, -4.05, C.amber, 0.22, 0.085, C.woodDark);
  addJar(root, -3.1, 2.31, -4.05, C.tealLight, 0.2, 0.075, C.brass);
  addJar(root, -2.74, 2.31, -4.05, C.teal, 0.24, 0.07, C.woodDark);
  const rail = grp(root, 0.86, 1.98, -4.08);
  cyl(rail, mat(C.brass, { rough: 0.35, metal: 0.6 }), 0.02, 0.02, 0.84, [0, 0, 0], { rz: Math.PI / 2 });
  const steelM = mat(C.steel, { rough: 0.3, metal: 0.5 });
  for (let i = 0; i < 3; i++) {
    const x = -0.28 + i * 0.28;
    cyl(rail, steelM, 0.016, 0.016, 0.28, [x, -0.16, 0.03]);
    if (i === 0) sph(rail, steelM, 0.075, [x, -0.33, 0.03], { s: [1, 0.62, 0.4] });
    else if (i === 1) rbox(rail, steelM, [0.1, 0.16, 0.022], [x, -0.35, 0.03], 0.02);
    else tor(rail, steelM, 0.07, 0.014, [x, -0.37, 0.03]);
  }
  addClock(root, 2.02, 2.46, -4.19, 0.27);

  // ── Waste bench island (x ≈ 3.12, z ≈ −1.05) ─────────────────────────────
  const BX = 3.12;
  const BZ = -1.05;
  const IT = 0.915;
  const island = grp(root, 0, 0, 0);
  rbox(island, mat(C.wood, { rough: 0.7 }), [1.14, 0.84, 1.5], [BX, 0.42, BZ], 0.05, { cast: true, receive: true });
  rbox(island, C.woodDark, [1.06, 0.1, 1.42], [BX, 0.05, BZ], 0.03);
  for (const z of [-1.37, -0.73]) {
    rbox(island, C.cream, [0.035, 0.58, 0.58], [BX - 0.565, 0.47, z], 0.03);
    sph(island, mat(C.coral, { rough: 0.5 }), 0.04, [BX - 0.6, 0.68, z + 0.18]);
  }
  for (const x of [BX - 0.28, BX + 0.28]) rbox(island, C.cream, [0.46, 0.58, 0.035], [x, 0.47, BZ + 0.745], 0.03);
  rbox(island, mat(C.woodLight, { rough: 0.55 }), [1.32, 0.075, 1.68], [BX, IT - 0.0375, BZ], 0.035, { cast: true, receive: true });

  const beaker = grp(island, BX, IT, -1.44);
  const glassM = mat(C.glass, { rough: 0.12, opacity: 0.35 });
  cyl(beaker, glassM, 0.14, 0.125, 0.34, [0, 0.17, 0]);
  const indMat = uniqMat(C.liquidYellow, { rough: 0.25, ei: 0.22 });
  cyl(beaker, indMat, 0.118, 0.108, 0.17, [0, 0.095, 0]);
  cyl(beaker, glassM, 0.146, 0.146, 0.025, [0, 0.335, 0]);
  cap(beaker, mat(C.glass, { rough: 0.12, opacity: 0.5 }), 0.022, 0.3, [0.12, 0.36, 0.02], { rz: -0.35 });
  sph(beaker, mat(C.coral, { rough: 0.5 }), 0.045, [0.185, 0.52, 0.02]);
  sph(beaker, mat(C.ink, { rough: 0.4 }), 0.032, [-0.02, 0.37, 0.02], { s: [1, 0.7, 1] });
  sph(beaker, mat(C.coral, { rough: 0.8 }), 0.07, [-0.12, 0.08, -0.06], { s: [1, 0.45, 0.8] });

  const stand = grp(island, BX + 0.28, IT, -0.66);
  cyl(stand, C.woodDark, 0.022, 0.032, 0.3, [0, 0.15, 0]);
  rbox(stand, C.woodDark, [0.3, 0.04, 0.16], [0, 0.02, 0], 0.02);
  const poster = grp(stand, 0, 0.42, 0);
  poster.rotation.x = -0.16;
  rbox(poster, C.cream, [0.46, 0.36, 0.035], [0, 0, 0], 0.03);
  rbox(poster, mat(C.coral, { rough: 0.6 }), [0.44, 0.085, 0.04], [0, 0.135, 0.002], 0.025);
  plane(poster, signMat('SAFETY', { w: 256, h: 160, bg: 'transparent', transparent: true, fg: '#1E2B26', sub: 'cuci tangan dulu' }), [0.4, 0.25], [0, -0.04, 0.022]);

  const rack = grp(island, BX - 0.28, IT, -0.68);
  rbox(rack, C.wood, [0.38, 0.05, 0.18], [0, 0.025, 0], 0.02);
  rbox(rack, C.wood, [0.38, 0.045, 0.16], [0, 0.17, 0], 0.02);
  cyl(rack, mat(C.plum, { rough: 0.25 }), 0.036, 0.036, 0.2, [-0.11, 0.11, 0]);
  cyl(rack, mat(C.glass, { rough: 0.15, opacity: 0.6 }), 0.036, 0.036, 0.2, [0, 0.11, 0]);
  cyl(rack, mat(C.mustard, { rough: 0.3 }), 0.036, 0.036, 0.2, [0.11, 0.11, 0]);
  tag(island, 'waste');

  // ── Door, door mat, pendants, plant, Mizou ────────────────────────────────
  const door = buildDoor(root, 4.5, -4.09, 1.12, 2.26, C.pine, C.cream, {});
  tag(door.group, 'door');
  rbox(root, mat(C.coral, { rough: 0.95 }), [1.1, 0.025, 0.42], [4.5, 0.014, -3.66], 0.1, { receive: true });

  addPendant(root, -2.55, -1.35, C.coral, 2.55);
  addPendant(root, 1.25, 0.35, C.mustard, 2.62);
  addPlant(root, -5.8, 0, 0.42, 1.0, C.terracotta);

  const mizou = buildMizou(-3.9, 1.9, 0.32);
  root.add(mizou.group);
  tag(mizou.group, 'mizou');

  // ── State sync ────────────────────────────────────────────────────────────
  let lockerOpen = false;
  const sync = (s: GameState): void => {
    const r1 = s.room1;
    lockerOpen = r1.coatWorn;
    coatInside.visible = !r1.coatWorn;
    whole.visible = !r1.cabbageCut && s.hand !== 'cabbage' && !r1.potHasCabbage;
    bowl.visible = r1.cabbageCut && !r1.potHasCabbage && s.hand !== 'choppedCabbage';
    clothPile.visible = s.hand !== 'cloth';
    potLiquid.visible = r1.potHasCabbage || r1.extractReady;
    retint(potLiqMat, r1.extractReady ? C.extract : C.water, r1.extractReady ? 0.3 : 0.16);
    const key = r1.indicatorColorKey;
    retint(indMat, r1.indicatorApplied && key ? indicatorHex(key) : C.liquidYellow, r1.indicatorApplied ? 0.32 : 0.2);
    door.setOpen(r1.wasteDisposed && r1.quizPassed);
  };

  const tick = (dt: number, time: number, s: GameState): void => {
    const r1 = s.room1;
    const target = lockerOpen ? 3.02 : 0;
    const d = target - lockerHinge.rotation.y;
    if (Math.abs(d) > 0.001) lockerHinge.rotation.y += d * (1 - Math.exp(-dt * 6));
    burner.visible = r1.potTemp > 40;
    steam.update(time, r1.potHasCabbage && r1.potTemp > 60 && !r1.extractReady);
    door.tick(dt);
    mizou.update(time);
  };

  const colliders = [
    col(-1.44, -3.87, 3.86, 0.38), // back counter
    col(-5.86, -1.15, 0.36, 0.74), // locker
    col(BX, BZ, 0.6, 0.76), // waste island
    col(-3.9, 1.9, 0.36, 0.36), // Mizou
    col(-5.8, 0.42, 0.22, 0.22), // floor plant
  ];

  return { group: root, colliders, spawn: [0.2, 2.4], sync, tick };
}
