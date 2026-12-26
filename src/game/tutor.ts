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
}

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
  const timeoutMs = options.timeoutMs ?? 22_000;
  const clean = message.trim().slice(0, 300);
  const level = store.nextTutorLevel();
  const lang = store.state.lang as Lang;
  const context = buildTutorContext(store.state, level, lang);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl('/api/mizou', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        history: history
          .filter((m) => !m.error)
          .slice(-6)
          .map(({ role, content }) => ({ role, content: content.slice(0, 600) })),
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
      return { text: tutorErrorMessage(code, lang), error: code, level };
    }
    const data = (await res.json()) as { reply?: unknown; truncated?: unknown };
    if (typeof data.reply !== 'string' || data.reply.trim().length === 0) {
      console.warn('[tutor] AI returned empty reply');
      return { text: tutorErrorMessage('ai_unavailable', lang), error: 'ai_unavailable', level };
    }
    const truncated = data.truncated === true;
    return {
      text: data.reply.trim().slice(0, 1500),
      ...(truncated ? { truncated: true } : {}),
      level,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const code: TutorErrorCode = isTimeout ? 'ai_timeout' : 'ai_unavailable';
    const reason = err instanceof Error ? `${err.name}: ${err.message}` : 'unknown_error';
    console.warn('[tutor] AI request threw:', reason);
    return { text: tutorErrorMessage(code, lang), error: code, level };
  } finally {
    clearTimeout(timer);
  }
};
