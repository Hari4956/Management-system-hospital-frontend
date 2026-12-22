import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  Eye,
  Edit2,
  Trash2,
  KeyRound,
  Lock,
  ArrowUpDown,
  Stethoscope,
  Building2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import userService from '@/features/users/services/userService';
import departmentService from '@/features/departments/services/departmentService';
import UserFilters from '@/features/users/components/UserFilters';
import UserFormModal from '@/features/users/components/UserFormModal';
import UserDetailsModal from '@/features/users/components/UserDetailsModal';
import ResetPasswordModal from '@/features/users/components/ResetPasswordModal';
import DoctorHistoryModal from '@/features/users/components/DoctorHistoryModal';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { getErrorMessage } from '@/utils/apiHelper';
import { downloadCsv } from '@/utils/fileDownload';
import { todayIso } from '@/utils/localDate';

export const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState(() => searchParams.get('department') || 'all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState(null);
  const [selectedUserForView, setSelectedUserForView] = useState(null);
  const [doctorForHistory, setDoctorForHistory] = useState(null);
  const [selectedUserForReset, setSelectedUserForReset] = useState(null);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState(null);
  const [userAuditLogs, setUserAuditLogs] = useState([]);

  // Debounced search + list request guard
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [listError, setListError] = useState(null);
  const listRequestId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset to page 1 when filters/search/sort change
  useEffect(() => {
    setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
  }, [debouncedSearch, roleFilter, statusFilter, departmentFilter, sortBy, sortOrder]);

  // Fetch Roles
  useEffect(() => {
    let cancelled = false;
    const fetchRoles = async () => {
      try {
        const response = await userService.getRoles();
        if (!cancelled) setRoles(Array.isArray(response?.data) ? response.data : response?.data?.roles || []);
      } catch (error) {
        if (!cancelled) {
          setRoles([]);
          showToast.error(getErrorMessage(error, 'Failed to load roles'));
        }
      }
    };
    fetchRoles();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch Departments (managed list; used by the filter and the user form)
  useEffect(() => {
    let cancelled = false;
    departmentService
      .getDepartments()
      .then((response) => {
        if (!cancelled) setDepartments(Array.isArray(response?.data) ? response.data : []);
      })
      .catch((error) => {
        if (!cancelled) showToast.error(getErrorMessage(error, 'Failed to load departments'));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch Users (ignores stale responses)
  const fetchUsers = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setIsLoading(true);
    setListError(null);
    try {
      const params = { page: pagination.page, limit: pagination.limit, sortBy, sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (departmentFilter !== 'all') params.department = departmentFilter;
      const response = await userService.getUsers(params);
      if (requestId !== listRequestId.current) return;
      setUsers(Array.isArray(response?.data) ? response.data : []);
      if (response?.meta) {
        setPagination((prev) => ({
          ...prev,
          total: response.meta.total ?? 0,
          totalPages: response.meta.totalPages || 1,
        }));
      }
    } catch (error) {
      if (requestId !== listRequestId.current) return;
      setUsers([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setListError(getErrorMessage(error, 'Failed to load users'));
    } finally {
      if (requestId === listRequestId.current) setIsLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter, departmentFilter, pagination.page, pagination.limit, sortBy, sortOrder]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Form Submit (Create / Edit)
  const handleFormSubmit = async (formData) => {
    try {
      if (selectedUserForEdit) {
        const response = await userService.updateUser(selectedUserForEdit._id, formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to update user');
        showToast.success('User updated successfully');
      } else {
        const response = await userService.createUser(formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to create user');
        showToast.success('User registered successfully');
      }
      setIsFormOpen(false);
      setSelectedUserForEdit(null);
      fetchUsers();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Action failed'));
    }
  };

  // Handle Status Toggle Switch
  const handleToggleStatus = async (userToToggle) => {
    const nextStatus = userToToggle.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await userService.toggleStatus(userToToggle._id, nextStatus);
      if (!response?.success) throw new Error(response?.message || 'Failed to change status');
      showToast.success(`User status changed to ${nextStatus}`);
      fetchUsers();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to change user status'));
    }
  };

  // Handle Reset Password Submit
  const handleResetPasswordSubmit = async (newPassword) => {
    try {
      const response = await userService.resetPassword(selectedUserForReset._id, newPassword);
      if (!response?.success) throw new Error(response?.message || 'Failed to reset password');
      showToast.success('Password updated successfully');
      setSelectedUserForReset(null);
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to reset password'));
    }
  };

  // Handle Delete Confirmation
  const handleDeleteConfirm = async () => {
    if (!selectedUserForDelete) return;

    // Self deletion check
    const myId = currentUser?.id || currentUser?._id;
    if ((myId && myId === selectedUserForDelete._id) || currentUser?.email === selectedUserForDelete.email) {
      showToast.error('Self-deletion restricted: You cannot delete your own logged-in account.');
      setSelectedUserForDelete(null);
      return;
    }

    try {
      const response = await userService.deleteUser(selectedUserForDelete._id);
      if (!response?.success) throw new Error(response?.message || 'Failed to delete user');
      showToast.success('User account deleted');
      setSelectedUserForDelete(null);
      fetchUsers();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to delete user'));
      setSelectedUserForDelete(null);
    }
  };

  // View User Details
  const handleViewUser = async (targetUser) => {
    setSelectedUserForView(targetUser);
    setUserAuditLogs([]);
    try {
      const response = await userService.getUserById(targetUser._id);
      if (response?.success && Array.isArray(response.data?.auditLogs)) {
        setUserAuditLogs(response.data.auditLogs);
      }
    } catch {
      setUserAuditLogs([]);
    }
  };

  // CSV Export (current page)
  const handleExportCSV = () => {
    const headers = ['Employee ID', 'Name', 'Email', 'Phone', 'Role', 'Department', 'Status', 'Created Date'];
    const rows = users.map((u) => [
      u.employeeId || '',
      u.name || '',
      u.email || '',
      u.phone || '',
      u.roleId && typeof u.roleId === 'object' ? u.roleId.roleName : '',
      u.department || '',
      u.status || '',
      u.createdAt ? formatDate(u.createdAt, 'short') : '',
    ]);
    downloadCsv(`Cosmoplanet_Users_${todayIso()}.csv`, headers, rows);
    showToast.success('Exported Users to CSV file');
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              User Management Module
            </h2>
            <Badge variant="info" dot>Admin Exclusive</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage hospital employee accounts, assign system roles, and govern access matrix
          </p>
        </div>
        <PermissionGuard permission="departments.manage">
          <Button variant="outline" size="sm" leftIcon={Building2} onClick={() => navigate('/departments')}>
            Manage Departments
          </Button>
        </PermissionGuard>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total System Users</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pagination.total}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <UsersIcon className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active Staff Accounts</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {users.filter((u) => u.status === 'Active' || u.status === 'active').length}
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Deactivated Accounts</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {users.filter((u) => u.status === 'Inactive' || u.status === 'inactive').length}
              </h3>
            </div>
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-xl">
              <UserX className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Configured System Roles</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{roles.length}</h3>
            </div>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <UserFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        roleFilter={roleFilter}
        onRoleChange={setRoleFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        departmentFilter={departmentFilter}
        onDepartmentChange={setDepartmentFilter}
        departments={departments}
        onResetFilters={() => {
          setSearchQuery('');
          setRoleFilter('all');
          setStatusFilter('all');
          setDepartmentFilter('all');
        }}
        onExportCSV={handleExportCSV}
        onAddUserClick={() => {
          setSelectedUserForEdit(null);
          setIsFormOpen(true);
        }}
        roles={roles}
      />

      {/* User Table Card */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Profile</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('employeeId')}>
                    <div className="flex items-center gap-1">
                      <span>Employee ID</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-1">
                      <span>Full Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && users.length === 0 && (
                  <tr>
                    <td colSpan={11} className="px-4 py-8 text-center text-slate-500">Loading users...</td>
                  </tr>
                )}
                {!isLoading && listError && (
                  <tr>
                    <td colSpan={11} className="px-4 py-8 text-center text-rose-600 dark:text-rose-400">{listError}</td>
                  </tr>
                )}
                {!isLoading && !listError && users.length === 0 && (
                  <tr>
                    <td colSpan={11} className="px-4 py-8 text-center text-slate-500">No users found.</td>
                  </tr>
                )}
                {users.map((u) => {
                  const roleName = u.roleId && typeof u.roleId === 'object' ? u.roleId.roleName || '—' : '—';
                  const isActive = u.status === 'Active' || u.status === 'active';

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="w-8 h-8 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                          {u.name ? u.name.substring(0, 2).toUpperCase() : 'US'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {u.employeeId || 'EMP-1001'}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{u.name}</td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{roleName}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-medium">{u.department || 'General'}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{u.phone || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td className="px-4 py-3">
                        <PermissionGuard
                          permission="users.edit"
                          fallback={
                            <Badge variant={isActive ? 'success' : 'danger'} dot>
                              {isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          }
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800'
                            }`}
                            title="Click to toggle account status"
                          >
                            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            <span>{isActive ? 'Active' : 'Inactive'}</span>
                          </button>
                        </PermissionGuard>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-[11px]">
                        {u.lastLogin ? formatDate(u.lastLogin, 'datetime') : 'Never'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-[11px]">{formatDate(u.createdAt, 'short')}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* View details */}
                          <PermissionGuard permission="users.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => handleViewUser(u)}
                              title="View Profile Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Doctor history (doctors only) */}
                          {roleName === 'Doctor' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-teal-700 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-100"
                              onClick={() => setDoctorForHistory(u)}
                              title="Doctor history: appointments, patients, diagnoses"
                              aria-label={`Open ${u.name}'s doctor history`}
                            >
                              <Stethoscope className="w-4 h-4" />
                            </Button>
                          )}

                          {/* Edit user */}
                          <PermissionGuard permission="users.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => {
                                setSelectedUserForEdit(u);
                                setIsFormOpen(true);
                              }}
                              title="Edit User Account"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Reset Password */}
                          <PermissionGuard permission="users.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-amber-600 hover:text-amber-800"
                              onClick={() => setSelectedUserForReset(u)}
                              title="Reset Password"
                            >
                              <KeyRound className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Delete user */}
                          <PermissionGuard
                            permission="users.delete"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires users.delete permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedUserForDelete(u)}
                              title="Delete User Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          />
        </CardContent>
      </Card>

      {/* User Form Modal (Create / Edit) */}
      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedUserForEdit}
        roles={roles}
        departments={departments}
      />

      {/* Doctor History Modal */}
      <DoctorHistoryModal isOpen={!!doctorForHistory} onClose={() => setDoctorForHistory(null)} doctor={doctorForHistory} />

      {/* User Details View Modal */}
      <UserDetailsModal
        isOpen={!!selectedUserForView}
        onClose={() => setSelectedUserForView(null)}
        userData={selectedUserForView}
        auditLogs={userAuditLogs}
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        isOpen={!!selectedUserForReset}
        onClose={() => setSelectedUserForReset(null)}
        onConfirm={handleResetPasswordSubmit}
        userData={selectedUserForReset}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmationDialog
        isOpen={!!selectedUserForDelete}
        onClose={() => setSelectedUserForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete User - ${selectedUserForDelete?.name}`}
        message={`Are you sure you want to delete ${selectedUserForDelete?.email}? Self-deletion and last active admin checks will be enforced.`}
        isDanger
        confirmLabel="Delete User Account"
      />
    </div>
  );
};

export default UsersPage;
