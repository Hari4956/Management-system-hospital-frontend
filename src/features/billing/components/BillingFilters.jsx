import React from 'react';
import { Search, Plus, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const BillingFilters = ({
  searchQuery,
  onSearchChange,
  paymentStatusFilter,
  onPaymentStatusChange,
  statusFilter,
  onStatusChange,
  onResetFilters,
  onCreateBillClick,
}) => {
  const paymentStatusOptions = [
    { value: 'all', label: 'All Payment Statuses' },
    { value: 'Paid', label: 'Paid Bills' },
    { value: 'Partially Paid', label: 'Partially Paid' },
    { value: 'Pending', label: 'Pending Payment' },
  ];

  const statusOptions = [
    { value: 'all', label: 'All Bill Statuses' },
    { value: 'Completed', label: 'Completed Bills' },
    { value: 'Draft', label: 'Draft Bills' },
    { value: 'Partially Returned', label: 'Partially Returned' },
    { value: 'Returned', label: 'Returned Bills' },
    { value: 'Cancelled', label: 'Cancelled Bills' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Invoice #, Patient Name, Doctor..."
            leftIcon={Search}
          />
        </div>

        <div className="w-48">
          <Select
            value={paymentStatusFilter}
            onChange={(e) => onPaymentStatusChange(e.target.value)}
            options={paymentStatusOptions}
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

        {(searchQuery || paymentStatusFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Action Button */}
      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="billing.create">
          <Button size="sm" onClick={onCreateBillClick} leftIcon={Plus}>
            New Patient Bill
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default BillingFilters;
