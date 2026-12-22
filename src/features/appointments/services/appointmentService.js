import API from '@/services/api';

export const appointmentService = {
  getAppointments: async (params = {}) => {
    const response = await API.get('/appointments', { params });
    return response;
  },

  getAppointmentById: async (id) => {
    const response = await API.get(`/appointments/${id}`);
    return response;
  },

  createAppointment: async (appointmentData) => {
    const response = await API.post('/appointments', appointmentData);
    return response;
  },

  updateAppointment: async (id, appointmentData) => {
    const response = await API.put(`/appointments/${id}`, appointmentData);
    return response;
  },

  updateStatus: async (id, status) => {
    const response = await API.patch(`/appointments/${id}/status`, { status });
    return response;
  },

  cancelAppointment: async (id) => {
    const response = await API.delete(`/appointments/${id}`);
    return response;
  },

  // Token Queue Services
  getCurrentToken: async (params = {}) => {
    const response = await API.get('/tokens/current', { params });
    return response;
  },

  callNextToken: async (doctorId) => {
    const response = await API.post('/tokens/next', { doctorId });
    return response;
  },

  recallToken: async (doctorId) => {
    const response = await API.post('/tokens/recall', { doctorId });
    return response;
  },
};

export default appointmentService;
