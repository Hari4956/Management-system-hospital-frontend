import API from '@/services/api';

/** Roles & permission catalog (all role endpoints need roles.manage). */
export const roleService = {
  /** data: [{ _id, roleName, description, permissions[], isSystemRole, userCount }] */
  getRoles: () => API.get('/roles'),

  /** data: [{ permissionKey, module, description }] */
  getPermissions: () => API.get('/permissions'),

  /** body: { roleName, description, permissions[] } */
  createRole: (data) => API.post('/roles', data),

  /** body: { description?, permissions? } (the role name cannot be changed) */
  updateRole: (id, data) => API.put(`/roles/${id}`, data),

  /** Custom roles with no users only. */
  deleteRole: (id) => API.delete(`/roles/${id}`),
};

export default roleService;
