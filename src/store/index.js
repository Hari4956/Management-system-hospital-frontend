import { configureStore } from '@reduxjs/toolkit';
import themeReducer from './slices/themeSlice';
import appReducer from './slices/appSlice';
import authReducer, { sessionCleared } from './slices/authSlice';
import { setSessionExpiredHandler } from '@/services/api';

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    app: appReducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

// Let the API layer clear Redux auth state when a session can't be refreshed.
setSessionExpiredHandler(() => store.dispatch(sessionCleared()));

export default store;
