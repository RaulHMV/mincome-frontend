import { z } from 'zod';
import { getLanguage } from '../../i18n';
import { ApiError, apiFetch } from '../../lib/api-client';
import { parseBlocks, type PiggyBlock } from './piggyBlockTypes';

export interface PiggyReply {
  conversationId: string | null;
  content: string;
  blocks: PiggyBlock[];
  aiUsage?: { period: string; queriesUsed: number; tokensUsed: number };
}

/** Error con mensaje ya en español, listo para mostrarse. */
export class PiggyError extends Error {
  code: string;
  constructor(message: string, code = 'unknown') {
    super(message);
    this.code = code;
  }
}

const responseSchema = z.object({
  conversationId: z.string(),
  message: z.object({ content: z.string() }),
  blocks: z.unknown().optional(),
  aiUsage: z
    .object({ period: z.string(), queriesUsed: z.number(), tokensUsed: z.number() })
    .optional(),
});

const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export async function askPiggy(content: string, conversationId: string | null): Promise<PiggyReply> {
  if (import.meta.env.VITE_PIGGY_DEMO === 'true') {
    const { getDemoReply } = await import('./piggyDemo');
    await wait(900);
    const demo = getDemoReply(content);
    return { conversationId: conversationId ?? 'demo', content: demo.content, blocks: demo.blocks };
  }

  // apiFetch pone el ID token de Cognito y, con un 401, lo renueva una vez.
  let res: Response;
  try {
    res = await apiFetch('/chat', {
      method: 'POST',
      body: JSON.stringify({ content, conversationId, language: getLanguage() }),
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'unauthenticated') {
      throw new PiggyError('Inicia sesión para hablar con Piggy.', 'unauthenticated');
    }
    throw new PiggyError('No pude conectarme con Piggy. Revisa tu conexión e inténtalo de nuevo.', 'network');
  }

  const body: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const err = errorSchema.safeParse(body);
    if (err.success) throw new PiggyError(err.data.error.message, err.data.error.code);
    throw new PiggyError('Piggy tuvo un problema. Inténtalo de nuevo en un momento.', 'server');
  }

  const ok = responseSchema.safeParse(body);
  if (!ok.success) throw new PiggyError('Piggy respondió algo que no pude entender.', 'bad_response');

  return {
    conversationId: ok.data.conversationId,
    content: ok.data.message.content,
    blocks: parseBlocks(ok.data.blocks),
    aiUsage: ok.data.aiUsage,
  };
}
