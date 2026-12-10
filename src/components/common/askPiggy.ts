import { z } from 'zod';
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

/**
 * TODO: el proyecto aún no tiene sesión de Cognito. Cuando exista, regresar aquí el
 * token (idToken/accessToken) de la sesión activa. Mientras tanto devuelve null.
 */
async function getToken(): Promise<string | null> {
  return null;
}

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export async function askPiggy(content: string, conversationId: string | null): Promise<PiggyReply> {
  if (import.meta.env.VITE_PIGGY_DEMO === 'true') {
    const { getDemoReply } = await import('./piggyDemo');
    await wait(900);
    const demo = getDemoReply(content);
    return { conversationId: conversationId ?? 'demo', content: demo.content, blocks: demo.blocks };
  }

  const token = await getToken();
  if (!token) throw new PiggyError('Inicia sesión para hablar con Piggy.', 'unauthenticated');

  let res: Response;
  try {
    res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content, conversationId }),
    });
  } catch {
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
