export interface MizouRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
  connection?: { remoteAddress?: string };
}

export interface MizouTutorContext {
  roomId?: 'room1' | 'room2' | 'room3' | 'vault';
  roomName?: string;
  completedSteps?: string[];
  heldItem?: string;
  lastIncident?: string;
  level?: number;
  language?: 'id' | 'en' | 'both';
  /** True asks the tutor to re-explain in simpler everyday language. */
  simplify?: boolean;
}

export interface MizouRequestBody {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  context?: MizouTutorContext;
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
