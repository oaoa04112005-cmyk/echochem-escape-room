/** Low-poly student player + Professor Mizou, with equipment, hand items and walk-cycle animation. */
import * as THREE from 'three';
import type { GameState, HandItemId } from '../game/types';
import { C, mat, rbox, box, cyl, sph, cap, cone, tor, grp } from './kit';

const flat = (c: number, rough = 0.8) => mat(c, { flat: true, rough });

function buildHandItem(id: HandItemId): THREE.Group {
  const g = new THREE.Group();
  if (id === 'cabbage') {
    sph(g, flat(C.plum, 0.7), 0.135, [0, 0.0, 0.05], { s: [1.05, 0.95, 1] });
    sph(g, flat(C.pine), 0.13, [0.05, 0.08, 0.03], { s: [1.1, 0.32, 0.8], rz: 0.4, ry: 0.5 });
    sph(g, flat(C.sage), 0.1, [-0.06, 0.07, 0.07], { s: [1.0, 0.3, 0.7], rz: -0.5 });
  } else if (id === 'choppedCabbage') {
    cyl(g, C.woodLight, 0.15, 0.1, 0.09, [0, -0.02, 0.05]);
    cyl(g, C.woodDark, 0.155, 0.155, 0.02, [0, 0.025, 0.05]);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      sph(g, flat(C.plum, 0.7), 0.05, [Math.cos(a) * 0.06, 0.05, 0.05 + Math.sin(a) * 0.06]);
    }
  } else if (id === 'cloth') {
    rbox(g, C.woodPale, [0.22, 0.07, 0.17], [0, 0.0, 0.06], 0.03);
    rbox(g, C.cream, [0.19, 0.05, 0.14], [0, 0.055, 0.06], 0.025);
    rbox(g, C.coral, [0.2, 0.018, 0.145], [0, 0.035, 0.06], 0.01);
  } else if (id === 'oilFiltered') {
    cyl(g, mat(C.amber, { rough: 0.3 }), 0.062, 0.062, 0.17, [0, 0.03, 0.06]);
    cyl(g, mat(C.amber, { rough: 0.3 }), 0.028, 0.062, 0.05, [0, 0.14, 0.06]);
    cyl(g, C.ink, 0.03, 0.03, 0.045, [0, 0.18, 0.06]);
    rbox(g, C.cream, [0.085, 0.07, 0.012], [0, 0.02, 0.124], 0.012);
  } else {
    // naohPortion: white jar with label band
    cyl(g, C.cream, 0.068, 0.068, 0.16, [0, 0.03, 0.06]);
    cyl(g, C.white, 0.074, 0.074, 0.04, [0, 0.125, 0.06]);
    rbox(g, mat(C.mustard, { rough: 0.6 }), [0.09, 0.055, 0.012], [0, 0.03, 0.13], 0.012);
  }
  g.visible = false;
  return g;
}

export const CHOP_TIMING = {
  intro: 0.16,
  count: 4,
  step: 0.21,
  outro: 0.36,
  total: 1.36,
} as const;

export interface PlayerModel {
  group: THREE.Group;
  apply(state: GameState): void;
  playChop(): void;
  update(dt: number, speed: number, time: number): void;
}

