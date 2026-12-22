import API from '@/services/api';

export const consultationService = {
  getConsultations: async (params = {}) => {
    const response = await API.get('/consultations', { params });
    return response;
  },

  getConsultationById: async (id) => {
    const response = await API.get(`/consultations/${id}`);
    return response;
  },

  createConsultation: async (consultationData) => {
    const response = await API.post('/consultations', consultationData);
    return response;
  },

  updateConsultation: async (id, consultationData) => {
    const response = await API.put(`/consultations/${id}`, consultationData);
    return response;
  },

  getDoctorQueue: async (params = {}) => {
    const response = await API.get('/consultations/doctors/queue', { params });
    return response;
  },
};

export default consultationService;
