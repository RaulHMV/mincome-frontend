import { useTranslation } from 'react-i18next';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import CalendarGrid from './Components/CalendarGrid';
import DayDetailMobileSheet from './Components/DayDetailMobileSheet';
import MobileTabSwitcher from './Components/MobileTabSwitcher';
import ProjectionSimulatorPanel from './Components/ProjectionSimulatorPanel';
import { getEventsForDay } from './functions/calendarHelpers';
import { useCalendarSimulator } from './hooks/useCalendarSimulator';

export default function Calendario() {
  const { t } = useTranslation('calendario');
  const {
    today,
    monthLabel,
    mesNombre,
    cells,
    selectedDate,
    events,
    verDetalleDia,
    activeTab,
    simulation,
    projectedSummary,
    fieldErrors,
    isPastDate,
    isLoading,
    loadError,
    retry,
    isCalculating,
    projectionError,
    setActiveTab,
    handleSelectDay,
    handleCloseDetail,
    handleGoToToday,
    handleMoveMonth,
    handleSimulationFieldChange,
    handleResetSimulation,
  } = useCalendarSimulator();

  const selectedDayEvents = getEventsForDay(events, selectedDate);

  return (
    <div className="py-2.5 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* 1. CABECERA GENERAL DE LA PÁGINA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#202B33] tracking-tight">{t('header.title')}</h1>
          <p className="text-xs sm:text-sm text-[#778089] mt-0.5">
            {t('header.subtitle')}
          </p>
        </div>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={retry} className="mb-4" />}

      {/* SEGMENTED CONTROL EXCLUSIVO MÓVIL (< sm) */}
      <MobileTabSwitcher activeTab={activeTab} onTabChange={setActiveTab} />

      {isLoading && <LoadingState label={t('loading')} />}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        {/* 2. COLUMNA IZQUIERDA: CALENDARIO */}
        <CalendarGrid
          visibleOnMobile={activeTab === 'calendario'}
          monthLabel={monthLabel}
          cells={cells}
          selectedDate={selectedDate}
          today={today}
          events={events}
          verDetalleDia={verDetalleDia}
          saldoBaseFecha={projectedSummary.saldoBaseFecha}
          onSelectDay={handleSelectDay}
          onCloseDetail={handleCloseDetail}
          onGoToToday={handleGoToToday}
          onMoveMonth={handleMoveMonth}
        />

        {/* 3. PANEL DERECHO: TARJETA DE PROYECCIÓN CON VISOR VERDE OLIVO */}
        <ProjectionSimulatorPanel
          visibleOnMobile={activeTab === 'proyecciones'}
          dineroExtra={simulation.dineroExtra}
          gastoImprevisto={simulation.gastoImprevisto}
          ahorroDiario={simulation.ahorroDiario}
          cuotaDiaria={projectedSummary.cuotaDiaria}
          alcanciaProyectada={projectedSummary.alcanciaProyectada}
          libreParaGastar={projectedSummary.libreParaGastar}
          diasHastaFecha={projectedSummary.diasHastaFecha}
          diaSeleccionado={projectedSummary.diaSeleccionado}
          mesNombre={mesNombre}
          isCalculating={isCalculating}
          projectionError={projectionError}
          isPastDate={isPastDate}
          fieldErrors={fieldErrors}
          onFieldChange={handleSimulationFieldChange}
          onReset={handleResetSimulation}
        />
      </div>

      {/* Bottom Sheet Móvil Flotante (<sm) con Portal */}
      <DayDetailMobileSheet
        isOpen={verDetalleDia}
        selectedDate={selectedDate}
        events={selectedDayEvents}
        saldoBaseFecha={projectedSummary.saldoBaseFecha}
        onClose={handleCloseDetail}
      />
    </div>
  );
}
