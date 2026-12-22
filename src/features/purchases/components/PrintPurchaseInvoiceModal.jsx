import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Printer } from 'lucide-react';
import purchaseService from '../services/purchaseService';
import { showToast } from '@/utils/toastUtility';
import { errorText } from '@/features/patients/utils/listHelpers';
import useAuth from '@/hooks/useAuth';
import { printDocument } from '@/utils/printDocument';
import {
  PrintSheet,
  PrintPreviewDesk,
  Letterhead,
  InfoBlock,
  ItemsTable,
  TotalsBox,
  StatusStamp,
  SignatureFooter,
  amountInWords,
  inr,
  printDate,
} from '@/components/print/PrintParts';

export const PrintPurchaseInvoiceModal = ({ isOpen, onClose, purchaseData }) => {
  const [printData, setPrintData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const { user } = useAuth();

  const purchaseId = purchaseData?._id;

  useEffect(() => {
    if (!purchaseId || !isOpen) return undefined;
    let active = true;
    setPrintData(null);
    setLoadError('');
    (async () => {
      try {
        const response = await purchaseService.getPrintInvoice(purchaseId);
        if (!active) return;
        if (response?.success && response.data?.purchase) {
          setPrintData(response.data);
        } else {
          setLoadError(response?.message || 'Could not load purchase invoice for printing');
        }
      } catch (error) {
        if (!active) return;
        const msg = errorText(error, 'Could not load purchase invoice for printing');
        setLoadError(msg);
        showToast.error(msg);
      }
    })();
    return () => {
      active = false;
    };
  }, [purchaseId, isOpen]);

  if (!purchaseData) return null;

  if (!printData) {
    return (
      <Modal
        icon={Printer}
        isOpen={isOpen}
        onClose={onClose}
        title={`Print Preview - ${purchaseData.purchaseNumber}`}
        maxWidth="max-w-md"
        footer={
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        }
      >
        <p className={`text-xs ${loadError ? 'text-rose-600 font-semibold' : 'text-slate-500'}`}>
          {loadError || 'Loading invoice...'}
        </p>
      </Modal>
    );
  }

  const hospital = printData.hospital || {};
  const purchase = printData.purchase;
  const items = printData.items || [];
  const supplier = purchase.supplierId || {};
  const discount = Number(purchase.discount) || 0;
  const returnAmount = Number(purchase.returnAmount) || 0;

  const handleTriggerPrint = () => {
    printDocument(`Purchase ${purchase.purchaseNumber}${supplier.supplierName ? ` - ${supplier.supplierName}` : ''}`);
  };

  const supplierAddress = [supplier.address, supplier.city, supplier.state, supplier.postalCode].filter(Boolean).join(', ');

  const itemColumns = [
    { key: 'sn', label: '#', align: 'center', headClassName: 'w-8', className: 'text-slate-500', render: (_, i) => i + 1 },
    {
      key: 'item',
      label: 'Item Description',
      render: (item) => (
        <>
          <span className="font-semibold text-slate-900">{item.medicineId?.medicineName || '—'}</span>
          {Number(item.returnedQuantity) > 0 && (
            <span className="block text-[10.5px] text-rose-700">Returned: {item.returnedQuantity}</span>
          )}
        </>
      ),
    },
    { key: 'batch', label: 'Batch', className: 'font-mono text-[11px] text-slate-700', render: (item) => item.batchNumber || '—' },
    { key: 'expiry', label: 'Expiry', className: 'text-slate-700 whitespace-nowrap', render: (item) => printDate(item.expiryDate) },
    { key: 'qty', label: 'Qty', align: 'center', className: 'font-semibold', render: (item) => item.quantity },
    { key: 'free', label: 'Free', align: 'center', className: 'text-slate-600', render: (item) => item.freeQuantity || 0 },
    { key: 'rate', label: 'Rate', align: 'right', render: (item) => inr(item.purchasePrice) },
    { key: 'amount', label: 'Amount', align: 'right', className: 'font-semibold text-slate-900', render: (item) => inr(item.total) },
  ];

  return (
    <Modal
      icon={Printer}
      isOpen={isOpen}
      onClose={onClose}
      title={`Print Purchase Invoice - ${purchase.purchaseNumber}`}
      subtitle="Preview below is exactly what will be printed on A4 paper."
      maxWidth="max-w-4xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handleTriggerPrint} leftIcon={Printer} data-autofocus>
            Print Invoice
          </Button>
        </>
      }
    >
      <PrintPreviewDesk>
        <PrintSheet className="max-w-[794px]">
          <Letterhead
            hospital={hospital}
            docTitle="Purchase Invoice"
            docNumber={purchase.purchaseNumber}
            meta={[
              { label: 'Purchase Date', value: printDate(purchase.purchaseDate) },
              { label: 'Status', value: purchase.status },
            ]}
          />

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InfoBlock
              title="Supplier"
              heading={supplier.supplierName || supplier.companyName || '—'}
              rows={[
                { label: 'Address', value: supplierAddress },
                { label: 'Phone', value: supplier.phone },
                { label: 'GSTIN', value: supplier.gstNumber },
                { label: 'DL No', value: supplier.drugLicenseNumber },
              ]}
            />
            <InfoBlock
              title="Supplier Invoice"
              align="right"
              rows={[
                { label: 'Invoice No', value: purchase.invoiceNumber },
                { label: 'Invoice Date', value: purchase.invoiceDate ? printDate(purchase.invoiceDate) : '' },
                { label: 'Payment Mode', value: purchase.paymentMethod },
              ]}
            />
          </div>

          <div className="mt-5">
            <ItemsTable columns={itemColumns} rows={items} emptyText="No items on this purchase" />
          </div>

          <div className="mt-4 flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-5">
            <div className="space-y-3 sm:max-w-[48%] print-avoid-break">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Amount in words</p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-slate-800">{amountInWords(purchase.grandTotal)}</p>
              </div>
              <StatusStamp status={purchase.paymentStatus} />
              {purchase.remarks && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Remarks</p>
                  <p className="mt-0.5 text-[11.5px] text-slate-700">{purchase.remarks}</p>
                </div>
              )}
            </div>

            <div className="sm:ml-auto">
              <TotalsBox
                lines={[
                  { label: 'Subtotal', value: inr(purchase.subtotal) },
                  discount > 0 && { label: 'Discount', value: `− ${inr(discount)}` },
                  { label: 'GST', value: inr(purchase.gst) },
                ]}
                grandValue={purchase.grandTotal}
              />
              <dl className="mt-2 space-y-1 px-1 text-[12px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-600">Amount Paid</dt>
                  <dd className="tabular-nums font-semibold text-emerald-700">{inr(purchase.paidAmount)}</dd>
                </div>
                {returnAmount > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Returned to supplier</dt>
                    <dd className="tabular-nums font-medium text-slate-900">{inr(returnAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 pt-1 border-t border-slate-200">
                  <dt className="font-bold text-slate-800">Balance Due</dt>
                  <dd className={`tabular-nums font-extrabold ${Number(purchase.balanceAmount) > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                    {inr(purchase.balanceAmount)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <SignatureFooter
            hospitalName={hospital.name}
            printedBy={user?.name}
            leftNotes={['Goods received in good condition and entered into pharmacy stock.']}
          />
        </PrintSheet>
      </PrintPreviewDesk>
    </Modal>
  );
};

export default PrintPurchaseInvoiceModal;
