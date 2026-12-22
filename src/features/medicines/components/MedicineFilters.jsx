import React from 'react';
import { Search, Plus, RefreshCw, Layers, FileSpreadsheet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const MedicineFilters = ({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  supplierFilter = 'all',
  onSupplierChange,
  typeFilter,
  onTypeChange,
  statusFilter,
  onStatusChange,
  onResetFilters,
  onAddMedicineClick,
  onBulkUploadClick,
  onManageCategoriesClick,
  categories = [],
  suppliers = [],
}) => {
  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    ...categories.map((c) => ({ value: c, label: c })),
  ];

  const supplierOptions = [
    { value: 'all', label: 'All Suppliers' },
    ...suppliers.map((s) => ({ value: s._id, label: s.supplierName })),
  ];

  const typeOptions = [
    { value: 'all', label: 'All Dosage Types' },
    { value: 'Tablet', label: 'Tablet' },
    { value: 'Capsule', label: 'Capsule' },
    { value: 'Syrup', label: 'Syrup' },
    { value: 'Injection', label: 'Injection' },
    { value: 'Cream', label: 'Cream' },
    { value: 'Drops', label: 'Drops' },
    { value: 'Powder', label: 'Powder' },
    { value: 'Inhaler', label: 'Inhaler' },
    { value: 'Other', label: 'Other' },
  ];

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Active', label: 'Active Catalog' },
    { value: 'Inactive', label: 'Inactive Catalog' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Dropdown Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Medicine, Generic, Brand, Supplier..."
            leftIcon={Search}
          />
        </div>

        <div className="w-44">
          <Select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value)}
            options={categoryOptions}
            placeholder=""
          />
        </div>

        {onSupplierChange && (
          <div className="w-44">
            <Select
              value={supplierFilter}
              onChange={(e) => onSupplierChange(e.target.value)}
              options={supplierOptions}
              placeholder=""
            />
          </div>
        )}

        <div className="w-40">
          <Select
            value={typeFilter}
            onChange={(e) => onTypeChange(e.target.value)}
            options={typeOptions}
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

        {(searchQuery || categoryFilter !== 'all' || supplierFilter !== 'all' || typeFilter !== 'all' || statusFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={onManageCategoriesClick} leftIcon={Layers}>
          Categories
        </Button>

        <PermissionGuard permission="medicines.create">
          {onBulkUploadClick && (
            <Button variant="outline" size="sm" onClick={onBulkUploadClick} leftIcon={FileSpreadsheet}>
              Bulk Upload
            </Button>
          )}
          <Button size="sm" onClick={onAddMedicineClick} leftIcon={Plus}>
            Add New Medicine
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default MedicineFilters;
