import { INCIDENTS, ITEMS, ROOM_META, STEPS, getCurrentStep } from './content';
import { localizedText } from './i18n';
import type { GameState, Lang, Loc } from './types';

export interface FallbackHint {
  stepId: string | null;
  text: Loc;
}

const ROOM_COMPLETE_HINT: Loc = {
  id: 'Semua tujuan di ruang ini sudah selesai. Dekati pintu, jawab pertanyaan pemahaman bila belum, lalu lanjutkan.',
  en: 'Every goal in this room is complete. Go to the door, answer the comprehension question if you have not yet, then continue.',
};

const VAULT_HINT: Loc = {
  id: 'Kamu sudah berada di Vault. Tidak ada teka-teki lagi — bawa prinsip keselamatan yang tadi kamu pelajari ke dunia nyata.',
  en: 'You are in the Vault. No more puzzles — carry the safety principles you practised into the real world.',
};

const NO_INCIDENT: Loc = { id: 'belum ada', en: 'none' };
const EMPTY_HAND: Loc = { id: 'tangan kosong', en: 'empty hand' };

/** Scripted Socratic hint used whenever the AI endpoint is unavailable or fails. */
export const getFallbackHint = (state: GameState, level: number): FallbackHint => {
  const step = getCurrentStep(state);
  const lvl = Math.min(3, Math.max(1, level));
  if (!step) {
    return { stepId: null, text: state.room === 'vault' ? VAULT_HINT : ROOM_COMPLETE_HINT };
  }
  const text = lvl === 1 ? step.hint.question : lvl === 2 ? step.hint.analogy : step.hint.concept;
  return { stepId: step.id, text };
};

/** Newlines make bilingual fallback hints readable in the chat bubble. */
export const hintDisplayText = (pair: Loc, lang: Lang): string =>
  lang === 'both' ? `${pair.id}\n${pair.en}` : localizedText(pair, lang);

export interface TutorContextPayload {
  roomId: string;
  roomName: string;
  completedSteps: string[];
  heldItem: string;
  lastIncident: string;
  level: number;
  language: Lang;
}

export const buildTutorContext = (state: GameState, level: number, lang: Lang): TutorContextPayload => {
  const room = state.room;
  const completedSteps = STEPS[room]
    .filter((step) => step.done(state))
    .map((step) => localizedText(step.title, lang === 'en' ? 'en' : 'id'));
  const held = state.hand ? localizedText(ITEMS[state.hand]?.name ?? { id: state.hand, en: state.hand }, lang) : localizedText(EMPTY_HAND, lang);
  const incident = state.lastIncident ? INCIDENTS[state.lastIncident] : null;
  const incidentText = incident
    ? `#${incident.no} ${localizedText(incident.title, lang)}`
    : localizedText(NO_INCIDENT, lang);
  return {
    roomId: room,
    roomName: localizedText(ROOM_META[room].title, lang),
    completedSteps,
    heldItem: held,
    lastIncident: incidentText,
    level: Math.min(3, Math.max(1, level)),
    language: lang,
  };
};

/** Exported for tests: ensures every non-vault room has a current step or a completion hint. */
export const countSteps = (room: keyof typeof STEPS): number => STEPS[room].length;
