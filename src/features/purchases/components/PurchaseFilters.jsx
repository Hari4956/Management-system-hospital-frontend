import React from 'react';
import { Search, Plus, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const PurchaseFilters = ({
  searchQuery,
  onSearchChange,
  supplierFilter,
  onSupplierChange,
  paymentStatusFilter,
  onPaymentStatusChange,
  statusFilter,
  onStatusChange,
  onResetFilters,
  onCreatePurchaseClick,
  suppliers = [],
}) => {
  const supplierOptions = [
    { value: 'all', label: 'All Suppliers' },
    ...suppliers.map((s) => ({ value: s._id, label: s.supplierName })),
  ];

  const paymentStatusOptions = [
    { value: 'all', label: 'All Payment Statuses' },
    { value: 'Paid', label: 'Paid Invoices' },
    { value: 'Partially Paid', label: 'Partially Paid' },
    { value: 'Pending', label: 'Pending Payment' },
  ];

  const statusOptions = [
    { value: 'all', label: 'All Document Statuses' },
    { value: 'Completed', label: 'Completed Invoices' },
    { value: 'Draft', label: 'Drafts' },
    { value: 'Partially Returned', label: 'Partially Returned' },
    { value: 'Returned', label: 'Returned Invoices' },
    { value: 'Cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Purchase #, Invoice #, Supplier..."
            leftIcon={Search}
          />
        </div>

        <div className="w-48">
          <Select
            value={supplierFilter}
            onChange={(e) => onSupplierChange(e.target.value)}
            options={supplierOptions}
            placeholder=""
          />
        </div>

        <div className="w-40">
          <Select
            value={paymentStatusFilter}
            onChange={(e) => onPaymentStatusChange(e.target.value)}
            options={paymentStatusOptions}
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

        {(searchQuery || supplierFilter !== 'all' || paymentStatusFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Action Button */}
      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="purchases.create">
          <Button size="sm" onClick={onCreatePurchaseClick} leftIcon={Plus}>
            New Purchase Invoice
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default PurchaseFilters;
