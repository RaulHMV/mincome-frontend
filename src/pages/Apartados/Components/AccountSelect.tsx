import { useTranslation } from 'react-i18next';
import { formatMXN } from '../../../lib/utils';
import type { AccountOption } from '../types/apartados.types';

interface AccountSelectProps {
  id: string;
  label: string;
  accounts: AccountOption[];
  value: string;
  onChange: (id: string) => void;
}

/** Selector de la cuenta de efectivo o débito que interviene en el movimiento de un apartado. */
export default function AccountSelect({ id, label, accounts, value, onChange }: AccountSelectProps) {
  const { t } = useTranslation('apartados');

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-500">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={accounts.length === 0}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#202B33] outline-none focus:border-[#202B33] focus:ring-2 focus:ring-[#202B33]/10 disabled:bg-slate-50"
      >
        {accounts.length === 0 && <option value="">{t('accountSelect.empty')}</option>}
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.label} · {formatMXN(a.balance)}
          </option>
        ))}
      </select>
    </div>
  );
}
