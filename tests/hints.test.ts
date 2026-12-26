import { describe, expect, it, vi } from 'vitest';
import {
  INCIDENT_LIST,
  INCIDENTS,
  QUIZZES,
  ROOM_ORDER,
  SAMPLES,
  STATIONS,
  STEPS,
  getCurrentStep,
  isRoomTargetDone,
} from '../src/game/content';
import { buildTutorContext, getFallbackHint, hintDisplayText } from '../src/game/hints';
import { GameStore } from '../src/game/state';
import { askTutor, type TutorMessage } from '../src/game/tutor';
import type { Loc, RoomId } from '../src/game/types';

const expectLoc = (pair: Loc, where: string): boolean => {
  expect(pair.id.trim().length, `${where}.id`).toBeGreaterThan(0);
  expect(pair.en.trim().length, `${where}.en`).toBeGreaterThan(0);
  return pair.id !== pair.en;
};

describe('content completeness', () => {
  it('defines the 15 PRD incidents, each with cause, chemistry, real action and bilingual copy', () => {
    expect(INCIDENT_LIST).toHaveLength(15);
    for (let no = 1; no <= 15; no += 1) {
      const inc = INCIDENTS[no];
      expect(inc, `incident ${no}`).toBeDefined();
      expect(inc!.no).toBe(no);
      expectLoc(inc!.title, `incident ${no} title`);
      expect(expectLoc(inc!.cause, `incident ${no} cause`)).toBe(true);
      expect(expectLoc(inc!.chemistry, `incident ${no} chemistry`)).toBe(true);
      expect(expectLoc(inc!.action, `incident ${no} action`)).toBe(true);
    }
  });

  it('defines three quizzes with valid answer indexes and unique options', () => {
    for (const room of ['room1', 'room2', 'room3'] as const) {
      const quiz = QUIZZES[room];
      expect(quiz.options.length).toBeGreaterThanOrEqual(3);
      expect(quiz.correct).toBeGreaterThanOrEqual(0);
      expect(quiz.correct).toBeLessThan(quiz.options.length);
      expect(new Set(quiz.options.map((o) => o.id)).size).toBe(quiz.options.length);
      expectLoc(quiz.question, `${room} quiz`);
      expectLoc(quiz.hint, `${room} quiz hint`);
      expectLoc(quiz.explanation, `${room} quiz explanation`);
      quiz.options.forEach((o, i) => expectLoc(o, `${room} option ${i}`));
    }
  });

  it('defines all 8 samples and every station has a bilingual label and reachable coordinates', () => {
    expect(Object.keys(SAMPLES)).toHaveLength(8);
    for (const room of ROOM_ORDER) {
      const roomName = room as RoomId;
      for (const st of STATIONS[roomName] ?? []) {
        expectLoc(st.label, `${roomName}/${st.id}`);
        expect(Number.isFinite(st.pos[0] + st.pos[1] + st.pos[2])).toBe(true);
        expect(Number.isFinite(st.access[0] + st.access[1])).toBe(true);
        expect(st.radius).toBeGreaterThan(0);
      }
    }
  });
});

