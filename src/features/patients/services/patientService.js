import API from '@/services/api';

export const patientService = {
  getPatients: async (params = {}) => {
    const response = await API.get('/patients', { params });
    return response;
  },

  searchPatients: async (query) => {
    const response = await API.get('/patients/search', { params: { q: query } });
    return response;
  },

  /** Visits, consultations, doctors seen and dues. summary=true returns only the latest 3 visits. */
  getPatientHistory: async (id, { summary = false, limit } = {}) => {
    const params = {};
    if (summary) params.summary = 1;
    if (limit) params.limit = limit;
    const response = await API.get(`/patients/${id}/history`, { params });
    return response;
  },

  getPatientById: async (id) => {
    const response = await API.get(`/patients/${id}`);
    return response;
  },

  createPatient: async (patientData) => {
    const response = await API.post('/patients', patientData);
    return response;
  },

  updatePatient: async (id, patientData) => {
    const response = await API.put(`/patients/${id}`, patientData);
    return response;
  },

  deletePatient: async (id) => {
    const response = await API.delete(`/patients/${id}`);
    return response;
  },
};

export default patientService;
