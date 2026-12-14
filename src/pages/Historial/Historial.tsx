import { useTranslation } from 'react-i18next';
import { ErrorState } from '../../components/common/PageState';
import HistorialFiltersBar from './Components/HistorialFiltersBar';
import HistorialKpis from './Components/HistorialKpis';
import HistorialResultsTable from './Components/HistorialResultsTable';
import { useHistorial } from './hooks/useHistorial';

/** Vista de consulta histórica y filtrado avanzado de movimientos financieros (RF8). */
export default function Historial() {
  const { t } = useTranslation('historial');
  const {
    cuentaFiltro,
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
    isLoading,
    isFetching,
    loadError,
    retry,
    handleSearchChange,
    handlePeriodoChange,
    toggleShowFilters,
    updateFilters,
    clearCuentaFiltro,
    resetAllFilters,
    setPage,
  } = useHistorial();

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Cabecera */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#202B33] tracking-tight">
            {t('header.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[#778089] mt-0.5">
            {t('header.subtitle')}
          </p>
        </div>
      </div>

      {/* 2. Tarjetas métricas dinámicas */}
      <HistorialKpis metrics={metrics} />

      {/* 3. Barra de búsqueda y filtros */}
      <HistorialFiltersBar
        cuentaFiltro={cuentaFiltro}
        searchTerm={searchTerm}
        periodo={periodo}
        showFilters={showFilters}
        filters={filters}
        categories={categories}
        onSearchChange={handleSearchChange}
        onPeriodoChange={handlePeriodoChange}
        onToggleFilters={toggleShowFilters}
        onUpdateFilters={updateFilters}
        onClearCuentaFiltro={clearCuentaFiltro}
        onResetAll={resetAllFilters}
      />

      {/* 4. Tabla de resultados y paginación */}
      {loadError ? (
        <ErrorState message={loadError} onRetry={retry} />
      ) : (
        <HistorialResultsTable
          totalResults={totalResults}
          paginatedItems={paginatedItems}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          isLoading={isLoading}
          isFetching={isFetching}
        />
      )}
    </div>
  );
}
