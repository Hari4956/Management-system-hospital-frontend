import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Plus, Trash2, Search, UserCheck, Receipt, AlertTriangle, ReceiptText, Sparkles } from 'lucide-react';
import patientService from '@/features/patients/services/patientService';
import medicineService from '@/features/medicines/services/medicineService';
import procedureService from '@/features/procedures/services/procedureService';
import billingService from '../services/billingService';
import { getPatientName } from '@/features/patients/utils/patientHelpers';
import { useDebouncedValue, useLatestRequest, errorText, money } from '@/features/patients/utils/listHelpers';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';

let rowSeq = 0;
const newRow = (overrides = {}) => ({
  key: `row-${++rowSeq}`,
  medicineId: '',
  medicineName: '',
  quantity: '1',
  unitPrice: null, // display-only estimate; server prices from inventory
  gst: '',
  discount: '0',
  needsQuantity: false,
  rxHint: '', // how the prescription quantity was worked out, or what the doctor wrote
  unmatched: false,
  ...overrides,
});

const newProcRow = (overrides = {}) => ({
  key: `prow-${++rowSeq}`,
  procedureId: '',
  procedureName: '',
  quantity: '1',
  unitPrice: null,
  gst: '',
  discount: '0',
  noteHint: '',
  unmatched: false,
  ...overrides,
});

/** "Morning + Night" from the prescription ticks, else the frequency text. */
const rxSchedule = (rx) => {
  const ticks = [rx.morning && 'Morning', rx.afternoon && 'Afternoon', rx.night && 'Night'].filter(Boolean);
  return ticks.length ? ticks.join(' + ') : rx.frequency || 'times not given';
};

const parseQty = (v) => {
  const s = String(v ?? '').trim();
  if (!/^\d+$/.test(s)) return NaN;
  return parseInt(s, 10);
};

