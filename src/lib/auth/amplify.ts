import { Amplify } from 'aws-amplify';

/** Conecta Amplify Auth al user pool de Cognito. Se llama una vez, antes de pintar la app. */
export function configureAmplify(): void {
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
  const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
  if (!userPoolId || !userPoolClientId) {
    console.error('Faltan VITE_COGNITO_USER_POOL_ID o VITE_COGNITO_CLIENT_ID: el login no va a funcionar.');
    return;
  }
  // La región la saca Amplify del id del user pool (us-east-2_…).
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: { email: true },
        signUpVerificationMethod: 'code',
      },
    },
  });
}
