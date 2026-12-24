import type * as THREE from 'three';
import type { GameState } from '../game/types';
import type { Collider } from './kit';

export interface RoomModule {
  group: THREE.Group;
  colliders: Collider[];
  spawn: [number, number];
  /** Tag every mesh under `root` as belonging to a station (for tap-to-walk raycasts). */
  sync(state: GameState): void;
  tick(dt: number, time: number, state: GameState): void;
}

export function tag(root: THREE.Object3D, stationId: string): void {
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.userData.stationId = stationId;
  });
}
