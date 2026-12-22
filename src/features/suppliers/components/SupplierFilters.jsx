import React from 'react';
import { Search, Plus, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const SupplierFilters = ({
  searchQuery,
  onSearchChange,
  paymentTermsFilter,
  onPaymentTermsChange,
  statusFilter,
  onStatusChange,
  onResetFilters,
  onAddSupplierClick,
}) => {
  const paymentTermsOptions = [
    { value: 'all', label: 'All Payment Terms' },
    { value: 'Cash', label: 'Cash / Immediate' },
    { value: '7 Days', label: '7 Days Credit' },
    { value: '15 Days', label: '15 Days Credit' },
    { value: '30 Days', label: '30 Days Credit' },
    { value: '45 Days', label: '45 Days Credit' },
    { value: '60 Days', label: '60 Days Credit' },
  ];

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Active', label: 'Active Suppliers' },
    { value: 'Inactive', label: 'Inactive Suppliers' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Name, Company, GST, City..."
            leftIcon={Search}
          />
        </div>

        <div className="w-48">
          <Select
            value={paymentTermsFilter}
            onChange={(e) => onPaymentTermsChange(e.target.value)}
            options={paymentTermsOptions}
            placeholder=""
          />
        </div>

        <div className="w-36">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            options={statusOptions}
            placeholder=""
          />
        </div>

        {(searchQuery || paymentTermsFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Add Supplier Button */}
      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="suppliers.create">
          <Button size="sm" onClick={onAddSupplierClick} leftIcon={Plus}>
            Register New Supplier
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default SupplierFilters;
