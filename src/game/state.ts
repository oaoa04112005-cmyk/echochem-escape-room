import {
  INITIAL_OIL_TEMP,
  SAFE_FILTER_TEMP,
  addDrop,
  boilZone,
  indicatorFromPh,
  isNeutral,
  isSoapBatchCorrect,
  panelLoad,
  requiredNaoh,
  roundTo,
  tripsBreaker,
  weighedNaohMass,
  weighedOilMass,
  WASTE_START_PH,
} from './chem';
import { INCIDENTS, QUIZZES, isRoomTargetDone } from './content';
import type {
  ActionResult,
  GameState,
  HandItemId,
  IncidentDef,
  IncidentRecord,
  Lang,
  QuizDef,
  RoomId,
  Room1State,
  Room2State,
  Room3State,
  SampleId,
} from './types';

export const STORAGE_KEY = 'ecochem.escape.v2';
const MAX_INCIDENT_RECORDS = 300;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StoreEventType = 'change' | 'tick' | 'incident' | 'respawn' | 'room' | 'lang';
export interface StoreEvent {
  type: StoreEventType;
  incident?: number;
  room?: RoomId;
}
type Listener = (state: GameState, event: StoreEvent) => void;

export interface PersistedData {
  lang: Lang;
  incidents: IncidentRecord[];
  guideSeen: boolean;
}

export const createMemoryStorage = (): StorageLike => {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
};

const isLang = (v: unknown): v is Lang => v === 'id' || v === 'en' || v === 'both';

const freshRoom1 = (): Room1State => ({
  coatWorn: false,
  cabbageCut: false,
  potHasCabbage: false,
  potTemp: 25,
  extractReady: false,
  indicatorApplied: false,
  indicatorColorKey: null,
  ph: WASTE_START_PH,
  neutralized: false,
  wasteDisposed: false,
  quizPassed: false,
});

const freshRoom2 = (): Room2State => ({
  oilTemp: INITIAL_OIL_TEMP,
  oilFiltered: false,
  tareDone: false,
  oilWeighed: false,
  oilMass: null,
  tareSkipped: false,
  naohTared: false,
  naohWeighed: false,
  naohMass: null,
  paperTareSkipped: false,
  glovesWorn: false,
  naohDissolved: false,
  mixed: false,
  soapTemp: 25,
  soapDone: false,
  soapBatchFailed: false,
  extraHeaterOn: false,
  breakerTripped: false,
  wetHands: false,
  quizPassed: false,
});

const freshRoom3 = (): Room3State => ({
  labelsRead: false,
  ventilationOn: false,
  sash: 'open',
  hoodWorked: false,
  bleachStored: false,
  acidStored: false,
  leftoverLabeled: false,
  quizPassed: false,
});

export const createInitialState = (
  lang: Lang = 'id',
  incidents: IncidentRecord[] = [],
  guideSeen = false,
): GameState => ({
  lang,
  room: 'room1',
  hand: null,
  samples: [],
  room1: freshRoom1(),
  room2: freshRoom2(),
  room3: freshRoom3(),
  incidents: incidents.map((i) => ({ ...i })),
  lastIncident: null,
  tutorLevels: {},
  guideSeen,
});

/** Resets only the unsafe attempt that caused an incident; safe progress is kept. */
export const applyRespawn = (state: GameState, incidentNo: number | null): void => {
  if (incidentNo === null) return;
  switch (incidentNo) {
    case 2:
      state.room1.potTemp = 25;
      state.room1.extractReady = false;
      break;
    case 6:
    case 7:
      state.room2.oilTemp = INITIAL_OIL_TEMP;
      state.room2.oilFiltered = false;
      if (state.hand === 'oilFiltered') state.hand = null;
      break;
    case 8:
      state.room2.naohDissolved = false;
      if (state.room2.naohWeighed) state.hand = 'naohPortion';
      break;
    case 10:
      state.room2.mixed = false;
      state.room2.soapTemp = 25;
      state.room2.soapDone = false;
      break;
    default:
      break;
  }
};

