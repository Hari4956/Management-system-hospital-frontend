import API from '@/services/api';

export const userService = {
  getUsers: async (params = {}) => {
    const response = await API.get('/users', { params });
    return response;
  },

  getUserById: async (id) => {
    const response = await API.get(`/users/${id}`);
    return response;
  },

  createUser: async (userData) => {
    const response = await API.post('/users', userData);
    return response;
  },

  updateUser: async (id, userData) => {
    const response = await API.put(`/users/${id}`, userData);
    return response;
  },

  toggleStatus: async (id, status) => {
    const response = await API.patch(`/users/${id}/status`, { status });
    return response;
  },

  resetPassword: async (id, newPassword) => {
    const response = await API.patch(`/users/${id}/reset-password`, { newPassword });
    return response;
  },

  deleteUser: async (id) => {
    const response = await API.delete(`/users/${id}`);
    return response;
  },

  /** Active doctors list (allowed for receptionists/doctors). data: { doctors: [...] } */
  getDoctors: async () => {
    const response = await API.get('/users/doctors');
    return response;
  },

  /** period: last30 | last90 | thisYear | all */
  getDoctorHistory: async (id, period = 'last90') => {
    const response = await API.get(`/users/doctors/${id}/history`, { params: { period } });
    return response;
  },

  getRoles: async () => {
    const response = await API.get('/roles');
    return response;
  },
};

export default userService;
