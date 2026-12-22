import { useSelector, useDispatch } from 'react-redux';
import { loginUser, logout as logoutThunk, profileUpdated, tokensRotated } from '@/store/slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, isLoading, error } = useSelector((state) => state.auth);

  return {
    user,
    token,
    role: user?.role || null,
    permissions: user?.permissions || [],
    isAuthenticated,
    isLoading,
    error,
    login: (credentials) => dispatch(loginUser(credentials)),
    logout: () => dispatch(logoutThunk()),
    /** Merge fields (name, phone, profilePhoto...) into the signed-in user. */
    updateUser: (patch) => dispatch(profileUpdated(patch)),
    /** Persist new { token, refreshToken } issued by the server. */
    setTokens: (tokens) => dispatch(tokensRotated(tokens)),
  };
};

export default useAuth;