const parsePct = (v) => {
  const s = String(v ?? '').trim();
  if (s === '') return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

const lineCalc = (item) => {
  const q = parseQty(item.quantity);
  const u = Number(item.unitPrice);
  const d = parsePct(item.discount);
  const g = parsePct(item.gst);
  if (!Number.isFinite(q) || q <= 0 || !Number.isFinite(u)) return { raw: 0, disc: 0, gst: 0, total: 0 };
  // Rounded per line exactly as the server does, so the totals shown are the totals billed.
  const raw = round2(q * u);
  const disc = round2((raw * (Number.isFinite(d) ? d : 0)) / 100);
  const after = raw - disc;
  const gst = round2((after * (Number.isFinite(g) ? g : 0)) / 100);
  return { raw, disc, gst, total: round2(after + gst) };
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Mount this only while open (parent renders it conditionally) so that every
 * opening starts from a clean form.
 *
 * From the pharmacy prescription queue it opens pre-filled: `initialPatient` is selected and
 * the prescription of `initialConsultationId` is loaded as soon as the patient's consultations
 * arrive (`initialDoctorId` is used if that consultation is not in the recent list).
 */
export const BillingFormModal = ({ isOpen, onClose, onSubmit, initialPatient = null, initialConsultationId = '', initialDoctorId = null }) => {
  const [patientSearch, setPatientSearch] = useState('');
  const [patientResults, setPatientResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(initialPatient);
  const pendingConsultationRef = useRef(initialConsultationId || '');

  const [consultations, setConsultations] = useState([]);
  const [selectedConsultationId, setSelectedConsultationId] = useState('');
  const [isLoadingRx, setIsLoadingRx] = useState(false);
  const [consultationFee, setConsultationFee] = useState('0');

  const [items, setItems] = useState(() => [newRow()]);
  const [procedureRows, setProcedureRows] = useState([]);

  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('0');
  // Mirrors Settings → Tax "Round off"; the server applies the same rule when it saves the bill.
  const [roundOffOn, setRoundOffOn] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Medicine autocomplete for a row
  const [activeItemKey, setActiveItemKey] = useState(null);
  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState([]);

  // Procedure autocomplete for a row
  const [activeProcKey, setActiveProcKey] = useState(null);
  const [procSearch, setProcSearch] = useState('');
  const [procResults, setProcResults] = useState([]);

  const debouncedPatientSearch = useDebouncedValue(patientSearch, 300);
  const debouncedMedSearch = useDebouncedValue(medSearch, 300);
  const debouncedProcSearch = useDebouncedValue(procSearch, 250);
  const patientReq = useLatestRequest();
  const medReq = useLatestRequest();
  const procReq = useLatestRequest();
  const consultReq = useLatestRequest();
  const rxReq = useRef(0);

  // Round-off setting (the estimate only; the server decides the saved total)
  useEffect(() => {
    let alive = true;
    billingService
      .getBillingConfig()
      .then((res) => {
        if (alive && res?.success && typeof res.data?.roundOff === 'boolean') setRoundOffOn(res.data.roundOff);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Search patients
  useEffect(() => {
    const q = debouncedPatientSearch.trim();
    const id = patientReq.next();
    if (q.length < 2) {
      setPatientResults([]);
      return;
    }
    (async () => {
      try {
        // Billing-scoped lookup: works for billing staff without full patient-module access.
        const response = await patientService.searchPatients(q);
        if (!patientReq.isLatest(id)) return;
        setPatientResults(response?.success ? response.data || [] : []);
      } catch (err) {
        if (!patientReq.isLatest(id)) return;
        setPatientResults([]);
        showToast.error(errorText(err, 'Patient search failed'));
      }
    })();
  }, [debouncedPatientSearch, patientReq]);

  // Load consultations of the selected patient
  useEffect(() => {
    const id = consultReq.next();
    setConsultations([]);
    setSelectedConsultationId('');
    if (!selectedPatient) return;
    (async () => {
      try {
        const response = await billingService.getBillableConsultations(selectedPatient._id);
        if (!consultReq.isLatest(id)) return;
        setConsultations(response?.success ? response.data || [] : []);
        // Opened from the prescription queue: load that prescription straight away.
        const pending = pendingConsultationRef.current;
        if (pending) {
          pendingConsultationRef.current = '';
          handleSelectConsultation(pending);
        }
      } catch (err) {
        if (!consultReq.isLatest(id)) return;
        setConsultations([]);
        showToast.error(errorText(err, 'Could not load consultations'));
      }
    })();
    // handleSelectConsultation only uses state setters and refs, so the first render's copy is safe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatient, consultReq]);

  // Medicine search for active row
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
        setMedResults(response?.success ? response.data || [] : []);
      } catch (err) {
        if (!medReq.isLatest(id)) return;
        setMedResults([]);
        showToast.error(errorText(err, 'Medicine search failed'));
      }
    })();
  }, [debouncedMedSearch, medReq]);

  // Procedure search for active row
  useEffect(() => {
    if (!activeProcKey) return;
    const q = debouncedProcSearch.trim();
    const id = procReq.next();
    (async () => {
      try {
        const response = await procedureService.lookupProcedures(q);
        if (!procReq.isLatest(id)) return;
        setProcResults(response?.success ? response.data || [] : []);
      } catch (err) {
        if (!procReq.isLatest(id)) return;
        setProcResults([]);
        showToast.error(errorText(err, 'Procedure search failed'));
      }
    })();
  }, [activeProcKey, debouncedProcSearch, procReq]);

  const updateItem = (key, patch) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const updateProcItem = (key, patch) => {
    setProcedureRows((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const medicinePatch = (med) => ({
    medicineId: med._id,
    medicineName: `${med.medicineName}${med.strength ? ` ${med.strength}` : ''}${med.medicineId ? ` (${med.medicineId})` : ''}`,
    unitPrice: Number.isFinite(Number(med.sellingPrice)) ? Number(med.sellingPrice) : null,
    gst: String(med.gst ?? 12),
    unmatched: false,
  });

  const procedurePatch = (proc) => ({
    procedureId: proc._id,
    procedureName: `${proc.procedureName}${proc.procedureId ? ` (${proc.procedureId})` : ''}`,
    unitPrice: Number.isFinite(Number(proc.price)) ? Number(proc.price) : null,
    gst: String(proc.gst ?? 18),
    unmatched: false,
  });

  // Import prescription & procedures from a consultation
  const handleSelectConsultation = async (consultId) => {
    setSelectedConsultationId(consultId);
    if (!consultId) return;
    const reqId = ++rxReq.current;
    setIsLoadingRx(true);
    try {
      const response = await billingService.getPrescriptionForBilling(consultId);
      if (reqId !== rxReq.current) return;
      const rxMeds = response?.data?.prescription?.medicines || [];
      const consultProcs = response?.data?.procedures || [];
      if (rxMeds.length === 0 && consultProcs.length === 0) {
        showToast.info('This consultation has no prescribed medicines or procedures');
        return;
      }

      const loaded = await Promise.all(
        rxMeds.map(async (rx) => {
          // The server suggests dose x times/day x days for tablets/capsules.
          const explicitQty = parseQty(rx.quantity);
          const written = [rx.dosage || 'dose not given', rxSchedule(rx), rx.duration || 'no duration'].join(' · ');
          const qtyFields = Number.isFinite(explicitQty) && explicitQty > 0
            ? {
                quantity: String(explicitQty),
                needsQuantity: false,
                rxHint: `Qty ${explicitQty} calculated from the prescription (${rx.quantityBasis || written}). Change it if the patient needs a different amount.`,
              }
            : {
                quantity: '',
                needsQuantity: true,
                rxHint: `Prescribed: ${written}. Enter the quantity to dispense.`,
              };

          // Prefer an explicit catalogue link if the prescription carries one
          const linkedId = rx.medicineId && typeof rx.medicineId === 'object' ? rx.medicineId._id : rx.medicineId;
          let med = rx.medicineId && typeof rx.medicineId === 'object' ? rx.medicineId : null;
          try {
            if (!med && linkedId) {
              const r = await medicineService.getMedicineById(linkedId);
              med = r?.data?.medicine || r?.data || null;
            }
            if (!med && rx.medicineName) {
              const r = await medicineService.getMedicines({ search: rx.medicineName, limit: 10 });
              const list = r?.data || [];
              const target = rx.medicineName.trim().toLowerCase();
              med = list.find((m) => (m.medicineName || '').trim().toLowerCase() === target) || null;
            }
          } catch {
            med = null;
          }

          if (med && med._id) {
            return newRow({ ...medicinePatch(med), ...qtyFields });
          }
          return newRow({
            medicineName: rx.medicineName || 'Prescribed medicine',
            unmatched: true,
            ...qtyFields,
          });
        })
      );
      if (reqId !== rxReq.current) return;
      if (loaded.length > 0) setItems(loaded);

      if (consultProcs.length > 0) {
        setProcedureRows(
          consultProcs.map((cp) => {
            if (cp.procedure && cp.procedure._id) {
              return newProcRow({
                ...procedurePatch(cp.procedure),
                noteHint: cp.notes || '',
              });
            }
            return newProcRow({
              procedureName: cp.procedureName || 'Procedure',
              noteHint: cp.notes || '',
              unmatched: true,
            });
          })
        );
      }

      setFormError('');
      if (loaded.some((r) => r.needsQuantity)) {
        showToast.warning('Consultation loaded — enter the quantity to dispense for highlighted rows');
      } else {
        showToast.success('Consultation items loaded');
      }
    } catch (err) {
      if (reqId !== rxReq.current) return;
      showToast.error(errorText(err, 'Could not load consultation items'));
    } finally {
      if (reqId === rxReq.current) setIsLoadingRx(false);
    }
  };

  const handleSelectMedForRow = (key, med) => {
    updateItem(key, medicinePatch(med));
    setActiveItemKey(null);
    setMedSearch('');
    setMedResults([]);
  };

  const handleSelectProcForRow = (key, proc) => {
    updateProcItem(key, procedurePatch(proc));
    setActiveProcKey(null);
    setProcSearch('');
    setProcResults([]);
  };

  const handleAddItem = () => setItems((prev) => [...prev, newRow()]);
  const handleRemoveItem = (key) => setItems((prev) => prev.filter((it) => it.key !== key));
  const handleAddProcedure = () => setProcedureRows((prev) => [...prev, newProcRow()]);
  const handleRemoveProcedure = (key) => setProcedureRows((prev) => prev.filter((it) => it.key !== key));

  // Only rows with a selected medicine / procedure are submitted, so only they are totalled
  const billableItems = items.filter((i) => i.medicineId);
  const billableProcedures = procedureRows.filter((p) => p.procedureId);

  const fee = Number(consultationFee || 0);
  const totals = (() => {
    let subtotal = Number.isFinite(fee) && fee > 0 ? fee : 0;
    let discount = 0;
    let gst = 0;
    billableItems.forEach((item) => {
      const l = lineCalc(item);
      subtotal += l.raw;
      discount += l.disc;
      gst += l.gst;
    });
    billableProcedures.forEach((item) => {
      const l = lineCalc(item);
      subtotal += l.raw;
      discount += l.disc;
      gst += l.gst;
    });
    const exactTotal = round2(subtotal - discount + gst);
    const grandTotal = roundOffOn ? Math.round(exactTotal) : exactTotal;
    const roundOff = round2(grandTotal - exactTotal);
    const paidRaw = Number(paidAmount || 0);
    const paid = Number.isFinite(paidRaw) && paidRaw > 0 ? paidRaw : 0;
    const excess = round2(paid - grandTotal);
    // Cash handed over beyond the total is change to give back, not money kept on the bill.
    const change = paymentMethod === 'Cash' && excess > 0 ? excess : 0;
    const applied = round2(Math.min(paid, grandTotal));
    const balance = Math.max(0, round2(grandTotal - paid));
    return {
      subtotal: round2(subtotal),
      discount: round2(discount),
      gst: round2(gst),
      roundOff,
      grandTotal,
      excess,
      change,
      applied,
      balance,
    };
  })();

  const validate = () => {
    if (!selectedPatient) return 'Please search and select a patient';
    if (!Number.isFinite(fee) || fee < 0) return 'Consultation fee must be zero or a positive amount';

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      const rowNo = i + 1;
      if (!it.medicineId) {
        if (it.medicineName || it.unmatched) {
          return `Row ${rowNo}: "${it.medicineName}" is not linked to a catalogue medicine — select one or remove the row`;
        }
        continue; // blank row is ignored
      }
      const q = parseQty(it.quantity);
      if (!Number.isFinite(q) || q < 1) return `Row ${rowNo}: quantity must be a whole number of at least 1`;
      const d = parsePct(it.discount);
      if (!Number.isFinite(d) || d < 0 || d > 100) return `Row ${rowNo}: discount must be between 0 and 100%`;
      const g = parsePct(it.gst);
      if (!Number.isFinite(g) || g < 0 || g > 28) return `Row ${rowNo}: GST must be between 0 and 28%`;
    }

    for (let i = 0; i < procedureRows.length; i += 1) {
      const pr = procedureRows[i];
      const rowNo = i + 1;
      if (!pr.procedureId) {
        if (pr.procedureName || pr.unmatched) {
          return `Procedure ${rowNo}: "${pr.procedureName}" is not linked to a catalog procedure — select one or remove the row`;
        }
        continue;
      }
      const q = parseQty(pr.quantity);
      if (!Number.isFinite(q) || q < 1) return `Procedure ${rowNo}: quantity must be a whole number of at least 1`;
      const d = parsePct(pr.discount);
      if (!Number.isFinite(d) || d < 0 || d > 100) return `Procedure ${rowNo}: discount must be between 0 and 100%`;
      const g = parsePct(pr.gst);
      if (!Number.isFinite(g) || g < 0 || g > 28) return `Procedure ${rowNo}: GST must be between 0 and 28%`;
    }

    if (billableItems.length === 0 && billableProcedures.length === 0 && !(fee > 0)) {
      return 'Add at least one medicine, procedure, or consultation fee';
    }

    const paid = Number(paidAmount || 0);
    if (!Number.isFinite(paid) || paid < 0) return 'Received payment must be zero or a positive amount';
    if (totals.excess > 0 && paymentMethod !== 'Cash') {
      return `Received ₹${money(paid)} is more than the bill total ₹${money(totals.grandTotal)}. For ${paymentMethod}, enter at most ₹${money(totals.grandTotal)}.`;
    }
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

    const consultObj = consultations.find((c) => c._id === selectedConsultationId);

    setIsSubmitting(true);
    try {
      await onSubmit({
        patientId: selectedPatient._id,
        consultationId: selectedConsultationId || null,
        doctorId: consultObj
          ? consultObj.doctorId?._id || consultObj.doctorId || null
          : selectedConsultationId && selectedConsultationId === initialConsultationId
            ? initialDoctorId
            : null,
        consultationFee: round2(fee > 0 ? fee : 0),
        paymentMethod,
        // Only what settles the bill is recorded; any cash change is handed back at the counter.
        paidAmount: totals.applied,
        remarks,
        items: billableItems.map((i) => ({
          medicineId: i.medicineId,
          medicineName: i.medicineName,
          quantity: parseQty(i.quantity),
          discount: parsePct(i.discount),
          gst: parsePct(i.gst),
        })),
        procedures: billableProcedures.map((p) => ({
          procedureId: p.procedureId,
          procedureName: p.procedureName,
          quantity: parseQty(p.quantity),
          discount: parsePct(p.discount),
          gst: parsePct(p.gst),
        })),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const patientLabel = selectedPatient ? getPatientName(selectedPatient, 'Patient') : '';
  const ignoredBlankRows = items.filter((i) => !i.medicineId && !i.medicineName && !i.unmatched).length;

  return (
    <Modal
      icon={ReceiptText}
      isOpen={isOpen}
      onClose={onClose}
      title="Generate Patient Bill & Dispense Medicines"
      subtitle="Loads prescription medicines, estimates charges, and deducts FIFO stock on billing"
      maxWidth="max-w-4xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} isLoading={isSubmitting} leftIcon={Receipt}>
            Complete Billing & Dispense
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

        {/* Patient Selection */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-2">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            1. Select Patient *
          </label>

          {selectedPatient ? (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <span className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {patientLabel} ({selectedPatient.patientId}){selectedPatient.phone ? ` • ${selectedPatient.phone}` : ''}
                </span>
              </span>
              <button
                type="button"
                className="text-xs text-emerald-600 underline cursor-pointer"
                onClick={() => {
                  setSelectedPatient(null);
                  setItems([newRow()]);
                  setProcedureRows([]);
                }}
              >
                Change Patient
              </button>
            </div>
          ) : (
            <div className="relative">
              <Input
                placeholder="Search patient by Name, ID (PAT-000001), or Phone..."
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                leftIcon={Search}
              />
              {patientResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {patientResults.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => {
                        setSelectedPatient(p);
                        setPatientSearch('');
                        setPatientResults([]);
                      }}
                      className="w-full text-left p-2 hover:bg-emerald-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex justify-between cursor-pointer"
                    >
                      <span>{getPatientName(p, 'Patient')} ({p.patientId})</span>
                      <span className="font-mono text-slate-400">{p.phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Consultation Loader dropdown */}
          {selectedPatient && consultations.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase mb-1">
                2. Load Prescription from Consultation (Optional)
              </label>
              <select
                className="w-full h-8 rounded-lg border border-primary-300 dark:border-primary-800 bg-white dark:bg-slate-800 px-2 text-xs font-semibold"
                value={selectedConsultationId}
                disabled={isLoadingRx}
                onChange={(e) => handleSelectConsultation(e.target.value)}
              >
                <option value="">Select consultation to load Rx...</option>
                {consultations.map((c) => (
                  <option key={c._id} value={c._id}>
                    {formatDate(c.createdAt, 'medium')} - {c.doctorId?.name || 'Doctor'}
                    {c.prescribedCount || c.proceduresCount
                      ? ` (${[
                          c.prescribedCount ? `${c.prescribedCount} med${c.prescribedCount === 1 ? '' : 's'}` : '',
                          c.proceduresCount ? `${c.proceduresCount} proc${c.proceduresCount === 1 ? '' : 's'}` : '',
                        ]
                          .filter(Boolean)
                          .join(', ')})`
                      : ' (no items)'}
                    {c.billedAs ? ` - already billed: ${c.billedAs}` : ''}
                  </option>
                ))}
              </select>
              {isLoadingRx && <p className="text-[10px] text-slate-500 mt-1">Loading prescription...</p>}
            </div>
          )}
        </div>

        {/* Consultation Fee */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Consultation Fee (₹)"
            type="number"
            min="0"
            step="0.01"
            value={consultationFee}
            onChange={(e) => setConsultationFee(e.target.value)}
          />

          <div className="flex items-end pb-1">
            <span className="text-[11px] text-slate-500 font-semibold">
              Unit prices are taken from pharmacy stock (FIFO batches) when the bill is saved; prices shown are estimates.
            </span>
          </div>
        </div>

        {/* Procedures & Treatments Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary-600" />
              <span>Procedures &amp; Treatments ({billableProcedures.length})</span>
            </h4>
            <Button size="sm" variant="outline" type="button" onClick={handleAddProcedure} leftIcon={Plus}>
              Add Procedure
            </Button>
          </div>

          {procedureRows.length > 0 && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
              <div className="hidden sm:grid grid-cols-12 gap-2 px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <div className="col-span-4">Procedure Name</div>
                <div className="col-span-1">Qty</div>
                <div className="col-span-2">Price (₹)</div>
                <div className="col-span-1">Disc %</div>
                <div className="col-span-1">GST %</div>
                <div className="col-span-2 text-right">Line Total</div>
                <div className="col-span-1 text-right">Action</div>
              </div>
              {procedureRows.map((item) => {
                const l = lineCalc(item);
                const qtyInvalid = item.procedureId && !(parseQty(item.quantity) >= 1);
                return (
                  <div key={item.key} className="p-2 space-y-1">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <div className="sm:col-span-4 relative">
                        {item.procedureId ? (
                          <div className="flex items-center justify-between p-1.5 rounded-lg border border-primary-300 dark:border-primary-800 bg-primary-50 dark:bg-primary-950/40 text-[11px] font-bold text-primary-900 dark:text-primary-200">
                            <span className="truncate">{item.procedureName}</span>
                            <button
                              type="button"
                              className="text-[10px] text-primary-600 underline shrink-0 cursor-pointer ml-1"
                              onClick={() =>
                                updateProcItem(item.key, { procedureId: '', procedureName: '', unitPrice: null, gst: '', unmatched: false })
                              }
                            >
                              Change
                            </button>
                          </div>
                        ) : (
                          <div className="relative">
                            {item.unmatched && (
                              <p className="text-[10px] text-amber-600 font-semibold mb-0.5">
                                &ldquo;{item.procedureName}&rdquo; not in catalog — pick a procedure
                              </p>
                            )}
                            <input
                              className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs"
                              placeholder="Search procedure catalog..."
                              value={activeProcKey === item.key ? procSearch : ''}
                              onFocus={() => {
                                if (activeProcKey !== item.key) {
                                  setActiveProcKey(item.key);
                                  setProcSearch('');
                                  setProcResults([]);
                                }
                              }}
                              onChange={(e) => {
                                setActiveProcKey(item.key);
                                setProcSearch(e.target.value);
                              }}
                            />
                            {activeProcKey === item.key && procResults.length > 0 && (
                              <div className="absolute top-full left-0 right-0 mt-1 z-50 max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                                {procResults.map((p) => (
                                  <button
                                    key={p._id}
                                    type="button"
                                    onClick={() => handleSelectProcForRow(item.key, p)}
                                    className="w-full text-left p-2 hover:bg-primary-50 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-200 flex justify-between cursor-pointer"
                                  >
                                    <span className="truncate">{p.procedureName}</span>
                                    <span className="font-mono text-emerald-600 shrink-0 ml-2">₹{money(p.price)}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-1">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          className={`w-full h-8 rounded-lg border bg-white dark:bg-slate-800 px-2 text-xs font-mono font-bold ${
                            qtyInvalid ? 'border-amber-500' : 'border-slate-300 dark:border-slate-700'
                          }`}
                          value={item.quantity}
                          onKeyDown={(e) => {
                            if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) e.preventDefault();
                          }}
                          onChange={(e) => updateProcItem(item.key, { quantity: e.target.value.replace(/[^\d]/g, '') })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          readOnly
                          tabIndex={-1}
                          className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-2 text-xs font-mono font-bold text-emerald-600 cursor-not-allowed"
                          value={item.procedureId && item.unitPrice !== null ? money(item.unitPrice) : '—'}
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono"
                          value={item.discount}
                          onChange={(e) => updateProcItem(item.key, { discount: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <input
                          type="number"
                          min="0"
                          max="28"
                          step="0.01"
                          className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono"
                          value={item.gst}
                          placeholder="0"
                          onChange={(e) => updateProcItem(item.key, { gst: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-2 text-right font-mono font-extrabold text-slate-900 dark:text-slate-100">
                        {item.procedureId ? `₹${money(l.total)}` : '—'}
                      </div>

                      <div className="sm:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveProcedure(item.key)}
                          className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Remove procedure"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {item.noteHint && <p className="text-[10px] text-slate-500 dark:text-slate-400">Note: {item.noteHint}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Medicine Line Items Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">
              Prescribed & OTC Medicines ({billableItems.length})
            </h4>
            <Button size="sm" variant="outline" type="button" onClick={handleAddItem} leftIcon={Plus}>
              Add Medicine
            </Button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
            <div className="hidden sm:grid grid-cols-12 gap-2 px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <div className="col-span-4">Medicine Name</div>
              <div className="col-span-1">Qty</div>
              <div className="col-span-2">Est. Price (₹)</div>
              <div className="col-span-1">Disc %</div>
              <div className="col-span-1">GST %</div>
              <div className="col-span-2 text-right">Est. Line Total</div>
              <div className="col-span-1 text-right">Action</div>
            </div>
            {items.map((item) => {
              const l = lineCalc(item);
              const qtyInvalid = item.medicineId && !(parseQty(item.quantity) >= 1);
              return (
                <div key={item.key} className="p-2 space-y-1">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-4 relative">
                      {item.medicineId ? (
                        <div className="flex items-center justify-between p-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                          <span className="truncate">{item.medicineName}</span>
                          <button
                            type="button"
                            className="text-[10px] text-emerald-600 underline shrink-0 cursor-pointer ml-1"
                            onClick={() =>
                              updateItem(item.key, { medicineId: '', medicineName: '', unitPrice: null, gst: '', unmatched: false })
                            }
                          >
                            Change
                          </button>
                        </div>
                      ) : (
                        <div className="relative">
                          {item.unmatched && (
                            <p className="text-[10px] text-amber-600 font-semibold mb-0.5">
                              Rx: "{item.medicineName}" not found in catalogue — pick a medicine
                            </p>
                          )}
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
                                  onClick={() => handleSelectMedForRow(item.key, m)}
                                  className="w-full text-left p-2 hover:bg-emerald-50 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-200 flex justify-between cursor-pointer"
                                >
                                  <span>{m.medicineName}{m.strength ? ` ${m.strength}` : ''}</span>
                                  <span className="font-mono text-emerald-600">₹{money(m.sellingPrice)}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        placeholder="Qty"
                        className={`w-full h-8 rounded-lg border bg-white dark:bg-slate-800 px-2 text-xs font-mono font-bold ${
                          qtyInvalid || item.needsQuantity ? 'border-amber-500' : 'border-slate-300 dark:border-slate-700'
                        }`}
                        value={item.quantity}
                        onKeyDown={(e) => {
                          if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) e.preventDefault();
                        }}
                        onChange={(e) => {
                          const v = e.target.value.replace(/[^\d]/g, '');
                          updateItem(item.key, { quantity: v, needsQuantity: v === '' ? item.needsQuantity : false });
                        }}
                        title={item.needsQuantity ? item.rxHint || 'Quantity not specified in prescription — enter quantity to dispense' : undefined}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        readOnly
                        tabIndex={-1}
                        className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-2 text-xs font-mono font-bold text-emerald-600 cursor-not-allowed"
                        value={item.medicineId && item.unitPrice !== null ? money(item.unitPrice) : '—'}
                        title="Price is set from pharmacy stock when billed"
                      />
                    </div>

                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono"
                        value={item.discount}
                        onChange={(e) => updateItem(item.key, { discount: e.target.value })}
                      />
                    </div>

                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min="0"
                        max="28"
                        step="0.01"
                        className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-mono"
                        value={item.gst}
                        placeholder="0"
                        onChange={(e) => updateItem(item.key, { gst: e.target.value })}
                      />
                    </div>

                    <div className="sm:col-span-2 text-right font-mono font-extrabold text-slate-900 dark:text-slate-100">
                      {item.medicineId ? `₹${money(l.total)}` : '—'}
                    </div>

                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.key)}
                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {item.needsQuantity ? (
                    <p className="text-[10px] text-amber-600 font-semibold">
                      {item.rxHint || 'Quantity not specified in prescription — enter the quantity to dispense.'}
                    </p>
                  ) : (
                    item.rxHint && <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.rxHint}</p>
                  )}
                </div>
              );
            })}
            {items.length === 0 && (
              <p className="p-3 text-center text-slate-400">No medicines added.</p>
            )}
          </div>
          {ignoredBlankRows > 0 && (
            <p className="text-[10px] text-slate-500">Rows without a selected medicine are not billed.</p>
          )}
        </div>

        {/* Financial Summary & Payment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Payment Method"
                options={[
                  { value: 'Cash', label: 'Cash' },
                  { value: 'UPI', label: 'UPI / GPay / PhonePe' },
                  { value: 'Credit Card', label: 'Credit Card' },
                  { value: 'Debit Card', label: 'Debit Card' },
                  { value: 'Net Banking', label: 'Net Banking' },
                  { value: 'Credit', label: 'Credit Account' },
                ]}
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setFormError('');
                }}
              />

              <Input
                label="Received Payment (₹)"
                type="number"
                min="0"
                step="0.01"
                value={paidAmount}
                onChange={(e) => {
                  setPaidAmount(e.target.value);
                  setFormError('');
                }}
                helperText={
                  totals.change > 0
                    ? `Return change ₹${money(totals.change)} · ₹${money(totals.grandTotal)} is recorded`
                    : undefined
                }
              />
            </div>
            {totals.grandTotal > 0 && Number(paidAmount || 0) !== totals.grandTotal && (
              <button
                type="button"
                className="text-[11px] font-semibold text-primary-600 hover:underline"
                onClick={() => {
                  setPaidAmount(String(totals.grandTotal));
                  setFormError('');
                }}
              >
                Received full amount (₹{money(totals.grandTotal)})
              </button>
            )}

            <Textarea
              label="Billing Remarks"
              placeholder="Optional notes for this bill"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Gross Subtotal:</span>
              <span className="font-mono font-bold">₹{money(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Discount:</span>
              <span className="font-mono font-bold text-rose-600">-₹{money(totals.discount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>GST:</span>
              <span className="font-mono font-bold text-primary-600">+₹{money(totals.gst)}</span>
            </div>
            {totals.roundOff !== 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Round Off:</span>
                <span className="font-mono font-bold">
                  {totals.roundOff > 0 ? '+' : '-'}₹{money(Math.abs(totals.roundOff))}
                </span>
              </div>
            )}

            <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-slate-100 pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Estimated Grand Total:</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">₹{money(totals.grandTotal)}</span>
            </div>

            <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1">
              <span>Balance Due:</span>
              <span className="font-mono font-bold text-amber-600">₹{money(totals.balance)}</span>
            </div>
            {totals.change > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Change to Return:</span>
                <span className="font-mono font-bold text-sky-600">₹{money(totals.change)}</span>
              </div>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default BillingFormModal;
