import API from '@/services/api';

export const purchaseService = {
  getPurchases: async (params = {}) => {
    const response = await API.get('/purchases', { params });
    return response;
  },

  getPurchaseById: async (id) => {
    const response = await API.get(`/purchases/${id}`);
    return response;
  },

  createPurchase: async (purchaseData) => {
    const response = await API.post('/purchases', purchaseData);
    return response;
  },

  updatePurchase: async (id, purchaseData) => {
    const response = await API.put(`/purchases/${id}`, purchaseData);
    return response;
  },

  deletePurchase: async (id) => {
    const response = await API.delete(`/purchases/${id}`);
    return response;
  },

  recordPayment: async (id, paymentData) => {
    const response = await API.post(`/purchases/${id}/payment`, paymentData);
    return response;
  },

  recordReturn: async (id, returnData) => {
    const response = await API.post(`/purchases/${id}/return`, returnData);
    return response;
  },

  getPrintInvoice: async (id) => {
    const response = await API.get(`/purchases/${id}/print`);
    return response;
  },
};

export default purchaseService;
