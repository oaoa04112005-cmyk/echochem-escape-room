import type { GameStore } from '../game/state';
import type { ProcessId } from '../game/processes';
import type { Lang, RoomId } from '../game/types';
import type { TutorMessage } from '../game/tutor';

/** Persisted across closing/reopening the chat in one room + language. */
export interface ChatState {
  room: RoomId;
  lang: Lang;
  messages: TutorMessage[];
  lastLevel: number | null;
  busy: boolean;
}

/** Mounts Professor Mizou's chat into a modal root; returns its cleanup. */
export interface ChatView {
  mount(root: HTMLElement): () => void;
}

export type ToastTone = 'info' | 'good' | 'warn' | 'alert' | 'room';

export type Modal =
  | { kind: 'station'; stationId: string }
  | { kind: 'quiz'; room: Exclude<RoomId, 'vault'> }
  | { kind: 'chat' }
  | { kind: 'tray' }
  | { kind: 'log' }
  | { kind: 'incident'; no: number; review?: boolean }
  | { kind: 'menu' }
  | { kind: 'help' }
  | { kind: 'stations' }
  | { kind: 'process'; processId: ProcessId };

/** Everything a modal renderer may use; the App owns lifecycle and cleanup. */
export interface PanelEnv {
  store: GameStore;
  close: () => void;
  toast: (message: string, tone?: ToastTone, durationMs?: number) => void;
  open: (modal: Modal) => void;
  approachStation: (stationId: string) => void;
  chat: ChatView;
}

/** A modal renderer fills the card and returns its cleanup function. */
export type ModalRenderer = (card: HTMLElement, env: PanelEnv) => () => void;

/** Minimal surface of EscapeWorld the App needs (keeps UI decoupled from Three.js). */
export interface WorldApi {
  start(): void;
  destroy(): void;
  setInputEnabled(enabled: boolean): void;
  setMoveDirection(dir: 'up' | 'down' | 'left' | 'right', active: boolean): void;
  approachStation(stationId: string): void;
  respawnPlayer(): void;
  getNearbyStation(): string | null;
}
