import API from '@/services/api';

/**
 * Self-service account endpoints. Each call resolves to the server envelope
 * `{ success, message, data }` (see services/api.js).
 */
export const profileService = {
  /** data: { user } — full own profile incl. role { _id, roleName, description } and permissionDetails */
  getProfile: () => API.get('/auth/profile'),

  /** data: { user, changedFields, ignoredFields } */
  updateProfile: (payload) => API.put('/auth/profile', payload),

  /** data: { token, refreshToken } — other sessions are revoked */
  changePassword: ({ currentPassword, newPassword }) =>
    API.post('/auth/change-password', { currentPassword, newPassword }),

  /** Revokes every session, including this one. */
  logoutAll: () => API.post('/auth/logout-all'),

  /** data: { items, lastLogin, currentLogin, previousLogin } */
  getActivity: (limit = 20) => API.get('/auth/profile/activity', { params: { limit } }),
};

export default profileService;
