import i18n from '../../i18n';

/** Claves de traducción para los errores de Cognito (Amplify los lanza con `name`). */
const MESSAGE_KEYS: Record<string, string> = {
  UsernameExistsException: 'errors:cognito.usernameExists',
  CodeMismatchException: 'errors:cognito.codeMismatch',
  ExpiredCodeException: 'errors:cognito.expiredCode',
  InvalidPasswordException: 'errors:cognito.invalidPassword',
  NotAuthorizedException: 'errors:cognito.invalidCredentials',
  UserNotFoundException: 'errors:cognito.invalidCredentials',
  PasswordResetRequiredException: 'errors:cognito.passwordResetRequired',
  LimitExceededException: 'errors:cognito.tooManyAttempts',
  TooManyRequestsException: 'errors:cognito.tooManyAttempts',
  TooManyFailedAttemptsException: 'errors:cognito.tooManyAttempts',
  CodeDeliveryFailureException: 'errors:cognito.codeDeliveryFailure',
  InvalidParameterException: 'errors:cognito.invalidParameter',
  NetworkError: 'errors:cognito.network',
};

/** El nombre del error de Cognito (`NotAuthorizedException`, …), si lo tiene. */
export function authErrorName(error: unknown): string | undefined {
  return error instanceof Error ? error.name : undefined;
}

export function authErrorMessage(error: unknown): string {
  const name = authErrorName(error);
  // Cognito usa NotAuthorizedException también para "ya confirmado" o "intentos excedidos".
  if (name === 'NotAuthorizedException' && error instanceof Error && /attempts exceeded/i.test(error.message)) {
    return i18n.t('errors:cognito.tooManyAttempts');
  }
  const key = name ? MESSAGE_KEYS[name] : undefined;
  return i18n.t(key ?? 'errors:generic');
}
