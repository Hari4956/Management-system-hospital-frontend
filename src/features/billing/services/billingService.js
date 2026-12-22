import API from '@/services/api';

export const billingService = {
  getBills: async (params = {}) => {
    const response = await API.get('/bills', { params });
    return response;
  },

  /** Billing settings the form needs: whether totals round to the rupee, default GST. */
  getBillingConfig: async () => {
    const response = await API.get('/bills/lookup/config');
    return response;
  },

  /** Consultations of a patient that can be billed (no clinical details). */
  getBillableConsultations: async (patientId) => {
    const response = await API.get('/bills/lookup/consultations', { params: { patientId } });
    return response;
  },

  /** Prescribed medicines of a consultation, matched to the medicine catalogue. */
  getPrescriptionForBilling: async (consultationId) => {
    const response = await API.get(`/bills/lookup/consultations/${consultationId}/prescription`);
    return response;
  },

  getBillById: async (id) => {
    const response = await API.get(`/bills/${id}`);
    return response;
  },

  createBill: async (billData) => {
    const response = await API.post('/bills', billData);
    return response;
  },

  updateBill: async (id, billData) => {
    const response = await API.put(`/bills/${id}`, billData);
    return response;
  },

  deleteBill: async (id) => {
    const response = await API.delete(`/bills/${id}`);
    return response;
  },

  recordPayment: async (id, paymentData) => {
    const response = await API.post(`/bills/${id}/payment`, paymentData);
    return response;
  },

  recordReturn: async (id, returnData) => {
    const response = await API.post(`/bills/${id}/return`, returnData);
    return response;
  },

  getPaymentsLog: async () => {
    const response = await API.get('/bills/payments/log');
    return response;
  },

  getPrintInvoice: async (id) => {
    const response = await API.get(`/bills/${id}/print`);
    return response;
  },
};

export default billingService;
