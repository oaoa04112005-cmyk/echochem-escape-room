import { describe, expect, it, vi } from 'vitest';
import { QUIZZES, isRoomTargetDone } from '../src/game/content';
import {
  GameStore,
  STORAGE_KEY,
  applyRespawn,
  createInitialState,
  createMemoryStorage,
  type StorageLike,
} from '../src/game/state';
import type { RoomId } from '../src/game/types';

const answerQuiz = (store: GameStore, room: Exclude<RoomId, 'vault'>, correct = true): void => {
  const quiz = QUIZZES[room];
  const wrong = (quiz.correct + 1) % quiz.options.length;
  expect(store.submitQuiz(room, correct ? wrong : quiz.correct).ok).toBe(false);
  expect(store.submitQuiz(room, correct ? quiz.correct : wrong).ok).toBe(correct);
};

const finishRoom1 = (store: GameStore): void => {
  expect(store.takeCoat().ok).toBe(true);
  expect(store.pickUp('cabbage').ok).toBe(true);
  expect(store.cutCabbage().ok).toBe(true);
  expect(store.pickUp('choppedCabbage').ok).toBe(true);
  expect(store.putCabbageInPot().ok).toBe(true);
  store.setPotTemp(92);
  expect(store.completeExtract().ok).toBe(true);
  expect(store.applyIndicator().ok).toBe(true);
  for (let i = 0; i < 7; i += 1) expect(store.addNeutraliserDrop('naoh').ok).toBe(true);
  expect(store.state.room1.ph).toBe(7.1);
  expect(store.disposeWaste().ok).toBe(true);
  expect(isRoomTargetDone(store.state, 'room1')).toBe(true);
  answerQuiz(store, 'room1');
  expect(store.enterRoom('room2').ok).toBe(true);
};

const finishRoom2ToNapth = (store: GameStore): void => {
  finishRoom1(store);
  expect(store.filterOil(false).ok).toBe(false);
  store.setOilTemp(45);
  expect(store.filterOil(false).ok).toBe(true);
  expect(store.tareBowl().ok).toBe(true);
  expect(store.weighOil().ok).toBe(true);
  expect(store.takeGloves().ok).toBe(true);
  expect(store.tarePaper().ok).toBe(true);
  expect(store.weighNaoh().ok).toBe(true);
};

const finishRoom2 = (store: GameStore): void => {
  finishRoom2ToNapth(store);
  expect(store.dissolveNaoh('safe').ok).toBe(true);
  expect(store.mixForSoap().ok).toBe(true);
  expect(store.finishSoapBatch().ok).toBe(true);
  expect(isRoomTargetDone(store.state, 'room2')).toBe(true);
  answerQuiz(store, 'room2');
  expect(store.enterRoom('room3').ok).toBe(true);
};

const finishRoom3 = (store: GameStore): void => {
  finishRoom2(store);
  expect(store.readLabels().ok).toBe(true);
  expect(store.storeBottle('bleach').ok).toBe(true);
  expect(store.storeBottle('acid').ok).toBe(true);
  expect(store.labelLeftover(true).ok).toBe(true);
  expect(store.setHood({ ventilationOn: true, sash: 'working' }).ok).toBe(true);
  expect(store.setHood({ sash: 'closed' }).ok).toBe(true);
  expect(isRoomTargetDone(store.state, 'room3')).toBe(true);
  answerQuiz(store, 'room3');
  expect(store.enterRoom('vault').ok).toBe(true);
};

describe('fresh game', () => {
  it('starts in room 1 with Indonesian and no progress', () => {
    const store = new GameStore(null);
    const s = store.state;
    expect(s.room).toBe('room1');
    expect(s.lang).toBe('id');
    expect(s.hand).toBeNull();
    expect(s.samples).toEqual([]);
    expect(s.incidents).toEqual([]);
    expect(s.room1.potTemp).toBe(25);
    expect(s.room1.ph).toBe(2.2);
    expect(s.room2.oilTemp).toBe(150);
    expect(s.room3.sash).toBe('open');
    expect(isRoomTargetDone(s, 'room1')).toBe(false);
  });

  it('creates independent state objects', () => {
    const a = createInitialState();
    const b = createInitialState();
    a.room1.potTemp = 90;
    expect(b.room1.potTemp).toBe(25);
  });
});

