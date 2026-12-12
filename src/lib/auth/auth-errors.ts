/** Mensajes en español para los errores de Cognito (Amplify los lanza con `name`). */
const MESSAGES: Record<string, string> = {
  UsernameExistsException: 'Ya hay una cuenta con este correo. Inicia sesión; si no la confirmaste, ahí te pediremos el código.',
  CodeMismatchException: 'El código no es correcto. Revísalo e inténtalo de nuevo.',
  ExpiredCodeException: 'El código ya venció. Pide uno nuevo.',
  InvalidPasswordException: 'La contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número.',
  NotAuthorizedException: 'Correo o contraseña incorrectos.',
  UserNotFoundException: 'Correo o contraseña incorrectos.',
  PasswordResetRequiredException: 'Necesitas crear una contraseña nueva. Usa "¿Olvidaste tu contraseña?".',
  LimitExceededException: 'Hiciste demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  TooManyRequestsException: 'Hiciste demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  TooManyFailedAttemptsException: 'Hiciste demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  CodeDeliveryFailureException: 'No pudimos enviar el código a tu correo. Inténtalo de nuevo en un momento.',
  InvalidParameterException: 'Revisa los datos e inténtalo de nuevo.',
  NetworkError: 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.',
  EnableSoftwareTokenMFAException: 'El código no es correcto. Revisa que la hora de tu teléfono esté bien y usa el código más reciente.',
  SoftwareTokenMFANotFoundException: 'Primero escanea el código QR con tu app de autenticación.',
  InvalidUserPoolConfigurationException: 'La verificación en dos pasos no está disponible en este momento.',
  ResourceNotFoundException: 'Ese dispositivo ya no está registrado.',
};

/** El nombre del error de Cognito (`NotAuthorizedException`, …), si lo tiene. */
export function authErrorName(error: unknown): string | undefined {
  return error instanceof Error ? error.name : undefined;
}

/** Cognito expiró el reto del login (pasan ~3 minutos sin escribir el código). */
export function isExpiredSignInSession(error: unknown): boolean {
  return (
    authErrorName(error) === 'NotAuthorizedException' &&
    error instanceof Error &&
    /session (is )?expired|invalid session/i.test(error.message)
  );
}

export function authErrorMessage(error: unknown): string {
  const name = authErrorName(error);
  if (isExpiredSignInSession(error)) {
    return 'Pasó mucho tiempo. Vuelve a escribir tu correo y contraseña.';
  }
  // Cognito usa NotAuthorizedException también para "ya confirmado" o "intentos excedidos".
  if (name === 'NotAuthorizedException' && error instanceof Error && /attempts exceeded/i.test(error.message)) {
    return MESSAGES.LimitExceededException;
  }
  return (name && MESSAGES[name]) ?? 'Algo salió mal. Inténtalo de nuevo en un momento.';
}
