/** 3D diorama world: renderer, rooms, player controls, DOM station labels and state-driven visuals. */
import './world.css';
import * as THREE from 'three';
import type { GameStore, StoreEvent } from '../game/state';
import { STATIONS } from '../game/content';
import { getStationStatus } from '../game/status';
import { tr, trh } from '../game/i18n';
import type { GameState, RoomId, StationDef } from '../game/types';
import { buildPlayer } from './characters';
import { buildRoom1 } from './room1';
import { buildRoom2 } from './room2';
import { buildRoom3 } from './room3';
import { buildVault } from './vault';
import type { RoomModule } from './room';

export interface WorldCallbacks {
  /** Player activated a station (label/mesh tap after walking, E key nearby, or approachStation). */
  onStationInteract: (stationId: string) => void;
  /** Nearest interactable within reach changed; drives the HUD Interact button. null = none. */
  onNearbyStationChange?: (stationId: string | null) => void;
}

export interface EscapeWorldOptions {
  canvas: HTMLCanvasElement;
  labelsLayer: HTMLElement;
  store: GameStore;
  callbacks: WorldCallbacks;
}

export type MoveDirection = 'up' | 'down' | 'left' | 'right';

const ROOM_IDS: RoomId[] = ['room1', 'room2', 'room3', 'vault'];
const DIRS: MoveDirection[] = ['up', 'down', 'left', 'right'];
const KEY_DIR: Record<string, MoveDirection> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};
const STATUS_CLASSES = ['is-done', 'is-next', 'is-available', 'is-locked', 'is-alert'];

const PLAYER_R = 0.32;
const SPEED = 3.8;
const NEARBY_FACTOR = 0.85;
const MIN_X = -5.88;
const MAX_X = 5.88;
const MIN_Z = -3.86;
const MAX_Z = 3.85;
const SPAWN_FACING = Math.PI; // faces −z
const WALK_TIMEOUT = 6;
const TAP_SLOP = 12;

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

const isTypingTarget = (t: EventTarget | null): boolean => {
  if (!(t instanceof HTMLElement)) return false;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
};
const isControlTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.getAttribute('role') === 'button');

interface LabelView {
  def: StationDef;
  el: HTMLButtonElement;
  anchor: THREE.Vector3;
  status: string;
  w: number;
  h: number;
  shown: boolean;
}

interface WalkTarget {
  x: number;
  z: number;
  station: string | null;
  elapsed: number;
  stuck: number;
}

interface Rect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export class EscapeWorld {
  private readonly canvas: HTMLCanvasElement;
  private readonly labelsLayer: HTMLElement;
  private readonly store: GameStore;
  private readonly callbacks: WorldCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly rooms: Record<RoomId, RoomModule>;
  private readonly player: ReturnType<typeof buildPlayer>;
  private readonly unsubscribe: () => void;
  private readonly resizeObs: ResizeObserver | null;

  private room: RoomId;
  private px = 0;
  private pz = 0;
  private facing = SPAWN_FACING;
  private facingGoal = SPAWN_FACING;
  private curSpeed = 0;

  private readonly keys = new Set<MoveDirection>();
  private readonly dpad: Record<MoveDirection, boolean> = { up: false, down: false, left: false, right: false };
  private target: WalkTarget | null = null;
  private inputEnabled = true;
  private nearby: string | null = null;

  private labels: LabelView[] = [];
  private readonly placed: Rect[] = [];

  private running = false;
  private raf = 0;
  private last = 0;
  private time = 0;
  private snapCam = true;

  private camX = 0;
  private camY = 9.8;
  private camZ = 9.6;
  private lookX = 0;
  private lookY = 0.4;
  private lookZ = 0;
  private camFov = 44;

  private viewW = 1;
  private viewH = 1;

  private tapId = -1;
  private tapX = 0;
  private tapY = 0;
  private tapMoved = false;
  private prevCabbageCut = false;
  private syncedOnce = false;