describe('room 1 — Indicator Kitchen', () => {
  it('requires the lab coat and records incident 1', () => {
    const store = new GameStore(null);
    expect(store.guardCoat()).toBe(false);
    expect(store.state.lastIncident).toBe(1);
    expect(store.state.incidents.map((i) => i.incident)).toEqual([1]);
    expect(store.applyIndicator().ok).toBe(false);
    expect(store.state.lastIncident).toBe(1);
    expect(store.takeCoat().ok).toBe(true);
    expect(store.takeCoat().ok).toBe(false);
    expect(store.guardCoat()).toBe(true);
  });

  it('runs the full safe flow, gates the door on the quiz, and records every sample', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    expect(store.state.room).toBe('room2');
    expect(store.state.samples).toEqual(['cabbage', 'extract', 'waste']);
    expect(store.state.room1.quizPassed).toBe(true);
  });

  it('does not open the door before the room target is done', () => {
    const store = new GameStore(null);
    expect(store.enterRoom('room2').ok).toBe(false);
    expect(store.enterRoom('room2').reason).toBe('need_locked');
    expect(store.submitQuiz('room1', QUIZZES.room1.correct).ok).toBe(false);
  });

  it('handles the cloth, hot pot and taste-waste incidents', () => {
    const store = new GameStore(null);
    store.setPotTemp(80);
    expect(store.touchPot().ok).toBe(false);
    expect(store.state.lastIncident).toBe(3);
    expect(store.pickUp('cloth').ok).toBe(true);
    expect(store.touchPot().ok).toBe(true);
    store.tasteWaste();
    expect(store.state.lastIncident).toBe(4);
    expect(store.dropHand().ok).toBe(true);
    expect(store.dropHand().ok).toBe(false);
  });

  it('refuses to dispose un-neutralised waste and records incident 5', () => {
    const store = new GameStore(null);
    store.takeCoat();
    store.pickUp('cabbage');
    store.cutCabbage();
    store.pickUp('choppedCabbage');
    store.putCabbageInPot();
    store.setPotTemp(92);
    store.completeExtract();
    store.applyIndicator();
    expect(store.disposeWaste().ok).toBe(false);
    expect(store.state.lastIncident).toBe(5);
    expect(store.state.room1.wasteDisposed).toBe(false);
    for (let i = 0; i < 7; i += 1) store.addNeutraliserDrop('naoh');
    expect(store.state.room1.neutralized).toBe(true);
    expect(store.disposeWaste().ok).toBe(true);
  });

  it('recovers from a boil-over via Respawn without losing the cabbage in the pot', () => {
    const store = new GameStore(null);
    store.pickUp('cabbage');
    store.cutCabbage();
    store.pickUp('choppedCabbage');
    store.putCabbageInPot();
    store.setPotTemp(108);
    expect(store.completeExtract().ok).toBe(false);
    store.triggerIncident(2);
    store.respawn();
    expect(store.state.room1.potTemp).toBe(25);
    expect(store.state.room1.extractReady).toBe(false);
    expect(store.state.room1.potHasCabbage).toBe(true);
  });

  it('only completes extraction in the 85–100 °C zone', () => {
    const store = new GameStore(null);
    store.pickUp('cabbage');
    store.cutCabbage();
    store.pickUp('choppedCabbage');
    store.putCabbageInPot();
    store.setPotTemp(80);
    expect(store.completeExtract()).toMatchObject({ ok: false, reason: 'blocked' });
    store.setPotTemp(85);
    expect(store.completeExtract().ok).toBe(true);
  });

  it('allows overshoot correction at the waste bench', () => {
    const store = new GameStore(null);
    for (const fn of [
      () => store.takeCoat(),
      () => store.pickUp('cabbage'),
      () => store.cutCabbage(),
      () => store.pickUp('choppedCabbage'),
      () => store.putCabbageInPot(),
      () => store.setPotTemp(92),
      () => store.completeExtract(),
      () => store.applyIndicator(),
    ]) fn();
    for (let i = 0; i < 8; i += 1) store.addNeutraliserDrop('naoh');
    expect(store.state.room1.ph).toBe(7.8);
    expect(store.state.room1.neutralized).toBe(false);
    expect(store.disposeWaste().ok).toBe(false);
    store.addNeutraliserDrop('hcl');
    expect(store.state.room1.ph).toBe(7.1);
    expect(store.disposeWaste().ok).toBe(true);
  });
});

