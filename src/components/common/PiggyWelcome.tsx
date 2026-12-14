import { useTranslation } from 'react-i18next';
import { STARTERS } from './piggyFollowUps';

/** Lo que se ve en el chat antes del primer mensaje. */
export default function PiggyWelcome({ onAsk }: { onAsk: (question: string) => void }) {
  const { t } = useTranslation('piggy');

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center text-center">
      <div className="h-28 w-28 overflow-hidden rounded-full bg-[#DDE8E2] sm:h-32 sm:w-32">
        <img src="/piggy.png" alt="" className="h-full w-full scale-110 object-contain" />
      </div>
      <h2 className="mt-4 text-xl font-bold tracking-tight text-[#202B33]">{t('welcome.greeting')}</h2>
      <p className="mt-1 text-sm text-[#64748B]">{t('welcome.subtitle')}</p>
      <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
        {STARTERS.map(({ key, icon: Icon }) => {
          const question = t(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => onAsk(question)}
              className="group flex flex-col gap-3 rounded-2xl border border-[#EBE7E0] bg-white p-3.5 text-left transition hover:border-[#315B50] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315B50] motion-safe:hover:-translate-y-0.5 cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDE8E2] text-[#315B50] transition-colors group-hover:bg-[#315B50] group-hover:text-white">
                <Icon className="h-[18px] w-[18px] stroke-[1.75]" />
              </span>
              <span className="text-xs font-semibold leading-snug text-[#202B33]">{question}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
