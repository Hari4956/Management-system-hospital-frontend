import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Plus, Trash2, ShoppingBag, AlertTriangle, ShoppingCart } from 'lucide-react';
import medicineService from '@/features/medicines/services/medicineService';
import supplierService from '@/features/suppliers/services/supplierService';
import { showToast } from '@/utils/toastUtility';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';
import { todayIso } from '@/utils/localDate';

let rowSeq = 0;
const newRow = () => ({
  key: `prow-${++rowSeq}`,
  medicineId: '',
  medicineName: '',
  batchNumber: '',
  manufacturingDate: '',
  expiryDate: '',
  quantity: '',
  freeQuantity: '0',
  purchasePrice: '',
  sellingPrice: '',
  mrp: '',
  gst: '0',
  discount: '0',
});

const isWholeNumber = (v) => /^\d+$/.test(String(v ?? '').trim());
const num = (v) => {
  const s = String(v ?? '').trim();
  if (s === '') return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};
const pct = (v) => {
  const s = String(v ?? '').trim();
  return s === '' ? 0 : num(s);
};
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const digitsOnly = (v) => String(v).replace(/[^\d]/g, '');
const blockNonInteger = (e) => {
  if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) e.preventDefault();
};

const lineCalc = (item) => {
  const q = isWholeNumber(item.quantity) ? parseInt(item.quantity, 10) : 0;
  const p = num(item.purchasePrice);
  if (!(q > 0) || !Number.isFinite(p)) return { raw: 0, disc: 0, gst: 0, total: 0 };
  // Rounded per line exactly as the server does, so the totals shown are the totals saved.
  const raw = round2(q * p);
  const d = pct(item.discount);
  const g = pct(item.gst);
  const disc = round2((raw * (Number.isFinite(d) ? d : 0)) / 100);
  const after = raw - disc;
  const gst = round2((after * (Number.isFinite(g) ? g : 0)) / 100);
  return { raw, disc, gst, total: round2(after + gst) };
};

