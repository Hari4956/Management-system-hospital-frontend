import API from '@/services/api';

export const procedureService = {
  getProcedures: async (params = {}) => {
    const response = await API.get('/procedures', { params });
    return response;
  },

  lookupProcedures: async (q = '') => {
    const response = await API.get('/procedures/lookup', { params: { q } });
    return response;
  },

  getCategories: async () => {
    const response = await API.get('/procedures/categories');
    return response;
  },

  getProcedureById: async (id) => {
    const response = await API.get(`/procedures/${id}`);
    return response;
  },

  createProcedure: async (data) => {
    const response = await API.post('/procedures', data);
    return response;
  },

  updateProcedure: async (id, data) => {
    const response = await API.put(`/procedures/${id}`, data);
    return response;
  },

  deleteProcedure: async (id) => {
    const response = await API.delete(`/procedures/${id}`);
    return response;
  },
};

export default procedureService;
