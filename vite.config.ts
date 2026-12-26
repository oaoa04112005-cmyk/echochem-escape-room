import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import handler from './api/mizou.js';
import type { MizouRequest, MizouResponse } from './api/mizou.js';

const MIZOU_PATH = '/api/mizou';
const BODY_LIMIT = 16 * 1024;
const RAW_LIMIT = 64 * 1024;
const ENV_KEYS = ['AI_API_KEYS', 'AI_API_KEY', 'OPENAI_API_KEY', 'AI_BASE_URL', 'AI_MODEL'] as const;

const readRaw = (req: IncomingMessage): Promise<string> =>
  new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    const finish = (value: string): void => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > RAW_LIMIT) {
        finish('');
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => finish(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => finish(''));
  });

/** Dev/preview adapter: gives the Vercel-style serverless handler a parsed `req.body` and `res.status/json`. */
const serveMizou: Connect.NextHandleFunction = (req, res, next) => {
  if (!req.url || new URL(req.url, 'http://localhost').pathname !== MIZOU_PATH) {
    next();
    return;
  }
  void (async () => {
    const raw = req.method === 'POST' ? await readRaw(req) : '';
    let body: unknown;
    if (raw.length > 0) {
      if (Buffer.byteLength(raw, 'utf8') > BODY_LIMIT) body = Buffer.alloc(BODY_LIMIT + 1);
      else {
        try {
          body = JSON.parse(raw);
        } catch {
          body = raw;
        }
      }
    }
    const adaptedReq = req as IncomingMessage & { body?: unknown };
    adaptedReq.body = body;
    const adaptedRes = res as ServerResponse & { status?: (code: number) => unknown; json?: (payload: unknown) => unknown };
    adaptedRes.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    adaptedRes.json = (payload: unknown) => {
      if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(payload));
      return res;
    };
    try {
      await handler(adaptedReq as MizouRequest, adaptedRes as MizouResponse);
    } catch (error) {
      console.error('[dev /api/mizou] handler failed', error);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'dev_middleware_error' }));
      }
    }
  })();
};

const mizouLocalPlugin = (env: Record<string, string>): Plugin => ({
  name: 'ecochem-mizou-local',
  config() {
    for (const key of ENV_KEYS) {
      const value = env[key];
      if (value && !process.env[key]) process.env[key] = value;
    }
  },
  configureServer(server) {
    server.middlewares.use(serveMizou);
  },
  configurePreviewServer(server) {
    server.middlewares.use(serveMizou);
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [mizouLocalPlugin(env)],
    build: { chunkSizeWarningLimit: 1000 },
  };
});
