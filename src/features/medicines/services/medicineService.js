import API from '@/services/api';

export const medicineService = {
  getMedicines: async (params = {}) => {
    const response = await API.get('/medicines', { params });
    return response;
  },

  /** Prescribing lookup: active catalogue medicines (name, strength, type, inStock). No prices. */
  lookupMedicines: async (q) => {
    const response = await API.get('/medicines/lookup', { params: { q } });
    return response;
  },

  getMedicineById: async (id) => {
    const response = await API.get(`/medicines/${id}`);
    return response;
  },

  createMedicine: async (medicineData) => {
    const response = await API.post('/medicines', medicineData);
    return response;
  },

  /** Bulk upload: { rows, dryRun, fileName }. dryRun true only checks; false adds the ready rows. */
  bulkImportMedicines: async (payload) => {
    const response = await API.post('/medicines/bulk', payload);
    return response;
  },

  updateMedicine: async (id, medicineData) => {
    const response = await API.put(`/medicines/${id}`, medicineData);
    return response;
  },

  deleteMedicine: async (id) => {
    const response = await API.delete(`/medicines/${id}`);
    return response;
  },

  getCategories: async () => {
    const response = await API.get('/medicines/categories');
    return response;
  },

  getSuppliers: async () => {
    const response = await API.get('/medicines/suppliers');
    return response;
  },

  createCategory: async (categoryData) => {
    const response = await API.post('/medicines/categories', categoryData);
    return response;
  },
};

export default medicineService;
