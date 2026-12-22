import API from '@/services/api';

export const reportService = {
  getDashboardAnalytics: async (params = {}) => {
    const response = await API.get('/reports/dashboard', { params });
    return response;
  },

  // Pharmacist landing page: stock, expiry, medicine sales, supplier dues
  getPharmacyDashboard: async () => {
    const response = await API.get('/reports/pharmacy-dashboard');
    return response;
  },

  getRevenueReport: async (params = {}) => {
    const response = await API.get('/reports/revenue', { params });
    return response;
  },

  getPatientReport: async (params = {}) => {
    const response = await API.get('/reports/patients', { params });
    return response;
  },

  getDoctorReport: async (params = {}) => {
    const response = await API.get('/reports/doctors', { params });
    return response;
  },

  getMedicineReport: async (params = {}) => {
    const response = await API.get('/reports/medicines', { params });
    return response;
  },

  getInventoryReport: async (params = {}) => {
    const response = await API.get('/reports/inventory', { params });
    return response;
  },

  getPurchaseReport: async (params = {}) => {
    const response = await API.get('/reports/purchases', { params });
    return response;
  },

  getPaymentReport: async (params = {}) => {
    const response = await API.get('/reports/payments', { params });
    return response;
  },

  /**
   * Download a report export. Resolves to a Blob (the API interceptor returns
   * response.data, which for responseType 'blob' is the Blob itself).
   * params: { type, format: 'csv', startDate, endDate }
   */
  exportReport: async (params = {}) => {
    const response = await API.get('/reports/export', {
      params,
      responseType: 'blob',
    });
    return response;
  },
};

export default reportService;
