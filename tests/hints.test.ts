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
import { buildTutorContext, getFallbackHint, hintDisplayText, isConfusedMessage } from '../src/game/hints';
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
        expectLoc(step.hint.why, `${room}/${step.id} why`);
        expect(step.hint.question.id).not.toBe(step.hint.analogy.id);
        expect(step.hint.analogy.id).not.toBe(step.hint.concept.id);
        expect(step.hint.why.id).not.toBe(step.hint.question.id);
        expect(step.hint.why.id).not.toBe(step.hint.analogy.id);
        expect(step.hint.why.id).not.toBe(step.hint.concept.id);
      }
    }
  });

  const expectOrder = (pair: Loc, parts: Loc[]): void => {
    for (const lang of ['id', 'en'] as const) {
      let prev = -1;
      for (const part of parts) {
        const at = pair[lang].indexOf(part[lang]);
        expect(at, `${lang} contains ${part[lang].slice(0, 24)}`).toBeGreaterThan(prev);
        prev = at;
      }
    }
  };

  it('explains first then asks the trigger, escalates by level, and simplifies when asked', () => {
    const store = new GameStore(null);
    const step = getCurrentStep(store.state);
    expect(step).not.toBeNull();
    const { question, analogy, concept, why } = step!.hint;

    const lvl1 = getFallbackHint(store.state, 1);
    expect(lvl1.stepId).toBe(step!.id);
    expectOrder(lvl1.text, [why, concept, question]);

    const lvl2 = getFallbackHint(store.state, 2);
    expect(lvl2.stepId).toBe(step!.id);
    expectOrder(lvl2.text, [analogy, question]);

    const lvl3 = getFallbackHint(store.state, 3);
    expect(lvl3.stepId).toBe(step!.id);
    expectOrder(lvl3.text, [concept, why]);

    expect(getFallbackHint(store.state, 0).text).toEqual(lvl1.text);
    expect(getFallbackHint(store.state, 99).text).toEqual(lvl3.text);

    for (const lvl of [1, 2, 3]) {
      const simple = getFallbackHint(store.state, lvl, true);
      expect(simple.stepId).toBe(step!.id);
      expect(simple.text).toEqual(lvl2.text);
      expectOrder(simple.text, [analogy, question]);
    }
  });

  it('flags confused messages without flagging ordinary content questions', () => {
    const confused = [
      'aku gak paham',
      'Aku belum paham, jelaskan lebih sederhana',
      'tidak paham',
      'bingung banget',
      'gak ngerti',
      'maksudnya?',
      'gimana?',
      'Apa maksudnya TARE?',
      "I don't understand",
      "I'm confused",
      'explain simpler please',
    ];
    for (const msg of confused) expect(isConfusedMessage(msg), msg).toBe(true);

    const normal = [
      'Apa langkah berikutnya?',
      'Kenapa langkah ini berbahaya?',
      'Aku baru kena insiden. Apa penyebabnya?',
      'Gimana cara menyaring minyak?',
      'What is the next step?',
      'Why is NaOH added to water?',
      'Apa fungsi TARE?',
    ];
    for (const msg of normal) expect(isConfusedMessage(msg), msg).toBe(false);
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

  it('returns topic-matched fallbacks instead of lab coat text when a free question is asked', () => {
    const store = new GameStore(null);

    const ph = getFallbackHint(store.state, 1, 'KENAPA PH HARUS NETRAL SAAT DIBUANG');
    expect(ph.stepId).toBe('topic-ph');
    expect(ph.text.id.toLowerCase()).toContain('ph');
    expect(ph.text.id.toLowerCase()).not.toContain('loker');
    expect(ph.text.id.trim().endsWith('?')).toBe(true);
    expect(ph.text.en.trim().endsWith('?')).toBe(true);

    const soap = getFallbackHint(store.state, 1, 'Apa fungsi TARE saat menimbang NaOH?');
    expect(soap.stepId).toBe('topic-soap');
    expect(soap.text.id.trim().endsWith('?')).toBe(true);

    const bleach = getFallbackHint(store.state, 1, 'Kenapa pemutih dan asam bahaya?');
    expect(bleach.stepId).toBe('topic-bleach');
    expect(bleach.text.id.trim().endsWith('?')).toBe(true);

    const electric = getFallbackHint(store.state, 1, 'Kenapa breaker listrik turun?');
    expect(electric.stepId).toBe('topic-electric');
    expect(electric.text.id.trim().endsWith('?')).toBe(true);

    const ppe = getFallbackHint(store.state, 1, 'Kenapa perlu pakai jas lab?');
    expect(ppe.stepId).toBe('topic-ppe');
    expect(ppe.text.id.trim().endsWith('?')).toBe(true);

    const whatIsPh = getFallbackHint(store.state, 1, 'Apa itu pH?');
    expect(whatIsPh.stepId).toBe('topic-ph');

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
    expect(ctx.simplify).toBe(false);
    expect(buildTutorContext(store.state, 2, 'en', true).simplify).toBe(true);
  });

  it('sends only non-fallback history and returns the AI reply on success', async () => {
    const store = new GameStore(null);
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as {
        history: Array<{ content: string }>;
        context: { level: number; simplify: boolean };
      };
      expect(body.history.map((h) => h.content)).toEqual(['earlier question', 'real answer']);
      expect(body.context.level).toBe(1);
      expect(body.context.simplify).toBe(false);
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

  it('marks confused messages as simplify and falls back to the simpler analogy + question', async () => {
    const store = new GameStore(null);
    const step = getCurrentStep(store.state)!;
    const okFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as {
        context: { level: number; simplify: boolean };
      };
      expect(body.context.simplify).toBe(true);
      expect(body.context.level).toBe(1);
      return new Response(JSON.stringify({ reply: 'Ok, simpler.' }), { status: 200 });
    });
    const reply = await askTutor(store, 'aku gak paham, jelaskan lebih sederhana', [], {
      fetchImpl: okFetch as unknown as typeof fetch,
    });
    expect(reply).toEqual({ text: 'Ok, simpler.', fallback: false, level: 1 });

    const failFetch = vi.fn(async () => new Response('nope', { status: 503 }));
    const fallback = await askTutor(store, 'bingung', [], {
      fetchImpl: failFetch as unknown as typeof fetch,
    });
    expect(fallback.fallback).toBe(true);
    expect(fallback.level).toBe(2);
    expect(fallback.text).toBe(getFallbackHint(store.state, 2, true).text.id);
    expect(fallback.text).toContain(step.hint.analogy.id);
    expect(fallback.text).toContain(step.hint.question.id);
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