const loadPersisted = (storage: StorageLike | null): Partial<PersistedData> => {
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    const incidents = Array.isArray(parsed.incidents)
      ? parsed.incidents
          .filter(
            (i): i is IncidentRecord =>
              !!i &&
              typeof i === 'object' &&
              typeof i.incident === 'number' &&
              i.incident >= 1 &&
              i.incident <= 15 &&
              typeof i.at === 'number',
          )
          .slice(-MAX_INCIDENT_RECORDS)
      : [];
    return {
      lang: isLang(parsed.lang) ? parsed.lang : undefined,
      incidents,
      guideSeen: typeof parsed.guideSeen === 'boolean' ? parsed.guideSeen : undefined,
    };
  } catch {
    return {};
  }
};

export const getDefaultStorage = (): StorageLike | null => {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
};

export class GameStore {
  private _state: GameState;
  private listeners = new Set<Listener>();
  private readonly storage: StorageLike | null;

  constructor(storage: StorageLike | null = getDefaultStorage()) {
    this.storage = storage;
    const saved = loadPersisted(storage);
    this._state = createInitialState(saved.lang ?? 'id', saved.incidents ?? [], saved.guideSeen ?? false);
  }

  get state(): GameState {
    return this._state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: StoreEvent = { type: 'change' }): void {
    for (const listener of [...this.listeners]) listener(this._state, event);
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      const data: PersistedData = {
        lang: this._state.lang,
        incidents: this._state.incidents,
        guideSeen: this._state.guideSeen,
      };
      this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable or full — the game keeps running */
    }
  }

  private addSample(sample: SampleId): void {
    if (!this._state.samples.includes(sample)) this._state.samples.push(sample);
  }

  setLang(lang: Lang): void {
    if (this._state.lang === lang) return;
    this._state.lang = lang;
    this.persist();
    this.emit({ type: 'lang' });
  }

  setGuideSeen(seen = true): void {
    this._state.guideSeen = seen;
    this.persist();
    this.emit();
  }

  clearIncidents(): void {
    this._state.incidents = [];
    this.persist();
    this.emit();
  }

  /** Full restart of progress; language and incident log are kept. */
  restart(): void {
    const { lang, incidents, guideSeen } = this._state;
    this._state = createInitialState(lang, incidents, guideSeen);
    this.emit({ type: 'room', room: 'room1' });
  }

  // ── Incidents ────────────────────────────────────────────────────────────
  triggerIncident(no: number): IncidentDef {
    const def = INCIDENTS[no];
    if (!def) throw new Error(`Unknown incident ${no}`);
    this._state.lastIncident = no;
    this._state.incidents.push({ incident: no, at: Date.now(), room: this._state.room });
    if (this._state.incidents.length > MAX_INCIDENT_RECORDS) {
      this._state.incidents.splice(0, this._state.incidents.length - MAX_INCIDENT_RECORDS);
    }
    this.persist();
    this.emit({ type: 'incident', incident: no });
    return def;
  }

  respawn(): void {
    applyRespawn(this._state, this._state.lastIncident);
    this.emit({ type: 'respawn', room: this._state.room });
  }

  // ── Rooms & quiz ─────────────────────────────────────────────────────────
  canEnterRoom(room: RoomId): boolean {
    const s = this._state;
    if (room === 'room2') return isRoomTargetDone(s, 'room1') && s.room1.quizPassed;
    if (room === 'room3') return isRoomTargetDone(s, 'room2') && s.room2.quizPassed;
    if (room === 'vault') return isRoomTargetDone(s, 'room3') && s.room3.quizPassed;
    return false;
  }

  enterRoom(room: RoomId): ActionResult {
    if (!this.canEnterRoom(room)) return { ok: false, reason: 'need_locked' };
    this._state.room = room;
    this.emit({ type: 'room', room });
    return { ok: true };
  }

  getQuiz(room: Exclude<RoomId, 'vault'>): QuizDef {
    return QUIZZES[room];
  }

  submitQuiz(room: Exclude<RoomId, 'vault'>, choice: number): ActionResult {
    if (!isRoomTargetDone(this._state, room)) return { ok: false, reason: 'blocked' };
    const quiz = QUIZZES[room];
    if (choice !== quiz.correct) return { ok: false, correct: false, reason: 'blocked' };
    if (room === 'room1') this._state.room1.quizPassed = true;
    else if (room === 'room2') this._state.room2.quizPassed = true;
    else this._state.room3.quizPassed = true;
    this.emit();
    return { ok: true, correct: true };
  }

  // ── Shared hand ──────────────────────────────────────────────────────────
  pickUp(item: HandItemId): ActionResult {
    const s = this._state;
    if (s.hand) return { ok: false, reason: 'hand_full' };
    const r1 = s.room1;
    const r2 = s.room2;
    if (item === 'cabbage') {
      if (r1.cabbageCut || r1.potHasCabbage) return { ok: false, reason: 'already_done' };
    } else if (item === 'choppedCabbage') {
      if (!r1.cabbageCut || r1.potHasCabbage) return { ok: false, reason: 'need_cabbage' };
    } else if (item === 'oilFiltered') {
      if (!r2.oilFiltered || r2.oilWeighed || s.room !== 'room2') return { ok: false, reason: 'blocked' };
    } else if (item === 'naohPortion') {
      if (!r2.naohWeighed || r2.naohDissolved || s.room !== 'room2') return { ok: false, reason: 'blocked' };
    }
    s.hand = item;
    this.emit();
    return { ok: true };
  }

  dropHand(): ActionResult {
    const hand = this._state.hand;
    if (!hand) return { ok: false, reason: 'already_done' };
    if (hand === 'oilFiltered' || hand === 'naohPortion') return { ok: false, reason: 'blocked' };
    this._state.hand = null;
    this.emit();
    return { ok: true };
  }

  // ── Room 1: Indicator Kitchen ────────────────────────────────────────────
  public guardCoat(): boolean {
    if (this._state.room1.coatWorn) return true;
    this.triggerIncident(1);
    return false;
  }

  takeCoat(): ActionResult {
    if (this._state.room1.coatWorn) return { ok: false, reason: 'already_done' };
    this._state.room1.coatWorn = true;
    this.emit();
    return { ok: true };
  }

  cutCabbage(): ActionResult {
    const r1 = this._state.room1;
    if (r1.cabbageCut) return { ok: false, reason: 'already_done' };
    if (this._state.hand !== 'cabbage') return { ok: false, reason: 'need_cabbage' };
    this._state.hand = null;
    r1.cabbageCut = true;
    this.addSample('cabbage');
    this.emit();
    return { ok: true };
  }

  putCabbageInPot(): ActionResult {
    const r1 = this._state.room1;
    if (r1.potHasCabbage) return { ok: false, reason: 'already_done' };
    if (this._state.hand !== 'choppedCabbage') return { ok: false, reason: 'need_chopped' };
    this._state.hand = null;
    r1.potHasCabbage = true;
    r1.potTemp = Math.max(r1.potTemp, 25);
    this.emit();
    return { ok: true };
  }

  setPotTemp(temp: number): void {
    this._state.room1.potTemp = roundTo(Math.min(115, Math.max(20, temp)), 1);
    this.emit({ type: 'tick' });
  }

  /** Called when the boiling mini-game reaches 100 % in the optimal zone. */
  completeExtract(): ActionResult {
    const r1 = this._state.room1;
    if (r1.extractReady) return { ok: false, reason: 'already_done' };
    if (!r1.potHasCabbage) return { ok: false, reason: 'need_chopped' };
    if (boilZone(r1.potTemp) !== 'optimal') return { ok: false, reason: 'blocked' };
    r1.extractReady = true;
    this.addSample('extract');
    this.emit();
    return { ok: true };
  }

  applyIndicator(): ActionResult {
    if (!this.guardCoat()) return { ok: false, reason: 'need_coat', incident: 1 };
    const r1 = this._state.room1;
    if (!r1.extractReady) return { ok: false, reason: 'need_extract' };
    if (r1.wasteDisposed) return { ok: false, reason: 'already_done' };
    r1.indicatorApplied = true;
    r1.indicatorColorKey = indicatorFromPh(r1.ph);
    this.addSample('waste');
    this.emit();
    return { ok: true };
  }

  addNeutraliserDrop(reagent: 'naoh' | 'hcl'): ActionResult {
    if (!this.guardCoat()) return { ok: false, reason: 'need_coat', incident: 1 };
    const r1 = this._state.room1;
    if (!r1.indicatorApplied) return { ok: false, reason: 'blocked' };
    if (r1.wasteDisposed) return { ok: false, reason: 'already_done' };
    r1.ph = addDrop(r1.ph, reagent);
    r1.indicatorColorKey = indicatorFromPh(r1.ph);
    r1.neutralized = isNeutral(r1.ph);
    this.addSample('waste');
    this.emit();
    return { ok: true };
  }

  tasteWaste(): void {
    this.triggerIncident(4);
  }

  disposeWaste(): ActionResult {
    if (!this.guardCoat()) return { ok: false, reason: 'need_coat', incident: 1 };
    const r1 = this._state.room1;
    if (r1.wasteDisposed) return { ok: false, reason: 'already_done' };
    if (!r1.neutralized || !isNeutral(r1.ph)) {
      this.triggerIncident(5);
      return { ok: false, reason: 'blocked', incident: 5 };
    }
    r1.wasteDisposed = true;
    this.addSample('waste');
    this.emit();
    return { ok: true };
  }

  touchPot(): ActionResult {
    const r1 = this._state.room1;
    if (r1.potTemp > 55 && this._state.hand !== 'cloth') {
      this.triggerIncident(3);
      return { ok: false, reason: 'need_cloth', incident: 3 };
    }
    return { ok: true };
  }

  // ── Room 2: Used-Oil Workshop ────────────────────────────────────────────
  takeGloves(): ActionResult {
    if (this._state.room2.glovesWorn) return { ok: false, reason: 'already_done' };
    this._state.room2.glovesWorn = true;
    this.emit();
    return { ok: true };
  }

  public guardGloves(): boolean {
    if (this._state.room2.glovesWorn) return true;
    this.triggerIncident(9);
    return false;
  }

  setOilTemp(temp: number): void {
    const r2 = this._state.room2;
    r2.oilTemp = roundTo(Math.min(180, Math.max(20, temp)), 1);
    this.emit({ type: 'tick' });
  }

  /** Filtering while hot, or rushing the pour, ignites the oil. */
  filterOil(rushed = false): ActionResult {
    const r2 = this._state.room2;
    if (r2.oilFiltered) return { ok: false, reason: 'already_done' };
    if (r2.soapDone) return { ok: false, reason: 'already_done' };
    if (r2.oilTemp > SAFE_FILTER_TEMP || rushed) {
      this.triggerIncident(6);
      return { ok: false, reason: 'blocked', incident: 6 };
    }
    if (this._state.hand !== null) return { ok: false, reason: 'hand_full' };
    r2.oilFiltered = true;
    this._state.hand = 'oilFiltered';
    this.addSample('oil');
    this.emit();
    return { ok: true };
  }

  pourWaterOnOilFire(): void {
    this.triggerIncident(7);
  }

  tareBowl(): ActionResult {
    const r2 = this._state.room2;
    if (r2.oilWeighed) return { ok: false, reason: 'already_done' };
    r2.tareDone = true;
    this.emit();
    return { ok: true };
  }

  weighOil(): ActionResult {
    const r2 = this._state.room2;
    if (r2.oilWeighed) return { ok: false, reason: 'already_done' };
    if (!r2.oilFiltered || this._state.hand !== 'oilFiltered') return { ok: false, reason: 'need_oil' };
    r2.oilMass = weighedOilMass(r2.tareDone);
    r2.oilWeighed = true;
    r2.tareSkipped = !r2.tareDone;
    this._state.hand = null;
    this.emit();
    return { ok: true };
  }

  resetOilWeighing(): ActionResult {
    const r2 = this._state.room2;
    if (!r2.oilWeighed || r2.naohWeighed || r2.mixed || r2.soapDone) return { ok: false, reason: 'blocked' };
    r2.oilWeighed = false;
    r2.oilMass = null;
    r2.tareDone = false;
    r2.tareSkipped = false;
    this._state.hand = 'oilFiltered';
    this.emit();
    return { ok: true };
  }

  tarePaper(): ActionResult {
    const r2 = this._state.room2;
    if (r2.naohWeighed) return { ok: false, reason: 'already_done' };
    if (!r2.oilWeighed) return { ok: false, reason: 'need_oil_first' };
    r2.naohTared = true;
    this.emit();
    return { ok: true };
  }

  weighNaoh(): ActionResult {
    const r2 = this._state.room2;
    if (r2.naohWeighed) return { ok: false, reason: 'already_done' };
    if (!r2.oilWeighed || r2.oilMass === null) return { ok: false, reason: 'need_oil_first' };
    if (this._state.hand !== null) return { ok: false, reason: 'hand_full' };
    if (!this.guardGloves()) return { ok: false, reason: 'need_gloves', incident: 9 };
    r2.naohMass = weighedNaohMass(r2.oilMass, r2.naohTared);
    r2.naohWeighed = true;
    r2.paperTareSkipped = !r2.naohTared;
    this._state.hand = 'naohPortion';
    this.emit();
    return { ok: true };
  }

  dissolveNaoh(mode: 'safe' | 'wrong'): ActionResult {
    const r2 = this._state.room2;
    if (r2.naohDissolved) return { ok: false, reason: 'already_done' };
    if (!r2.naohWeighed) return { ok: false, reason: 'blocked' };
    if (this._state.hand !== 'naohPortion') return { ok: false, reason: 'blocked' };
    if (!this.guardGloves()) return { ok: false, reason: 'need_gloves', incident: 9 };
    if (mode === 'wrong') {
      this.triggerIncident(8);
      return { ok: false, reason: 'blocked', incident: 8 };
    }
    r2.naohDissolved = true;
    this._state.hand = null;
    this.emit();
    return { ok: true };
  }

  mixForSoap(): ActionResult {
    const r2 = this._state.room2;
    if (r2.mixed) return { ok: false, reason: 'already_done' };
    if (!r2.oilWeighed || !r2.naohDissolved) return { ok: false, reason: 'blocked' };
    if (r2.breakerTripped) return { ok: false, reason: 'blocked' };
    r2.mixed = true;
    this.emit();
    return { ok: true };
  }

  setSoapTemp(temp: number): void {
    this._state.room2.soapTemp = roundTo(Math.min(95, Math.max(20, temp)), 1);
    this.emit({ type: 'tick' });
  }

  /** Called when the saponification mini-game reaches 100 %. */
  finishSoapBatch(): ActionResult {
    const r2 = this._state.room2;
    if (r2.soapDone) return { ok: false, reason: 'already_done' };
    if (!r2.mixed) return { ok: false, reason: 'blocked' };
    if (r2.breakerTripped) return { ok: false, reason: 'blocked' };
    if (!isSoapBatchCorrect(r2.oilMass, r2.naohMass, r2.tareSkipped, r2.paperTareSkipped)) {
      r2.soapBatchFailed = true;
      this.emit();
      return { ok: false, reason: 'blocked' };
    }
    r2.soapDone = true;
    r2.soapBatchFailed = false;
    this.addSample('soap');
    this.emit();
    return { ok: true };
  }

  /** After a failed batch: reweigh oil and NaOH, keeping filtered oil. */
  retrySoapBatch(): ActionResult {
    const r2 = this._state.room2;
    if (!r2.soapBatchFailed) return { ok: false, reason: 'blocked' };
    r2.tareDone = false;
    r2.oilWeighed = false;
    r2.oilMass = null;
    r2.tareSkipped = false;
    r2.naohTared = false;
    r2.naohWeighed = false;
    r2.naohMass = null;
    r2.paperTareSkipped = false;
    r2.naohDissolved = false;
    r2.mixed = false;
    r2.soapTemp = 25;
    r2.soapBatchFailed = false;
    r2.soapDone = false;
    this._state.hand = 'oilFiltered';
    this.emit();
    return { ok: true };
  }

  addExtraLoad(): ActionResult {
    const r2 = this._state.room2;
    if (r2.extraHeaterOn) return { ok: false, reason: 'already_done' };
    r2.extraHeaterOn = true;
    if (tripsBreaker(panelLoad(true))) {
      r2.breakerTripped = true;
      this.triggerIncident(11);
      return { ok: false, reason: 'blocked', incident: 11 };
    }
    this.emit();
    return { ok: true };
  }

  /** Returns false when wet hands cause an incident before the panel can be used. */
  canTouchPanel(): boolean {
    if (this._state.room2.wetHands) {
      this.triggerIncident(12);
      return false;
    }
    return true;
  }

  resetBreaker(): boolean {
    if (!this.canTouchPanel()) return false;
    const r2 = this._state.room2;
    r2.breakerTripped = false;
    r2.extraHeaterOn = false;
    this.emit();
    return true;
  }

  washHands(): ActionResult {
    if (this._state.room2.wetHands) return { ok: false, reason: 'already_done' };
    this._state.room2.wetHands = true;
    this.emit();
    return { ok: true };
  }

  dryHands(): ActionResult {
    if (!this._state.room2.wetHands) return { ok: false, reason: 'already_done' };
    this._state.room2.wetHands = false;
    this.emit();
    return { ok: true };
  }

  // ── Room 3: Ventilation & Fume Hood ──────────────────────────────────────
  setHood(patch: { ventilationOn?: boolean; sash?: Room3State['sash'] }): ActionResult {
    const r3 = this._state.room3;
    if (patch.ventilationOn !== undefined) r3.ventilationOn = patch.ventilationOn;
    if (patch.sash !== undefined) r3.sash = patch.sash;
    if (r3.ventilationOn && r3.sash === 'working') r3.hoodWorked = true;
    this.emit();
    return { ok: true };
  }

  readLabels(): ActionResult {
    const r3 = this._state.room3;
    if (r3.labelsRead) return { ok: false, reason: 'already_done' };
    r3.labelsRead = true;
    this.addSample('bleach');
    this.addSample('acid');
    this.emit();
    return { ok: true };
  }

  storeBottle(kind: 'bleach' | 'acid'): ActionResult {
    const r3 = this._state.room3;
    if (!r3.labelsRead) return { ok: false, reason: 'blocked' };
    const already = kind === 'bleach' ? r3.bleachStored : r3.acidStored;
    if (already) return { ok: false, reason: 'already_done' };
    if (kind === 'bleach') r3.bleachStored = true;
    else r3.acidStored = true;
    this.emit();
    return { ok: true };
  }

  labelLeftover(safe: boolean): ActionResult {
    const r3 = this._state.room3;
    if (r3.leftoverLabeled) return { ok: false, reason: 'already_done' };
    if (!safe) {
      this.triggerIncident(15);
      return { ok: false, reason: 'blocked', incident: 15 };
    }
    r3.leftoverLabeled = true;
    this.addSample('leftover');
    this.emit();
    return { ok: true };
  }

  sniffBottle(): void {
    this.triggerIncident(14);
  }

  mixChemicals(): void {
    this.triggerIncident(13);
  }

  // ── Tutor ────────────────────────────────────────────────────────────────
  /** Returns the Socratic level to use for this question (1..3) and advances it. */
  nextTutorLevel(): number {
    const room = this._state.room;
    const next = (this._state.tutorLevels[room] ?? 0) + 1;
    this._state.tutorLevels[room] = next;
    return Math.min(3, next);
  }

  currentTutorLevel(): number {
    return Math.min(3, (this._state.tutorLevels[this._state.room] ?? 0) + 1);
  }

  /** Expected NaOH mass for tests / UI hints for the current oil mass. */
  getExpectedNaohMass(): number {
    const oil = this._state.room2.oilMass ?? 300;
    return requiredNaoh(oil);
  }
}