describe('room 2 — Used-Oil Workshop', () => {
  it('blocks hot or rushed filtering with incident 6, then works after cooling', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    expect(store.filterOil(false)).toMatchObject({ ok: false, incident: 6 });
    expect(store.filterOil(true)).toMatchObject({ ok: false, incident: 6 });
    expect(store.pourWaterOnOilFire()).toBeUndefined();
    expect(store.state.lastIncident).toBe(7);
    store.setOilTemp(60);
    expect(store.filterOil(false).ok).toBe(true);
    expect(store.state.hand).toBe('oilFiltered');
    expect(store.filterOil(false).ok).toBe(false);
  });

  it('records the wrong oil mass when TARE is skipped and can redo the weighing', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    store.setOilTemp(45);
    store.filterOil(false);
    expect(store.weighOil().ok).toBe(true);
    expect(store.state.room2.oilMass).toBe(352);
    expect(store.state.room2.tareSkipped).toBe(true);
    expect(store.state.hand).toBeNull();
    expect(store.resetOilWeighing().ok).toBe(true);
    expect(store.state.hand).toBe('oilFiltered');
    expect(store.state.room2.oilWeighed).toBe(false);
    expect(store.tareBowl().ok).toBe(true);
    expect(store.weighOil().ok).toBe(true);
    expect(store.state.room2.oilMass).toBe(300);
    expect(store.state.room2.tareSkipped).toBe(false);
  });

  it('requires gloves before weighing NaOH (incident 9)', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    store.setOilTemp(45);
    store.filterOil(false);
    store.tareBowl();
    store.weighOil();
    expect(store.weighNaoh()).toMatchObject({ ok: false, incident: 9 });
    expect(store.state.room2.naohWeighed).toBe(false);
    expect(store.state.lastIncident).toBe(9);
    store.takeGloves();
    store.tarePaper();
    expect(store.weighNaoh().ok).toBe(true);
    expect(store.state.room2.naohMass).toBe(40.2);
    expect(store.state.hand).toBe('naohPortion');
  });

  it('records the wrong NaOH mass when paper TARE is skipped', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    store.setOilTemp(45);
    store.filterOil(false);
    store.tareBowl();
    store.weighOil();
    store.takeGloves();
    expect(store.weighNaoh().ok).toBe(true);
    expect(store.state.room2.naohMass).toBe(41);
    expect(store.state.room2.paperTareSkipped).toBe(true);
  });

  it('rejects adding NaOH into water in the wrong order (incident 8) and recovers on Respawn', () => {
    const store = new GameStore(null);
    finishRoom2ToNapth(store);
    expect(store.dissolveNaoh('wrong')).toMatchObject({ ok: false, incident: 8 });
    expect(store.state.room2.naohDissolved).toBe(false);
    expect(store.state.hand).toBe('naohPortion');
    store.respawn();
    expect(store.state.room2.naohDissolved).toBe(false);
    expect(store.state.hand).toBe('naohPortion');
    expect(store.dissolveNaoh('safe').ok).toBe(true);
    expect(store.state.hand).toBeNull();
    expect(store.state.room2.naohDissolved).toBe(true);
  });

  it('rejects an incorrect soap batch and lets the player retry from oil weighing', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    store.setOilTemp(45);
    store.filterOil(false);
    store.tareBowl();
    store.weighOil();
    store.takeGloves();
    store.weighNaoh(); // paper tare skipped → 41.0 g
    store.dissolveNaoh('safe');
    store.mixForSoap();
    expect(store.finishSoapBatch()).toMatchObject({ ok: false, reason: 'blocked' });
    expect(store.state.room2.soapBatchFailed).toBe(true);
    expect(store.state.room2.soapDone).toBe(false);
    expect(store.retrySoapBatch().ok).toBe(true);
    expect(store.state.room2.oilFiltered).toBe(true);
    expect(store.state.room2.oilWeighed).toBe(false);
    expect(store.state.room2.naohWeighed).toBe(false);
    expect(store.state.room2.soapBatchFailed).toBe(false);
    expect(store.state.hand).toBe('oilFiltered');
  });

  it('trips the breaker when the extra heater is added and recovers on reset', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    expect(store.addExtraLoad()).toMatchObject({ ok: false, incident: 11 });
    expect(store.state.room2.breakerTripped).toBe(true);
    expect(store.state.room2.extraHeaterOn).toBe(true);
    expect(store.state.lastIncident).toBe(11);
    expect(store.resetBreaker()).toBe(true);
    expect(store.state.room2.breakerTripped).toBe(false);
    expect(store.state.room2.extraHeaterOn).toBe(false);
  });

  it('blocks touching the panel with wet hands (incident 12) until dried', () => {
    const store = new GameStore(null);
    finishRoom1(store);
    expect(store.washHands().ok).toBe(true);
    expect(store.state.room2.wetHands).toBe(true);
    expect(store.canTouchPanel()).toBe(false);
    expect(store.state.lastIncident).toBe(12);
    expect(store.resetBreaker()).toBe(false);
    expect(store.dryHands().ok).toBe(true);
    expect(store.canTouchPanel()).toBe(true);
    store.addExtraLoad();
    expect(store.resetBreaker()).toBe(true);
  });

  it('completes the room with correct tare and reaches room 3', () => {
    const store = new GameStore(null);
    finishRoom2(store);
    expect(store.state.room).toBe('room3');
    expect(store.state.samples).toEqual(expect.arrayContaining(['oil', 'soap']));
  });
});

