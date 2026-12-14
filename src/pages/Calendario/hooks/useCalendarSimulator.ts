import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getLocale } from '../../../i18n';
import { daysUntil, todayIso } from '../../../lib/dates';
import { useDebouncedValue } from '../../../lib/hooks/useDebouncedValue';
import { simulationInputsSchema } from '../../../schemas/calendar.schema';
import { apiErrorMessage, useGetBalanceProjectionQuery, useGetCalendarQuery } from '../../../store/api';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  goToToday,
  resetSimulation,
  selectCalendarCursor,
  selectDate,
  selectSelectedDateIso,
  selectSimulationState,
  setCursor,
  updateSimulationField,
  type CalendarSimulationField,
} from '../../../store/slices/calendarSlice';
import {
  buildMonthCells,
  parseIsoDate,
  sameDay,
  sanitizeDecimalInput,
  toDisplayEvent,
  toIsoDate,
} from '../functions/calendarHelpers';
import type { CalendarMobileTab, SimulationFieldErrors } from '../types/calendar.types';

const toAmount = (raw: string): number => {
  const value = Number(raw.trim() === '' ? 0 : raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
};

/** Calendario: eventos de `GET /calendar` y "Libre para gastar" de `GET /balance-projections`. */
export function useCalendarSimulator() {
  const { t } = useTranslation('calendario');
  const dispatch = useAppDispatch();
  const cursor = useAppSelector(selectCalendarCursor);
  const selectedDateIso = useAppSelector(selectSelectedDateIso);
  const simulation = useAppSelector(selectSimulationState);

  const [verDetalleDia, setVerDetalleDia] = useState(false);
  const [activeTab, setActiveTab] = useState<CalendarMobileTab>('calendario');

  // Bloquear scroll de fondo cuando el Bottom Sheet móvil esté activo
  useEffect(() => {
    if (verDetalleDia && typeof window !== 'undefined' && window.innerWidth < 640) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [verDetalleDia]);

  const selectedDate = useMemo(() => parseIsoDate(selectedDateIso), [selectedDateIso]);
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;

  const locale = getLocale();
  const monthLabel = useMemo(
    () => new Date(cursor.year, cursor.month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    [cursor.year, cursor.month, locale],
  );
  const mesNombre = useMemo(() => selectedDate.toLocaleDateString(locale, { month: 'long' }), [selectedDate, locale]);
  const cells = useMemo(() => buildMonthCells(cursor.year, cursor.month), [cursor.year, cursor.month]);

  const calendarQuery = useGetCalendarQuery(monthKey);
  const events = useMemo(
    () => (calendarQuery.data?.events ?? []).map((ev) => toDisplayEvent(ev, (key, opts) => t(key, opts))),
    [calendarQuery.data, t],
  );

  const fieldErrors: SimulationFieldErrors = (() => {
    const parsed = simulationInputsSchema.safeParse({
      dineroExtra: simulation.dineroExtra,
      gastoImprevisto: simulation.gastoImprevisto,
      ahorroDiario: simulation.ahorroDiario,
    });
    if (parsed.success) return {};

    const errors: SimulationFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (
        (field === 'dineroExtra' || field === 'gastoImprevisto' || field === 'ahorroDiario') &&
        !errors[field]
      ) {
        errors[field] = issue.message;
      }
    }
    return errors;
  })();
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  // El Saldo Libre ya incluye lo que pasó hasta hoy: un día pasado se calcula como "hoy".
  const today = todayIso();
  const isPastDate = selectedDateIso < today;
  const projectionDate = isPastDate ? today : selectedDateIso;
  const diasHastaFecha = Math.max(0, daysUntil(projectionDate));

  const debouncedSimulation = useDebouncedValue(simulation);
  const projectionQuery = useGetBalanceProjectionQuery(
    {
      date: projectionDate,
      extraIncome: toAmount(debouncedSimulation.dineroExtra),
      extraExpense: toAmount(debouncedSimulation.gastoImprevisto),
      dailySaving: toAmount(debouncedSimulation.ahorroDiario),
    },
    { skip: hasFieldErrors },
  );
  const projection = projectionQuery.data;

  const projectedSummary = {
    saldoBaseFecha: projection ? projection.freeBalance + projection.incomeUntilDate - projection.paymentsUntilDate : 0,
    cuotaDiaria: toAmount(simulation.ahorroDiario),
    alcanciaProyectada: projection?.savingsUntilDate ?? 0,
    libreParaGastar: projection?.projectedFreeBalance ?? 0,
    diaSeleccionado: selectedDate.getDate(),
    diasHastaFecha,
  };

  const handleSelectDay = (date: Date) => {
    if (sameDay(date, selectedDate)) {
      setVerDetalleDia((prev) => !prev);
      return;
    }
    dispatch(selectDate(toIsoDate(date)));
    setVerDetalleDia(true);
  };

  const handleCloseDetail = () => setVerDetalleDia(false);

  const handleGoToToday = () => {
    dispatch(goToToday());
    setVerDetalleDia(true);
  };

  const handleMoveMonth = (direction: -1 | 1) => {
    dispatch(setCursor({ year: cursor.year, month: cursor.month + direction }));
    setVerDetalleDia(false);
  };

  const handleSimulationFieldChange = (field: CalendarSimulationField, rawValue: string) => {
    dispatch(updateSimulationField({ field, value: sanitizeDecimalInput(rawValue) }));
  };

  const handleResetSimulation = () => dispatch(resetSimulation());

  return {
    today: parseIsoDate(todayIso()),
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
    isLoading: calendarQuery.isLoading,
    loadError: calendarQuery.error ? apiErrorMessage(calendarQuery.error, t('errors.loadFailed')) : null,
    retry: () => void calendarQuery.refetch(),
    isCalculating: projectionQuery.isFetching || simulation !== debouncedSimulation,
    projectionError:
      projectionQuery.error && !hasFieldErrors
        ? apiErrorMessage(projectionQuery.error, t('errors.projectionFailed'))
        : null,
    setActiveTab,
    handleSelectDay,
    handleCloseDetail,
    handleGoToToday,
    handleMoveMonth,
    handleSimulationFieldChange,
    handleResetSimulation,
  };
}
