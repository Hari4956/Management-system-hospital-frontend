import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ClipboardList,
  Clock,
  PackageCheck,
  PackageX,
  Pill,
  RefreshCw,
  Search,
  FileText,
  Receipt,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import usePermission from '@/hooks/usePermission';
import prescriptionService from '@/features/prescriptions/services/prescriptionService';
import billingService from '@/features/billing/services/billingService';
import BillingFormModal from '@/features/billing/components/BillingFormModal';
import PrintInvoiceModal from '@/features/billing/components/PrintInvoiceModal';
import PrintPrescriptionModal from '@/features/consultations/components/PrintPrescriptionModal';
import { getPatientName, hasRealAllergies } from '@/features/patients/utils/patientHelpers';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';

const REFRESH_MS = 30 * 1000;
const PAGE_SIZE = 20;

const TABS = [
  { value: 'open', label: 'To Dispense' },
  { value: 'Dispensed', label: 'Dispensed' },
  { value: 'Not Collected', label: 'Not Collected' },
  { value: 'all', label: 'All' },
];

const STATUS_VARIANT = {
  Pending: 'warning',
  'Partially Dispensed': 'info',
  Dispensed: 'success',
  'Not Collected': 'default',
};

/** "1-0-1" style dose pattern from the morning / afternoon / night flags. */
const dosePattern = (m) => [m.morning, m.afternoon, m.night].map((on) => (on ? '1' : '0')).join('-');

const minutesAgo = (date) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ${mins % 60} min ago`;
  return formatDate(date, 'short');
};

/** Confirmation copy per manual status change. */
const ACTIONS = {
  'Not Collected': {
    title: 'Mark as not collected',
    message: (p) => `Close ${getPatientName(p.patient, 'this patient')}'s prescription without dispensing? Use this when the patient left or will buy the medicines elsewhere. It can be reopened later.`,
    confirmLabel: 'Mark Not Collected',
    isDanger: true,
  },
  Dispensed: {
    title: 'Close as dispensed',
    message: (p) => `Some prescribed medicines were not billed for ${getPatientName(p.patient, 'this patient')} (not needed, substituted, or out of stock). Close the prescription as dispensed?`,
    confirmLabel: 'Close as Dispensed',
    isDanger: false,
  },
  Pending: {
    title: 'Reopen prescription',
    message: (p) => `Put ${getPatientName(p.patient, 'this patient')}'s prescription back in the dispensing queue?`,
    confirmLabel: 'Reopen',
    isDanger: false,
  },
};

