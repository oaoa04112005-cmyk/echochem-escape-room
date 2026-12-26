import { INCIDENTS, ITEMS, ROOM_META, STEPS } from './content';
import { localizedText } from './i18n';
import type { GameState, Lang, Loc } from './types';

const NO_INCIDENT: Loc = { id: 'belum ada', en: 'none' };
const EMPTY_HAND: Loc = { id: 'tangan kosong', en: 'empty hand' };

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
  const held = state.hand
    ? localizedText(ITEMS[state.hand]?.name ?? { id: state.hand, en: state.hand }, lang)
    : localizedText(EMPTY_HAND, lang);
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

/** Exported for tests: counts the configured steps for a room. */
export const countSteps = (room: keyof typeof STEPS): number => STEPS[room].length;
