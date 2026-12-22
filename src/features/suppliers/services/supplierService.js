import API from '@/services/api';

export const supplierService = {
  getSuppliers: async (params = {}) => {
    const response = await API.get('/suppliers', { params });
    return response;
  },

  getSupplierById: async (id) => {
    const response = await API.get(`/suppliers/${id}`);
    return response;
  },

  createSupplier: async (supplierData) => {
    const response = await API.post('/suppliers', supplierData);
    return response;
  },

  updateSupplier: async (id, supplierData) => {
    const response = await API.put(`/suppliers/${id}`, supplierData);
    return response;
  },

  deleteSupplier: async (id) => {
    const response = await API.delete(`/suppliers/${id}`);
    return response;
  },

  getSupplierPurchases: async (id) => {
    const response = await API.get(`/suppliers/${id}/purchases`);
    return response;
  },
};

export default supplierService;