export const PrescriptionsPage = () => {
  const { hasPermission } = usePermission();
  const canBill = hasPermission('billing.create');
  const canChangeStatus = hasPermission('prescriptions.dispense');

  const [tab, setTab] = useState('open');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, counts: {} });
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const [rxForPrint, setRxForPrint] = useState(null);
  const [rxForBilling, setRxForBilling] = useState(null);
  const [billForPrint, setBillForPrint] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // { rx, status }
  const [isActing, setIsActing] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 300);
  const listReq = useLatestRequest();
  const busyRef = useRef(false);

  const fetchQueue = useCallback(
    async ({ quiet = false } = {}) => {
      const id = listReq.next();
      if (!quiet) setIsLoading(true);
      try {
        const response = await prescriptionService.getQueue({
          status: tab,
          page,
          limit: PAGE_SIZE,
          ...(debouncedSearch.trim().length >= 2 ? { search: debouncedSearch.trim() } : {}),
          ...(date ? { date } : {}),
        });
        if (!listReq.isLatest(id)) return;
        setRows(response?.data || []);
        setMeta(response?.meta || { total: 0, totalPages: 1, counts: {} });
        setLoadError('');
        setLastUpdated(new Date());
      } catch (err) {
        if (!listReq.isLatest(id)) return;
        // A failed background refresh keeps the list on screen; only a manual load shows the error.
        if (!quiet) setLoadError(errorText(err, 'Could not load the prescription queue'));
      } finally {
        if (listReq.isLatest(id)) setIsLoading(false);
      }
    },
    [tab, page, debouncedSearch, date, listReq]
  );

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  // New prescriptions arrive while the doctor works: refresh quietly every 30 seconds,
  // but not while the pharmacist has a form or dialog open.
  busyRef.current = !!(rxForBilling || rxForPrint || billForPrint || pendingAction);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!busyRef.current && document.visibilityState === 'visible') fetchQueue({ quiet: true });
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  const changeTab = (value) => {
    setTab(value);
    setPage(1);
  };

  const openDocument = async (rx) => {
    try {
      const response = await prescriptionService.getDocument(rx._id);
      if (!response?.data?.consultation) throw new Error('Prescription document not found');
      setRxForPrint(response.data);
    } catch (err) {
      showToast.error(errorText(err, 'Could not open the prescription'));
    }
  };

  // Bill created from the queue: the server marks the prescription dispensed.
  const handleBillSubmit = async (formData) => {
    try {
      const response = await billingService.createBill(formData);
      if (!response?.success) {
        showToast.error(response?.message || 'Failed to complete billing');
        return;
      }
      const saved = response.data?.bill;
      const status = response.data?.dispenseStatus;
      showToast.success(
        `Bill ${saved?.billNumber || ''} created — ₹${money(saved?.grandTotal)}${status ? ` · Prescription ${status.toLowerCase()}` : ''}`,
        { duration: 6000 }
      );
      setRxForBilling(null);
      if (saved?._id) setBillForPrint(saved);
      fetchQueue({ quiet: true });
    } catch (err) {
      showToast.error(errorText(err, 'Failed to complete billing'));
    }
  };

  const confirmAction = async () => {
    if (!pendingAction) return;
    setIsActing(true);
    try {
      const response = await prescriptionService.updateDispenseStatus(pendingAction.rx._id, pendingAction.status);
      showToast.success(response?.message || 'Prescription updated');
      setPendingAction(null);
      fetchQueue({ quiet: true });
    } catch (err) {
      showToast.error(errorText(err, 'Could not update the prescription'));
      fetchQueue({ quiet: true });
    } finally {
      setIsActing(false);
    }
  };

  const counts = meta.counts || {};
  const kpis = [
    { label: 'Waiting to dispense', value: counts.pending ?? 0, icon: Clock, tone: 'amber' },
    { label: 'Partially dispensed', value: counts.partial ?? 0, icon: Pill, tone: 'primary' },
    { label: 'Dispensed today', value: counts.dispensedToday ?? 0, icon: PackageCheck, tone: 'emerald' },
    { label: 'Not collected today', value: counts.notCollectedToday ?? 0, icon: PackageX, tone: 'rose' },
  ];
  const TONES = {
    amber: ['border-l-amber-500', 'text-amber-600 dark:text-amber-400', 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400'],
    primary: ['border-l-primary-500', 'text-primary-600 dark:text-primary-400', 'bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400'],
    emerald: ['border-l-emerald-500', 'text-emerald-600 dark:text-emerald-400', 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'],
    rose: ['border-l-rose-500', 'text-rose-600 dark:text-rose-400', 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400'],
  };

  const action = pendingAction ? ACTIONS[pendingAction.status] : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">Prescription Queue</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Prescriptions sent from completed consultations. Dispense and bill them, or close the ones the patient did not collect.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[11px] text-slate-400">Updated {formatDate(lastUpdated, 'time')} · refreshes every 30 s</span>
          )}
          <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={() => fetchQueue()} isLoading={isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className={`border-l-4 ${TONES[tone][0]}`}>
            <CardContent className="p-3.5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                <h3 className={`text-xl font-extrabold mt-0.5 ${TONES[tone][1]}`}>{value}</h3>
              </div>
              <div className={`p-2 rounded-lg ${TONES[tone][2]}`}>
                <Icon className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => changeTab(t.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  tab === t.value
                    ? 'bg-primary-600 text-white dark:bg-primary-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
                {t.value === 'open' && counts.open ? ` (${counts.open})` : ''}
              </button>
            ))}
          </div>
          <div className="flex flex-1 flex-col sm:flex-row gap-2 lg:justify-end">
            <div className="sm:w-72">
              <Input
                placeholder="Search patient name, ID or phone..."
                leftIcon={Search}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="sm:w-44">
              <Input
                type="date"
                value={date}
                title="Prescriptions written on this date"
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Queue */}
      {loadError && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4" />
          <span>{loadError}</span>
          <button type="button" className="underline cursor-pointer" onClick={() => fetchQueue()}>
            Retry
          </button>
        </div>
      )}

      {!loadError && !isLoading && rows.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={tab === 'open' ? 'No prescriptions waiting' : 'No prescriptions found'}
          description={
            tab === 'open'
              ? 'New prescriptions appear here as soon as a doctor saves a consultation with medicines.'
              : 'Try another tab, date or search.'
          }
        />
      )}

      <div className="space-y-3">
        {rows.map((rx) => {
          const patient = rx.patient || {};
          const isOpen = rx.dispenseStatus === 'Pending' || rx.dispenseStatus === 'Partially Dispensed';
          const allergies = hasRealAllergies(patient.allergies) ? patient.allergies : '';
          return (
            <Card key={rx._id} className={isOpen ? 'border-l-4 border-l-amber-400' : ''}>
              <CardContent className="p-4 space-y-3">
                {/* Patient / doctor line */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {rx.appointment?.tokenNumber != null && (
                      <div className="shrink-0 w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 flex flex-col items-center justify-center">
                        <span className="text-[9px] font-bold uppercase leading-none">Token</span>
                        <span className="text-lg font-extrabold leading-tight">{rx.appointment.tokenNumber}</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{getPatientName(patient, 'Patient')}</h3>
                        <span className="text-[11px] font-mono text-slate-400">{patient.patientId}</span>
                        <Badge variant={STATUS_VARIANT[rx.dispenseStatus] || 'default'} dot>
                          {rx.dispenseStatus}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {[patient.age ? `${patient.age} y` : '', patient.gender, patient.phone].filter(Boolean).join(' · ')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                        <Stethoscope className="w-3 h-3" />
                        {rx.doctor?.name || 'Doctor'}
                        {rx.doctor?.department ? ` · ${rx.doctor.department}` : ''} · prescribed {minutesAgo(rx.createdAt)}
                      </p>
                      {allergies && (
                        <p className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3" /> Allergies: {allergies}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 md:justify-end shrink-0">
                    <Button variant="outline" size="sm" leftIcon={FileText} onClick={() => openDocument(rx)}>
                      View Rx
                    </Button>
                    {isOpen && canBill && (
                      <Button size="sm" leftIcon={Receipt} onClick={() => setRxForBilling(rx)}>
                        {rx.dispenseStatus === 'Partially Dispensed' ? 'Dispense Remaining' : 'Dispense & Bill'}
                      </Button>
                    )}
                    {rx.dispenseStatus === 'Partially Dispensed' && canChangeStatus && (
                      <Button variant="outline" size="sm" leftIcon={CheckCircle2} onClick={() => setPendingAction({ rx, status: 'Dispensed' })}>
                        Close as Dispensed
                      </Button>
                    )}
                    {isOpen && canChangeStatus && (
                      <Button variant="ghost" size="sm" leftIcon={PackageX} onClick={() => setPendingAction({ rx, status: 'Not Collected' })}>
                        Not Collected
                      </Button>
                    )}
                    {rx.dispenseStatus === 'Not Collected' && canChangeStatus && (
                      <Button variant="outline" size="sm" leftIcon={RotateCcw} onClick={() => setPendingAction({ rx, status: 'Pending' })}>
                        Reopen
                      </Button>
                    )}
                  </div>
                </div>

                {/* Medicines */}
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                  {rx.medicines.map((m, idx) => (
                    <div key={m._id || idx} className="px-3 py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2 text-xs">
                      <div className="sm:col-span-5 font-bold text-slate-900 dark:text-slate-100">
                        {m.medicineName}
                        {m.strength ? <span className="font-semibold text-slate-500"> {m.strength}</span> : null}
                      </div>
                      <div className="sm:col-span-2 font-mono text-slate-700 dark:text-slate-300" title="Morning - Afternoon - Night">
                        {dosePattern(m)} <span className="text-slate-400">({m.dosage})</span>
                      </div>
                      <div className="sm:col-span-2 text-slate-600 dark:text-slate-400">{m.duration}</div>
                      <div className="sm:col-span-3 text-slate-500 dark:text-slate-400">
                        {m.timing}
                        {m.instructions ? ` · ${m.instructions}` : ''}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Billing trail */}
                {(rx.bills.length > 0 || rx.dispenseNote) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {rx.bills.map((b) => (
                      <button
                        key={b._id}
                        type="button"
                        onClick={() => setBillForPrint(b)}
                        className="font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        title="Print invoice"
                      >
                        {b.billNumber} · ₹{money(b.netAmount ?? b.grandTotal)} · {b.paymentStatus}
                      </button>
                    ))}
                    {rx.dispensedBy?.name && rx.dispensedAt && (
                      <span>
                        Dispensed by {rx.dispensedBy.name}, {formatDate(rx.dispensedAt, 'datetime')}
                      </span>
                    )}
                    {rx.dispenseNote && <span className="italic">{rx.dispenseNote}</span>}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {meta.totalPages > 1 && (
        <Pagination currentPage={page} totalPages={meta.totalPages} onPageChange={setPage} totalItems={meta.total} itemsPerPage={PAGE_SIZE} />
      )}

      {/* Dispense & bill: billing form pre-filled with the patient and this prescription */}
      {rxForBilling && (
        <BillingFormModal
          key={rxForBilling._id}
          isOpen
          onClose={() => setRxForBilling(null)}
          onSubmit={handleBillSubmit}
          initialPatient={rxForBilling.patient}
          initialConsultationId={String(rxForBilling.consultationId)}
          initialDoctorId={rxForBilling.doctor?._id || null}
        />
      )}

      <PrintPrescriptionModal isOpen={!!rxForPrint} onClose={() => setRxForPrint(null)} consultationData={rxForPrint} />

      <PrintInvoiceModal isOpen={!!billForPrint} onClose={() => setBillForPrint(null)} billData={billForPrint} />

      <ConfirmationDialog
        isOpen={!!pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmAction}
        title={action?.title}
        message={pendingAction && action ? action.message(pendingAction.rx) : ''}
        confirmLabel={action?.confirmLabel}
        isDanger={!!action?.isDanger}
        isLoading={isActing}
      />
    </div>
  );
};

export default PrescriptionsPage;