  // reused per frame (no per-frame allocations)
  private readonly v3 = new THREE.Vector3();
  private readonly ndc = new THREE.Vector2();
  private readonly raycaster = new THREE.Raycaster();
  private readonly ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(options: EscapeWorldOptions) {
    this.canvas = options.canvas;
    this.labelsLayer = options.labelsLayer;
    this.store = options.store;
    this.callbacks = options.callbacks;

    // Throws naturally when WebGL is unavailable (App shows its fallback).
    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 70);

    // ── Lights: hemisphere + low ambient + one shadowed key light (+ shadowless cool fill)
    this.scene.add(new THREE.HemisphereLight(0xfff3df, 0x9b8c78, 1.1));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const key = new THREE.DirectionalLight(0xfff0d2, 2.15);
    key.position.set(5.5, 11.5, 7.5);
    key.target.position.set(-0.4, 0, -0.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -9.5;
    key.shadow.camera.right = 9.5;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 32;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    this.scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xdde8ff, 0.32);
    fill.position.set(-7, 6, 6);
    this.scene.add(fill);

    // ── Rooms (built once, toggled on room change)
    this.rooms = { room1: buildRoom1(), room2: buildRoom2(), room3: buildRoom3(), vault: buildVault() };
    for (const id of ROOM_IDS) {
      const r = this.rooms[id];
      r.group.visible = false;
      this.scene.add(r.group);
    }

