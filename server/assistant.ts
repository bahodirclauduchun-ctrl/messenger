import type { IncomingMessage, ServerResponse } from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './knowledge';

const MODEL = 'claude-opus-5-5';
const MAX_HISTORY = 20;
const MAX_CHARS = 4000;

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: Buffer) => {
      data += chunk;
      if (data.length > 200_000) reject(new Error('too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

/** Brauzerdan kelgan tarixni tekshiradi: faqat user/assistant matnlari, user bilan boshlanadi va tugaydi */
function sanitize(raw: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  if (!Array.isArray(raw)) return null;
  const turns = raw
    .filter((m): m is ChatTurn => !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .filter((m) => m.content.trim())
    .slice(-MAX_HISTORY);
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') return null;
  return turns;
}

const sendJson = (res: ServerResponse, status: number, body: object) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
};

/**
 * POST /api/assistant  { messages: [{role, content}] }
 * Javob matni oqim (stream) ko'rinishida qaytadi. Kalit/ulanish bo'lmasa 503 + { fallback: true } —
 * brauzer o'zining oflayn ma'lumotlar bazasidan javob beradi.
 */
export async function handleAssistant(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'method' });

  let messages: Anthropic.Beta.BetaMessageParam[] | null = null;
  try {
    messages = sanitize(JSON.parse(await readBody(req)).messages);
  } catch {
    /* noto'g'ri JSON */
  }
  if (!messages) return sendJson(res, 400, { error: 'bad_request' });

  let started = false;
  try {
    const stream = getClient().beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      // Oddiy yordam savollari — past effort tez va arzon javob beradi
      output_config: { effort: 'low' },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages,
      // Xavfsizlik klassifikatori rad etsa, so'rov avtomatik ravishda mos zaxira modelda qayta bajariladi
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });

    stream.on('text', (delta) => {
      if (!started) {
        started = true;
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
      }
      res.write(delta);
    });
    req.on('close', () => {
      if (!res.writableEnded) stream.abort();
    });

    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') {
      if (!started) return sendJson(res, 200, { refusal: true });
      res.write('\n\n[Bu savolga javob bera olmayman.]');
    } else if (final.stop_reason === 'max_tokens' && started) {
      res.write('…');
    }
    res.end();
  } catch (error) {
    if (started) {
      if (!res.writableEnded) res.end('\n\n[Ulanish uzildi.]');
      return;
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      return sendJson(res, 503, { fallback: true, reason: 'auth' });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return sendJson(res, 503, { fallback: true, reason: 'rate_limit' });
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return sendJson(res, 503, { fallback: true, reason: 'connection' });
    }
    if (error instanceof Anthropic.APIError) {
      console.error('[assistant] API xatosi', error.status, error.message);
      return sendJson(res, 503, { fallback: true, reason: 'api' });
    }
    // Kalit umuman sozlanmagan bo'lsa SDK oddiy xato tashlaydi
    return sendJson(res, 503, { fallback: true, reason: 'no_credentials' });
  }
}
