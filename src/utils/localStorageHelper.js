/**
 * Local storage wrapper with error handling and fallback.
 *
 * Values are stored JSON-encoded. `get` tolerates legacy raw (non-JSON)
 * strings, e.g. a token saved with `localStorage.setItem('token', 'eyJ...')`.
 */
export const localStorageHelper = {
  get: (key, defaultValue = null) => {
    let item;
    try {
      item = window.localStorage.getItem(key);
    } catch (error) {
      console.warn(`[LocalStorage] Error reading key "${key}":`, error);
      return defaultValue;
    }
    if (item === null || item === undefined || item === '') return defaultValue;
    try {
      return JSON.parse(item);
    } catch {
      // Legacy raw string value
      return item;
    }
  },

  set: (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn(`[LocalStorage] Error setting key "${key}":`, error);
      return false;
    }
  },

  remove: (key) => {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`[LocalStorage] Error removing key "${key}":`, error);
      return false;
    }
  },

  clear: () => {
    try {
      window.localStorage.clear();
      return true;
    } catch (error) {
      console.warn('[LocalStorage] Error clearing storage:', error);
      return false;
    }
  },
};

/**
 * Auth storage helpers. Tokens are always read through here so the
 * Authorization header never contains JSON quotes.
 */
const readTokenString = (key) => {
  const value = localStorageHelper.get(key, null);
  if (typeof value !== 'string' || !value) return null;
  // Strip any stray wrapping quotes from doubly-encoded legacy values
  return value.replace(/^"+|"+$/g, '') || null;
};

export const authStorage = {
  getToken: () => readTokenString('token'),
  getRefreshToken: () => readTokenString('refreshToken'),
  getUser: () => localStorageHelper.get('user', null),
  setSession: ({ token, refreshToken, user }) => {
    if (token !== undefined) localStorageHelper.set('token', token);
    if (refreshToken !== undefined) localStorageHelper.set('refreshToken', refreshToken);
    if (user !== undefined) localStorageHelper.set('user', user);
  },
  setToken: (token) => localStorageHelper.set('token', token),
  clear: () => {
    localStorageHelper.remove('token');
    localStorageHelper.remove('refreshToken');
    localStorageHelper.remove('user');
  },
};