/** Parent mounts this only while open, so each opening starts with a clean form. */
export const PurchaseFormModal = ({ isOpen, onClose, onSubmit }) => {
  const todayStr = todayIso();

  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(todayStr);
  const [purchaseDate, setPurchaseDate] = useState(todayStr);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('0');
  const [remarks, setRemarks] = useState('');
  const [items, setItems] = useState(() => [newRow()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Autocomplete Medicine Search state
  const [activeItemKey, setActiveItemKey] = useState(null);
  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState([]);
  const debouncedMedSearch = useDebouncedValue(medSearch, 300);
  const medReq = useLatestRequest();

  // Fetch Suppliers
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await supplierService.getSuppliers({ limit: 100, status: 'Active' });
        if (active) setSuppliers(response?.data || []);
      } catch (err) {
        if (!active) return;
        setSuppliers([]);
        showToast.error(errorText(err, 'Could not load suppliers'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Search Medicines for Active Row
  useEffect(() => {
    const q = debouncedMedSearch.trim();
    const id = medReq.next();
    if (q.length < 2) {
      setMedResults([]);
      return;
    }
    (async () => {
      try {
        const response = await medicineService.getMedicines({ search: q, limit: 10 });
        if (!medReq.isLatest(id)) return;
        setMedResults(response?.data || []);
      } catch (err) {
        if (!medReq.isLatest(id)) return;
        setMedResults([]);
        showToast.error(errorText(err, 'Medicine search failed'));
      }
    })();
  }, [debouncedMedSearch, medReq]);

  const updateItem = (key, patch) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const priceStr = (v) => (v === undefined || v === null || v === '' ? '' : String(v));

  const handleSelectMedicineForRow = (key, med) => {
    updateItem(key, {
      medicineId: med._id,
      medicineName: `${med.medicineName}${med.medicineId ? ` (${med.medicineId})` : ''}`,
      purchasePrice: priceStr(med.purchasePrice),
      sellingPrice: priceStr(med.sellingPrice),
      mrp: priceStr(med.mrp),
      gst: med.gst !== undefined && med.gst !== null ? String(med.gst) : '0',
    });
    setActiveItemKey(null);
    setMedSearch('');
    setMedResults([]);
  };

  const handleAddItem = () => setItems((prev) => [...prev, newRow()]);

  const handleRemoveItem = (key) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.key !== key)));
  };

  // Calculations (same formula the server applies)
  const totals = (() => {
    let subtotal = 0;
    let discount = 0;
    let gst = 0;
    items.forEach((item) => {
      if (!item.medicineId) return;
      const l = lineCalc(item);
      subtotal += l.raw;
      discount += l.disc;
      gst += l.gst;
    });
    const grandTotal = round2(subtotal - discount + gst);
    const paid = num(paidAmount);
    const balance = Math.max(0, round2(grandTotal - (Number.isFinite(paid) ? paid : 0)));
    return { subtotal: round2(subtotal), discount: round2(discount), gst: round2(gst), grandTotal, balance };
  })();

  const validate = () => {
    if (!selectedSupplierId) return 'Please select a supplier';
    if (!invoiceNumber.trim()) return 'Please enter the supplier invoice number';
    if (!invoiceDate || !purchaseDate) return 'Invoice date and purchase date are required';
    if (items.length === 0) return 'Add at least one item';

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      const r = `Row ${i + 1}`;
      if (!it.medicineId) return `${r}: select a medicine`;
      if (!it.batchNumber.trim()) return `${r}: batch number is required`;
      if (!it.expiryDate) return `${r}: expiry date is required`;
      if (it.manufacturingDate && it.manufacturingDate >= it.expiryDate) return `${r}: expiry must be after manufacturing date`;
      if (it.expiryDate <= purchaseDate) return `${r}: expiry date must be after the purchase date`;
      if (!isWholeNumber(it.quantity) || parseInt(it.quantity, 10) < 1) return `${r}: quantity must be a whole number of at least 1`;
      if (String(it.freeQuantity).trim() !== '' && !isWholeNumber(it.freeQuantity)) return `${r}: free quantity must be a whole number`;
      const pp = num(it.purchasePrice);
      if (!(pp > 0)) return `${r}: purchase price must be greater than zero`;
      const sp = String(it.sellingPrice).trim() === '' ? null : num(it.sellingPrice);
      if (sp !== null && !(sp >= 0)) return `${r}: selling price is invalid`;
      const mrp = String(it.mrp).trim() === '' ? null : num(it.mrp);
      if (mrp !== null && !(mrp >= 0)) return `${r}: MRP is invalid`;
      if (mrp !== null && mrp > 0 && pp > mrp) return `${r}: purchase price cannot exceed MRP`;
      if (mrp !== null && mrp > 0 && sp !== null && sp > mrp) return `${r}: selling price cannot exceed MRP`;
      const g = pct(it.gst);
      if (!(g >= 0 && g <= 28)) return `${r}: GST must be between 0 and 28%`;
      const d = pct(it.discount);
      if (!(d >= 0 && d <= 100)) return `${r}: discount must be between 0 and 100%`;
    }

    const paid = String(paidAmount).trim() === '' ? 0 : num(paidAmount);
    if (!(paid >= 0)) return 'Initial payment must be zero or a positive amount';
    if (paid > totals.grandTotal + 0.001) return 'Initial payment cannot exceed the invoice total';
    return '';
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isSubmitting) return;
    const err = validate();
    if (err) {
      setFormError(err);
      showToast.error(err);
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    try {
      await onSubmit({
        supplierId: selectedSupplierId,
        invoiceNumber: invoiceNumber.trim(),
        invoiceDate,
        purchaseDate,
        paymentMethod,
        paidAmount: round2(num(paidAmount) || 0),
        remarks,
        items: items.map((it) => ({
          medicineId: it.medicineId,
          batchNumber: it.batchNumber.trim(),
          manufacturingDate: it.manufacturingDate || null,
          expiryDate: it.expiryDate,
          quantity: parseInt(it.quantity, 10),
          freeQuantity: isWholeNumber(it.freeQuantity) ? parseInt(it.freeQuantity, 10) : 0,
          purchasePrice: num(it.purchasePrice),
          sellingPrice: String(it.sellingPrice).trim() === '' ? undefined : num(it.sellingPrice),
          mrp: String(it.mrp).trim() === '' ? undefined : num(it.mrp),
          gst: pct(it.gst),
          discount: pct(it.discount),
        })),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      icon={ShoppingCart}
      isOpen={isOpen}
      onClose={onClose}
      title="Create Purchase Invoice"
      subtitle="Procure medicine batches from vendor and post directly into hospital inventory"
      maxWidth="max-w-5xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} isLoading={isSubmitting} leftIcon={ShoppingBag}>
            Save & Post to Inventory
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs pr-1">
        {formError && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {/* Supplier & Invoice Header */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Select Supplier *
            </label>
            <select
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-semibold"
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
            >
              <option value="">Select supplier...</option>
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.supplierName} ({s.supplierId})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Supplier Invoice No *"
            placeholder="As printed on supplier invoice"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
          />

          <Input
            label="Invoice Date *"
            type="date"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
          />

          <Input
            label="Purchase / Receiving Date *"
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
          />
        </div>

        {/* Line Items Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">
              Procured Line Items ({items.length})
            </h4>
            <Button size="sm" variant="outline" type="button" onClick={handleAddItem} leftIcon={Plus}>
              Add Item Line
            </Button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
            {items.map((item) => (
              <div key={item.key} className="p-2 space-y-2 relative">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  {/* Medicine Selector */}
                  <div className="sm:col-span-4 relative">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Medicine *</label>
                    {item.medicineId ? (
                      <div className="flex items-center justify-between p-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                        <span className="truncate">{item.medicineName}</span>
                        <button
                          type="button"
                          className="text-[10px] text-emerald-600 underline shrink-0 ml-1 cursor-pointer"
                          onClick={() => updateItem(item.key, { medicineId: '', medicineName: '' })}
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs"
                          placeholder="Search medicine catalog..."
                          value={activeItemKey === item.key ? medSearch : ''}
                          onFocus={() => {
                            if (activeItemKey !== item.key) {
                              setActiveItemKey(item.key);
                              setMedSearch('');
                              setMedResults([]);
                            }
                          }}
                          onChange={(e) => {
                            setActiveItemKey(item.key);
                            setMedSearch(e.target.value);
                          }}
                        />
                        {activeItemKey === item.key && medResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                            {medResults.map((m) => (
                              <button
                                key={m._id}
                                type="button"
                                onClick={() => handleSelectMedicineForRow(item.key, m)}
                                className="w-full text-left p-2 hover:bg-emerald-50 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-200 flex justify-between cursor-pointer"
                              >
                                <span>{m.medicineName}</span>
                                <span className="font-mono text-emerald-600">₹{money(m.purchasePrice)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Batch Number */}
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Batch # *</label>
                    <input
                      className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono font-bold"
                      value={item.batchNumber}
                      onChange={(e) => updateItem(item.key, { batchNumber: e.target.value })}
                    />
                  </div>

                  {/* Expiry Date */}
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Expiry Date *</label>
                    <input
                      type="date"
                      className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1 text-[11px]"
                      value={item.expiryDate}
                      min={purchaseDate || todayStr}
                      onChange={(e) => updateItem(item.key, { expiryDate: e.target.value })}
                    />
                  </div>

                  {/* Quantity & Free Qty */}
                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Qty *</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1 text-xs font-mono font-bold"
                      value={item.quantity}
                      onKeyDown={blockNonInteger}
                      onChange={(e) => updateItem(item.key, { quantity: digitsOnly(e.target.value) })}
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Free Qty</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1 text-xs font-mono"
                      value={item.freeQuantity}
                      onKeyDown={blockNonInteger}
                      onChange={(e) => updateItem(item.key, { freeQuantity: digitsOnly(e.target.value) })}
                    />
                  </div>

                  {/* Purchase Price */}
                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Buy Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-1 text-xs font-mono font-bold text-emerald-600"
                      value={item.purchasePrice}
                      onChange={(e) => updateItem(item.key, { purchasePrice: e.target.value })}
                    />
                  </div>

                  {/* Remove Button */}
                  <div className="sm:col-span-1 text-right pt-3">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.key)}
                      disabled={items.length <= 1}
                      title="Remove row"
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Additional Pricing row: Selling Price, MRP, GST %, Discount % */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60 text-[11px]">
                  <div>
                    <span className="text-slate-400">Mfg Date:</span>
                    <input
                      type="date"
                      className="w-full h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-1.5"
                      value={item.manufacturingDate}
                      max={todayStr}
                      onChange={(e) => updateItem(item.key, { manufacturingDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="text-slate-400">Selling Price (₹):</span>
                    <input
                      type="number"
                      step="0.01"
                      className="w-full h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-1.5 font-mono"
                      value={item.sellingPrice}
                      onChange={(e) => updateItem(item.key, { sellingPrice: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="text-slate-400">MRP (₹):</span>
                    <input
                      type="number"
                      step="0.01"
                      className="w-full h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-1.5 font-mono"
                      value={item.mrp}
                      onChange={(e) => updateItem(item.key, { mrp: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="text-slate-400">GST (%):</span>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      step="0.01"
                      className="w-full h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-1.5 font-mono"
                      value={item.gst}
                      onChange={(e) => updateItem(item.key, { gst: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="text-slate-400">Discount (%):</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      className="w-full h-7 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-1.5 font-mono"
                      value={item.discount}
                      onChange={(e) => updateItem(item.key, { discount: e.target.value })}
                    />
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Line Total:</span>
                    <span className="font-mono font-bold">₹{money(lineCalc(item).total)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Summary & Payment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Payment Method"
                options={[
                  { value: 'Cash', label: 'Cash' },
                  { value: 'UPI', label: 'UPI / Online' },
                  { value: 'Card', label: 'Credit/Debit Card' },
                  { value: 'Bank Transfer', label: 'Bank Transfer / NEFT' },
                  { value: 'Credit', label: 'Credit Account' },
                ]}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />

              <Input
                label="Initial Payment (₹)"
                type="number"
                min="0"
                step="0.01"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
            </div>

            <Textarea
              label="Purchase Invoice Remarks"
              placeholder="e.g. Invoice verified against delivery challan #DC-801"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Subtotal:</span>
              <span className="font-mono font-bold">₹{money(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Discount Total:</span>
              <span className="font-mono font-bold text-rose-600">-₹{money(totals.discount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>GST Total:</span>
              <span className="font-mono font-bold text-primary-600">+₹{money(totals.gst)}</span>
            </div>

            <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Grand Total:</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">₹{money(totals.grandTotal)}</span>
            </div>

            <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1">
              <span>Balance Payable:</span>
              <span className="font-mono font-bold text-amber-600">₹{money(totals.balance)}</span>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default PurchaseFormModal;
