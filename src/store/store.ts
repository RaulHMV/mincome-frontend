import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import authReducer from './slices/authSlice';
import calendarReducer from './slices/calendarSlice';
import financeReducer from './slices/financeSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    finance: financeReducer,
    calendar: calendarReducer,
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
