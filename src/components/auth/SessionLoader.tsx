import { useTranslation } from 'react-i18next';
import MincomePiggyLogo from './MincomePiggyLogo';

/** Lo que se ve mientras se revisa si hay una sesión guardada. */
export default function SessionLoader() {
  const { t } = useTranslation('auth');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F7F6F2]" role="status">
      <div className="flex items-center gap-2 motion-safe:animate-pulse">
        <MincomePiggyLogo />
        <span className="text-2xl font-bold tracking-tight text-[#202B33]">Mincome</span>
      </div>
      <span className="text-xs text-[#778089]">{t('sessionLoader.loading')}</span>
    </div>
  );
}
