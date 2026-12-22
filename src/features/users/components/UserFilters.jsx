import React from 'react';
import { Search, Download, Plus, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const UserFilters = ({
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleChange,
  statusFilter,
  onStatusChange,
  departmentFilter = 'all',
  onDepartmentChange,
  departments = [],
  onResetFilters,
  onExportCSV,
  onAddUserClick,
  roles = [],
}) => {
  const roleOptions = [
    { value: 'all', label: 'All System Roles' },
    ...roles.map((r) => ({ value: r.roleName, label: `${r.roleName} Role` })),
  ];

  const departmentOptions = [
    { value: 'all', label: 'All Departments' },
    ...departments.map((d) => ({ value: d.name, label: d.status === 'Active' ? d.name : `${d.name} (inactive)` })),
  ];
  // Keep a filter that came from a link even if that name is not in the list.
  if (departmentFilter !== 'all' && !departmentOptions.some((o) => o.value.toLowerCase() === departmentFilter.toLowerCase())) {
    departmentOptions.push({ value: departmentFilter, label: departmentFilter });
  }

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Active', label: 'Active Status' },
    { value: 'Inactive', label: 'Inactive Status' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search and Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, email, employee ID..."
            leftIcon={Search}
          />
        </div>

        <div className="w-44">
          <Select
            value={roleFilter}
            onChange={(e) => onRoleChange(e.target.value)}
            options={roleOptions}
            placeholder=""
          />
        </div>

        {onDepartmentChange && (
          <div className="w-48">
            <Select
              value={departmentOptions.find((o) => o.value.toLowerCase() === departmentFilter.toLowerCase())?.value || 'all'}
              onChange={(e) => onDepartmentChange(e.target.value)}
              options={departmentOptions}
              placeholder=""
              aria-label="Filter by department"
            />
          </div>
        )}

        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            options={statusOptions}
            placeholder=""
          />
        </div>

        {(searchQuery || roleFilter !== 'all' || statusFilter !== 'all' || departmentFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Export & Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={onExportCSV} leftIcon={Download}>
          Export CSV
        </Button>

        <PermissionGuard permission="users.create">
          <Button size="sm" onClick={onAddUserClick} leftIcon={Plus}>
            Create New User
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default UserFilters;
