import { describe, expect, it, vi } from 'vitest';
import {
  INCIDENT_LIST,
  INCIDENTS,
  QUIZZES,
  ROOM_ORDER,
  SAMPLES,
  STATIONS,
  STEPS,
} from '../src/game/content';
import { buildTutorContext, countSteps } from '../src/game/hints';
import { GameStore } from '../src/game/state';
import { askTutor, tutorErrorMessage, type TutorMessage } from '../src/game/tutor';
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

  it('defines bilingual Socratic step metadata for every playable room', () => {
    for (const room of ['room1', 'room2', 'room3'] as const) {
      expect(countSteps(room)).toBeGreaterThan(0);
      for (const step of STEPS[room]) {
        expectLoc(step.title, `${room}/${step.id} title`);
        expectLoc(step.hint.question, `${room}/${step.id} question`);
        expectLoc(step.hint.analogy, `${room}/${step.id} analogy`);
        expectLoc(step.hint.concept, `${room}/${step.id} concept`);
      }
    }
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

  it('sends only non-error history and returns the AI reply (and truncated flag) on success', async () => {
    const store = new GameStore(null);
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { history: Array<{ content: string }>; context: { level: number } };
      expect(body.history.map((h) => h.content)).toEqual(['earlier question', 'real answer']);
      expect(body.context.level).toBe(1);
      return new Response(JSON.stringify({ reply: '  What colour do you expect?  ', truncated: true }), { status: 200 });
    });
    const history: TutorMessage[] = [
      { role: 'user', content: 'earlier question' },
      { role: 'assistant', content: 'error notice', error: 'ai_unavailable' },
      { role: 'assistant', content: 'real answer' },
    ];
    const reply = await askTutor(store, '  how do I do this?  ', history, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(reply).toEqual({ text: 'What colour do you expect?', truncated: true, level: 1 });
    expect(fetchImpl).toHaveBeenCalledWith('/api/mizou', expect.objectContaining({ method: 'POST' }));
  });

  it('streams SSE deltas through onDelta and returns the assembled reply', async () => {
    const store = new GameStore(null);
    const encoder = new TextEncoder();
    const fetchImpl = vi.fn(async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"delta":"Halo "}\n\n'));
            controller.enqueue(
              encoder.encode('data: {"delta":"dunia"}\n\ndata: {"done":true,"truncated":true}\n\n'),
            );
            controller.close();
          },
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      ),
    );
    const deltas: string[] = [];
    const reply = await askTutor(store, 'apa itu pH', [], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      onDelta: (partial) => deltas.push(partial),
    });
    expect(reply).toEqual({ text: 'Halo dunia', truncated: true, level: 1 });
    expect(deltas).toEqual(['Halo ', 'Halo dunia']);
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/mizou',
      expect.objectContaining({ headers: expect.objectContaining({ accept: 'text/event-stream' }) }),
    );
  });

  it('keeps partial streamed text and reports the error when the stream fails mid-answer', async () => {
    const store = new GameStore(null);
    const encoder = new TextEncoder();
    const fetchImpl = vi.fn(async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"delta":"Sebagian jawaban"}\n\n'));
            controller.enqueue(encoder.encode('data: {"error":"ai_timeout"}\n\n'));
            controller.close();
          },
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      ),
    );
    const reply = await askTutor(store, 'apa itu pH', [], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(reply.error).toBe('ai_timeout');
    expect(reply.text).toContain('Sebagian jawaban');
    expect(reply.text).toContain(tutorErrorMessage('ai_timeout', 'id'));
  });

  it('treats a stream that closes without a done event as incomplete', async () => {
    const store = new GameStore(null);
    const encoder = new TextEncoder();
    const fetchImpl = vi.fn(async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"delta":"Setengah jalan"}\n\n'));
            controller.close();
          },
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      ),
    );
    const reply = await askTutor(store, 'apa itu pH', [], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(reply.error).toBe('ai_unavailable');
    expect(reply.text).toContain('Setengah jalan');
  });

  it('returns honest structured errors instead of scripted fallbacks when the AI fails', async () => {
    const store = new GameStore(null);

    const quota = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(async () => new Response(JSON.stringify({ error: 'ai_quota_exceeded' }), { status: 503 })) as unknown as typeof fetch,
    });
    expect(quota.error).toBe('ai_quota_exceeded');
    expect(quota.text).toBe(tutorErrorMessage('ai_quota_exceeded', 'id'));

    const rate = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(async () => new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429 })) as unknown as typeof fetch,
    });
    expect(rate.error).toBe('ai_rate_limited');
    expect(rate.text).toBe(tutorErrorMessage('ai_rate_limited', 'id'));

    const notConfigured = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(async () => new Response(JSON.stringify({ error: 'ai_not_configured' }), { status: 503 })) as unknown as typeof fetch,
    });
    expect(notConfigured.error).toBe('ai_not_configured');
    expect(notConfigured.text).toBe(tutorErrorMessage('ai_not_configured', 'id'));

    const empty = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(async () => new Response(JSON.stringify({ reply: '   ' }), { status: 200 })) as unknown as typeof fetch,
    });
    expect(empty.error).toBe('ai_unavailable');
    expect(empty.text).toBe(tutorErrorMessage('ai_unavailable', 'id'));

    const network = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(async () => {
        throw new TypeError('offline');
      }) as unknown as typeof fetch,
    });
    expect(network.error).toBe('ai_unavailable');

    const hanging = await askTutor(store, 'apa itu asam', [], {
      fetchImpl: vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
          }),
      ) as unknown as typeof fetch,
      timeoutMs: 20,
    });
    expect(hanging.error).toBe('ai_timeout');
    expect(hanging.text).toBe(tutorErrorMessage('ai_timeout', 'id'));
  });
});
