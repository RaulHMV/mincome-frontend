import { Capacitor } from '@capacitor/core';
import { Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * El APK que publica el workflow Deploy en el mismo dominio del front
 * (.github/workflows/deploy.yml, job android). En `npm run dev` no existe.
 */
const ANDROID_APK_URL = '/downloads/mincome.apk';

interface DownloadAppLinkProps {
  variant: 'auth' | 'sidebar';
}

const STYLES: Record<DownloadAppLinkProps['variant'], string> = {
  auth: 'mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#202B33] transition-colors hover:bg-slate-50',
  sidebar:
    'flex h-10 w-full items-center gap-3 rounded-lg px-3.5 text-sm text-[#64748B] transition-colors hover:bg-[#E8EBED]/70 hover:text-[#202B33]',
};

/** "Descarga la app para Android". No aparece dentro de la propia app. */
export default function DownloadAppLink({ variant }: DownloadAppLinkProps) {
  const { t } = useTranslation('auth');

  if (Capacitor.isNativePlatform()) {
    return null;
  }
  return (
    <a href={ANDROID_APK_URL} download="Mincome.apk" className={STYLES[variant]}>
      <Smartphone
        className={variant === 'auth' ? 'h-4 w-4 stroke-[1.75]' : 'h-5 w-5 flex-shrink-0 stroke-[1.5] text-[#778089]'}
      />
      <span className="truncate">
        {variant === 'auth' ? t('downloadApp.auth') : t('downloadApp.sidebar')}
      </span>
    </a>
  );
}
