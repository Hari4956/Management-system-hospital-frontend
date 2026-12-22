import API from '@/services/api';

/** Pharmacy prescription queue (prescriptions handed over from consultations). */
export const prescriptionService = {
  /** params: { status: 'open' | 'all' | 'Pending' | 'Partially Dispensed' | 'Dispensed' | 'Not Collected', date, search, page, limit } */
  getQueue: async (params = {}) => {
    const response = await API.get('/prescriptions/queue', { params });
    return response;
  },

  /** The printable Rx (consultation summary + prescription), shaped for PrintPrescriptionModal. */
  getDocument: async (id) => {
    const response = await API.get(`/prescriptions/${id}/document`);
    return response;
  },

  /** status: 'Not Collected' | 'Dispensed' | 'Pending' */
  updateDispenseStatus: async (id, status, note = '') => {
    const response = await API.patch(`/prescriptions/${id}/dispense-status`, { status, note });
    return response;
  },
};

export default prescriptionService;
