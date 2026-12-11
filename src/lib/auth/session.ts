import { fetchAuthSession } from 'aws-amplify/auth';

/**
 * El ID token de la sesión de Cognito, o null si no hay sesión. Amplify lo renueva solo
 * con el refresh token cuando vence (dura 60 minutos; el refresh, 30 días).
 * Se usa el ID token y no el access token porque trae `email`, `name` y `cognito:groups`.
 */
export async function getIdToken(forceRefresh = false): Promise<string | null> {
  try {
    const { tokens } = await fetchAuthSession({ forceRefresh });
    return tokens?.idToken?.toString() ?? null;
  } catch {
    return null;
  }
}
