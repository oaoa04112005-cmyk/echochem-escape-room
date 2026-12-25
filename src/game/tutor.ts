import { buildTutorContext, getFallbackHint, hintDisplayText, isConfusedMessage } from './hints';
import type { GameStore } from './state';
import type { Lang } from './types';

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  /** True for locally generated fallback hints (not sent back as AI context). */
  fallback?: boolean;
}

export interface TutorReply {
  text: string;
  fallback: boolean;
  level: number;
}

export interface AskTutorOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Ask Professor Mizou. Context stays in sync with the game, the server owns the system prompt,
 * and any network/API failure falls back to a scripted Socratic hint so the game stays solvable.
 */
export const askTutor = async (
  store: GameStore,
  message: string,
  history: TutorMessage[],
  options: AskTutorOptions = {},
): Promise<TutorReply> => {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const clean = message.trim().slice(0, 300);
  const level = store.nextTutorLevel();
  const simplify = isConfusedMessage(clean);
  const context = buildTutorContext(store.state, level, store.state.lang, simplify);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl('/api/mizou', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        history: history
          .filter((m) => !m.fallback)
          .slice(-6)
          .map(({ role, content }) => ({ role, content: content.slice(0, 600) })),
        context,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`mizou_http_${res.status}`);
    const data = (await res.json()) as { reply?: unknown };
    if (typeof data.reply !== 'string' || data.reply.trim().length === 0) throw new Error('mizou_empty');
    return { text: data.reply.trim().slice(0, 1500), fallback: false, level };
  } catch {
    const hint = getFallbackHint(store.state, level, simplify);
    return { text: hintDisplayText(hint.text, store.state.lang as Lang), fallback: true, level };
  } finally {
    clearTimeout(timer);
  }
};
