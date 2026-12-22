import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '@/services/api';
import { authStorage } from '@/utils/localStorageHelper';
import { getErrorMessage } from '@/utils/apiHelper';

const savedToken = authStorage.getToken();
const savedUser = authStorage.getUser();

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await API.post('/auth/login', { email, password });
      if (response?.success && response.data?.token) {
        const { user, token, refreshToken } = response.data;
        authStorage.setSession({ token, refreshToken: refreshToken || null, user });
        return { user, token };
      }
      return rejectWithValue(response?.message || 'Login failed');
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Invalid credentials'));
    }
  }
);

/** Best-effort server logout, then always clears local session. */
export const logout = createAsyncThunk('auth/logout', async (_, { dispatch }) => {
  try {
    if (authStorage.getToken()) {
      await API.post('/auth/logout', { refreshToken: authStorage.getRefreshToken() });
    }
  } catch {
    // ignore - local session is cleared regardless
  }
  authStorage.clear();
  dispatch(sessionCleared());
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: savedToken ? savedUser : null,
    token: savedToken,
    isAuthenticated: !!savedToken && !!savedUser,
    isLoading: false,
    error: null,
  },
  reducers: {
    sessionCleared: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
    /** Merge self-service profile edits into the stored user (Navbar, Sidebar pick them up). */
    profileUpdated: (state, action) => {
      if (!state.user || !action.payload) return;
      state.user = { ...state.user, ...action.payload };
      authStorage.setSession({ user: state.user });
    },
    /** Store rotated tokens (e.g. after a password change) so this session continues. */
    tokensRotated: (state, action) => {
      const { token, refreshToken } = action.payload || {};
      if (!token) return;
      state.token = token;
      authStorage.setSession({ token, refreshToken: refreshToken || null });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Login failed';
      });
  },
});

export const { sessionCleared, clearAuthError, profileUpdated, tokensRotated } = authSlice.actions;
export default authSlice.reducer;
