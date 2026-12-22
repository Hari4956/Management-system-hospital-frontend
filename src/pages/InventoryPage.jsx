import React, { useState, useEffect, useCallback } from 'react';
import {
  Package,
  AlertTriangle,
  Clock,
  XCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Wrench,
  History,
  Lock,
  ArrowUpDown,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import inventoryService from '@/features/inventory/services/inventoryService';
import InventoryFilters from '@/features/inventory/components/InventoryFilters';
import StockInModal from '@/features/inventory/components/StockInModal';
import StockAdjustmentModal from '@/features/inventory/components/StockAdjustmentModal';
import StockMovementHistoryModal from '@/features/inventory/components/StockMovementHistoryModal';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';

export const InventoryPage = () => {
  const { role } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [expiryStatusFilter, setExpiryStatusFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('expiryDate');
  const [sortOrder, setSortOrder] = useState('asc');

  // Modals
  const [isStockInOpen, setIsStockInOpen] = useState(false);
  const [selectedBatchForAdjust, setSelectedBatchForAdjust] = useState(null);
  const [selectedBatchForHistory, setSelectedBatchForHistory] = useState(null);

  const [selectedBatchForExpire, setSelectedBatchForExpire] = useState(null);
  const [isExpiring, setIsExpiring] = useState(false);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Inventory
  const fetchInventory = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await inventoryService.getInventory({
        search: debouncedSearch.trim() || undefined,
        expiryStatus: expiryStatusFilter,
        lowStock: lowStockOnly,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setInventory(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setInventory([]);
        setLoadError(response?.message || 'Failed to load inventory');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load inventory');
      setInventory([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, expiryStatusFilter, lowStockOnly, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Stock In Submit — modal stays open on failure
  const handleStockInSubmit = async (formData) => {
    try {
      const response = await inventoryService.stockIn(formData);
      if (response?.success) {
        showToast.success(`Stock In recorded for Batch ${formData.batchNumber}`);
        setIsStockInOpen(false);
        fetchInventory();
      } else {
        showToast.error(response?.message || 'Failed to record Stock In');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to record Stock In'));
    }
  };

  // Stock Adjustment Submit
  const handleAdjustmentSubmit = async (adjustmentData) => {
    try {
      const response = await inventoryService.stockAdjustment(adjustmentData);
      if (response?.success) {
        showToast.success(response.message || 'Stock adjustment applied');
        setSelectedBatchForAdjust(null);
        fetchInventory();
      } else {
        showToast.error(response?.message || 'Failed to apply stock adjustment');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to apply stock adjustment'));
    }
  };

  // Mark Expired (write remaining stock off) — confirmed via dialog
  const handleMarkExpiredConfirm = async () => {
    const inv = selectedBatchForExpire;
    if (!inv || isExpiring) return;
    setIsExpiring(true);
    try {
      const response = await inventoryService.stockAdjustment({
        inventoryId: inv._id,
        adjustmentType: 'Expired',
        newAvailableQuantity: 0,
        remarks: 'Batch marked expired and removed from available stock',
      });
      if (response?.success) {
        showToast.success(`Batch ${inv.batchNumber} marked expired`);
        setSelectedBatchForExpire(null);
        fetchInventory();
      } else {
        showToast.error(response?.message || 'Failed to mark batch expired');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to mark batch expired'));
    } finally {
      setIsExpiring(false);
    }
  };

  const pageUnits = inventory.reduce((acc, i) => acc + (Number(i.availableQuantity) || 0), 0);
  const pageStockValue = inventory.reduce(
    (acc, i) => acc + (Number(i.availableQuantity) || 0) * (Number(i.purchasePrice) || 0),
    0
  );

  const handleSort = (field) => {
    resetToFirstPage();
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
              Inventory & Batch Stock Management
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage medicine batch balances, FEFO stock deduction, rack locations, and expiry alerts
          </p>
        </div>
      </div>

      {/* 6 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Matching Batches</p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{pagination.total ?? inventory.length}</h3>
            </div>
            <div className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
              <Package className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Low / Out (this page)</p>
              <h3 className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {inventory.filter((i) => i.status === 'Low Stock' || i.status === 'Out of Stock').length}
              </h3>
            </div>
            <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-lg">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Expiring (this page)</p>
              <h3 className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
                {inventory.filter((i) => i.status === 'Expiring').length}
              </h3>
            </div>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Expired (this page)</p>
              <h3 className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {inventory.filter((i) => i.status === 'Expired').length}
              </h3>
            </div>
            <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Units Available (this page)</p>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{pageUnits}</h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Stock Value at Cost (this page)</p>
              <h3 className="text-xl font-extrabold text-accent-600 dark:text-accent-400 mt-0.5">₹{money(pageStockValue)}</h3>
            </div>
            <div className="p-2 bg-accent-50 dark:bg-accent-950 text-accent-600 dark:text-accent-400 rounded-lg">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <InventoryFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          resetToFirstPage();
        }}
        expiryStatusFilter={expiryStatusFilter}
        onExpiryStatusChange={(v) => {
          setExpiryStatusFilter(v);
          resetToFirstPage();
        }}
        lowStockOnly={lowStockOnly}
        onToggleLowStock={() => {
          setLowStockOnly((v) => !v);
          resetToFirstPage();
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setExpiryStatusFilter('all');
          setLowStockOnly(false);
          resetToFirstPage();
        }}
        onStockInClick={() => setIsStockInOpen(true)}
        onHistoryClick={() => {
          if (inventory.length > 0) setSelectedBatchForHistory(inventory[0]);
        }}
      />

      {/* Inventory Batch Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Medicine</th>
                  <th className="px-4 py-3">Batch Number</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('expiryDate')}>
                    <div className="flex items-center gap-1">
                      <span>Expiry Date</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('availableQuantity')}>
                    <div className="flex items-center gap-1">
                      <span>Available Qty</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Purchase Price</th>
                  <th className="px-4 py-3">Selling Price</th>
                  <th className="px-4 py-3">Rack / Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && inventory.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">Loading inventory...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchInventory}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && inventory.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-slate-400">No inventory batches found.</td>
                  </tr>
                )}
                {inventory.map((inv) => {
                  const medName = inv.medicineId ? inv.medicineId.medicineName : 'Medicine';
                  const medId = inv.medicineId ? inv.medicineId.medicineId : 'MED-000001';

                  const statusColors = {
                    Active: 'success',
                    'Low Stock': 'warning',
                    Expiring: 'warning',
                    Expired: 'danger',
                    'Out of Stock': 'danger',
                  };

                  return (
                    <tr key={inv._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                        {medName}
                        <span className="text-[10px] font-mono text-slate-400 block font-normal">{medId}</span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-primary-600 dark:text-primary-400">
                        {inv.batchNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                        {formatDate(inv.expiryDate, 'short')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono font-extrabold px-2 py-0.5 rounded-md ${
                            inv.availableQuantity <= 0
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : inv.availableQuantity < 50
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          }`}
                        >
                          {inv.availableQuantity} Units
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                        ₹{money(inv.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        ₹{money(inv.sellingPrice)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {inv.rackNumber || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusColors[inv.status] || 'default'} dot>
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* View Audit Movement History */}
                          <PermissionGuard permission="inventory.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => setSelectedBatchForHistory(inv)}
                              title="View Movement History"
                            >
                              <History className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Stock Adjustment */}
                          <PermissionGuard permission="inventory.adjust">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-amber-600 hover:text-amber-800"
                              onClick={() => setSelectedBatchForAdjust(inv)}
                              title="Stock Adjustment"
                            >
                              <Wrench className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Mark Expired (only for past-expiry batches still holding stock) */}
                          {Number(inv.availableQuantity) > 0 && inv.expiryDate && new Date(inv.expiryDate) <= new Date() && (
                          <PermissionGuard
                            permission="inventory.adjust"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires inventory.adjust permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedBatchForExpire(inv)}
                              title="Write off expired stock"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
                          )}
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

      {/* Stock In Modal */}
      {isStockInOpen && (
        <StockInModal isOpen onClose={() => setIsStockInOpen(false)} onSubmit={handleStockInSubmit} />
      )}

      {/* Stock Adjustment Modal */}
      {selectedBatchForAdjust && (
        <StockAdjustmentModal
          key={selectedBatchForAdjust._id}
          isOpen
          onClose={() => setSelectedBatchForAdjust(null)}
          onSubmit={handleAdjustmentSubmit}
          inventoryBatch={selectedBatchForAdjust}
        />
      )}

      {/* Stock Movement Audit History Modal */}
      <StockMovementHistoryModal
        isOpen={!!selectedBatchForHistory}
        onClose={() => setSelectedBatchForHistory(null)}
        inventoryBatch={selectedBatchForHistory}
      />

      <ConfirmationDialog
        isOpen={!!selectedBatchForExpire}
        onClose={() => setSelectedBatchForExpire(null)}
        onConfirm={handleMarkExpiredConfirm}
        title={`Write Off Expired Batch - ${selectedBatchForExpire?.batchNumber || ''}`}
        message={`This sets the available quantity of batch ${selectedBatchForExpire?.batchNumber || ''} (${selectedBatchForExpire?.availableQuantity ?? 0} units) to 0 and logs an "Expired" stock movement.`}
        isDanger
        isLoading={isExpiring}
        confirmLabel="Write Off Stock"
      />
    </div>
  );
};

export default InventoryPage;
