import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, CalendarPlus, CalendarClock, CalendarOff, Sparkles, Clock } from 'lucide-react';
import scheduleService from '@/features/schedules/services/scheduleService';
import { shiftsText, slotToHHmm, hhmmToSlot, to12h } from '@/utils/timeFormat';
import { TimeSelect } from '@/components/ui/TimeSelect';
import { FieldLabel } from '@/components/ui/FieldLabel';
import usePermission from '@/hooks/usePermission';
import { AppointmentPatientPicker } from './AppointmentPatientPicker';
import { todayIso } from '@/utils/localDate';

const appointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient selection is required'),
  doctorId: z.string().min(1, 'Doctor selection is required'),
  department: z.string().optional(),
  appointmentDate: z.string().min(1, 'Appointment date is required'),
  appointmentTime: z.string().min(1, 'Appointment time is required'),
  visitType: z.enum(['New', 'Follow-up']),
  reasonForVisit: z.string().optional(),
});

const TIME_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
  '05:00 PM',
];

export const AppointmentFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  doctors = [],
  isLoading = false,
  errorWarning = null,
}) => {
  const isEditing = !!initialData;
  const { hasPermission } = usePermission();
  const canCreatePatient = hasPermission('patients.create');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [suggestion, setSuggestion] = useState(null); // { doctorName, visitType }

  const todayStr = todayIso();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      patientId: '',
      doctorId: '',
      department: 'General Medicine',
      appointmentDate: todayStr,
      appointmentTime: '10:00 AM',
      visitType: 'New',
      reasonForVisit: '',
    },
  });

  const watchDoctorId = watch('doctorId');
  const watchDate = watch('appointmentDate');
  const watchTime = watch('appointmentTime');

  // ---- Doctor availability (shifts + leave) for the chosen doctor and date ----
  const [plan, setPlan] = useState(null); // slots for the selected doctor
  const [customTime, setCustomTime] = useState(false); // "Enter exact time" instead of a slot
  const [dayAll, setDayAll] = useState(null); // status of every doctor that day
  const planReq = useRef(0);
  const allReq = useRef(0);

  useEffect(() => {
    if (!isOpen || !watchDoctorId || !watchDate) {
      setPlan(null);
      return;
    }
    const id = ++planReq.current;
    scheduleService
      .getAvailability(watchDate, watchDoctorId)
      .then((r) => id === planReq.current && setPlan(r?.data || null))
      .catch(() => id === planReq.current && setPlan(null)); // fall back to the fixed slot list
  }, [isOpen, watchDoctorId, watchDate]);

  useEffect(() => {
    if (!isOpen || !watchDate) {
      setDayAll(null);
      return;
    }
    const id = ++allReq.current;
    scheduleService
      .getAvailability(watchDate)
      .then((r) => id === allReq.current && setDayAll(r?.data || null))
      .catch(() => id === allReq.current && setDayAll(null));
  }, [isOpen, watchDate]);

  // Auto update department when doctor is selected
  useEffect(() => {
    if (watchDoctorId && doctors.length > 0) {
      const doc = doctors.find((d) => d._id === watchDoctorId);
      if (doc && doc.department) {
        setValue('department', doc.department);
      }
    }
  }, [watchDoctorId, doctors, setValue]);

  useEffect(() => {
    if (initialData) {
      const pId = initialData.patientId ? (typeof initialData.patientId === 'object' ? initialData.patientId._id : initialData.patientId) : '';
      const pName = initialData.patientId && typeof initialData.patientId === 'object'
        ? `${initialData.patientId.fullName || `${initialData.patientId.firstName || ''} ${initialData.patientId.lastName || ''}`.trim()} (${initialData.patientId.patientId || '—'})`
        : 'Selected Patient';

      setSelectedPatient(
        initialData.patientId && typeof initialData.patientId === 'object'
          ? initialData.patientId
          : pId
            ? { _id: pId, firstName: pName }
            : null
      );
      setSuggestion(null);
      setCustomTime(false);
      reset({
        patientId: pId,
        doctorId: initialData.doctorId ? (typeof initialData.doctorId === 'object' ? initialData.doctorId._id : initialData.doctorId) : '',
        department: initialData.department || 'General Medicine',
        appointmentDate: initialData.appointmentDate ? initialData.appointmentDate.slice(0, 10) : todayStr,
        appointmentTime: initialData.appointmentTime || '10:00 AM',
        visitType: initialData.visitType || 'New',
        reasonForVisit: initialData.reasonForVisit || '',
      });
    } else {
      setSelectedPatient(null);
      setSuggestion(null);
      setCustomTime(false);
      reset({
        patientId: '',
        doctorId: doctors.length > 0 ? doctors[0]._id : '',
        department: 'General Medicine',
        appointmentDate: todayStr,
        appointmentTime: '10:00 AM',
        visitType: 'New',
        reasonForVisit: '',
      });
    }
  }, [initialData, isOpen, reset, doctors, todayStr]);

  const handleSelectPatient = (p) => {
    setSelectedPatient(p);
    setValue('patientId', p._id, { shouldValidate: true });
  };

  const handleClearPatient = () => {
    setSelectedPatient(null);
    setSuggestion(null);
    setValue('patientId', '');
  };

  // Once the patient's history is known: returning patients default to a follow-up with
  // the doctor they saw last (if that doctor is still available). Staff can change both.
  const handlePatientHistory = useCallback(
    (history, { justRegistered }) => {
      if (isEditing) return;
      const returning = !justRegistered && history?.stats?.isReturning;
      setValue('visitType', returning ? 'Follow-up' : 'New');
      const lastDoc = history?.lastVisit?.doctor;
      const available = lastDoc && doctors.find((d) => d._id === lastDoc._id);
      if (returning && available) {
        setValue('doctorId', available._id, { shouldValidate: true });
        setSuggestion({ doctorName: available.name, visitType: 'Follow-up' });
      } else {
        setSuggestion(returning ? { visitType: 'Follow-up' } : { visitType: 'New' });
      }
    },
    [isEditing, doctors, setValue]
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleFormSubmit = async (data) => {
    if (isSubmitting) return; // double-click guard
    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const doctorOptions = doctors.map((d) => ({
    value: d._id,
    label: d.department ? `${d.name} (${d.department})` : d.name,
  }));

  const statusByDoctor = useMemo(() => new Map((dayAll?.doctors || []).map((d) => [d.doctor._id, d])), [dayAll]);
  const scheduleApplies = !!plan && plan.configured && plan.status !== 'Not set';
  const originalTime = isEditing ? initialData?.appointmentTime : null;

  const timeOptions = useMemo(() => {
    if (!scheduleApplies || plan.leave) {
      return TIME_SLOTS.map((t) => ({ value: t, label: t }));
    }
    const opts = plan.slots.map((sl) => {
      const mine = originalTime && sl.time === originalTime;
      return {
        value: sl.time,
        label: sl.status === 'booked' && !mine ? `${sl.time} — booked` : sl.status === 'past' ? `${sl.time} — passed` : sl.time,
        disabled: !mine && sl.status !== 'free',
      };
    });
    if (originalTime && !opts.some((o) => o.value === originalTime)) opts.unshift({ value: originalTime, label: `${originalTime} (current)` });
    return opts;
  }, [scheduleApplies, plan, originalTime]);

  // Keep the selected time valid: move to the first free slot when it is not bookable.
  useEffect(() => {
    if (!scheduleApplies || customTime) return; // never override an exact time typed by staff
    const current = timeOptions.find((o) => o.value === watchTime);
    if (current && !current.disabled) return;
    const first = timeOptions.find((o) => !o.disabled);
    setValue('appointmentTime', first ? first.value : '', { shouldValidate: false });
  }, [scheduleApplies, customTime, timeOptions, watchTime, setValue]);

  const freeCount = timeOptions.filter((o) => !o.disabled).length;

  // Live check of an exact (custom) time against the doctor's hours and bookings.
  const customHint = (() => {
    if (!customTime || !watchTime) return null;
    const hhmm = slotToHHmm(watchTime);
    if (!hhmm) return null;
    const [h, m] = hhmm.split(':').map(Number);
    const mins = h * 60 + m;
    if (plan?.date === todayStr) {
      const now = new Date();
      if (mins < now.getHours() * 60 + now.getMinutes()) return { tone: 'warn', text: 'This time has already passed today.' };
    }
    if (scheduleApplies) {
      const toMin = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));
      const inShift = plan.shifts.some((sh) => mins >= toMin(sh.start) && mins < toMin(sh.end));
      if (plan.slots.some((sl) => sl.time === watchTime && sl.status === 'booked') && watchTime !== originalTime) {
        return { tone: 'error', text: `${to12h(hhmm)} is already booked. Choose another time.` };
      }
      if (!inShift) {
        return { tone: 'error', text: `Outside ${plan.doctor?.name || 'the doctor'}'s hours (${shiftsText(plan.shifts)}).` };
      }
      return { tone: 'ok', text: `Within ${plan.doctor?.name || 'the doctor'}'s hours.` };
    }
    return null;
  })();
  const blocked = plan && (plan.leave || (scheduleApplies && (plan.status === 'Off' || plan.status === 'Full' || freeCount === 0)) );
  const alternatives = (dayAll?.doctors || []).filter(
    (d) =>
      d.doctor._id !== watchDoctorId &&
      !d.leave &&
      ['On duty', 'Later today', 'On break', 'Working', 'Not set'].includes(d.status) &&
      (d.freeSlots === null || d.freeSlots > 0)
  );

  const doctorOptionsWithStatus = doctorOptions.map((o) => {
    const st = statusByDoctor.get(o.value);
    const note = !st ? '' : st.leave ? ' — on leave' : st.status === 'Off' ? ' — off this day' : st.status === 'Full' ? ' — fully booked' : st.status === 'Finished' ? ' — finished for today' : '';
    return { ...o, label: `${o.label}${note}` };
  });

  return (
    <Modal
      icon={isEditing ? CalendarClock : CalendarPlus}
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Appointment - ${initialData.appointmentId}` : 'Schedule New Appointment'}
      subtitle={isEditing ? `Token #${initialData.tokenNumber}` : 'Token number auto-assigns sequentially upon creation'}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} isDisabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit(handleFormSubmit)}
            isLoading={isLoading || isSubmitting}
            isDisabled={!!plan?.leave}
            title={plan?.leave ? 'The selected doctor is on leave on this date. Choose another doctor or date.' : undefined}
          >
            {isEditing ? 'Save Changes' : 'Confirm Appointment'}
          </Button>
        </>
      }
    >
      <form className="space-y-4">
        {/* Error / Conflict Warning Alert */}
        {errorWarning && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2 animate-fade-in">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
            <span>{errorWarning}</span>
          </div>
        )}

        {/* Patient: find an existing record, or register a new one without leaving the popup */}
        <AppointmentPatientPicker
          patient={selectedPatient}
          onSelect={handleSelectPatient}
          onClear={handleClearPatient}
          onHistory={handlePatientHistory}
          locked={isEditing}
          canCreate={canCreatePatient && !isEditing}
          error={errors.patientId?.message}
        />

        {suggestion && !isEditing && (
          <p className="flex items-start gap-2 rounded-lg bg-primary-50/70 dark:bg-primary-950/30 px-3 py-2 text-[11.5px] text-primary-900 dark:text-primary-200">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {suggestion.visitType === 'Follow-up'
                ? `Set as a follow-up visit${suggestion.doctorName ? ` with ${suggestion.doctorName}, the doctor seen last time` : ''}. You can change this below.`
                : 'First visit for this patient — set as a new patient visit.'}
            </span>
          </p>
        )}

        {/* Doctor, Department, Date */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Assigned Doctor *"
            options={doctorOptionsWithStatus}
            error={errors.doctorId?.message}
            {...register('doctorId')}
          />

          <Input
            label="Department"
            readOnly
            {...register('department')}
          />

          <Input
            label="Appointment Date *"
            type="date"
            min={todayStr}
            error={errors.appointmentDate?.message}
            {...register('appointmentDate')}
          />
        </div>

        {/* Availability of the chosen doctor on the chosen date */}
        {plan && (plan.leave || blocked) ? (
          <div className={`rounded-xl border p-3 text-xs ${plan.leave ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200' : 'border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'}`} role="alert">
            <p className="flex items-start gap-2 font-semibold">
              {plan.leave ? <CalendarOff className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />}
              <span>
                {plan.leave
                  ? `${plan.doctor?.name || 'This doctor'} is on leave (${plan.leave.type}) on this date${plan.leave.reason ? ` — ${plan.leave.reason}` : ''}.`
                  : plan.status === 'Off'
                    ? `${plan.doctor?.name || 'This doctor'} does not work on ${plan.dayName}s.`
                    : plan.status === 'Full'
                      ? `${plan.doctor?.name || 'This doctor'} is fully booked on this date (${plan.booked}/${plan.cap}).`
                      : `No free slots left for ${plan.doctor?.name || 'this doctor'} on this date.`}
              </span>
            </p>
            {alternatives.length > 0 && (
              <div className="mt-2 pl-6">
                <span className="text-[11px] opacity-80">Available that day:</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {alternatives.slice(0, 6).map((d) => (
                    <button
                      key={d.doctor._id}
                      type="button"
                      onClick={() => setValue('doctorId', d.doctor._id, { shouldValidate: true })}
                      className="rounded-full bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:ring-primary-400 cursor-pointer"
                    >
                      {d.doctor.name}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        {d.freeSlots !== null ? ` · ${d.freeSlots} free` : ''}
                        {d.shifts?.length ? ` · ${shiftsText(d.shifts)}` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : scheduleApplies ? (
          <p className="flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-[11.5px] text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              <b>{plan.doctor?.name}</b> on {plan.dayName}: {shiftsText(plan.shifts)} · {freeCount} free slot{freeCount === 1 ? '' : 's'}
              {plan.cap ? ` · ${plan.booked}/${plan.cap} booked` : ''}
            </span>
          </p>
        ) : null}

        {/* Time & Visit Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-end justify-between gap-2">
              <FieldLabel htmlFor="appointment-time">Appointment Time *</FieldLabel>
              <button
                type="button"
                onClick={() => {
                  if (!customTime && !slotToHHmm(watchTime)) {
                    setValue('appointmentTime', hhmmToSlot(plan?.shifts?.[0]?.start || '10:00'), { shouldValidate: true });
                  }
                  setCustomTime((c) => !c);
                }}
                className="text-[11.5px] font-semibold text-primary-700 dark:text-primary-300 hover:underline cursor-pointer whitespace-nowrap"
                title={customTime ? "Choose from the doctor's time slots" : "Type an exact time, e.g. 6:40 PM"}
              >
                {customTime ? 'Use slots' : 'Exact time'}
              </button>
            </div>
            {customTime ? (
              <>
                <input type="hidden" {...register('appointmentTime')} />
                <TimeSelect
                  label="Appointment time"
                  value={slotToHHmm(watchTime) || '10:00'}
                  onChange={(v) => setValue('appointmentTime', hhmmToSlot(v), { shouldValidate: true, shouldDirty: true })}
                />
                {customHint && (
                  <p
                    className={`text-[11.5px] font-medium ${
                      customHint.tone === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : customHint.tone === 'warn'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {customHint.text}
                  </p>
                )}
                {errors.appointmentTime?.message && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.appointmentTime.message}</p>}
              </>
            ) : (
              <Select id="appointment-time" options={timeOptions} error={errors.appointmentTime?.message} {...register('appointmentTime')} />
            )}
          </div>

          <Select
            label="Visit Type"
            options={[
              { value: 'New', label: 'New Patient Visit' },
              { value: 'Follow-up', label: 'Follow-up Consultation' },
            ]}
            error={errors.visitType?.message}
            {...register('visitType')}
          />
        </div>

        {/* Reason for visit */}
        <Textarea
          label="Reason for Visit / Symptoms"
          placeholder="e.g. Severe fever, chest congestion, BP check"
          rows={2}
          error={errors.reasonForVisit?.message}
          {...register('reasonForVisit')}
        />
      </form>
    </Modal>
  );
};

export default AppointmentFormModal;