describe('room 3 — Ventilation & Acid Cabinet', () => {
  it('completes the whole game and opens the Vault', () => {
    const store = new GameStore(null);
    finishRoom3(store);
    expect(store.state.room).toBe('vault');
    expect(store.state.samples).toEqual([
      'cabbage',
      'extract',
      'waste',
      'oil',
      'soap',
      'bleach',
      'acid',
      'leftover',
    ]);
    expect(store.enterRoom('room1').ok).toBe(false);
  });

  it('requires labels before storing bottles', () => {
    const store = new GameStore(null);
    finishRoom2(store);
    expect(store.storeBottle('bleach')).toMatchObject({ ok: false, reason: 'blocked' });
    store.readLabels();
    expect(store.storeBottle('bleach').ok).toBe(true);
    expect(store.storeBottle('bleach').ok).toBe(false);
    expect(store.storeBottle('acid').ok).toBe(true);
  });

  it('tracks hood work and only marks it done with ventilation on and sash closed', () => {
    const store = new GameStore(null);
    finishRoom2(store);
    expect(store.state.room3.hoodWorked).toBe(false);
    store.setHood({ ventilationOn: true, sash: 'open' });
    expect(store.state.room3.hoodWorked).toBe(false);
    store.setHood({ sash: 'working' });
    expect(store.state.room3.hoodWorked).toBe(true);
    expect(store.setHood({ ventilationOn: false }).ok).toBe(true);
    expect(store.setHood({ ventilationOn: true, sash: 'closed' }).ok).toBe(true);
  });

  it('records incidents 13, 14, 15 for unsafe room 3 actions', () => {
    const store = new GameStore(null);
    finishRoom2(store);
    store.readLabels();
    store.mixChemicals();
    expect(store.state.lastIncident).toBe(13);
    store.sniffBottle();
    expect(store.state.lastIncident).toBe(14);
    expect(store.labelLeftover(false)).toMatchObject({ ok: false, incident: 15 });
    expect(store.state.lastIncident).toBe(15);
    expect(store.state.room3.leftoverLabeled).toBe(false);
    expect(store.labelLeftover(true).ok).toBe(true);
  });
});

describe('respawn helper', () => {
  it('applies only the documented reset for each incident number', () => {
    const s = createInitialState();
    s.room2.oilTemp = 150;
    s.room2.oilFiltered = true;
    s.hand = 'oilFiltered';
    applyRespawn(s, 6);
    expect(s.room2.oilTemp).toBe(150);
    expect(s.room2.oilFiltered).toBe(false);
    expect(s.hand).toBeNull();

    s.room2.mixed = true;
    s.room2.soapTemp = 70;
    applyRespawn(s, 10);
    expect(s.room2.mixed).toBe(false);
    expect(s.room2.soapTemp).toBe(25);

    s.room2.breakerTripped = true;
    s.room2.extraHeaterOn = true;
    applyRespawn(s, 11);
    expect(s.room2.breakerTripped).toBe(true);
    expect(s.room2.extraHeaterOn).toBe(true);
    applyRespawn(s, null);
    expect(s.room2.breakerTripped).toBe(true);
  });
});

