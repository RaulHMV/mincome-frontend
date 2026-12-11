# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Despliegue en AWS

El front vive en un bucket S3 privado detrás de CloudFront, con HTTPS. La infraestructura la crea Terraform en el repo `mincome-backend` (`terraform/frontend.tf`, workflow **Infra**); aquí solo se suben los archivos.

**Actions → Deploy → Run workflow** (`.github/workflows/deploy.yml`):

1. Lee de SSM lo que publicó Terraform: URL del API, ids de Cognito, bucket y distribución.
2. `npm run build` con esos valores como `VITE_*`. No hay `.env` en GitHub ni secretos: ninguno de esos valores lo es.
3. Sube `dist/` al bucket: primero `assets/` (con hash, caché de un año), al final `index.html` (sin caché), e invalida CloudFront.
4. Revisa que la URL pública conteste y la deja en el resumen del job.

De la cuenta solo hay que llenar `AWS_ACCOUNT_ID` en [`deploy/production.env`](deploy/production.env). El rol `mincome-frontend-deploy` (lo crea `terraform/bootstrap` en `mincome-backend`) se asume por OIDC y solo puede escribir en ese bucket e invalidar la caché.

**APK de Android.** El job `android` del mismo workflow empaqueta la web con Capacitor (`npx cap sync android` y `./gradlew assembleRelease`, con `versionCode` = número de corrida), lo firma con la llave que Terraform guardó en Secrets Manager (`mincome/frontend/android-signing`) y lo publica en `<URL del front>/downloads/mincome.apk`. La pantalla de login y la barra lateral tienen el botón de descarga (`src/components/common/DownloadAppLink.tsx`), que no aparece dentro de la app. Siempre se firma con la misma llave, así que cada versión se instala encima de la anterior. Android pide permitir "instalar apps de origen desconocido".

En local sigue igual: `npm run dev` con tu `.env`; Vite reenvía `/api` al API (`vite.config.ts`).

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
