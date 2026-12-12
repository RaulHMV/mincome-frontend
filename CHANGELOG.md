# Changelog

Todos los cambios importantes de este proyecto se anotan aquí, con el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Agregado

- Verificación en dos pasos con app de autenticación (TOTP): al iniciar sesión se pide el código de 6 dígitos y, después, si se quiere recordar el dispositivo (`rememberDevice`) para no volver a pedirlo ahí.
- Pantalla **Perfil y seguridad** (`/perfil`), desde el menú de perfil de la barra lateral y del header en móvil:
  - Activar la verificación con el QR (`otpauth://` con el correo y "Mincome") o la clave manual, y el primer código de la app; desactivarla; ver si está activa.
  - Dispositivos recordados con su último uso, cuál es el actual y el botón "Olvidar".
  - "Cerrar sesión en todos los dispositivos" (`signOut({ global: true })`), con el aviso de que los tokens ya emitidos sirven hasta 60 minutos y de que Cognito no cierra la sesión de un solo dispositivo.
- Datos reales del API en Dashboard, Movimientos, Historial, Nueva operación, Mis Tarjetas, Apartados, Calendario y las alertas del header, con estados de carga, vacío y error, y `Idempotency-Key` en los POST que mueven dinero.
- Piggy vuelve a pedir saldos y movimientos después de cada respuesta y ofrece "Sí, regístralo" y "No" cuando pregunta si registra algo.
- Pruebas con Vitest, jsdom y Testing Library (`npm test`), con Amplify mockeado: login con y sin verificación en dos pasos, alta y baja del TOTP, olvidar un dispositivo y cerrar todas las sesiones.

### Eliminado

- Los datos de ejemplo (`mockData`) y el estado de finanzas de Redux que los usaba.
