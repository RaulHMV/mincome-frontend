import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { getLocale } from '../../../i18n';
import { movementToTransaction } from '../../../lib/api/view-models';
import { useDebouncedValue } from '../../../lib/hooks/useDebouncedValue';
import { apiErrorMessage, useGetCategoriesQuery, useGetMovementsQuery } from '../../../store/api';
import { EMPTY_HISTORIAL_FILTERS, HISTORIAL_PAGE_SIZE } from '../Constants/historialConstants';
import { buildMovementFilters } from '../functions/historialHelpers';
import type { HistorialAdvancedFilters, HistorialMetrics, HistorialPeriodo } from '../types/historial.types';

/** Historial (RF8): búsqueda, periodo y filtros avanzados resueltos por `GET /movements`. */
export function useHistorial() {
  const { t } = useTranslation('historial');
  const locale = getLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const cardId = searchParams.get('cardId');
  const accountId = searchParams.get('accountId');
  const cuentaFiltro = searchParams.get('cuenta') || searchParams.get('medio');

  const [searchTerm, setSearchTerm] = useState('');
  const [periodo, setPeriodo] = useState<HistorialPeriodo>('todo');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<HistorialAdvancedFilters>(EMPTY_HISTORIAL_FILTERS);
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(searchTerm);
  const debouncedFilters = useDebouncedValue(filters);

  const movementFilters = buildMovementFilters({
    searchTerm: debouncedSearch,
    periodo,
    filters: debouncedFilters,
    cardId,
    accountId,
    cuentaFiltro,
    page,
    pageSize: HISTORIAL_PAGE_SIZE,
  });
  const invalidRange = Boolean(movementFilters.from && movementFilters.to && movementFilters.from > movementFilters.to);
  const query = useGetMovementsQuery(movementFilters, { skip: invalidRange });
  const { data: categoryList = [] } = useGetCategoriesQuery();
  const categories = useMemo(
    () =>
      categoryList
        .map((c) => ({ id: String(c.id), name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name, locale)),
    [categoryList, locale],
  );

  const paginatedItems = useMemo(() => (query.data?.items ?? []).map(movementToTransaction), [query.data]);
  const totalResults = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalResults / HISTORIAL_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const metrics: HistorialMetrics = {
    ingresos: query.data?.summary.income ?? 0,
    gastos: query.data?.summary.expense ?? 0,
    balance: query.data?.summary.balance ?? 0,
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handlePeriodoChange = (nextPeriodo: HistorialPeriodo) => {
    setPeriodo(nextPeriodo);
    setPage(1);
  };

  const toggleShowFilters = () => setShowFilters((prev) => !prev);

  const updateFilters = (patch: Partial<HistorialAdvancedFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const clearCuentaFiltro = () => {
    setSearchParams({});
    setPage(1);
  };

  const resetAllFilters = () => {
    setFilters(EMPTY_HISTORIAL_FILTERS);
    setSearchTerm('');
    setPeriodo('todo');
    setPage(1);
    setSearchParams({});
  };

  return {
    cuentaFiltro: cuentaFiltro ?? (cardId || accountId ? t('filters.selectedAccount') : null),
    searchTerm,
    periodo,
    showFilters,
    filters,
    categories,
    metrics,
    totalResults,
    paginatedItems,
    currentPage,
    totalPages,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    loadError: invalidRange
      ? t('errors.invalidRange')
      : query.error
        ? apiErrorMessage(query.error, t('errors.loadFailed'))
        : null,
    retry: () => void query.refetch(),
    handleSearchChange,
    handlePeriodoChange,
    toggleShowFilters,
    updateFilters,
    clearCuentaFiltro,
    resetAllFilters,
    setPage,
  };
}
