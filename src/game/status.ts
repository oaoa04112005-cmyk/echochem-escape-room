import { isRoomTargetDone } from './content';
import type { GameState, RoomId } from './types';

export type StationStatus = 'done' | 'next' | 'available' | 'locked' | 'alert';

/** Which stations the current objective points at (used for "next" highlight). */
const NEXT_BY_STEP: Record<string, string[]> = {
  'r1-coat': ['locker'],
  'r1-cut': ['cabbage', 'board'],
  'r1-boil': ['stove'],
  'r1-indicator': ['waste'],
  'r1-neutralize': ['waste'],
  'r1-dispose': ['waste'],
  'r1-quiz': ['door'],
  'r2-filter': ['filter'],
  'r2-weigh-oil': ['scale'],
  'r2-gloves-naoh': ['gloves', 'scale'],
  'r2-dissolve': ['lyeBench'],
  'r2-saponify': ['hotplate'],
  'r2-quiz': ['door'],
  'r3-labels': ['bottles'],
  'r3-store': ['storage'],
  'r3-leftover': ['labelStation'],
  'r3-hood': ['hood'],
  'r3-quiz': ['vaultDoor'],
};

const currentStepId = (s: GameState): string | null => {
  const pick = (pairs: Array<[boolean, string]>): string | null => pairs.find(([done]) => !done)?.[1] ?? null;
  switch (s.room) {
    case 'room1':
      return pick([
        [s.room1.coatWorn, 'r1-coat'],
        [s.room1.cabbageCut, 'r1-cut'],
        [s.room1.extractReady, 'r1-boil'],
        [s.room1.indicatorApplied, 'r1-indicator'],
        [s.room1.neutralized, 'r1-neutralize'],
        [s.room1.wasteDisposed, 'r1-dispose'],
        [s.room1.quizPassed, 'r1-quiz'],
      ]);
    case 'room2':
      return pick([
        [s.room2.oilFiltered, 'r2-filter'],
        [s.room2.oilWeighed, 'r2-weigh-oil'],
        [s.room2.glovesWorn && s.room2.naohWeighed, 'r2-gloves-naoh'],
        [s.room2.naohDissolved, 'r2-dissolve'],
        [s.room2.soapDone, 'r2-saponify'],
        [s.room2.quizPassed, 'r2-quiz'],
      ]);
    case 'room3':
      return pick([
        [s.room3.labelsRead, 'r3-labels'],
        [s.room3.bleachStored && s.room3.acidStored, 'r3-store'],
        [s.room3.leftoverLabeled, 'r3-leftover'],
        [s.room3.hoodWorked && s.room3.ventilationOn && s.room3.sash === 'closed', 'r3-hood'],
        [s.room3.quizPassed, 'r3-quiz'],
      ]);
    default:
      return null;
  }
};

export const getNextStations = (s: GameState): string[] => {
  const step = currentStepId(s);
  return step ? NEXT_BY_STEP[step] ?? [] : [];
};

const doneByStation = (s: GameState, stationId: string): boolean | null => {
  const r1 = s.room1;
  const r2 = s.room2;
  const r3 = s.room3;
  switch (stationId) {
    case 'locker':
      return r1.coatWorn;
    case 'cabbage':
      return r1.cabbageCut || r1.potHasCabbage || s.hand === 'cabbage' || s.hand === 'choppedCabbage';
    case 'board':
      return r1.cabbageCut;
    case 'stove':
      return r1.extractReady;
    case 'cloth':
      return null; // reusable tool
    case 'waste':
      return r1.wasteDisposed;
    case 'gloves':
      return r2.glovesWorn;
    case 'filter':
      return r2.oilFiltered;
    case 'scale':
      return r2.naohWeighed;
    case 'lyeBench':
      return r2.naohDissolved;
    case 'hotplate':
      return r2.soapDone;
    case 'hood':
      return r3.hoodWorked && r3.ventilationOn && r3.sash === 'closed';
    case 'bottles':
      return r3.labelsRead;
    case 'storage':
      return r3.bleachStored && r3.acidStored;
    case 'labelStation':
      return r3.leftoverLabeled;
    case 'door':
    case 'vaultDoor':
      return null; // door state depends on target + quiz
    case 'mizou':
    case 'sink':
    case 'panel':
    case 'mixBench':
      return null;
    default:
      return null;
  }
};

export const getStationStatus = (s: GameState, stationId: string): StationStatus => {
  const next = getNextStations(s);
  if (stationId === 'panel') return s.room2.breakerTripped ? 'alert' : 'available';
  if (stationId === 'sink') return s.room2.wetHands ? 'alert' : 'available';
  if (stationId === 'mixBench') return next.includes(stationId) ? 'next' : 'available';
  if (stationId === 'mizou') return 'available';

  if (stationId === 'door' || stationId === 'vaultDoor') {
    if (s.room === 'vault') return 'done';
    const target = isRoomTargetDone(s, s.room as Exclude<RoomId, 'vault'>);
    const quizPassed =
      s.room === 'room1' ? s.room1.quizPassed : s.room === 'room2' ? s.room2.quizPassed : s.room3.quizPassed;
    if (target && quizPassed) return 'done';
    if (target) return 'next';
    return 'locked';
  }

  const done = doneByStation(s, stationId);
  if (done === true) return 'done';
  if (next.includes(stationId)) return 'next';
  return 'available';
};
