import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd())

  return {
    plugins: [react()],
    server: {
      // El API solo permite en CORS el dominio de la web y https://localhost (Capacitor),
      // no http://localhost:5173. En desarrollo, el front llama a /api en su mismo origen
      // y Vite lo reenvía al API, así que el navegador no hace preflight (src/lib/api-client.ts).
      proxy: VITE_API_URL ? { '/api': { target: VITE_API_URL, changeOrigin: true } } : undefined,
    },
  }
})
