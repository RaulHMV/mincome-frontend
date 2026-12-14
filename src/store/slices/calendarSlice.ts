import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import i18n from '../../i18n';
import { toIsoDate } from '../../lib/dates';
import type { RootState } from '../store';

/*
 * Estado de la pantalla Calendario: qué mes se ve, qué día está elegido y lo que el usuario
 * escribe en el simulador. Los eventos y el cálculo de "Libre para gastar" vienen del API.
 */

export type CalendarSimulationField = 'dineroExtra' | 'gastoImprevisto' | 'ahorroDiario';

export interface CalendarCursor {
  year: number;
  month: number;
}

export interface CalendarSimulationState {
  dineroExtra: string;
  gastoImprevisto: string;
  ahorroDiario: string;
}

export interface CalendarState {
  cursor: CalendarCursor;
  selectedDateIso: string;
  simulation: CalendarSimulationState;
  lastError: string | null;
}

function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

const emptySimulation: CalendarSimulationState = { dineroExtra: '', gastoImprevisto: '', ahorroDiario: '' };

function initialState(): CalendarState {
  const now = new Date();
  return {
    cursor: { year: now.getFullYear(), month: now.getMonth() },
    selectedDateIso: toIsoDate(now),
    simulation: { ...emptySimulation },
    lastError: null,
  };
}

const calendarSlice = createSlice({
  name: 'calendar',
  initialState: initialState(),
  reducers: {
    setCursor: (state, action: PayloadAction<CalendarCursor>) => {
      const normalized = new Date(action.payload.year, action.payload.month, 1);
      state.cursor = { year: normalized.getFullYear(), month: normalized.getMonth() };
    },

    selectDate: (state, action: PayloadAction<string>) => {
      if (!isValidIsoDate(action.payload)) {
        state.lastError = i18n.t('calendario:errors.invalidDate');
        return;
      }
      state.selectedDateIso = action.payload;
      state.lastError = null;
    },

    goToToday: (state) => {
      const now = new Date();
      state.cursor = { year: now.getFullYear(), month: now.getMonth() };
      state.selectedDateIso = toIsoDate(now);
      state.lastError = null;
    },

    updateSimulationField: (
      state,
      action: PayloadAction<{ field: CalendarSimulationField; value: string }>,
    ) => {
      state.simulation[action.payload.field] = action.payload.value;
      state.lastError = null;
    },

    resetSimulation: (state) => {
      state.simulation = { ...emptySimulation };
      state.lastError = null;
    },
  },
});

export const { setCursor, selectDate, goToToday, updateSimulationField, resetSimulation } = calendarSlice.actions;

export default calendarSlice.reducer;

export const selectCalendarCursor = (state: RootState) => state.calendar.cursor;
export const selectSelectedDateIso = (state: RootState) => state.calendar.selectedDateIso;
export const selectSimulationState = (state: RootState) => state.calendar.simulation;
export const selectCalendarError = (state: RootState) => state.calendar.lastError;
