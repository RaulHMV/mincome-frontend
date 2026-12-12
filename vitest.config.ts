import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Pruebas de componentes en jsdom. Amplify se mockea en cada prueba: nada llama a Cognito.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    env: {
      VITE_COGNITO_CLIENT_ID: 'test-client-id',
      VITE_COGNITO_USER_POOL_ID: 'us-east-2_TestPool',
    },
  },
})
