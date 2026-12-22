import { createSlice } from '@reduxjs/toolkit';
import { localStorageHelper } from '@/utils/localStorageHelper';

/**
 * Theme preference: 'light' | 'dark' | 'system'.
 * `resolved` is what is actually shown ('light' | 'dark'); for 'system' it follows the OS.
 * index.html applies the same logic before React loads, so there is no flash on reload.
 */
export const THEME_MODES = ['light', 'dark', 'system'];
const STORAGE_KEY = 'theme';

const prefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const normaliseMode = (mode) => {
  const m = String(mode || '').toLowerCase();
  return THEME_MODES.includes(m) ? m : 'system';
};

export const resolveTheme = (mode) => (mode === 'system' ? (prefersDark() ? 'dark' : 'light') : mode);

export const applyThemeToDocument = (resolved) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('light', resolved !== 'dark');
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0d1418' : '#f7fafb');
};

const initialMode = normaliseMode(localStorageHelper.get(STORAGE_KEY, 'system'));
const initialResolved = resolveTheme(initialMode);
applyThemeToDocument(initialResolved);

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: initialMode,
    resolved: initialResolved,
  },
  reducers: {
    /** Quick toggle between light and dark (leaves 'system'). */
    toggleTheme: (state) => {
      const next = state.resolved === 'dark' ? 'light' : 'dark';
      state.mode = next;
      state.resolved = next;
      localStorageHelper.set(STORAGE_KEY, next);
      applyThemeToDocument(next);
    },
    setTheme: (state, action) => {
      const mode = normaliseMode(action.payload);
      state.mode = mode;
      state.resolved = resolveTheme(mode);
      localStorageHelper.set(STORAGE_KEY, mode);
      applyThemeToDocument(state.resolved);
    },
    /** Called when the OS colour scheme changes while mode is 'system'. */
    syncSystemTheme: (state) => {
      if (state.mode !== 'system') return;
      state.resolved = resolveTheme('system');
      applyThemeToDocument(state.resolved);
    },
  },
});

export const { toggleTheme, setTheme, syncSystemTheme } = themeSlice.actions;
export default themeSlice.reducer;
