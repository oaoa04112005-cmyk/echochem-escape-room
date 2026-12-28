import { buildTutorContext } from './hints';
import { UI } from './i18n';
import type { GameStore } from './state';
import type { Lang, Loc } from './types';

export type TutorErrorCode =
  | 'ai_quota_exceeded'
  | 'ai_rate_limited'
  | 'ai_timeout'
  | 'ai_not_configured'
  | 'ai_unavailable';

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  /** Error code when the AI endpoint failed (never sent back as AI context). */
  error?: TutorErrorCode;
  /** True when the model stopped early because max_tokens was reached. */
  truncated?: boolean;
}

export interface TutorReply {
  text: string;
  error?: TutorErrorCode;
  truncated?: boolean;
  level: number;
}

export interface AskTutorOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** Called with the accumulated reply whenever a streamed delta arrives. */
  onDelta?: (partial: string) => void;
}

export const TUTOR_MAX_MESSAGE_CHARS = 600;
const MAX_HISTORY_ITEMS = 10;
const MAX_HISTORY_CHARS = 1000;
const MAX_REPLY_CHARS = 4000;
const DEFAULT_TIMEOUT_MS = 70_000;

const ERROR_COPY: Record<TutorErrorCode, Loc> = {
  ai_quota_exceeded: UI.tutorErrorQuota,
  ai_rate_limited: UI.tutorErrorRateLimit,
  ai_timeout: UI.tutorErrorTimeout,
  ai_not_configured: UI.tutorErrorNotConfigured,
  ai_unavailable: UI.tutorErrorUnavailable,
};

export const tutorErrorMessage = (code: TutorErrorCode, lang: Lang): string => {
  const pair = ERROR_COPY[code] ?? UI.tutorErrorUnavailable;
  return lang === 'both' ? `${pair.id}\n${pair.en}` : lang === 'en' ? pair.en : pair.id;
};

const normalizeErrorCode = (raw: string, status: number): TutorErrorCode => {
  if (raw === 'ai_quota_exceeded') return 'ai_quota_exceeded';
  if (raw === 'ai_rate_limited' || raw === 'rate_limited' || status === 429) return 'ai_rate_limited';
  if (raw === 'ai_timeout' || status === 504) return 'ai_timeout';
  if (raw === 'ai_not_configured') return 'ai_not_configured';
  return 'ai_unavailable';
};

/**
 * Ask Professor Mizou. Always uses the server AI endpoint with no local scripted fallback.
 * Errors return a structured error code and clear message so failures are visible and honest.
 */
export const askTutor = async (
  store: GameStore,
  message: string,
  history: TutorMessage[],
  options: AskTutorOptions = {},
): Promise<TutorReply> => {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const clean = message.trim().slice(0, TUTOR_MAX_MESSAGE_CHARS);
  const level = store.nextTutorLevel();
  const lang = store.state.lang as Lang;
  const context = buildTutorContext(store.state, level, lang);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let partial = '';

  const fail = (code: TutorErrorCode): TutorReply => {
    const notice = tutorErrorMessage(code, lang);
    return {
      text: partial.trim() ? `${partial.trim()}\n\n${notice}` : notice,
      error: code,
      level,
    };
  };

  try {
    const res = await fetchImpl('/api/mizou', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
      },
      body: JSON.stringify({
        message: clean,
        history: history
          .filter((m) => !m.error)
          .slice(-MAX_HISTORY_ITEMS)
          .map(({ role, content }) => ({
            role,
            content: content.slice(0, MAX_HISTORY_CHARS),
          })),
        context,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      let errCode = '';
      try {
        const body = (await res.json()) as { error?: unknown };
        if (typeof body.error === 'string') errCode = body.error;
      } catch {
        errCode = '';
      }
      const code = normalizeErrorCode(errCode, res.status);
      console.warn('[tutor] AI request failed:', res.status, code);
      return fail(code);
    }

    const contentType = res.headers?.get?.('content-type') || '';
    if (/text\/event-stream/i.test(contentType)) {
      const streamState: {
        error: TutorErrorCode | null;
        finished: boolean;
        truncated: boolean;
      } = { error: null, finished: false, truncated: false };

      const applyEvent = (event: Record<string, unknown>): void => {
        if (typeof event.error === 'string') {
          streamState.error = normalizeErrorCode(event.error, 200);
          return;
        }
        if (typeof event.delta === 'string' && partial.length < MAX_REPLY_CHARS) {
          partial += event.delta.slice(0, MAX_REPLY_CHARS - partial.length);
          options.onDelta?.(partial);
        }
        if (event.truncated === true) streamState.truncated = true;
        if (event.done === true) streamState.finished = true;
      };

      const applyBlock = (block: string): void => {
        const data = block
          .split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trimStart())
          .join('\n')
          .trim();
        if (!data || data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data) as unknown;
          if (parsed && typeof parsed === 'object') {
            applyEvent(parsed as Record<string, unknown>);
          }
        } catch {
          // ignore malformed keep-alive/partial frames
        }
      };

      if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!streamState.error && !streamState.finished) {
          const { value, done } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            for (const block of buffer.split(/\r?\n\r?\n/)) {
              applyBlock(block);
              if (streamState.error || streamState.finished) break;
            }
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          let match = buffer.match(/\r?\n\r?\n/);
          while (match && match.index !== undefined) {
            applyBlock(buffer.slice(0, match.index));
            buffer = buffer.slice(match.index + match[0].length);
            if (streamState.error || streamState.finished) break;
            match = buffer.match(/\r?\n\r?\n/);
          }
        }
      } else {
        const text = await res.text();
        for (const block of text.split(/\r?\n\r?\n/)) {
          applyBlock(block);
          if (streamState.error || streamState.finished) break;
        }
      }

      if (!streamState.error && !streamState.finished) {
        streamState.error = 'ai_unavailable';
      }
      if (streamState.error) {
        console.warn('[tutor] AI stream failed:', streamState.error);
        return fail(streamState.error);
      }
      const text = partial.trim().slice(0, MAX_REPLY_CHARS);
      if (!text) {
        console.warn('[tutor] AI returned empty reply');
        return fail('ai_unavailable');
      }
      return {
        text,
        ...(streamState.truncated ? { truncated: true } : {}),
        level,
      };
    }

    const data = (await res.json()) as { reply?: unknown; truncated?: unknown };
    if (typeof data.reply !== 'string' || data.reply.trim().length === 0) {
      console.warn('[tutor] AI returned empty reply');
      return fail('ai_unavailable');
    }
    const truncated = data.truncated === true;
    return {
      text: data.reply.trim().slice(0, MAX_REPLY_CHARS),
      ...(truncated ? { truncated: true } : {}),
      level,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const code: TutorErrorCode = isTimeout ? 'ai_timeout' : 'ai_unavailable';
    const reason = err instanceof Error ? `${err.name}: ${err.message}` : 'unknown_error';
    console.warn('[tutor] AI request threw:', reason);
    return fail(code);
  } finally {
    clearTimeout(timer);
  }
};