export function buildPlayer(): PlayerModel {
  const group = new THREE.Group();
  const body = grp(group);
  const skin = flat(C.skin, 0.75);
  const shoe = mat(C.ink, { rough: 0.7 });

  // legs (pivot at hip)
  const mkLeg = (side: number): THREE.Group => {
    const p = grp(body, side * 0.105, 0.42, 0);
    cap(p, mat(C.pine, { rough: 0.85 }), 0.085, 0.16, [0, -0.17, 0]);
    rbox(p, shoe, [0.15, 0.09, 0.23], [0, -0.365, 0.035], 0.04);
    return p;
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  // torso
  rbox(body, C.cream, [0.4, 0.42, 0.26], [0, 0.645, 0], 0.12, { cast: true });
  rbox(body, C.pine, [0.31, 0.34, 0.05], [0, 0.61, 0.125], 0.04);
  rbox(body, C.woodDark, [0.34, 0.05, 0.06], [0, 0.79, 0.12], 0.02);
  cyl(body, skin, 0.06, 0.065, 0.09, [0, 0.875, 0]);

  // lab coat (toggled by room1.coatWorn)
  const coat = grp(body);
  const coatMat = mat(C.cream, { rough: 0.9 });
  rbox(coat, coatMat, [0.47, 0.52, 0.33], [0, 0.62, 0], 0.12, { cast: true });
  rbox(coat, coatMat, [0.34, 0.09, 0.3], [0, 0.87, 0], 0.05);
  rbox(coat, C.creamDark, [0.022, 0.44, 0.02], [0, 0.62, 0.163], 0.01);
  sph(coat, mat(C.coral, { rough: 0.5 }), 0.026, [-0.09, 0.72, 0.168]);
  sph(coat, mat(C.coral, { rough: 0.5 }), 0.026, [-0.09, 0.58, 0.168]);
  rbox(coat, C.creamDark, [0.16, 0.12, 0.035], [0.13, 0.5, 0.15], 0.02);
  coat.visible = false;

  // head
  const head = grp(body, 0, 1.02, 0);
  sph(head, skin, 0.2, [0, 0, 0], { s: [1, 1.04, 0.95], cast: true });
  sph(head, flat(C.hair, 0.7), 0.21, [0, 0.055, -0.02], { s: [1.02, 0.86, 1.0] });
  sph(head, flat(C.hair, 0.7), 0.1, [0.06, 0.13, 0.12], { s: [1.2, 0.7, 0.8], rz: -0.3 });
  sph(head, C.ink, 0.026, [-0.075, 0.0, 0.178], { s: [0.9, 1.1, 0.6] });
  sph(head, C.ink, 0.026, [0.075, 0.0, 0.178], { s: [0.9, 1.1, 0.6] });
  sph(head, flat(C.skinDeep, 0.7), 0.028, [0, -0.035, 0.192]);
  sph(head, mat(C.coral, { rough: 0.6 }), 0.036, [-0.12, -0.045, 0.15], { s: [1, 0.6, 0.4] });
  sph(head, mat(C.coral, { rough: 0.6 }), 0.036, [0.12, -0.045, 0.15], { s: [1, 0.6, 0.4] });

  // arms (pivot at shoulder)
  const mkArm = (side: number): THREE.Group => {
    const p = grp(body, side * 0.245, 0.8, 0);
    cap(p, mat(C.cream, { rough: 0.85 }), 0.072, 0.14, [0, -0.13, 0]);
    sph(p, skin, 0.066, [0, -0.295, 0]);
    const sleeve = cap(p, coatMat, 0.088, 0.15, [0, -0.14, 0]);
    sleeve.visible = false;
    const glove = sph(p, mat(C.teal, { rough: 0.55 }), 0.078, [0, -0.295, 0.004]);
    glove.visible = false;
    p.userData.sleeve = sleeve;
    p.userData.glove = glove;
    return p;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);
  armL.rotation.z = 0.09;
  armR.rotation.z = -0.09;

  // hand items
  const anchor = grp(armR, 0.05, -0.31, 0.06);
  const items = new Map<HandItemId, THREE.Group>();
  (['cabbage', 'choppedCabbage', 'cloth', 'oilFiltered', 'naohPortion'] as HandItemId[]).forEach((id) => {
    const it = buildHandItem(id);
    anchor.add(it);
    items.set(id, it);
  });

  let carry = false;
  let walk = 0;
  let phase = 0;
  let curHand: HandItemId | null = null;
  let chopT = -1;

  return {
    group,
    apply(state: GameState): void {
      coat.visible = state.room1.coatWorn;
      for (const a of [armL, armR]) {
        (a.userData.sleeve as THREE.Mesh).visible = state.room1.coatWorn;
        (a.userData.glove as THREE.Mesh).visible = state.room2.glovesWorn;
      }
      if (state.hand !== curHand) {
        curHand = state.hand;
        carry = curHand !== null;
        items.forEach((mesh, id) => {
          mesh.visible = id === curHand;
        });
      }
    },
    playChop(): void {
      chopT = 0;
    },
    update(dt: number, speed: number, time: number): void {
      const target = speed > 0.2 ? Math.min(1, speed / 3.2) : 0;
      walk += (target - walk) * Math.min(1, dt * 10);
      phase += dt * (4.5 + speed * 2.2);
      const sw = Math.sin(phase) * 0.72 * walk;

      let armLX = -sw * 0.7;
      let armRX = (carry ? -0.72 : 0) + sw * 0.5;
      let armLZ = 0.09 + walk * 0.03;
      let armRZ = -0.09 - walk * 0.03;
      let bobY = Math.abs(Math.sin(phase)) * 0.04 * walk + Math.sin(time * 2.1) * 0.007;
      let bodyRX = 0.05 * walk;
      let headRX = Math.sin(time * 1.6) * 0.02 - 0.03 * walk;
      let headRZ = Math.sin(phase) * 0.035 * walk;

      if (chopT >= 0) {
        if (speed > 0.45) {
          chopT = -1;
        } else {
          chopT += dt;
          if (chopT >= CHOP_TIMING.total) {
            chopT = -1;
          } else {
            const { intro, count, step, outro } = CHOP_TIMING;
            const chopEnd = intro + count * step;
            let env = 1;
            let swing = 0;
            let impact = 0;
            if (chopT < intro) {
              const u = chopT / intro;
              env = u * u * (3 - 2 * u);
              swing = -0.65 * env;
            } else if (chopT < chopEnd) {
              const u = ((chopT - intro) % step) / step;
              if (u < 0.38) {
                const k = u / 0.38;
                swing = -0.25 - 0.55 * (k * k);
              } else if (u < 0.6) {
                const k = (u - 0.38) / 0.22;
                swing = -0.8 + 0.95 * (k * k * (3 - 2 * k));
                impact = k;
              } else {
                const k = (u - 0.6) / 0.4;
                swing = 0.15 - 0.4 * (1 - (1 - k) * (1 - k));
                impact = Math.max(0, 1 - k * 2.5);
              }
            } else {
              const u = Math.min(1, (chopT - chopEnd) / outro);
              env = 1 - u * u * (3 - 2 * u);
              swing = -0.25 * env;
            }
            armRX = -0.85 * env + swing * 0.85;
            armRZ = -0.09 - 0.08 * env;
            armLX = -0.58 * env - impact * 0.05;
            armLZ = 0.09 + 0.08 * env;
            bodyRX += 0.14 * env + impact * 0.06;
            bobY -= impact * 0.024;
            headRX += 0.24 * env + impact * 0.05;
            headRZ += Math.sin(chopT * 18) * 0.02 * env;
          }
        }
      }

      legL.rotation.x = sw;
      legR.rotation.x = -sw;
      armL.rotation.x = armLX;
      armR.rotation.x = armRX;
      armL.rotation.z = armLZ;
      armR.rotation.z = armRZ;
      body.position.y = bobY;
      body.rotation.x = bodyRX;
      head.rotation.z = headRZ;
      head.rotation.x = headRX;
    },
  };
}

export interface NpcModel {
  group: THREE.Group;
  update(time: number): void;
}

/** Professor Mizou: white coat, grey hair, round glasses, mustard bow tie, clipboard. Faces +z at ry = 0. */
export function buildMizou(x: number, z: number, ry: number): NpcModel {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = ry;
  const skin = flat(C.skin, 0.75);
  const coat = mat(C.cream, { rough: 0.9 });
  const grey = flat(C.hairGrey, 0.7);
  const dark = mat(C.charcoal, { rough: 0.8 });

  // shoes & trousers
  for (const s of [-1, 1]) {
    rbox(group, dark, [0.16, 0.09, 0.24], [s * 0.11, 0.045, 0.03], 0.04);
    rbox(group, dark, [0.16, 0.32, 0.2], [s * 0.105, 0.25, 0], 0.06);
  }
  // coat
  rbox(group, coat, [0.52, 0.68, 0.34], [0, 0.73, 0], 0.13, { cast: true });
  rbox(group, C.creamDark, [0.024, 0.56, 0.02], [0, 0.72, 0.172], 0.01);
  for (const s of [-1, 1]) {
    rbox(group, C.creamMid, [0.11, 0.32, 0.025], [s * 0.075, 0.9, 0.174], 0.02, { rz: s * 0.24 });
  }
  sph(group, mat(C.ink, { rough: 0.5 }), 0.025, [-0.09, 0.72, 0.176]);
  sph(group, mat(C.ink, { rough: 0.5 }), 0.025, [-0.09, 0.6, 0.176]);
  rbox(group, C.creamDark, [0.2, 0.14, 0.03], [-0.16, 0.55, 0.15], 0.03);

  // bow tie
  cone(group, mat(C.mustard, { rough: 0.6, flat: true }), 0.06, 0.11, [-0.075, 1.085, 0.185], { rz: Math.PI / 2 });
  cone(group, mat(C.mustard, { rough: 0.6, flat: true }), 0.06, 0.11, [0.075, 1.085, 0.185], { rz: -Math.PI / 2 });
  sph(group, mat(C.coral, { rough: 0.6 }), 0.035, [0, 1.085, 0.19]);

  // head
  const head = grp(group, 0, 1.22, 0);
  sph(head, skin, 0.19, [0, 0, 0], { s: [1, 1.04, 0.95], cast: true });
  sph(head, grey, 0.195, [0, 0.055, -0.035], { s: [1.04, 0.8, 1.0] });
  sph(head, grey, 0.085, [-0.16, 0.0, -0.01], { s: [0.8, 1, 0.9] });
  sph(head, grey, 0.085, [0.16, 0.0, -0.01], { s: [0.8, 1, 0.9] });
  sph(head, grey, 0.1, [0.0, -0.05, -0.14], { s: [1.5, 0.8, 0.6] });
  // moustache
  sph(head, grey, 0.045, [-0.045, -0.055, 0.168], { s: [1.1, 0.55, 0.5] });
  sph(head, grey, 0.045, [0.045, -0.055, 0.168], { s: [1.1, 0.55, 0.5] });
  sph(head, flat(C.skinDeep, 0.7), 0.032, [0, -0.015, 0.185]);
  sph(head, C.ink, 0.024, [-0.075, 0.02, 0.168]);
  sph(head, C.ink, 0.024, [0.075, 0.02, 0.168]);
  // round glasses
  const rim = mat(C.ink, { rough: 0.4 });
  tor(head, rim, 0.058, 0.012, [-0.075, 0.02, 0.182]);
  tor(head, rim, 0.058, 0.012, [0.075, 0.02, 0.182]);
  box(head, rim, [0.05, 0.014, 0.014], [0, 0.025, 0.182]);
  for (const s of [-1, 1]) {
    box(head, rim, [0.02, 0.014, 0.14], [s * 0.135, 0.025, 0.115]);
    sph(head, mat(C.coral, { rough: 0.6 }), 0.034, [s * 0.115, -0.05, 0.148], { s: [1, 0.6, 0.4] });
  }

  // right arm resting
  const armR = grp(group, 0.3, 0.98, 0);
  cap(armR, coat, 0.082, 0.2, [0, -0.15, 0]);
  sph(armR, skin, 0.068, [0, -0.33, 0]);
  armR.rotation.z = -0.12;
  // left arm holding a clipboard
  const armL = grp(group, -0.3, 0.98, 0);
  armL.rotation.x = -0.55;
  armL.rotation.z = 0.16;
  cap(armL, coat, 0.082, 0.2, [0, -0.15, 0]);
  sph(armL, skin, 0.068, [0, -0.33, 0.01]);
  const board = grp(armL, 0.02, -0.36, 0.09);
  board.rotation.x = 0.75;
  rbox(board, mat(C.wood, { rough: 0.6 }), [0.3, 0.4, 0.03], [0, 0, 0], 0.03);
  rbox(board, C.cream, [0.24, 0.32, 0.015], [0, -0.015, 0.022], 0.012);
  rbox(board, mat(C.brass, { rough: 0.35, metal: 0.6 }), [0.12, 0.05, 0.03], [0, 0.18, 0.025], 0.015);
  for (let i = 0; i < 3; i++) rbox(board, C.ink, [0.16 - i * 0.04, 0.018, 0.012], [0.01, 0.07 - i * 0.07, 0.034], 0.006);

  const seed = x * 0.73 + z * 1.37;
  return {
    group,
    update(time: number): void {
      group.rotation.z = Math.sin(time * 1.15 + seed) * 0.022;
      group.position.y = Math.sin(time * 1.7 + seed) * 0.012;
      head.rotation.y = Math.sin(time * 0.65 + seed * 1.7) * 0.14;
      head.rotation.z = Math.sin(time * 1.15 + seed + 0.6) * 0.04;
      armR.rotation.x = -0.25 + Math.sin(time * 1.4 + seed) * 0.06;
      armL.rotation.x = -0.55 + Math.sin(time * 1.4 + seed + 1.2) * 0.035;
    },
  };
}
