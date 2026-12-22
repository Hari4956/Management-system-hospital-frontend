import React from 'react';
import { Search, Plus, RefreshCw, AlertTriangle, History } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const InventoryFilters = ({
  searchQuery,
  onSearchChange,
  expiryStatusFilter,
  onExpiryStatusChange,
  lowStockOnly,
  onToggleLowStock,
  onResetFilters,
  onStockInClick,
  onHistoryClick,
}) => {
  const expiryStatusOptions = [
    { value: 'all', label: 'All Batch Statuses' },
    { value: 'Active', label: 'Active Batches' },
    { value: 'Low Stock', label: 'Low Stock Alert' },
    { value: 'Expiring', label: 'Expiring in 30 Days' },
    { value: 'Expired', label: 'Expired Batches' },
    { value: 'Out of Stock', label: 'Out of Stock' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Medicine, Batch #, Rack..."
            leftIcon={Search}
          />
        </div>

        <div className="w-48">
          <Select
            value={expiryStatusFilter}
            onChange={(e) => onExpiryStatusChange(e.target.value)}
            options={expiryStatusOptions}
            placeholder=""
          />
        </div>

        <Button
          variant={lowStockOnly ? 'primary' : 'outline'}
          size="sm"
          onClick={onToggleLowStock}
          leftIcon={AlertTriangle}
          className={lowStockOnly ? 'bg-amber-600 hover:bg-amber-500 text-white font-bold' : ''}
        >
          {lowStockOnly ? 'Showing Low Stock Items' : 'Filter Low Stock'}
        </Button>

        {(searchQuery || expiryStatusFilter !== 'all' || lowStockOnly) && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={onHistoryClick} leftIcon={History}>
          Movement History
        </Button>

        <PermissionGuard permission="inventory.create">
          <Button size="sm" onClick={onStockInClick} leftIcon={Plus}>
            New Stock In
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default InventoryFilters;
