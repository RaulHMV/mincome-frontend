import { z } from 'zod';
import i18n, { getLanguage } from '../i18n';
import { getIdToken } from './auth/session';

/**
 * Base de la API. En desarrollo las llamadas van al mismo origen y Vite las reenvía al
 * API (vite.config.ts), porque el API solo permite en CORS el dominio web y
 * https://localhost (Capacitor). En el build se usa VITE_API_URL directo.
 */
const API_BASE = `${import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL ?? '')}/api/v1`;

/** Error de la API con el formato del contrato: `{ error: { code, message, fields } }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string> | null;

  constructor(status: number, code: string, message: string, fields: Record<string, string> | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const sessionEndedMessage = () => i18n.t('errors:api.sessionEnded');

/** Qué hacer cuando la sesión ya no sirve ni renovando el token (lo registra main.tsx). */
let handleSessionEnded: (message: string) => void = () => {};

export function onSessionEnded(handler: (message: string) => void): void {
  handleSessionEnded = handler;
}

const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).nullish(),
  }),
});

/** Convierte una respuesta de error de la API en `ApiError`. */
export async function readError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const parsed = errorBodySchema.safeParse(body);
  if (parsed.success) {
    const { code, message, fields } = parsed.data.error;
    return new ApiError(response.status, code, message, fields ?? null);
  }
  if (response.status === 401) return new ApiError(401, 'unauthenticated', sessionEndedMessage());
  return new ApiError(response.status, 'server_error', i18n.t('errors:generic'));
}

/**
 * `fetch` a la API con el ID token de Cognito. Si responde 401, renueva el token y lo
 * intenta una vez más; si vuelve a fallar, cierra la sesión.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const send = async (forceRefresh: boolean): Promise<Response> => {
    const token = await getIdToken(forceRefresh);
    if (!token) {
      const message = sessionEndedMessage();
      handleSessionEnded(message);
      throw new ApiError(401, 'unauthenticated', message);
    }
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    headers.set('Accept-Language', getLanguage());
    if (init.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    try {
      return await fetch(`${API_BASE}${path}`, { ...init, headers });
    } catch {
      throw new ApiError(0, 'network', i18n.t('errors:api.network'));
    }
  };

  const response = await send(false);
  if (response.status !== 401) return response;

  const retried = await send(true);
  if (retried.status === 401) {
    const error = await readError(retried.clone());
    handleSessionEnded(error.message);
  }
  return retried;
}

/** Como `apiFetch`, pero regresa el JSON validado con `schema` y lanza `ApiError` si falla. */
export async function apiRequest<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, init);
  if (!response.ok) throw await readError(response);
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    throw new ApiError(response.status, 'bad_response', i18n.t('errors:api.badResponse'));
  }
  return parsed.data;
}