describe('events, tutor levels and persistence', () => {
  it('emits the expected event types', () => {
    const store = new GameStore(null);
    const events: string[] = [];
    const unsub = store.subscribe((_s, e) => events.push(e.type));
    store.setLang('en');
    store.setLang('en');
    store.setGuideSeen(true);
    store.takeCoat();
    store.triggerIncident(1);
    store.respawn();
    store.setPotTemp(90);
    store.clearIncidents();
    const before = events.length;
    store.restart();
    expect(events.slice(-1)[0]).toBe('room');
    expect(events).toContain('lang');
    expect(events).toContain('incident');
    expect(events).toContain('respawn');
    expect(events).toContain('tick');
    expect(events.filter((e) => e === 'lang')).toHaveLength(1);
    expect(store.state.room).toBe('room1');
    expect(store.state.room1.coatWorn).toBe(false);
    expect(before).toBeGreaterThan(0);
    unsub();
  });

  it('throws for an unknown incident number', () => {
    const store = new GameStore(null);
    expect(() => store.triggerIncident(99)).toThrow(/Unknown incident/);
  });

  it('advances Socratic levels 1→2→3 and caps at 3 per room', () => {
    const store = new GameStore(null);
    expect(store.currentTutorLevel()).toBe(1);
    expect(store.nextTutorLevel()).toBe(1);
    expect(store.nextTutorLevel()).toBe(2);
    expect(store.nextTutorLevel()).toBe(3);
    expect(store.nextTutorLevel()).toBe(3);
    expect(store.currentTutorLevel()).toBe(3);
  });

  it('persists only lang, guideSeen and incidents, and restores them without progress', () => {
    const storage = createMemoryStorage();
    const store = new GameStore(storage);
    store.setLang('both');
    store.setGuideSeen(true);
    store.takeCoat();
    store.setPotTemp(80);
    store.touchPot();
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    expect(Object.keys(saved).sort()).toEqual(['guideSeen', 'incidents', 'lang']);
    expect(saved.lang).toBe('both');
    expect(saved.guideSeen).toBe(true);
    expect((saved.incidents as unknown[]).length).toBe(1);

    const reloaded = new GameStore(storage);
    expect(reloaded.state.lang).toBe('both');
    expect(reloaded.state.guideSeen).toBe(true);
    expect(reloaded.state.incidents).toHaveLength(1);
    expect(reloaded.state.incidents[0]?.incident).toBe(3);
    expect(reloaded.state.room1.coatWorn).toBe(false);
    expect(reloaded.state.room).toBe('room1');
  });

  it('keeps language and incident log across a full restart', () => {
    const store = new GameStore(null);
    store.setLang('en');
    store.takeCoat();
    store.touchPot();
    const incidentsBefore = store.state.incidents.length;
    store.restart();
    expect(store.state.lang).toBe('en');
    expect(store.state.incidents).toHaveLength(incidentsBefore);
    expect(store.state.room1.coatWorn).toBe(false);
    expect(store.state.lastIncident).toBeNull();
  });

  it('survives corrupt or hostile persisted data', () => {
    const bad = createMemoryStorage();
    bad.setItem(STORAGE_KEY, '{not json');
    expect(() => new GameStore(bad)).not.toThrow();

    const mixed = createMemoryStorage();
    mixed.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lang: 'fr',
        guideSeen: 'yes',
        incidents: [
          { incident: 3, at: 1, room: 'room1' },
          { incident: 99, at: 2, room: 'room1' },
          { incident: 0, at: 3, room: 'room1' },
          { incident: '3', at: 4, room: 'room1' },
          { incident: 4, at: 'now', room: 'room1' },
          null,
        ],
      }),
    );
    const store = new GameStore(mixed);
    expect(store.state.lang).toBe('id');
    expect(store.state.guideSeen).toBe(false);
    expect(store.state.incidents).toHaveLength(1);
    expect(store.state.incidents[0]?.incident).toBe(3);
  });

  it('keeps running when storage write throws', () => {
    const throwing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
    };
    const store = new GameStore(throwing);
    expect(() => store.setLang('en')).not.toThrow();
    expect(store.state.lang).toBe('en');
    expect(() => store.triggerIncident(3)).not.toThrow();
    expect(store.state.incidents).toHaveLength(1);
  });

  it('clears incidents and emits a change event', () => {
    const store = new GameStore(null);
    const spy = vi.fn();
    const unsub = store.subscribe(spy);
    store.triggerIncident(3);
    store.clearIncidents();
    expect(store.state.incidents).toEqual([]);
    expect(spy).toHaveBeenLastCalledWith(store.state, { type: 'change' });
    unsub();
  });
});
