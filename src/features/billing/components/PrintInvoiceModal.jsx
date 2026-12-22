import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Printer } from 'lucide-react';
import billingService from '../services/billingService';
import { showToast } from '@/utils/toastUtility';
import { getPatientName } from '@/features/patients/utils/patientHelpers';
import { errorText, money } from '@/features/patients/utils/listHelpers';
import useAuth from '@/hooks/useAuth';
import { APP_CONFIG } from '@/constants';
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
  printTime,
} from '@/components/print/PrintParts';

// The layout last used on this computer is remembered; A5 paper is the default.
const LAYOUT_KEY = 'hms.invoicePrintLayout';
const LAYOUTS = [
  { value: 'A5', label: 'A5 Invoice' },
  { value: 'A4', label: 'A4 Invoice' },
  { value: 'Thermal80mm', label: '80mm Thermal Slip' },
];
const savedLayout = () => {
  try {
    const v = window.localStorage.getItem(LAYOUT_KEY);
    return LAYOUTS.some((l) => l.value === v) ? v : 'A5';
  } catch {
    return 'A5';
  }
};

export const PrintInvoiceModal = ({ isOpen, onClose, billData }) => {
  const [printLayout, setLayoutState] = useState(savedLayout);
  const setPrintLayout = (v) => {
    setLayoutState(v);
    try {
      window.localStorage.setItem(LAYOUT_KEY, v);
    } catch {
      /* private mode: just don't remember */
    }
  };
  const [printData, setPrintData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const { user } = useAuth();

  const billId = billData?._id;

  useEffect(() => {
    if (!billId || !isOpen) return undefined;
    let active = true;
    setPrintData(null);
    setLoadError('');
    (async () => {
      try {
        const response = await billingService.getPrintInvoice(billId);
        if (!active) return;
        if (response?.success && response.data?.bill) {
          setPrintData(response.data);
        } else {
          setLoadError(response?.message || 'Could not load invoice for printing');
        }
      } catch (error) {
        if (!active) return;
        const msg = errorText(error, 'Could not load invoice for printing');
        setLoadError(msg);
        showToast.error(msg);
      }
    })();
    return () => {
      active = false;
    };
  }, [billId, isOpen]);

  if (!billData) return null;

  if (!printData) {
    return (
      <Modal
        icon={Printer}
        isOpen={isOpen}
        onClose={onClose}
        title={`Print Invoice - ${billData.billNumber}`}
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
  const bill = printData.bill;
  const items = printData.items || [];
  const patient = bill.patientId || {};
  const doctor = bill.doctorId || {};
  const patientName = getPatientName(patient);
  const refundAmount = Number(bill.refundAmount) || 0;
  const discount = Number(bill.discount) || 0;
  const hospitalName = hospital.name || '';
  const isThermal = printLayout === 'Thermal80mm';
  const isA5 = printLayout === 'A5';
  // A5 is narrower than the sm: breakpoint when printed: fixed side-by-side layout, smaller type.
  const ui = isA5
    ? { gap: 'mt-3', label: 'text-[8.5px]', body: 'text-[9.5px]', dl: 'text-[10px]', returned: 'text-[8.5px]', batch: 'text-[9px]' }
    : { gap: 'mt-5', label: 'text-[10px]', body: 'text-[11.5px]', dl: 'text-[12px]', returned: 'text-[10.5px]', batch: 'text-[11px]' };

  const handleTriggerPrint = () => {
    printDocument(`${isThermal ? 'Receipt' : 'Invoice'} ${bill.billNumber}${patientName ? ` - ${patientName}` : ''}`);
  };

  const patientMeta = [
    patient.patientId && `ID: ${patient.patientId}`,
    [patient.gender, patient.age !== undefined && patient.age !== null && patient.age !== '' ? `${patient.age} yrs` : null]
      .filter(Boolean)
      .join(' / '),
  ].filter(Boolean);

  const itemColumns = [
    { key: 'sn', label: '#', align: 'center', headClassName: isA5 ? 'w-5' : 'w-8', className: 'text-slate-500', render: (_, i) => i + 1 },
    {
      key: 'description',
      label: 'Item Description',
      render: (item) => (
        <>
          <span className="font-semibold text-slate-900">{item.description || item.medicineId?.medicineName || '—'}</span>
          {Number(item.returnedQuantity) > 0 && (
            <span className={`block ${ui.returned} text-rose-700`}>Returned: {item.returnedQuantity}</span>
          )}
        </>
      ),
    },
    { key: 'batch', label: 'Batch', className: `font-mono ${ui.batch} text-slate-700`, render: (item) => item.batchNumber || '—' },
    { key: 'qty', label: 'Qty', align: 'center', className: 'font-semibold', render: (item) => item.quantity },
    { key: 'rate', label: 'Rate', align: 'right', render: (item) => inr(item.unitPrice) },
    { key: 'amount', label: 'Amount', align: 'right', className: 'font-semibold text-slate-900', render: (item) => inr(item.total) },
  ];

  const roundOff = Number(bill.roundOff) || 0;
  const totalLines = [
    { label: 'Subtotal', value: inr(bill.subtotal) },
    discount > 0 && { label: 'Discount', value: `− ${inr(discount)}` },
    { label: 'GST', value: inr(bill.gst) },
    roundOff !== 0 && { label: 'Round Off', value: `${roundOff > 0 ? '+' : '−'} ${inr(Math.abs(roundOff))}` },
  ];

  const segBtn = (active) =>
    `flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
      active
        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
    }`;

  return (
    <Modal
      icon={Printer}
      isOpen={isOpen}
      onClose={onClose}
      title={`Print Invoice - ${bill.billNumber}`}
      subtitle="Preview below is exactly what will be printed. Choose A5 or A4 paper, or an 80mm thermal receipt."
      maxWidth="max-w-4xl"
      footer={
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between w-full">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg" role="tablist" aria-label="Print layout">
            {LAYOUTS.map((l) => (
              <button
                key={l.value}
                type="button"
                role="tab"
                aria-selected={printLayout === l.value}
                onClick={() => setPrintLayout(l.value)}
                className={segBtn(printLayout === l.value)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button size="sm" onClick={handleTriggerPrint} leftIcon={Printer} data-autofocus>
              {isThermal ? 'Print Receipt' : 'Print Invoice'}
            </Button>
          </div>
        </div>
      }
    >
      <PrintPreviewDesk>
        {/* LAYOUT 1: A5 / A4 invoice */}
        {!isThermal && (
          <PrintSheet size={isA5 ? 'a5' : 'a4'} className={isA5 ? '' : 'max-w-[794px]'}>
            <Letterhead
              hospital={hospital}
              docTitle="Patient Invoice"
              docNumber={bill.billNumber}
              meta={[
                { label: 'Date', value: printDate(bill.createdAt) },
                { label: 'Time', value: printTime(bill.createdAt) },
              ]}
            />

            <div className={`${ui.gap} grid ${isA5 ? 'grid-cols-2 gap-3' : 'grid-cols-1 sm:grid-cols-2 gap-5'}`}>
              <InfoBlock
                title="Billed To"
                heading={patientName}
                rows={[
                  { label: 'Patient', value: patientMeta.join('  •  ') },
                  { label: 'Phone', value: patient.phone },
                  { label: 'Address', value: patient.address },
                ]}
              />
              <InfoBlock
                title="Bill Details"
                align="right"
                rows={[
                  { label: 'Consulting Doctor', value: doctor.name ? `Dr. ${doctor.name.replace(/^dr\.?\s*/i, '')}` : '' },
                  { label: 'Payment Mode', value: bill.paymentMethod },
                  { label: 'Bill Status', value: bill.status && bill.status !== 'Completed' ? bill.status : '' },
                ]}
              />
            </div>

            <div className={ui.gap}>
              <ItemsTable columns={itemColumns} rows={items} emptyText="No items on this bill" />
            </div>

            <div
              className={
                isA5
                  ? 'mt-3 flex items-start justify-between gap-3'
                  : 'mt-4 flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-5'
              }
            >
              <div className={`print-avoid-break ${isA5 ? 'space-y-2 max-w-[46%]' : 'space-y-3 sm:max-w-[48%]'}`}>
                <div>
                  <p className={`${ui.label} font-bold uppercase tracking-[0.14em] text-slate-500`}>Amount in words</p>
                  <p className={`mt-0.5 ${ui.body} font-semibold text-slate-800`}>{amountInWords(bill.grandTotal)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusStamp status={bill.paymentStatus} />
                </div>
                {bill.remarks && (
                  <div>
                    <p className={`${ui.label} font-bold uppercase tracking-[0.14em] text-slate-500`}>Remarks</p>
                    <p className={`mt-0.5 ${ui.body} text-slate-700`}>{bill.remarks}</p>
                  </div>
                )}
              </div>

              <div className={isA5 ? 'ml-auto' : 'sm:ml-auto'}>
                <TotalsBox lines={totalLines} grandValue={bill.grandTotal} />
                <dl className={`${isA5 ? 'mt-1.5' : 'mt-2'} space-y-1 px-1 ${ui.dl}`}>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Amount Paid</dt>
                    <dd className="tabular-nums font-semibold text-emerald-700">{inr(bill.paidAmount)}</dd>
                  </div>
                  {refundAmount > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Refund (returns)</dt>
                      <dd className="tabular-nums font-medium text-slate-900">{inr(refundAmount)}</dd>
                    </div>
                  )}
                  {bill.netAmount !== undefined && bill.netAmount !== null && Number(bill.netAmount) !== Number(bill.grandTotal) && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-600">Net after returns</dt>
                      <dd className="tabular-nums font-medium text-slate-900">{inr(bill.netAmount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 pt-1 border-t border-slate-200">
                    <dt className="font-bold text-slate-800">Balance Due</dt>
                    <dd className={`tabular-nums font-extrabold ${Number(bill.balanceAmount) > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                      {inr(bill.balanceAmount)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <SignatureFooter
              hospitalName={hospitalName}
              printedBy={user?.name}
              leftNotes={[
                'Thank you for choosing us. Wishing you a speedy recovery.',
                'Medicines once sold are returnable only with this invoice.',
              ]}
            />
          </PrintSheet>
        )}

        {/* LAYOUT 2: 80mm thermal receipt */}
        {isThermal && (
          <div className="printable-area print-thermal mx-auto w-[302px] bg-white text-black rounded-md shadow-[0_8px_24px_-8px_rgba(15,23,42,0.25)] ring-1 ring-slate-200 px-4 py-5 font-mono text-[11px] leading-snug">
            <div className="text-center space-y-0.5">
              <p className="font-sans text-[14px] font-extrabold leading-tight uppercase tracking-[0.04em]">{hospitalName || APP_CONFIG.name}</p>
              {hospital.address && <p className="text-[10px]">{hospital.address}</p>}
              {hospital.phone && <p className="text-[10px]">Ph: {hospital.phone}</p>}
              {hospital.gst && <p className="text-[10px]">GSTIN: {hospital.gst}</p>}
              {hospital.dlNo && <p className="text-[10px]">DL No: {hospital.dlNo}</p>}
            </div>

            <p className="my-2 border-t border-dashed border-black" />
            <p className="text-center font-sans text-[12px] font-bold tracking-wide">CASH RECEIPT</p>
            <div className="mt-1 flex justify-between"><span>Bill No</span><span className="font-bold">{bill.billNumber}</span></div>
            <div className="flex justify-between"><span>Date</span><span>{printDate(bill.createdAt)} {printTime(bill.createdAt)}</span></div>
            <div className="flex justify-between gap-2"><span>Patient</span><span className="text-right font-bold">{patientName}</span></div>
            {patient.patientId && <div className="flex justify-between"><span>Patient ID</span><span>{patient.patientId}</span></div>}
            {doctor.name && <div className="flex justify-between gap-2"><span>Doctor</span><span className="text-right">{doctor.name}</span></div>}

            <p className="my-2 border-t border-dashed border-black" />
            <div className="flex justify-between font-bold text-[10px]">
              <span>ITEM</span>
              <span>AMOUNT</span>
            </div>
            <p className="my-1 border-t border-dashed border-black" />
            <div className="space-y-1.5">
              {items.map((item, idx) => (
                <div key={item._id || idx} className="print-avoid-break">
                  <p className="font-sans font-semibold text-[11px] leading-tight">{item.description || item.medicineId?.medicineName}</p>
                  <div className="flex justify-between text-[10.5px]">
                    <span>
                      {item.quantity} x {money(item.unitPrice)}
                      {item.batchNumber ? `  B:${item.batchNumber}` : ''}
                    </span>
                    <span className="font-bold">{money(item.total)}</span>
                  </div>
                </div>
              ))}
            </div>

            <p className="my-2 border-t border-dashed border-black" />
            <div className="space-y-0.5">
              <div className="flex justify-between"><span>Subtotal</span><span>{money(bill.subtotal)}</span></div>
              {discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{money(discount)}</span></div>}
              <div className="flex justify-between"><span>GST</span><span>{money(bill.gst)}</span></div>
              {roundOff !== 0 && <div className="flex justify-between"><span>Round Off</span><span>{roundOff > 0 ? '+' : '-'}{money(Math.abs(roundOff))}</span></div>}
            </div>
            <p className="my-1.5 border-t border-black" />
            <div className="flex justify-between font-sans text-[14px] font-extrabold"><span>TOTAL</span><span>{inr(bill.grandTotal)}</span></div>
            <p className="my-1.5 border-t border-black" />
            <div className="space-y-0.5">
              <div className="flex justify-between"><span>Paid ({bill.paymentMethod})</span><span>{money(bill.paidAmount)}</span></div>
              {refundAmount > 0 && <div className="flex justify-between"><span>Refund</span><span>{money(refundAmount)}</span></div>}
              <div className="flex justify-between font-bold"><span>Balance Due</span><span>{money(bill.balanceAmount)}</span></div>
              <div className="flex justify-between"><span>Status</span><span className="font-bold uppercase">{bill.paymentStatus}</span></div>
            </div>

            <p className="my-2 border-t border-dashed border-black" />
            <div className="text-center text-[10px] space-y-0.5">
              <p className="font-sans font-bold text-[11px]">Thank you! Get well soon.</p>
              <p>Returns accepted only with this receipt.</p>
            </div>
          </div>
        )}
      </PrintPreviewDesk>
    </Modal>
  );
};

export default PrintInvoiceModal;
