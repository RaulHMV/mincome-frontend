import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mincome.app',
  appName: 'Mincome',
  webDir: 'dist',
  server: {
    // El backend permite https://localhost en CORS.
    androidScheme: 'https',
    // Para probar contra un backend local por HTTP (solo desarrollo), descomenta:
    // cleartext: true,
  },
};

export default config;
