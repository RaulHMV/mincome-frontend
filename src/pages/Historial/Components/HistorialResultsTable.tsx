import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LoadingState } from '../../../components/common/PageState';
import TransactionsTable from '../../../components/common/TransactionsTable';
import type { Transaction } from '../../../types';

interface HistorialResultsTableProps {
  totalResults: number;
  paginatedItems: Transaction[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  isFetching?: boolean;
}

/** Tabla de resultados de Historial en solo lectura con conteo y paginación. */
export default function HistorialResultsTable({
  totalResults,
  paginatedItems,
  currentPage,
  totalPages,
  onPageChange,
  isLoading = false,
  isFetching = false,
}: HistorialResultsTableProps) {
  const { t } = useTranslation('historial');

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <div className="border-b border-slate-100 px-4 sm:px-5 py-3 text-xs sm:text-sm text-slate-500 font-medium">
        {isLoading ? t('results.searching') : t('results.count', { count: totalResults })}
      </div>

      {isLoading ? (
        <LoadingState label={t('results.loading')} />
      ) : (
        <div className={isFetching ? 'opacity-60 transition-opacity' : undefined} aria-busy={isFetching}>
          <TransactionsTable items={paginatedItems} />
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-100 px-4 sm:px-5 py-3 bg-white">
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          {t('results.pageOf', { current: currentPage, total: totalPages })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label={t('results.prevPage')}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 transition cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600" />
          </button>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label={t('results.nextPage')}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 transition cursor-pointer"
          >
            <ChevronRight className="h-4 w-4 text-slate-600" />
          </button>
        </div>
      </div>
    </section>
  );
}
