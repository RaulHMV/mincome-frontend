import { Check, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage, type Language } from '../../i18n';
import { cn } from '../../lib/utils';

/** Solo existe en la app de Android (ver App.tsx). */
export default function Configuracion() {
  const { t, i18n } = useTranslation();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[#202B33]">{t('settings.title')}</h1>
        <p className="mt-1 text-sm text-[#64748B]">{t('settings.subtitle')}</p>
      </header>

      <section className="rounded-2xl border border-[#EBE7E0] bg-white p-4 shadow-2xs" aria-labelledby="language-heading">
        <div className="mb-3 flex items-center gap-2">
          <Languages className="h-5 w-5 text-[#315B50]" aria-hidden="true" />
          <h2 id="language-heading" className="text-sm font-bold text-[#202B33]">
            {t('settings.language')}
          </h2>
        </div>
        <p className="mb-3 text-xs text-[#64748B]">{t('settings.languageHelp')}</p>
        <div role="radiogroup" aria-labelledby="language-heading" className="space-y-2">
          {LANGUAGES.map(({ code, label }) => {
            const selected = i18n.language === code;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => void setLanguage(code as Language)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315B50]',
                  selected
                    ? 'border-[#315B50] bg-[#DDE8E2]/50 text-[#202B33]'
                    : 'border-[#EBE7E0] bg-[#F7F6F2] text-[#535F68] hover:bg-[#E8EBED]',
                )}
              >
                {label}
                {selected && <Check className="h-4 w-4 text-[#315B50]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
