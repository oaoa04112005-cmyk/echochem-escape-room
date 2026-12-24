/** Room 2 — Bekas Minyak Jelantah: amber/wood workshop, teal cabinets, copper & amber accents. */
import * as THREE from 'three';
import type { GameState } from '../game/types';
import {
  C, mat, uniqMat, retint, glow, rbox, cyl, sph, cap, cone, tor, plane, grp, plankTexture, signMat, canvasTextures, createSteam, col,
} from './kit';
import { buildShell, addRug, addPendant, addPlant, addJar, addBottle, addCrate, addShelf, addPoster, addTowel, addSinkTop, buildDoor } from './props';
import { buildMizou } from './characters';
import { tag, type RoomModule } from './room';

export function buildRoom2(): RoomModule {
  const root = new THREE.Group();
  buildShell(root, {
    back: 0xf2e3c8,
    left: 0x8db5a9,
    floor: C.wood,
    floorMap: plankTexture('#c9976a', '#b9825a'),
    skirt: 0xeadcc2,
    cap: C.cream,
    base: C.creamDark,
    band: { color: 0xc98f62, h: 1.0, trim: C.woodPale },
  });
  addRug(root, -0.1, 1.2, 3.4, 2.0, C.woodDark, C.amber);

  const TOP = 0.94;
  const TEAL = 0x2e6f66;
  const TEAL_L = 0x3b8479;

  // ── Back counter row (x −5.3 … 3.85) ──────────────────────────────────────
  rbox(root, mat(TEAL, { rough: 0.75 }), [9.15, 0.82, 0.74], [-0.725, 0.45, -3.87], 0.04, { cast: true, receive: true });
  rbox(root, 0x1f3b36, [8.98, 0.1, 0.64], [-0.725, 0.05, -3.9], 0.02);
  rbox(root, mat(0xcfa070, { rough: 0.55 }), [9.34, 0.075, 0.88], [-0.725, TOP - 0.0375, -3.86], 0.035, { cast: true, receive: true });
  for (let i = 0; i < 7; i++) {
    const dx = -5.0 + i * 1.3;
    rbox(root, mat(i % 2 ? TEAL_L : 0x2a655d, { rough: 0.7 }), [1.18, 0.62, 0.035], [dx + 0.59, 0.48, -3.49], 0.035);
    rbox(root, mat(C.brass, { rough: 0.35, metal: 0.6 }), [0.2, 0.035, 0.04], [dx + 0.59, 0.68, -3.46], 0.015);
  }

  // 1) glove box (x ≈ −4.75)
  const gloveG = grp(root, -4.75, TOP, -3.82);
  rbox(gloveG, C.cream, [0.58, 0.26, 0.44], [0, 0.13, 0], 0.05, { cast: true });
  rbox(gloveG, mat(C.coral, { rough: 0.6 }), [0.59, 0.07, 0.45], [0, 0.2, 0], 0.03);
  plane(gloveG, signMat('GLOVES', { w: 256, h: 96, bg: '#2E6F66', fg: '#FBF7EE', radius: 18 }), [0.36, 0.13], [0, 0.09, 0.223]);
  cap(gloveG, mat(C.tealLight, { rough: 0.7 }), 0.05, 0.11, [-0.11, 0.15, 0.02], { rz: 0.7 });
  cap(gloveG, mat(C.tealLight, { rough: 0.7 }), 0.05, 0.11, [0.1, 0.16, -0.04], { rz: -0.5 });
  const lid = grp(gloveG, 0, 0.27, -0.22);
  rbox(lid, mat(C.teal, { rough: 0.7 }), [0.6, 0.055, 0.46], [0, 0.02, 0.22], 0.03, { cast: true });
  rbox(lid, mat(C.brass, { rough: 0.35, metal: 0.6 }), [0.14, 0.04, 0.05], [0, 0.03, 0.43], 0.015);
  tag(gloveG, 'gloves');

  // 2) filter station (x ≈ −2.95)
  const filterG = grp(root, -2.95, TOP, -3.82);
  rbox(filterG, mat(C.charcoal, { rough: 0.55 }), [0.58, 0.09, 0.46], [-0.02, 0.045, 0], 0.03, { cast: true });
  cyl(filterG, mat(C.ink, { rough: 0.5 }), 0.04, 0.045, 0.04, [0.16, 0.055, 0.23], { rx: Math.PI / 2 });
  const heatGlow = cyl(filterG, glow(0xff8440, 0.95), 0.25, 0.25, 0.014, [-0.04, 0.101, -0.02]);
  cyl(filterG, mat(C.charcoal, { rough: 0.5 }), 0.27, 0.22, 0.11, [-0.04, 0.175, -0.02], { cast: true });
  tor(filterG, mat(C.slate, { rough: 0.4, metal: 0.4 }), 0.27, 0.022, [-0.04, 0.23, -0.02], { rx: Math.PI / 2 });
  const oilMat = uniqMat(0xb97a26, { rough: 0.25, ei: 0.18 });
  const oilSurf = cyl(filterG, oilMat, 0.235, 0.235, 0.022, [-0.04, 0.226, -0.02]);
  // strainer resting on the pan
  cyl(filterG, mat(C.steel, { rough: 0.35, metal: 0.5 }), 0.13, 0.13, 0.012, [0.06, 0.252, 0.08], { rx: 0.25 });
  cyl(filterG, mat(C.woodDark, { rough: 0.6 }), 0.016, 0.016, 0.24, [0.27, 0.3, 0.14], { rz: -0.9, rx: 0.2 });
  // funnel + receiving bottle + ring stand
  const funnel = grp(filterG, 0.3, 0, 0.02);
  cone(funnel, mat(C.glass, { rough: 0.15, opacity: 0.45 }), 0.15, 0.16, [0, 0.43, 0], {}, true);
  cyl(funnel, mat(C.glass, { rough: 0.15, opacity: 0.45 }), 0.028, 0.035, 0.18, [0, 0.27, 0]);
  addBottle(funnel, 0, 0.0, 0, C.amber, 0.22, 0.065, C.ink, 0.3);
  cyl(filterG, mat(C.steel, { rough: 0.35, metal: 0.5 }), 0.016, 0.016, 0.62, [0.53, 0.31, 0.02]);
  rbox(filterG, C.woodDark, [0.24, 0.04, 0.2], [0.53, 0.02, 0.02], 0.02);
  rbox(filterG, mat(C.steel, { rough: 0.35, metal: 0.5 }), [0.16, 0.03, 0.05], [0.46, 0.35, 0.02], 0.015);
  tag(filterG, 'filter');

  // 3) digital scale (x ≈ −0.95) with a live CanvasTexture readout
  const scaleG = grp(root, -0.95, TOP, -3.8);
  rbox(scaleG, C.cream, [0.46, 0.085, 0.38], [0, 0.043, 0], 0.035, { cast: true });
  rbox(scaleG, mat(C.steel, { rough: 0.3, metal: 0.55 }), [0.36, 0.022, 0.26], [0, 0.095, -0.045], 0.02);
  sph(scaleG, mat(C.coral, { rough: 0.5 }), 0.03, [-0.17, 0.045, 0.192]);
  const disp = grp(scaleG, 0, 0.135, 0.165);
  disp.rotation.x = -0.62;
  rbox(disp, mat(C.charcoal, { rough: 0.5 }), [0.4, 0.16, 0.035], [0, 0, -0.01], 0.02);
  const ro = canvasTextures(256, 64);
  const roMat = new THREE.MeshBasicMaterial({ map: ro.texture, toneMapped: false });
  plane(disp, roMat, [0.34, 0.09], [0, 0, 0.01]);
  const drawRO = (text: string): void => {
    const ctx = ro.ctx;
    if (!ctx) return;
    ctx.fillStyle = '#13201d';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ffd98f';
    ctx.font = '800 42px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 35);
    ro.texture.needsUpdate = true;
  };
  drawRO('0.0 g');
  const scaleBowl = grp(scaleG, 0, 0.106, -0.045);
  cyl(scaleBowl, C.cream, 0.16, 0.11, 0.085, [0, 0.045, 0], { cast: true });
  cyl(scaleBowl, C.creamDark, 0.165, 0.165, 0.02, [0, 0.085, 0]);
  const scaleOil = cyl(scaleG, uniqMat(C.amber, { rough: 0.28, ei: 0.2 }), 0.14, 0.13, 0.02, [0, 0.196, -0.045]);
  const scalePaper = grp(scaleG, 0, 0.106, -0.045);
  rbox(scalePaper, C.white, [0.24, 0.012, 0.24], [0, 0.008, 0], 0.015);
  const naohMound = grp(scalePaper, 0, 0.014, 0);
  sph(naohMound, C.cream, 0.075, [0, 0.02, 0], { s: [1, 0.55, 1] });
  sph(naohMound, C.white, 0.05, [0.04, 0.03, 0.02], { s: [1, 0.6, 1] });
  tag(scaleG, 'scale');

  // 4) lye dissolving bench (x ≈ 1.05)
  const lyeG = grp(root, 1.05, TOP, -3.82);
  const glassM = mat(C.glass, { rough: 0.12, opacity: 0.35 });
  cyl(lyeG, glassM, 0.14, 0.125, 0.32, [0, 0.16, -0.02]);
  const lyeLiqMat = uniqMat(0xcbe6f0, { rough: 0.25, ei: 0.16 });
  cyl(lyeG, lyeLiqMat, 0.12, 0.11, 0.17, [0, 0.09, -0.02]);
  cyl(lyeG, glassM, 0.146, 0.146, 0.025, [0, 0.315, -0.02]);
  rbox(lyeG, C.cream, [0.17, 0.055, 0.014], [0, 0.1, 0.13], 0.012);
  cap(lyeG, mat(C.glass, { rough: 0.12, opacity: 0.5 }), 0.014, 0.34, [0.1, 0.21, 0.04], { rz: -0.32 });
  const naohJar = grp(lyeG, -0.3, 0, 0.04);
  cyl(naohJar, C.cream, 0.078, 0.078, 0.16, [0, 0.08, 0], { cast: true });
  cyl(naohJar, C.white, 0.084, 0.084, 0.05, [0, 0.185, 0]);
  rbox(naohJar, mat(C.mustard, { rough: 0.6 }), [0.1, 0.06, 0.014], [0, 0.08, 0.08], 0.012);
  tag(lyeG, 'lyeBench');

  // 5) soap hotplate (x ≈ 2.95)
  const hpG = grp(root, 2.95, TOP, -3.82);
  rbox(hpG, mat(C.charcoal, { rough: 0.55 }), [0.64, 0.09, 0.5], [0, 0.045, 0], 0.03, { cast: true });
  cyl(hpG, mat(C.slate, { rough: 0.45, metal: 0.3 }), 0.25, 0.25, 0.02, [0, 0.098, -0.02]);
  const burnerGlow = cyl(hpG, glow(0xff7a3c, 0.95), 0.235, 0.235, 0.014, [0, 0.112, -0.02]);
  cyl(hpG, mat(C.brass, { rough: 0.35, metal: 0.6 }), 0.045, 0.05, 0.045, [0.2, 0.055, 0.25], { rx: Math.PI / 2 });
  const pot = grp(hpG, 0, 0.138, -0.02);
  cyl(pot, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.21, 0.2, 0.2, [0, 0.1, 0], { cast: true });
  tor(pot, mat(C.steel, { rough: 0.3, metal: 0.55 }), 0.21, 0.022, [0, 0.2, 0], { rx: Math.PI / 2 });
  for (const s of [-1, 1]) rbox(pot, mat(C.ink, { rough: 0.5 }), [0.1, 0.04, 0.055], [s * 0.245, 0.16, 0], 0.02);
  const soapMat = uniqMat(0xe3b66a, { rough: 0.35, ei: 0.14 });
  const potContent = cyl(pot, soapMat, 0.19, 0.185, 0.022, [0, 0.192, 0]);
  const foam = grp(pot, 0, 0.2, 0);
  for (const [x, z, r] of [[-0.08, 0.02, 0.07], [0.07, -0.04, 0.06], [0.03, 0.08, 0.055], [-0.02, -0.09, 0.05]] as const) {
    sph(foam, C.cream, r, [x, 0.01, z], { s: [1, 0.6, 1] });
  }
  const steam = createSteam(root, [2.95, TOP + 0.42, -3.84], { count: 7, rise: 0.72, spread: 0.15, size: 0.34, speed: 0.45, opacity: 0.48 });
  tag(hpG, 'hotplate');

  // ── West wall: sink, towel, panel, pipes ──────────────────────────────────
  const sinkG = grp(root, 0, 0, 0);
  rbox(sinkG, mat(TEAL, { rough: 0.75 }), [0.86, 0.8, 1.16], [-5.7, 0.44, -1.0], 0.04, { cast: true, receive: true });
  rbox(sinkG, mat(C.woodLight, { rough: 0.55 }), [0.96, 0.07, 1.28], [-5.69, 0.88, -1.0], 0.035, { cast: true, receive: true });
  rbox(sinkG, 0x1f3b36, [0.78, 0.1, 1.08], [-5.7, 0.05, -1.0], 0.02);
  for (const z of [-1.3, -0.7]) {
    rbox(sinkG, mat(TEAL_L, { rough: 0.7 }), [0.035, 0.54, 0.5], [-5.255, 0.42, z], 0.03);
    rbox(sinkG, mat(C.brass, { rough: 0.35, metal: 0.6 }), [0.04, 0.035, 0.18], [-5.225, 0.62, z], 0.015);
  }
  addSinkTop(sinkG, -5.7, 0.915, -1.0, 0.62, 0.78, Math.PI / 2);
  addTowel(sinkG, -5.22, 0.62, -0.66, C.mustard, 0.3, 0.42, Math.PI / 2);
  tag(sinkG, 'sink');

  const panelG = grp(root, -6.17, 1.92, 1.6);
  panelG.rotation.y = Math.PI / 2;
  rbox(panelG, mat(0xdfe4df, { rough: 0.5 }), [0.64, 0.82, 0.15], [0, 0, 0.075], 0.04, { cast: true });
  rbox(panelG, mat(C.greyLight, { rough: 0.5 }), [0.54, 0.7, 0.035], [0, 0, 0.16], 0.03);
  for (let i = 0; i < 3; i++) rbox(panelG, C.ink, [0.22, 0.045, 0.02], [-0.11, 0.22 - i * 0.17, 0.182], 0.01);
  const ledMat = new THREE.MeshBasicMaterial({ color: C.glowGreen, toneMapped: false });
  sph(panelG, ledMat, 0.052, [0.17, 0.25, 0.175]);
  const lever = grp(panelG, 0.17, 0.06, 0.19);
  rbox(lever, mat(C.ink, { rough: 0.5 }), [0.075, 0.22, 0.06], [0, 0, 0], 0.025);
  rbox(lever, mat(C.coral, { rough: 0.5 }), [0.11, 0.07, 0.075], [0, 0.1, 0.01], 0.03);
  tag(panelG, 'panel');
  const copper = mat(C.copper, { rough: 0.35, metal: 0.55 });
  cyl(root, copper, 0.045, 0.045, 0.85, [-6.14, 2.72, 1.82]);
  cyl(root, copper, 0.04, 0.04, 2.9, [-6.14, 1.5, 0.38], { rx: Math.PI / 2 });
  cyl(root, copper, 0.045, 0.045, 3.1, [-6.14, 1.55, -2.55]);
  cyl(root, mat(C.brass, { rough: 0.35, metal: 0.6 }), 0.07, 0.07, 0.08, [-6.14, 1.5, -2.55], { s: [1, 1, 1] });

  // ── Door, curing rack, crates, decor ──────────────────────────────────────
  const door = buildDoor(root, 4.85, -4.09, 1.12, 2.26, 0x2e6f66, C.woodPale, {});
  tag(door.group, 'door');
  rbox(root, mat(C.amber, { rough: 0.95 }), [1.1, 0.025, 0.42], [4.85, 0.014, -3.66], 0.1, { receive: true });

  const cure = grp(root, 5.68, 0, -1.2);
  const woodM = mat(C.woodDark, { rough: 0.7 });
  for (const [x, z] of [[-0.29, -0.94], [0.29, -0.94], [-0.29, 0.94], [0.29, 0.94]] as const) {
    cyl(cure, woodM, 0.04, 0.04, 1.18, [x, 0.59, z], { cast: true });
  }
  for (const y of [0.42, 0.8, 1.18]) rbox(cure, mat(C.woodLight, { rough: 0.6 }), [0.68, 0.045, 1.96], [0, y, 0], 0.03, { cast: true, receive: true });
  for (let i = 0; i < 4; i++) {
    rbox(cure, mat(i === 2 ? C.mustard : C.soapCream, { rough: 0.65 }), [0.32, 0.075, 0.2], [0.02, 0.85, -0.72 + i * 0.42], 0.035, { ry: i % 2 ? 0.12 : -0.08 });
    rbox(cure, C.soapCream, [0.3, 0.07, 0.19], [-0.02, 0.47, -0.72 + i * 0.42], 0.035, { ry: i % 2 ? -0.1 : 0.1 });
  }
  addBottle(cure, -0.12, 1.21, -0.6, C.amber, 0.3, 0.07, C.ink, 0.3);
  addJar(cure, 0.14, 1.21, -0.1, C.cream, 0.18, 0.09, C.woodDark);
  addJar(cure, -0.1, 1.21, 0.45, C.mustard, 0.22, 0.08, C.brass);

  const crates = grp(root, -5.35, 0, 3.1);
  addCrate(crates, 0.08, 0, -0.08, 0.82, 0.62, 0.44, C.wood);
  addCrate(crates, 0.62, 0, 0.22, 0.58, 0.5, 0.3, C.woodLight);
  addBottle(crates, 0.02, 0.44, -0.2, C.amber, 0.34, 0.085, C.ink, 0.3);
  addBottle(crates, 0.22, 0.44, 0.06, C.amber, 0.3, 0.075, C.ink, 0.3);
  addBottle(crates, 0.6, 0.3, 0.22, C.amber, 0.3, 0.08, C.ink, 0.3);

  addShelf(root, 2.0, 2.46, -4.06, 2.2, C.woodLight);
  addBottle(root, 1.3, 2.49, -4.05, C.amber, 0.32, 0.075, C.ink, 0.3);
  addBottle(root, 1.6, 2.49, -4.05, C.amber, 0.28, 0.07, C.ink, 0.3);
  addJar(root, 1.95, 2.49, -4.05, C.cream, 0.2, 0.085, C.brass);
  addJar(root, 2.3, 2.49, -4.05, C.mustard, 0.24, 0.08, C.woodDark);
  addBottle(root, 2.65, 2.49, -4.05, C.glassDark, 0.3, 0.065, C.ink, 0.3);
  addPoster(root, 3.62, 2.32, -4.19, 0.72, 0.54, 'APD', { w: 256, h: 192, bg: '#FBF7EE', fg: '#1E2B26', border: '#E9B44C', sub: 'sarung tangan' });

  const shelfW = grp(root, -6.04, 2.12, -1.0);
  shelfW.rotation.y = Math.PI / 2;
  addShelf(shelfW, 0, 0, 0, 1.8, C.woodLight);
  addBottle(shelfW, -0.62, 0.03, 0, C.amber, 0.32, 0.08, C.ink, 0.3);
  addBottle(shelfW, -0.3, 0.03, 0, C.amber, 0.28, 0.07, C.ink, 0.3);
  addJar(shelfW, 0.05, 0.03, 0, C.cream, 0.22, 0.085, C.brass);
  addBottle(shelfW, 0.42, 0.03, 0, C.copper, 0.3, 0.075, C.ink, 0.35);
  addJar(shelfW, 0.72, 0.03, 0, C.amber, 0.2, 0.07, C.woodDark);

  addPendant(root, -2.4, -1.35, C.copper, 2.55);
  addPendant(root, 1.5, 0.3, C.amber, 2.62);
  addPlant(root, 5.62, 0, 3.25, 0.95, C.woodLight);

  const mizou = buildMizou(4.3, 2.0, -0.36);
  root.add(mizou.group);
  tag(mizou.group, 'mizou');

  // ── State sync ────────────────────────────────────────────────────────────
  let lastReadout = '';
  let lidTarget = 0;
  const sync = (s: GameState): void => {
    const r2 = s.room2;
    lidTarget = r2.glovesWorn ? -1.95 : 0;
    oilSurf.visible = !r2.oilFiltered;
    potContent.visible = r2.mixed || r2.soapDone;
    retint(soapMat, r2.soapDone ? C.soapCream : 0xe3b66a, r2.soapDone ? 0.3 : 0.12);
    foam.visible = r2.soapDone;
    naohJar.visible = r2.naohWeighed && !r2.naohDissolved && s.hand !== 'naohPortion';
    retint(lyeLiqMat, r2.naohDissolved ? 0xe4eff0 : 0xcbe6f0, 0.18);
    scaleBowl.visible = !r2.naohTared && (r2.tareDone || r2.oilWeighed) && !r2.naohWeighed;
    scaleOil.visible = r2.oilWeighed && !r2.naohTared && !r2.naohWeighed;
    scalePaper.visible = (r2.oilWeighed && r2.naohTared && !r2.naohWeighed) || r2.naohWeighed;
    naohMound.visible = r2.naohWeighed;
    const reading = r2.naohWeighed && r2.naohMass !== null
      ? r2.naohMass
      : r2.oilWeighed && r2.oilMass !== null
        ? (r2.naohTared ? 0 : r2.oilMass)
        : r2.tareDone ? 0 : 52;
    const text = `${reading.toFixed(1)} g`;
    if (text !== lastReadout) {
      lastReadout = text;
      drawRO(text);
    }
    ledMat.color.setHex(r2.breakerTripped ? C.glowRed : C.glowGreen);
    door.setOpen(r2.soapDone && r2.quizPassed);
  };

  const tick = (dt: number, time: number, s: GameState): void => {
    const r2 = s.room2;
    const d = lidTarget - lid.rotation.x;
    if (Math.abs(d) > 0.001) lid.rotation.x += d * (1 - Math.exp(-dt * 9));
    heatGlow.visible = r2.oilTemp > 60 && !r2.oilFiltered;
    burnerGlow.visible = r2.mixed && !r2.breakerTripped;
    lever.position.y += ((r2.breakerTripped ? 0.0 : 0.12) - lever.position.y) * (1 - Math.exp(-dt * 10));
    steam.update(time, r2.mixed && r2.soapTemp > 40);
    door.tick(dt);
    mizou.update(time);
  };

  const colliders = [
    col(-0.725, -3.87, 4.63, 0.38), // back counter row
    col(-5.7, -1.0, 0.48, 0.65), // sink unit
    col(-6.0, 1.6, 0.22, 0.4), // electrical panel
    col(5.68, -1.2, 0.36, 1.02), // curing rack
    col(-5.35, 3.12, 0.56, 0.46), // crates
    col(5.62, 3.25, 0.22, 0.22), // plant
    col(4.3, 2.0, 0.36, 0.36), // Mizou
  ];

  return { group: root, colliders, spawn: [0.0, 2.3], sync, tick };
}
