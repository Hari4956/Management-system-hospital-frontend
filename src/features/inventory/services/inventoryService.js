import API from '@/services/api';

export const inventoryService = {
  getInventory: async (params = {}) => {
    const response = await API.get('/inventory', { params });
    return response;
  },

  getInventoryById: async (id) => {
    const response = await API.get(`/inventory/${id}`);
    return response;
  },

  stockIn: async (stockData) => {
    const response = await API.post('/inventory/stock-in', stockData);
    return response;
  },

  stockOut: async (outData) => {
    const response = await API.post('/inventory/stock-out', outData);
    return response;
  },

  stockAdjustment: async (adjustmentData) => {
    const response = await API.post('/inventory/adjustment', adjustmentData);
    return response;
  },

  getExpiryReport: async () => {
    const response = await API.get('/inventory/expiry');
    return response;
  },

  getLowStockReport: async () => {
    const response = await API.get('/inventory/low-stock');
    return response;
  },

  getStockHistory: async (params = {}) => {
    const response = await API.get('/inventory/history', { params });
    return response;
  },
};

export default inventoryService;
