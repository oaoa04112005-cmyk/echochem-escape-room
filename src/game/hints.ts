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

const joinLoc = (...parts: Loc[]): Loc => ({
  id: parts.map((p) => p.id).join('\n\n'),
  en: parts.map((p) => p.en).join('\n\n'),
});

/**
 * Scripted hint used whenever the AI endpoint is unavailable or fails.
 * Explain-first ordering: level 1 explains (why + concept) then asks the trigger question,
 * level 2 uses the simpler analogy + question, level 3 states concept + why.
 * `simplify` always forces the simpler analogy + question.
 */
export const getFallbackHint = (
  state: GameState,
  level: number,
  simplify = false,
): FallbackHint => {
  const step = getCurrentStep(state);
  const lvl = Math.min(3, Math.max(1, level));
  if (!step) {
    return { stepId: null, text: state.room === 'vault' ? VAULT_HINT : ROOM_COMPLETE_HINT };
  }
  const { question, analogy, concept, why } = step.hint;
  const text =
    simplify || lvl === 2
      ? joinLoc(analogy, question)
      : lvl === 1
        ? joinLoc(why, concept, question)
        : joinLoc(concept, why);
  return { stepId: step.id, text };
};

const CONFUSED_PATTERNS = [
  /\b(?:gak|ga|nggak|ngga|tidak|belum|bukan|ndak)\s+(?:paham|ngerti|mengerti|jelas|tahu)\b/i,
  /\b(?:bingung|membingungkan|kurang\s+paham|kurang\s+jelas|kurang\s+ngerti)\b/i,
  /\bmaksud(?:nya|mu)\b/i,
  /\bgimana\s*(?:\?|$)/i,
  /\bgimana\s+(?:sih|ya|itu|kak)\b/i,
  /\b(?:jelas(?:kan|in)?|ulang(?:i)?)\b[^.?!]*\b(?:lebih\s+)?(?:sederhana|mudah|simple|pelan|perlahan)\b/i,
  /\b(?:i\s+)?(?:don'?t|do\s+not|dont)\s+(?:understand|get\s+it)\b/i,
  /\b(?:confus(?:ed|ing)|not\s+clear|unclear)\b/i,
  /\bwhat\s+do\s+you\s+mean\b/i,
  /\bexplain\s+(?:it\s+)?(?:more\s+)?(?:simply|simpler|again|in\s+simple\s+terms)\b/i,
  /\b(?:in\s+)?(?:simpler|simple)\s+(?:terms|words|language)\b/i,
];

/** True when the user's message signals they did not understand and want a simpler re-explanation. */
export const isConfusedMessage = (message: string): boolean =>
  typeof message === 'string' && CONFUSED_PATTERNS.some((re) => re.test(message));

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
  simplify: boolean;
}

export const buildTutorContext = (
  state: GameState,
  level: number,
  lang: Lang,
  simplify = false,
): TutorContextPayload => {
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
    simplify: simplify === true,
  };
};

/** Exported for tests: ensures every non-vault room has a current step or a completion hint. */
export const countSteps = (room: keyof typeof STEPS): number => STEPS[room].length;