describe('Socratic fallback hints', () => {
  it('gives a distinct bilingual tier for every step in every room', () => {
    for (const room of ['room1', 'room2', 'room3'] as const) {
      expect(STEPS[room].length).toBeGreaterThan(0);
      for (const step of STEPS[room]) {
        expectLoc(step.title, `${room}/${step.id} title`);
        expectLoc(step.hint.question, `${room}/${step.id} question`);
        expectLoc(step.hint.analogy, `${room}/${step.id} analogy`);
        expectLoc(step.hint.concept, `${room}/${step.id} concept`);
        expect(step.hint.question.id).not.toBe(step.hint.analogy.id);
        expect(step.hint.analogy.id).not.toBe(step.hint.concept.id);
      }
    }
  });

  it('escalates question → analogy → concept as levels rise and clamps to 1..3', () => {
    const store = new GameStore(null);
    const step = getCurrentStep(store.state);
    expect(step).not.toBeNull();
    expect(getFallbackHint(store.state, 1)).toEqual({ stepId: step!.id, text: step!.hint.question });
    expect(getFallbackHint(store.state, 2)).toEqual({ stepId: step!.id, text: step!.hint.analogy });
    expect(getFallbackHint(store.state, 3)).toEqual({ stepId: step!.id, text: step!.hint.concept });
    expect(getFallbackHint(store.state, 0).text).toEqual(step!.hint.question);
    expect(getFallbackHint(store.state, 99).text).toEqual(step!.hint.concept);
  });

  it('returns a completion hint once the room is finished and a vault hint in the vault', () => {
    const store = new GameStore(null);
    const finishRoom1 = (): void => {
      store.takeCoat();
      store.pickUp('cabbage');
      store.cutCabbage();
      store.pickUp('choppedCabbage');
      store.putCabbageInPot();
      store.setPotTemp(92);
      store.completeExtract();
      store.applyIndicator();
      for (let i = 0; i < 7; i += 1) store.addNeutraliserDrop('naoh');
      store.disposeWaste();
      expect(store.submitQuiz('room1', QUIZZES.room1.correct).ok).toBe(true);
    };
    finishRoom1();
    expect(isRoomTargetDone(store.state, 'room1')).toBe(true);
    expect(getCurrentStep(store.state)).toBeNull();
    const done = getFallbackHint(store.state, 1);
    expect(done.stepId).toBeNull();
    expect(done.text.id).toContain('pintu');
    expect(done.text.en.toLowerCase()).toContain('door');

    store.restart();
    expect(getFallbackHint(store.state, 1).stepId).not.toBeNull();
  });

  it('returns topic-matched bilingual fallbacks instead of lab coat text for all core concepts', () => {
    const store = new GameStore(null);

    const cases: Array<[string, string]> = [
      ['pH itu apa', 'ph-definition'],
      ['what is pH', 'ph-definition'],
      ['apa bedanya asam dan basa?', 'acid-base'],
      ['apa itu asam basa', 'acid-base'],
      ['asam-basa itu apa?', 'acid-base'],
      ['what is acid base', 'acid-base'],
      ['KENAPA PH HARUS NETRAL SAAT DIBUANG', 'neutralize-waste'],
      ['why neutralize waste', 'neutralize-waste'],
      ['kenapa kubis ungu berubah warna karena antosianin?', 'cabbage-indicator'],
      ['kenapa minyak jelantah perlu disaring?', 'oil-filtration'],
      ['Apa fungsi TARE saat menimbang NaOH?', 'tare-function'],
      ['kenapa NaOH korosif dan eksotermis?', 'naoh-safety'],
      ['kenapa dipanaskan', 'heating-saponification'],
      ['why heat the mixture', 'heating-saponification'],
      ['Kenapa breaker listrik turun?', 'electric-overload'],
      ['apa fungsi lemari asam / fume hood?', 'fume-hood'],
      ['Kenapa pemutih NaOCl dan asam HCl atau amonia bahaya?', 'cleaner-mixing'],
      ['Kenapa perlu pakai jas lab?', 'topic-ppe'],
    ];

    for (const [question, expectedId] of cases) {
      const result = getFallbackHint(store.state, 1, question);
      expect(result.stepId, question).toBe(expectedId);
      expect(result.text.id.trim().endsWith('?'), `${question} (id)`).toBe(true);
      expect(result.text.en.trim().endsWith('?'), `${question} (en)`).toBe(true);
      expect(result.text.id).not.toBe(result.text.en);
    }

    const simple = getFallbackHint(store.state, 1, 'Aku belum paham, jelaskan lebih sederhana');
    expect(simple.stepId).toBe(getCurrentStep(store.state)!.id);
    expect(simple.text.id.trim().endsWith('?')).toBe(true);

    const noInc = getFallbackHint(store.state, 1, 'Aku kena insiden, apa penyebabnya?');
    expect(noInc.text.id.trim().endsWith('?')).toBe(true);
  });

  it('formats bilingual hints on two lines', () => {
    const pair: Loc = { id: 'id', en: 'en' };
    expect(hintDisplayText(pair, 'id')).toBe('id');
    expect(hintDisplayText(pair, 'en')).toBe('en');
    expect(hintDisplayText(pair, 'both')).toBe('id\nen');
  });
});

describe('tutor context and askTutor', () => {
  it('builds a context snapshot from live game state', () => {
    const store = new GameStore(null);
    store.setLang('en');
    store.pickUp('cabbage');
    store.setPotTemp(80);
    store.touchPot();
    const ctx = buildTutorContext(store.state, 2, 'en');
    expect(ctx.roomId).toBe('room1');
    expect(ctx.level).toBe(2);
    expect(ctx.language).toBe('en');
    expect(ctx.heldItem.toLowerCase()).toContain('cabbage');
    expect(ctx.lastIncident).toContain('#3');
    expect(ctx.completedSteps).toEqual([]);
    expect(ctx.roomName.length).toBeGreaterThan(0);
  });

  it('sends only non-fallback history and returns the AI reply on success', async () => {
    const store = new GameStore(null);
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { history: Array<{ content: string }>; context: { level: number } };
      expect(body.history.map((h) => h.content)).toEqual(['earlier question', 'real answer']);
      expect(body.context.level).toBe(1);
      return new Response(JSON.stringify({ reply: '  What colour do you expect?  ' }), { status: 200 });
    });
    const history: TutorMessage[] = [
      { role: 'user', content: 'earlier question' },
      { role: 'assistant', content: 'scripted', fallback: true },
      { role: 'assistant', content: 'real answer' },
    ];
    const reply = await askTutor(store, '  how do I do this?  ', history, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(reply).toEqual({ text: 'What colour do you expect?', fallback: false, level: 1 });
    expect(fetchImpl).toHaveBeenCalledWith('/api/mizou', expect.objectContaining({ method: 'POST' }));
  });

  it('falls back to the scripted hint on HTTP error, empty reply, network error and timeout', async () => {
    const store = new GameStore(null);

    const httpError = vi.fn(async () => new Response('nope', { status: 503 }));
    const empty = vi.fn(async () => new Response(JSON.stringify({ reply: '   ' }), { status: 200 }));
    const network = vi.fn(async () => {
      throw new TypeError('offline');
    });
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );

    const impls = [httpError, empty, network, hanging];
    for (let i = 0; i < impls.length; i += 1) {
      const level = Math.min(3, i + 1);
      const expected = getFallbackHint(store.state, level).text;
      const reply = await askTutor(store, 'help', [], {
        fetchImpl: impls[i] as unknown as typeof fetch,
        timeoutMs: 20,
      });
      expect(reply.fallback).toBe(true);
      expect(reply.text).toBe(expected.id);
      expect(reply.level).toBe(level);
    }
  });
});
