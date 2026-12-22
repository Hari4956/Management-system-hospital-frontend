import API from '@/services/api';

export const departmentService = {
  /** params: { status: 'Active' | 'Inactive', withCounts: true } */
  getDepartments: async (params = {}) => API.get('/departments', { params }),

  createDepartment: async (data) => API.post('/departments', data),

  updateDepartment: async (id, data) => API.put(`/departments/${id}`, data),

  deleteDepartment: async (id) => API.delete(`/departments/${id}`),
};

export default departmentService;
