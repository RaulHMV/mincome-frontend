import { useEffect, useState } from 'react';

/** Cuenta regresiva en segundos, para no dejar reenviar el código de Cognito a cada clic. */
export function useCooldown() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  return { seconds, start: (duration = 30) => setSeconds(duration) };
}
