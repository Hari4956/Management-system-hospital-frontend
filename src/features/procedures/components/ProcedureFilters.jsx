import React from 'react';
import { Search, Plus, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const ProcedureFilters = ({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  onResetFilters,
  onAddProcedureClick,
  categories = [],
}) => {
  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Active', label: 'Active Procedures' },
    { value: 'Inactive', label: 'Inactive Procedures' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Procedure, ID, Department..."
            leftIcon={Search}
          />
        </div>

        <div className="w-48">
          <Select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            options={categoryOptions}
            placeholder=""
          />
        </div>

        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            options={statusOptions}
            placeholder=""
          />
        </div>

        {(searchQuery || categoryFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="procedures.create">
          <Button size="sm" onClick={onAddProcedureClick} leftIcon={Plus}>
            Add New Procedure
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default ProcedureFilters;
