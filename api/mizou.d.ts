export interface MizouRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
  connection?: { remoteAddress?: string };
}

export interface MizouResponse {
  status(code: number): unknown;
  json(body: unknown): unknown;
  setHeader(name: string, value: string): unknown;
  end?(body?: unknown): unknown;
}

/**
 * POST /api/mizou — Profesor Mizou tutor endpoint.
 * 200 { reply } | 400 { error } | 405 { error } | 413 { error } |
 * 429 { error: 'rate_limited', retryAfter } | 502 { error: 'ai_unavailable' } |
 * 503 { error: 'ai_not_configured' }
 */
export default function handler(req: MizouRequest, res: MizouResponse): Promise<void>;
