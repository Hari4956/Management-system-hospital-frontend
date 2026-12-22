import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Stethoscope,
  Clock,
  CheckCircle2,
  Calendar,
  Edit2,
  Printer,
  Play,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import consultationService from '@/features/consultations/services/consultationService';
import appointmentService from '@/features/appointments/services/appointmentService';
import ConsultationFormModal from '@/features/consultations/components/ConsultationFormModal';
import PrintPrescriptionModal from '@/features/consultations/components/PrintPrescriptionModal';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

const getPatientName = (patient) => {
  if (!patient) return '—';
  if (patient.fullName) return patient.fullName;
  const name = `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
  return name || '—';
};

const LIVE_QUEUE_STATUSES = ['Waiting', 'In Consultation'];

export const ConsultationsPage = () => {
  const { role } = useAuth();
  const [consultations, setConsultations] = useState([]);
  const [doctorQueue, setDoctorQueue] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  const [selectedAppointmentForForm, setSelectedAppointmentForForm] = useState(null);
  const [selectedConsultationForEdit, setSelectedConsultationForEdit] = useState(null);
  const [selectedConsultationForPrint, setSelectedConsultationForPrint] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [queueError, setQueueError] = useState(null);
  const [listError, setListError] = useState(null);
  const listRequestId = useRef(0);

  // Fetch Doctor's Live Patient Queue for Today
  const fetchQueue = useCallback(async () => {
    setQueueError(null);
    try {
      const response = await consultationService.getDoctorQueue();
      setDoctorQueue(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      setDoctorQueue([]);
      setQueueError(getErrorMessage(error, 'Failed to load patient queue'));
    }
  }, []);

  // Fetch Completed Consultations History (ignores stale responses)
  const fetchConsultations = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setIsLoading(true);
    setListError(null);
    try {
      const response = await consultationService.getConsultations({
        page: pagination.page,
        limit: pagination.limit,
      });
      if (requestId !== listRequestId.current) return;
      setConsultations(Array.isArray(response?.data) ? response.data : []);
      if (response?.meta) {
        setPagination((prev) => ({
          ...prev,
          total: response.meta.total ?? 0,
          totalPages: response.meta.totalPages || 1,
        }));
      }
    } catch (error) {
      if (requestId !== listRequestId.current) return;
      setConsultations([]);
      setListError(getErrorMessage(error, 'Failed to load consultations'));
    } finally {
      if (requestId === listRequestId.current) setIsLoading(false);
    }
  }, [pagination.page, pagination.limit]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useEffect(() => {
    fetchConsultations();
  }, [fetchConsultations]);

  // Start Consultation Trigger
  const handleStartConsultation = async (apt) => {
    // Only patients still in the live queue can be seen. Finished visits (Completed,
    // Cancelled, No Show) cannot move back to "In Consultation" — the server rejects it.
    if (!LIVE_QUEUE_STATUSES.includes(apt.status)) {
      showToast.info(`This appointment is already ${apt.status}.`);
      fetchQueue();
      return;
    }
    if (apt.status !== 'In Consultation') {
      try {
        await appointmentService.updateStatus(apt._id, 'In Consultation');
      } catch (error) {
        showToast.error(getErrorMessage(error, 'Failed to start consultation'));
        return;
      }
      fetchQueue();
    }
    setSelectedAppointmentForForm(apt);
    setSelectedConsultationForEdit(null);
    setIsFormOpen(true);
  };

  // Load full consultation (with prescription medicines) for print/edit
  const loadConsultationDetails = async (id) => {
    const response = await consultationService.getConsultationById(id);
    const consultation = response?.data?.consultation || response?.data;
    const prescription = response?.data?.prescription || null;
    if (!consultation) throw new Error('Consultation not found');
    return { ...consultation, medicines: prescription?.medicines || [], prescription };
  };

  const handleOpenPrint = async (c) => {
    try {
      setSelectedConsultationForPrint(await loadConsultationDetails(c._id));
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to load prescription'));
    }
  };

  const handleOpenEdit = async (c) => {
    try {
      const details = await loadConsultationDetails(c._id);
      setSelectedConsultationForEdit(details);
      setSelectedAppointmentForForm(
        details.appointmentId && typeof details.appointmentId === 'object'
          ? { ...details.appointmentId, patientId: details.patientId }
          : { patientId: details.patientId }
      );
      setIsFormOpen(true);
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to load consultation'));
    }
  };

  // Submit Consultation Form
  const handleFormSubmit = async (formData) => {
    try {
      if (selectedConsultationForEdit) {
        const response = await consultationService.updateConsultation(selectedConsultationForEdit._id, formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to update consultation');
        showToast.success('Consultation updated successfully');
      } else {
        const response = await consultationService.createConsultation(formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to save consultation');
        showToast.success('Consultation saved & Rx generated');
        const created = response.data?.consultation || response.data;
        if (created?._id) {
          loadConsultationDetails(created._id)
            .then(setSelectedConsultationForPrint)
            .catch(() => setSelectedConsultationForPrint(response.data));
        }
      }
      setIsFormOpen(false);
      fetchQueue();
      fetchConsultations();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to save consultation'));
    }
  };

  const waitingQueue = doctorQueue.filter((a) => a.status === 'Waiting');
  const activeQueue = doctorQueue.filter((a) => a.status === 'In Consultation');
  const completedQueue = doctorQueue.filter((a) => a.status === 'Completed');
  // The live queue only shows patients who can still be seen: the one in the room first,
  // then waiting patients by token number. Finished visits only count in the stats above.
  const liveQueue = [...activeQueue, ...waitingQueue].sort((a, b) =>
    a.status === b.status ? (a.tokenNumber || 0) - (b.tokenNumber || 0) : a.status === 'In Consultation' ? -1 : 1
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Doctor Consultation & Prescription Module
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Conduct clinical examinations, record vital signs, issue Rx prescriptions, and prescribe lab tests
          </p>
        </div>
      </div>

      {/* Role Restriction Banner for Non-Doctors */}
      {role === 'Receptionist' && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <h4 className="font-bold">Doctor Role Restricted Section</h4>
            <p className="mt-0.5">Receptionists can view queue status in read-only mode. Creating consultations and issuing Rx prescriptions requires Doctor or Admin authorization.</p>
          </div>
        </div>
      )}

      {/* 4 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Patients Waiting in Queue</p>
              <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{waitingQueue.length}</h3>
            </div>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">In Consultation Now</p>
              <h3 className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">{activeQueue.length}</h3>
            </div>
            <div className="p-2.5 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-xl">
              <Stethoscope className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Completed in Today's Queue</p>
              <h3 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{completedQueue.length}</h3>
            </div>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Consultation Records</p>
              <h3 className="text-2xl font-extrabold text-primary-600 dark:text-primary-400 mt-1">{pagination.total}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Live Patient Queue Panel */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-extrabold">Today's Doctor Patient Queue</CardTitle>
              <CardDescription className="text-xs">Live queue waiting to be called into consultation room</CardDescription>
            </div>
            <Badge variant="warning">{liveQueue.length} in Queue</Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4">
          {queueError ? (
            <div className="p-8 text-center text-xs text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-60" />
              {queueError}
              <div className="mt-3">
                <Button size="sm" variant="outline" onClick={fetchQueue}>Retry</Button>
              </div>
            </div>
          ) : liveQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <Stethoscope className="w-8 h-8 text-slate-300 mx-auto mb-2 opacity-60" />
              No patients currently waiting in consultation queue for today.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {liveQueue.map((apt) => {
                const patient = apt.patientId && typeof apt.patientId === 'object' ? apt.patientId : null;
                const patientName = getPatientName(patient);
                const patientId = patient?.patientId || '—';

                return (
                  <div
                    key={apt._id}
                    className={`p-3.5 rounded-xl border transition-all space-y-2.5 ${
                      apt.status === 'In Consultation'
                        ? 'border-purple-300 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/30 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-primary-600 text-white font-black text-xs font-mono">
                          #{apt.tokenNumber}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{apt.appointmentTime}</span>
                      </div>
                      <Badge variant={apt.status === 'In Consultation' ? 'info' : 'warning'} dot>
                        {apt.status}
                      </Badge>
                    </div>

                    <div>
                      <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">{patientName}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {patientId} • {patient?.gender || '—'}, {patient?.age ?? '—'} Yrs • Blood: {patient?.bloodGroup || '—'}
                      </p>
                      {apt.reasonForVisit && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 font-medium italic mt-1 truncate">
                          "{apt.reasonForVisit}"
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-mono">{apt.appointmentId}</span>

                      <PermissionGuard
                        permission="consultations.create"
                        fallback={
                          <span className="text-[10px] text-slate-400 opacity-50 cursor-not-allowed">Doctor Access Only</span>
                        }
                      >
                        <Button
                          size="sm"
                          onClick={() => handleStartConsultation(apt)}
                          leftIcon={Play}
                          className={apt.status === 'In Consultation' ? 'bg-purple-600 hover:bg-purple-500' : ''}
                        >
                          {apt.status === 'In Consultation' ? 'Continue Consultation' : 'Start Consultation'}
                        </Button>
                      </PermissionGuard>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Completed Consultation History Table */}
      <Card>
        <CardHeader className="p-4 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-base font-extrabold">Completed Consultations & Rx Records</CardTitle>
          <CardDescription className="text-xs">Archive of conducted examinations and prescribed medicines</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Patient ID</th>
                  <th className="px-4 py-3">Patient Name</th>
                  <th className="px-4 py-3">Appointment Time</th>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Diagnosis</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && consultations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading consultations...</td>
                  </tr>
                )}
                {!isLoading && listError && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-rose-600 dark:text-rose-400">{listError}</td>
                  </tr>
                )}
                {!isLoading && !listError && consultations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">No consultation records found.</td>
                  </tr>
                )}
                {consultations.map((c) => {
                  const patient = c.patientId && typeof c.patientId === 'object' ? c.patientId : null;
                  const patientName = getPatientName(patient);
                  const pId = patient?.patientId || '—';
                  const apt = c.appointmentId && typeof c.appointmentId === 'object' ? c.appointmentId : null;
                  const tokenNum = apt?.tokenNumber ?? '—';
                  const aptTime = apt?.appointmentTime || '—';

                  return (
                    <tr key={c._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-primary-600 dark:text-primary-400">
                        {pId}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                        {patientName}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{aptTime}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-200">
                          #{tokenNum}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200 max-w-xs truncate">
                        {c.diagnosis || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="success" dot>
                          {c.status || 'Completed'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* Print Rx Prescription */}
                          <PermissionGuard permission="prescriptions.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => handleOpenPrint(c)}
                              title="Print Rx Prescription"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Edit Consultation */}
                          <PermissionGuard permission="consultations.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => handleOpenEdit(c)}
                              title="Edit Consultation"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>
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

      {/* Consultation Drawer / Form Modal */}
      <ConsultationFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
        patientData={selectedAppointmentForForm?.patientId}
        appointmentData={selectedAppointmentForForm}
        initialConsultation={selectedConsultationForEdit}
      />

      {/* Printable Rx Prescription Document Modal */}
      <PrintPrescriptionModal
        isOpen={!!selectedConsultationForPrint}
        onClose={() => setSelectedConsultationForPrint(null)}
        consultationData={selectedConsultationForPrint}
      />
    </div>
  );
};

export default ConsultationsPage;
