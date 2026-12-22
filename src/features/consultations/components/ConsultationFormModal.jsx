import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { AlertCircle, CheckCircle2, Stethoscope, History, ChevronDown } from 'lucide-react';
import { showToast } from '@/utils/toastUtility';
import { PatientHistoryModal } from '@/features/patients/components/PatientHistoryModal';
import ConsultationHistoryPanel from './ConsultationHistoryPanel';
import VitalsFormCard from './VitalsFormCard';
import PrescriptionBuilder from './PrescriptionBuilder';
import ProcedurePickerCard from './ProcedurePickerCard';
import LabRecommendationCard from './LabRecommendationCard';
import FollowUpCard from './FollowUpCard';

const consultationSchema = z.object({
  chiefComplaint: z.string().min(1, 'Chief complaint is required'),
  symptoms: z.string().optional(),
  diagnosis: z.string().min(1, 'Diagnosis is required'),
  clinicalNotes: z.string().optional(),
  advice: z.string().optional(),
});

const EMPTY_VITALS = {
  height: '',
  weight: '',
  bp: '',
  pulse: '',
  temperature: '',
  respRate: '',
  spo2: '',
};

const EMPTY_FOLLOW_UP = { required: false, date: '', remarks: '' };

export const ConsultationFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  patientData = null,
  appointmentData = null,
  initialConsultation = null,
  isLoading = false,
}) => {
  const isEditing = !!initialConsultation;

  const [vitals, setVitals] = useState(EMPTY_VITALS);
  const [medicines, setMedicines] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [labRecommendations, setLabRecommendations] = useState([]);
  const [followUp, setFollowUp] = useState(EMPTY_FOLLOW_UP);
  const [validationError, setValidationError] = useState(null);
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(consultationSchema),
    defaultValues: {
      chiefComplaint: '',
      symptoms: '',
      diagnosis: '',
      clinicalNotes: '',
      advice: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialConsultation) {
      reset({
        chiefComplaint: initialConsultation.chiefComplaint || '',
        symptoms: initialConsultation.symptoms || '',
        diagnosis: initialConsultation.diagnosis || '',
        clinicalNotes: initialConsultation.clinicalNotes || '',
        advice: initialConsultation.advice || '',
      });
      setVitals({ ...EMPTY_VITALS, ...(initialConsultation.vitals || {}) });
      setMedicines(initialConsultation.medicines || initialConsultation.prescription?.medicines || []);
      setProcedures(initialConsultation.procedures || []);
      setLabRecommendations(initialConsultation.labRecommendations || []);
      const fu = initialConsultation.followUp || {};
      setFollowUp({
        ...EMPTY_FOLLOW_UP,
        ...fu,
        date: fu.date ? String(fu.date).slice(0, 10) : '',
      });
    } else {
      // New consultation: start empty. Only the chief complaint may be prefilled
      // from the appointment's reason for visit.
      reset({
        chiefComplaint: appointmentData?.reasonForVisit || '',
        symptoms: '',
        diagnosis: '',
        clinicalNotes: '',
        advice: '',
      });
      setVitals(EMPTY_VITALS);
      setMedicines([]);
      setProcedures([]);
      setLabRecommendations([]);
      setFollowUp(EMPTY_FOLLOW_UP);
    }
    setValidationError(null);
  }, [initialConsultation, appointmentData, isOpen, reset]);

  const handleFormSubmit = async (data) => {
    if (isSubmitting) return; // double-click guard
    setValidationError(null);

    // Rows the doctor added but left empty are ignored; a row with details but no name is an error.
    const filledMeds = (medicines || []).filter((m) => String(m.medicineName || '').trim());
    const filledProcs = (procedures || []).filter((p) => String(p.procedureName || '').trim());
    const namelessRow = (medicines || []).findIndex(
      (m) => !String(m.medicineName || '').trim() && [m.strength, m.dosage, m.duration, m.instructions].some((v) => String(v || '').trim())
    );
    if (namelessRow >= 0) {
      setValidationError(`Prescription row ${namelessRow + 1} has details but no medicine name. Enter the name or remove the row.`);
      return;
    }

    // Validation: at least one medicine, procedure, or advice
    if (filledMeds.length === 0 && filledProcs.length === 0 && !String(data.advice || '').trim()) {
      setValidationError('At least one prescribed medicine, procedure, or clinical advice must be provided.');
      return;
    }

    const payload = {
      patientId: patient?._id || (typeof appointmentData?.patientId === 'string' ? appointmentData.patientId : undefined),
      appointmentId: appointmentData?._id,
      ...data,
      vitals,
      labRecommendations,
      followUp,
      medicines: filledMeds,
      procedures: filledProcs,
    };

    setIsSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setIsSubmitting(false);
    }
  };

  const patient =
    patientData && typeof patientData === 'object'
      ? patientData
      : appointmentData?.patientId && typeof appointmentData.patientId === 'object'
      ? appointmentData.patientId
      : null;
  const patientName =
    patient?.fullName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || 'Patient';
  const patientId = patient?.patientId || '—';

  // Copy an earlier prescription into today's list (skipping medicines already added).
  const handleRepeatPrescription = (meds, entry) => {
    const current = medicines.filter((m) => String(m.medicineName || '').trim());
    const have = new Set(current.map((m) => String(m.medicineName).trim().toLowerCase()));
    const toAdd = meds
      .filter((m) => m.medicineName && !have.has(String(m.medicineName).trim().toLowerCase()))
      .map((m) => ({
        medicineName: m.medicineName,
        strength: m.strength || '',
        dosage: m.dosage || '',
        frequency: m.frequency || '',
        duration: m.duration || '',
        morning: Boolean(m.morning),
        afternoon: Boolean(m.afternoon),
        night: Boolean(m.night),
        timing: m.timing || 'After Food',
        instructions: m.instructions || '',
      }));
    if (toAdd.length === 0) {
      showToast.info("Those medicines are already in today's prescription.");
      return;
    }
    setMedicines([...current, ...toAdd]);
    setValidationError(null);
    const when = entry?.date ? new Date(entry.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'the earlier visit';
    showToast.success(`Added ${toAdd.length} medicine${toAdd.length === 1 ? '' : 's'} from ${when}. Review the doses before saving.`);
  };

  return (
    <Modal
      icon={Stethoscope}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Consultation - ${patientName}` : `Doctor Consultation - ${patientName}`}
      subtitle={`Patient ID: ${patientId} • Appointment Token #${appointmentData?.tokenNumber ?? '—'}`}
      maxWidth="max-w-6xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit(handleFormSubmit)} isLoading={isLoading || isSubmitting} leftIcon={CheckCircle2}>
            {isEditing ? 'Save Changes' : 'Complete Consultation & Generate Rx'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 lg:gap-6">
      {/* Small screens: history is behind a toggle, shown above the form */}
      <button
        type="button"
        onClick={() => setShowHistoryMobile((v) => !v)}
        aria-expanded={showHistoryMobile}
        className="lg:hidden order-first flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <History className="w-4 h-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
          {showHistoryMobile ? 'Hide patient history' : 'Show patient history'}
        </span>
        <ChevronDown className={`w-4 h-4 transition-transform ${showHistoryMobile ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      <aside
        aria-label="Patient history"
        className={`${showHistoryMobile ? 'block' : 'hidden'} lg:block order-first lg:order-last lg:col-start-2 lg:row-start-1 lg:sticky lg:top-0 self-start lg:max-h-[calc(88vh-11rem)] lg:overflow-y-auto rounded-xl lg:rounded-none border lg:border-0 lg:border-l border-slate-200 dark:border-slate-800 p-3 lg:p-0 lg:pl-5`}
      >
        <ConsultationHistoryPanel
          enabled={isOpen}
          patient={patient}
          currentAppointmentId={appointmentData?._id}
          onRepeatPrescription={handleRepeatPrescription}
          onOpenFull={() => setShowFullHistory(true)}
        />
      </aside>

      <form className="space-y-4 pr-1 min-w-0 lg:col-start-1 lg:row-start-1">
        {/* Validation Error Banner */}
        {validationError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Patient Record Banner Summary */}
        <div className="p-3.5 rounded-xl border border-primary-200 dark:border-primary-900 bg-primary-50/60 dark:bg-primary-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-600 text-white font-extrabold flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-primary-900 dark:text-primary-200 text-sm">
                {patientName} <span className="font-mono text-xs font-normal">({patientId})</span>
              </h4>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {patient?.gender || '—'} • {patient?.age ?? '—'} Yrs • Blood: {patient?.bloodGroup || '—'}
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-500">
            <span>Scheduled Slot: <strong className="text-slate-800 dark:text-slate-200">{appointmentData?.appointmentTime || '—'}</strong></span>
          </div>
        </div>

        {/* Vitals Form Card */}
        <VitalsFormCard vitals={vitals} onChange={setVitals} />

        {/* Chief Complaint & Symptoms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Textarea
            label="Chief Complaint *"
            placeholder="Primary issue reported by patient"
            rows={2}
            error={errors.chiefComplaint?.message}
            {...register('chiefComplaint')}
          />

          <Textarea
            label="Symptoms & History"
            placeholder="Detailed clinical symptoms observed"
            rows={2}
            error={errors.symptoms?.message}
            {...register('symptoms')}
          />
        </div>

        {/* Diagnosis & Clinical Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Textarea
            label="Doctor's Diagnosis *"
            placeholder="e.g. Acute Upper Respiratory Tract Infection"
            rows={2}
            error={errors.diagnosis?.message}
            {...register('diagnosis')}
          />

          <Textarea
            label="Clinical Examination Notes"
            placeholder="Observations on systemic examination"
            rows={2}
            error={errors.clinicalNotes?.message}
            {...register('clinicalNotes')}
          />
        </div>

        {/* Prescription Builder */}
        <PrescriptionBuilder medicines={medicines} onChange={setMedicines} />

        {/* Procedures & Treatments */}
        <ProcedurePickerCard procedures={procedures} onChange={setProcedures} />

        {/* General Advice */}
        <Textarea
          label="Clinical Advice & Precautions"
          placeholder="e.g. Drink warm fluids, avoid cold exposure, complete medicine course"
          rows={2}
          error={errors.advice?.message}
          {...register('advice')}
        />

        {/* Lab Test Recommendations */}
        <LabRecommendationCard selectedTests={labRecommendations} onChange={setLabRecommendations} />

        {/* Follow Up Scheduling */}
        <FollowUpCard followUp={followUp} onChange={setFollowUp} />
      </form>
      </div>
      <PatientHistoryModal isOpen={showFullHistory} onClose={() => setShowFullHistory(false)} patient={patient} />
    </Modal>
  );
};

export default ConsultationFormModal;
