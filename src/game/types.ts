/** Shared domain types for EcoChem Escape 3D. */

export type Lang = 'id' | 'en' | 'both';

/** A bilingual pair. Every user-facing string carries both languages. */
export interface Loc {
  id: string;
  en: string;
}

export type RoomId = 'room1' | 'room2' | 'room3' | 'vault';

export type HandItemId = 'cabbage' | 'choppedCabbage' | 'cloth' | 'oilFiltered' | 'naohPortion';

export type SampleId =
  | 'cabbage'
  | 'extract'
  | 'waste'
  | 'oil'
  | 'soap'
  | 'bleach'
  | 'acid'
  | 'leftover';

export type IndicatorKey = 'strongAcid' | 'acid' | 'neutral' | 'base' | 'strongBase';

export type SashPosition = 'open' | 'working' | 'closed';

export interface IncidentRecord {
  incident: number;
  at: number;
  room: RoomId;
}

export interface Room1State {
  coatWorn: boolean;
  cabbageCut: boolean;
  potHasCabbage: boolean;
  potTemp: number;
  extractReady: boolean;
  indicatorApplied: boolean;
  indicatorColorKey: IndicatorKey | null;
  ph: number;
  neutralized: boolean;
  wasteDisposed: boolean;
  quizPassed: boolean;
}

export interface Room2State {
  oilTemp: number;
  oilFiltered: boolean;
  tareDone: boolean;
  oilWeighed: boolean;
  oilMass: number | null;
  tareSkipped: boolean;
  naohTared: boolean;
  naohWeighed: boolean;
  naohMass: number | null;
  paperTareSkipped: boolean;
  glovesWorn: boolean;
  naohDissolved: boolean;
  mixed: boolean;
  soapTemp: number;
  soapDone: boolean;
  soapBatchFailed: boolean;
  extraHeaterOn: boolean;
  breakerTripped: boolean;
  wetHands: boolean;
  quizPassed: boolean;
}

export interface Room3State {
  labelsRead: boolean;
  ventilationOn: boolean;
  sash: SashPosition;
  hoodWorked: boolean;
  bleachStored: boolean;
  acidStored: boolean;
  leftoverLabeled: boolean;
  quizPassed: boolean;
}

export interface GameState {
  lang: Lang;
  room: RoomId;
  hand: HandItemId | null;
  samples: SampleId[];
  room1: Room1State;
  room2: Room2State;
  room3: Room3State;
  incidents: IncidentRecord[];
  lastIncident: number | null;
  tutorLevels: Partial<Record<RoomId, number>>;
  guideSeen: boolean;
}

export interface IncidentDef {
  no: number;
  room: RoomId;
  title: Loc;
  cause: Loc;
  chemistry: Loc;
  action: Loc;
  equation?: string;
}

export interface QuizDef {
  question: Loc;
  options: Loc[];
  correct: number;
  hint: Loc;
  explanation: Loc;
}

export interface StepDef {
  id: string;
  title: Loc;
  done: (s: GameState) => boolean;
  hint: { question: Loc; analogy: Loc; concept: Loc; why: Loc };
}

export interface StationDef {
  id: string;
  room: RoomId;
  label: Loc;
  icon: string;
  /** World-space anchor of the floating label (y up). */
  pos: [number, number, number];
  /** Floor point the character walks to before interacting. */
  access: [number, number];
  /** Interaction radius around access point. */
  radius: number;
  kind: 'station' | 'pickup' | 'npc' | 'door';
}

export interface ItemDef {
  name: Loc;
  desc: Loc;
  swatch: string;
}

export interface SampleDef {
  name: Loc;
  desc: Loc;
  swatch: string;
}

export type ActionReason =
  | 'hand_full'
  | 'need_cabbage'
  | 'need_chopped'
  | 'need_extract'
  | 'need_coat'
  | 'need_cloth'
  | 'need_gloves'
  | 'need_oil'
  | 'need_tared'
  | 'need_oil_first'
  | 'need_locked'
  | 'already_done'
  | 'blocked';

export interface ActionResult {
  ok: boolean;
  reason?: ActionReason;
  incident?: number;
  /** Extra machine-readable info for specific panels (e.g. quiz correctness). */
  correct?: boolean;
}