    // ── Player (shared across rooms)
    this.player = buildPlayer();
    this.player.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !(m.material as THREE.Material).transparent) m.castShadow = true;
    });
    this.scene.add(this.player.group);

    this.room = this.store.state.room;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.style.touchAction = 'none';
    this.resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null;
    this.resizeObs?.observe(this.canvas);
    this.unsubscribe = this.store.subscribe((state, ev) => this.onStore(state, ev));

    this.resize();
    this.enterRoom(this.room);
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  start(): void {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.resizeObs?.disconnect();
    this.unsubscribe();
    for (const l of this.labels) l.el.remove();
    this.labels = [];
    this.placed.length = 0;
    this.renderer.dispose();
  }

  setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.target = null;
      this.keys.clear();
      for (const d of DIRS) this.dpad[d] = false;
      this.tapId = -1;
    }
  }

  setMoveDirection(dir: MoveDirection, active: boolean): void {
    this.dpad[dir] = active && this.inputEnabled;
  }

  approachStation(stationId: string): void {
    if (!this.inputEnabled) return;
    const st = STATIONS[this.room].find((s) => s.id === stationId);
    if (!st) return;
    const d = Math.hypot(this.px - st.access[0], this.pz - st.access[1]);
    if (d <= st.radius) {
      this.target = null;
      this.faceStation(st);
      this.callbacks.onStationInteract(stationId);
      return;
    }
    this.target = { x: st.access[0], z: st.access[1], station: stationId, elapsed: 0, stuck: 0 };
  }

  respawnPlayer(): void {
    this.spawnPlayer();
    this.updateNearby();
  }

  getNearbyStation(): string | null {
    return this.nearby;
  }

  getPlayerPosition(): { x: number; z: number } {
    return { x: this.px, z: this.pz };
  }

  moveTo(x: number, z: number): void {
    this.target = null;
    this.resolvePoint(x, z);
    this.player.group.position.set(this.px, 0, this.pz);
  }

  // ── Store events ───────────────────────────────────────────────────────────

  private onStore(state: GameState, ev: StoreEvent): void {
    switch (ev.type) {
      case 'room':
        this.enterRoom(state.room);
        break;
      case 'respawn':
        this.spawnPlayer();
        this.syncVisuals(state);
        this.updateLabelClasses(state);
        this.updateNearby();
        break;
      case 'change':
        this.syncVisuals(state);
        this.updateLabelClasses(state);
        break;
      case 'lang':
        this.rebuildLabels(state);
        break;
      default:
        // 'tick' / 'incident': per-frame code reads store.state directly; no DOM work here.
        break;
    }
  }

  private enterRoom(room: RoomId): void {
    this.room = room;
    for (const id of ROOM_IDS) this.rooms[id].group.visible = id === room;
    this.spawnPlayer();
    this.syncVisuals(this.store.state);
    this.rebuildLabels(this.store.state);
    this.updateNearby();
  }

  private spawnPlayer(): void {
    const spawn = this.rooms[this.room].spawn;
    this.resolvePoint(spawn[0], spawn[1]);
    this.facing = SPAWN_FACING;
    this.facingGoal = SPAWN_FACING;
    this.curSpeed = 0;
    this.target = null;
    this.keys.clear();
    for (const d of DIRS) this.dpad[d] = false;
    this.snapCam = true;
    this.player.group.position.set(this.px, 0, this.pz);
    this.player.group.rotation.y = this.facing;
  }

  private syncVisuals(state: GameState): void {
    const justCut =
      this.syncedOnce &&
      !this.prevCabbageCut &&
      state.room1.cabbageCut &&
      !state.room1.potHasCabbage &&
      this.room === 'room1';
    this.prevCabbageCut = state.room1.cabbageCut;
    this.syncedOnce = true;

    for (const id of ROOM_IDS) this.rooms[id].sync(state);
    this.player.apply(state);
    if (justCut) {
      const reduced =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
          : false;
      if (!reduced) this.player.playChop();
    }
  }

  // ── Labels ─────────────────────────────────────────────────────────────────

  private rebuildLabels(state: GameState): void {
    for (const l of this.labels) l.el.remove();
    this.labels = [];
    for (const def of STATIONS[this.room]) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'world-label is-off';
      el.dataset.station = def.id;
      el.setAttribute('aria-label', tr(def.label));
      const dot = document.createElement('span');
      dot.className = 'wl-dot';
      dot.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'wl-text';
      text.innerHTML = trh(def.label);
      el.append(dot, text);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        el.blur();
        this.approachStation(def.id);
      });
      el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
      this.labelsLayer.append(el);
      this.labels.push({
        def,
        el,
        anchor: new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]),
        status: '',
        w: 0,
        h: 0,
        shown: false,
      });
    }
    this.updateLabelClasses(state);
  }

  private updateLabelClasses(state: GameState): void {
    for (const l of this.labels) {
      const status = getStationStatus(state, l.def.id);
      if (status === l.status) continue;
      l.status = status;
      for (const c of STATUS_CLASSES) l.el.classList.remove(c);
      l.el.classList.add(`is-${status}`);
    }
  }

  private updateLabels(): void {
    if (this.labels.length === 0) return;
    const w = this.viewW;
    const h = this.viewH;
    this.placed.length = 0;
    for (const l of this.labels) {
      const v = this.v3.copy(l.anchor).project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const m = 14;
      const visible = v.z > -1 && v.z < 1 && sx > -m && sx < w + m && sy > -m && sy < h + m;
      if (!visible) {
        if (l.shown) {
          l.shown = false;
          l.el.classList.add('is-off');
        }
        continue;
      }
      if (l.w === 0) {
        l.w = l.el.offsetWidth || 140;
        l.h = l.el.offsetHeight || 44;
      }
      if (!l.shown) {
        l.shown = true;
        l.el.classList.remove('is-off');
      }
      const hw = l.w / 2;
      const lx = clamp(sx, hw + 6, Math.max(hw + 6, w - hw - 6));
      let ly = clamp(sy, l.h + 6, Math.max(l.h + 6, h - 6));
      // bump up if the box collides with an already placed label
      for (let pass = 0; pass < 6; pass++) {
        let hit = false;
        for (let i = 0; i < this.placed.length; i++) {
          const r = this.placed[i]!;
          if (lx + hw > r.x1 && lx - hw < r.x2 && ly > r.y1 && ly - l.h < r.y2) {
            hit = true;
            break;
          }
        }
        if (!hit) break;
        const next = ly - (l.h + 6);
        if (next - l.h < 2) break;
        ly = next;
      }
      this.placed.push({ x1: lx - hw, y1: ly - l.h, x2: lx + hw, y2: ly });
      l.el.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly)}px, 0) translate(-50%, -100%)`;
    }
  }

  // ── Frame loop ─────────────────────────────────────────────────────────────

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const raw = this.last === 0 ? 0.016 : (now - this.last) / 1000;
    this.last = now;
    const dt = clamp(raw, 0.001, 0.05);
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private step(dt: number): void {
    const state = this.store.state;
    const mod = this.rooms[this.room];
    this.time += dt;

    const prevX = this.px;
    const prevZ = this.pz;

    if (this.inputEnabled) {
      const left = this.keys.has('left') || this.dpad.left;
      const right = this.keys.has('right') || this.dpad.right;
      const up = this.keys.has('up') || this.dpad.up;
      const down = this.keys.has('down') || this.dpad.down;
      const ix = (right ? 1 : 0) - (left ? 1 : 0);
      const iz = (down ? 1 : 0) - (up ? 1 : 0);
      if (ix !== 0 || iz !== 0) {
        // manual input cancels auto-walk
        this.target = null;
        const inv = 1 / Math.hypot(ix, iz);
        this.moveWithCollision(ix * inv * SPEED * dt, iz * inv * SPEED * dt);
        this.facingGoal = Math.atan2(ix * inv, iz * inv);
      } else if (this.target) {
        this.stepAutoWalk(dt, state.room);
      }
    }

    const moved = Math.hypot(this.px - prevX, this.pz - prevZ);
    const sp = moved / dt;
    this.curSpeed += (sp - this.curSpeed) * Math.min(1, dt * 12);

    let diff = this.facingGoal - this.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.facing += diff * (1 - Math.exp(-dt * 11));

    this.player.group.position.set(this.px, 0, this.pz);
    this.player.group.rotation.y = this.facing;
    this.player.update(dt, this.curSpeed, this.time);

    mod.tick(dt, this.time, state);
    this.updateNearby();
    this.updateCamera(dt);
    this.updateLabels();
  }

  private stepAutoWalk(dt: number, room: RoomId): void {
    const t = this.target;
    if (!t) return;
    const dx = t.x - this.px;
    const dz = t.z - this.pz;
    const dist = Math.hypot(dx, dz);
    const arrive = t.station ? 0.3 : 0.06;
    const limit = t.station ? WALK_TIMEOUT : 5;
    if (dist <= arrive || t.elapsed > limit) {
      this.target = null;
      if (t.station) {
        this.resolvePoint(t.x, t.z);
        const st = STATIONS[room].find((s) => s.id === t.station);
        if (st) this.faceStation(st);
        if (this.inputEnabled) this.callbacks.onStationInteract(t.station);
      }
      return;
    }
    const stepLen = Math.min(dist, SPEED * dt);
    const ux = dx / dist;
    const uz = dz / dist;
    const bx = this.px;
    const bz = this.pz;
    this.moveWithCollision(ux * stepLen, uz * stepLen);
    this.facingGoal = Math.atan2(ux, uz);
    t.elapsed += dt;
    const advanced = Math.hypot(this.px - bx, this.pz - bz);
    if (advanced < stepLen * 0.35) t.stuck += dt;
    else t.stuck = 0;
    // ground taps give up when wedged against furniture; station walks keep the 6 s timeout
    if (!t.station && t.stuck > 0.4) this.target = null;
  }

  private faceStation(st: StationDef): void {
    const dx = st.pos[0] - this.px;
    const dz = st.pos[2] - this.pz;
    if (Math.abs(dx) + Math.abs(dz) > 0.01) this.facingGoal = Math.atan2(dx, dz);
  }

  private updateNearby(): void {
    let best: string | null = null;
    let bestD = Infinity;
    for (const st of STATIONS[this.room]) {
      const d = Math.hypot(this.px - st.access[0], this.pz - st.access[1]);
      if (d <= st.radius * NEARBY_FACTOR && d < bestD) {
        bestD = d;
        best = st.id;
      }
    }
    if (best === this.nearby) return;
    this.nearby = best;
    this.callbacks.onNearbyStationChange?.(best);
  }

  // ── Movement & collision ───────────────────────────────────────────────────

  /** Per-axis sliding against room bounds and prop AABBs (player treated as a circle of PLAYER_R). */
  private moveWithCollision(dx: number, dz: number): void {
    const cols = this.rooms[this.room].colliders;
    if (dx !== 0) {
      let nx = clamp(this.px + dx, MIN_X, MAX_X);
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i]!;
        if (this.pz > c.z1 - PLAYER_R && this.pz < c.z2 + PLAYER_R && nx > c.x1 - PLAYER_R && nx < c.x2 + PLAYER_R) {
          nx = this.px <= (c.x1 + c.x2) / 2 ? Math.min(nx, c.x1 - PLAYER_R) : Math.max(nx, c.x2 + PLAYER_R);
        }
      }
      this.px = clamp(nx, MIN_X, MAX_X);
    }
    if (dz !== 0) {
      let nz = clamp(this.pz + dz, MIN_Z, MAX_Z);
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i]!;
        if (this.px > c.x1 - PLAYER_R && this.px < c.x2 + PLAYER_R && nz > c.z1 - PLAYER_R && nz < c.z2 + PLAYER_R) {
          nz = this.pz <= (c.z1 + c.z2) / 2 ? Math.min(nz, c.z1 - PLAYER_R) : Math.max(nz, c.z2 + PLAYER_R);
        }
      }
      this.pz = clamp(nz, MIN_Z, MAX_Z);
    }
  }

  /** Teleport clamp: push the point out of any collider along its shallowest axis. */
  private resolvePoint(x: number, z: number): void {
    const cols = this.rooms[this.room].colliders;
    let px = clamp(x, MIN_X, MAX_X);
    let pz = clamp(z, MIN_Z, MAX_Z);
    for (let pass = 0; pass < 4; pass++) {
      let hit = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i]!;
        const l = c.x1 - PLAYER_R;
        const r = c.x2 + PLAYER_R;
        const t = c.z1 - PLAYER_R;
        const b = c.z2 + PLAYER_R;
        if (px > l && px < r && pz > t && pz < b) {
          hit = true;
          const dl = px - l;
          const dr = r - px;
          const dt = pz - t;
          const db = b - pz;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) px = l;
          else if (m === dr) px = r;
          else if (m === dt) pz = t;
          else pz = b;
        }
      }
      px = clamp(px, MIN_X, MAX_X);
      pz = clamp(pz, MIN_Z, MAX_Z);
      if (!hit) break;
    }
    this.px = px;
    this.pz = pz;
  }

  // ── Camera ─────────────────────────────────────────────────────────────────

  private updateCamera(dt: number): void {
    const aspect = this.viewW / Math.max(1, this.viewH);
    const k = clamp((aspect - 1.0) / 0.55, 0, 1); // 0 = portrait follow, 1 = landscape overview

    // portrait: tighter follow camera, target clamped inside the room
    const pLookX = clamp(this.px, -4.0, 4.0);
    const pLookY = 0.4;
    const pLookZ = clamp(this.pz - 0.4, -2.4, 2.8);
    const pCamX = pLookX;
    const pCamY = pLookY + 9.4;
    const pCamZ = pLookZ + 9.6;

    // landscape: overview framing with slight damped follow
    const fx = clamp(this.px * 0.12, -0.6, 0.6);
    const fz = clamp(this.pz * 0.1, -0.4, 0.4);
    const lLookX = fx;
    const lLookY = 0.5;
    const lLookZ = -0.7 + fz;
    const lCamX = fx;
    const lCamY = 8.4;
    const lCamZ = 9.9 + fz;

    const dx = pCamX + (lCamX - pCamX) * k;
    const dy = pCamY + (lCamY - pCamY) * k;
    const dz = pCamZ + (lCamZ - pCamZ) * k;
    const tx = pLookX + (lLookX - pLookX) * k;
    const ty = pLookY + (lLookY - pLookY) * k;
    const tz = pLookZ + (lLookZ - pLookZ) * k;
    const fov = 44 + (35 - 44) * k;

    if (this.snapCam) {
      this.snapCam = false;
      this.camX = dx;
      this.camY = dy;
      this.camZ = dz;
      this.lookX = tx;
      this.lookY = ty;
      this.lookZ = tz;
      this.camFov = fov;
    } else {
      const a = 1 - Math.exp(-dt * 4.5);
      this.camX += (dx - this.camX) * a;
      this.camY += (dy - this.camY) * a;
      this.camZ += (dz - this.camZ) * a;
      const b = 1 - Math.exp(-dt * 6);
      this.lookX += (tx - this.lookX) * b;
      this.lookY += (ty - this.lookY) * b;
      this.lookZ += (tz - this.lookZ) * b;
      this.camFov += (fov - this.camFov) * b;
    }

    this.camera.position.set(this.camX, this.camY, this.camZ);
    this.v3.set(this.lookX, this.lookY, this.lookZ);
    this.camera.lookAt(this.v3);
    if (Math.abs(this.camera.fov - this.camFov) > 0.01) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private resize(): void {
    const w = this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || window.innerHeight;
    if (w < 2 || h < 2) return;
    this.viewW = w;
    this.viewH = h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private readonly onResize = (): void => {
    this.resize();
  };

  // ── Keyboard ───────────────────────────────────────────────────────────────

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.inputEnabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTypingTarget(e.target)) return;
    const dir = KEY_DIR[e.code];
    if (dir) {
      this.keys.add(dir);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      return;
    }
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      if (e.repeat) return;
      if (isControlTarget(e.target)) return;
      if (e.code === 'Space') e.preventDefault();
      const id = this.nearby;
      if (!id) return;
      if (e.code !== 'Space') e.preventDefault();
      this.target = null;
      this.callbacks.onStationInteract(id);
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    const dir = KEY_DIR[e.code];
    if (dir) this.keys.delete(dir);
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
  };

  // ── Pointer tap-to-walk ────────────────────────────────────────────────────

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (!this.inputEnabled || e.button > 0) return;
    this.tapId = e.pointerId;
    this.tapX = e.clientX;
    this.tapY = e.clientY;
    this.tapMoved = false;
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.tapId || this.tapMoved) return;
    if (Math.abs(e.clientX - this.tapX) > TAP_SLOP || Math.abs(e.clientY - this.tapY) > TAP_SLOP) this.tapMoved = true;
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.tapId) return;
    const ok = !this.tapMoved && e.button <= 0;
    this.tapId = -1;
    if (!ok || !this.inputEnabled) return;
    this.handleTap(e.clientX, e.clientY);
  };

  private readonly onPointerCancel = (e: PointerEvent): void => {
    if (e.pointerId === this.tapId) this.tapId = -1;
  };

  private readonly onContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  private handleTap(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return;
    this.ndc.set(nx, ny);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const hits = this.raycaster.intersectObject(this.rooms[this.room].group, true);
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i]!;
      if (!this.isShown(h.object)) continue;
      const sid: unknown = h.object.userData.stationId;
      // nearest visible surface decides: station mesh → walk to it, anything else → walk on the floor
      if (typeof sid === 'string') {
        this.approachStation(sid);
        return;
      }
      break;
    }

    if (this.raycaster.ray.intersectPlane(this.ground, this.v3)) {
      this.target = { x: clamp(this.v3.x, MIN_X, MAX_X), z: clamp(this.v3.z, MIN_Z, MAX_Z), station: null, elapsed: 0, stuck: 0 };
    }
  }

  private isShown(o: THREE.Object3D | null): boolean {
    let cur: THREE.Object3D | null = o;
    while (cur) {
      if (!cur.visible) return false;
      if (cur === this.rooms[this.room].group) return true;
      cur = cur.parent;
    }
    return true;
  }
}
