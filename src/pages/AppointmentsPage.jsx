import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Printer,
  Play,
  ArrowUpDown,
  Lock,
  Stethoscope,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import userService from '@/features/users/services/userService';
import appointmentService from '@/features/appointments/services/appointmentService';
import AppointmentFilters from '@/features/appointments/components/AppointmentFilters';
import AppointmentFormModal from '@/features/appointments/components/AppointmentFormModal';
import TokenQueueWidget from '@/features/appointments/components/TokenQueueWidget';
import PrintTokenModal from '@/features/appointments/components/PrintTokenModal';
import { PatientHistoryModal } from '@/features/patients/components/PatientHistoryModal';
import DoctorHistoryModal from '@/features/users/components/DoctorHistoryModal';
import usePermission from '@/hooks/usePermission';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';
import { todayIso } from '@/utils/localDate';

export const AppointmentsPage = () => {
  const { role } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  const todayStr = todayIso();

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState(todayStr);
  const [sortBy, setSortBy] = useState('tokenNumber');
  const [sortOrder, setSortOrder] = useState('asc');

  // Modals & Token state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedAptForEdit, setSelectedAptForEdit] = useState(null);
  const [selectedAptForPrint, setSelectedAptForPrint] = useState(null);
  const [selectedAptForCancel, setSelectedAptForCancel] = useState(null);
  const [historyPatient, setHistoryPatient] = useState(null);
  const [historyDoctor, setHistoryDoctor] = useState(null);
  const { hasPermission } = usePermission();
  const canViewPatientHistory = hasPermission('patients.view');
  const [errorWarning, setErrorWarning] = useState(null);

  // Token Queue Data
  const [tokenQueueData, setTokenQueueData] = useState(null);

  // Debounced search term
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Reset to page 1 whenever filters/search/sort change
  useEffect(() => {
    setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
  }, [debouncedSearch, doctorFilter, statusFilter, priorityFilter, dateFilter, sortBy, sortOrder]);

  const [listError, setListError] = useState(null);
  const listRequestId = useRef(0);

  // Fetch Doctors for selector
  useEffect(() => {
    let cancelled = false;
    const fetchDoctors = async () => {
      try {
        const response = await userService.getDoctors();
        const list = response?.data?.doctors || (Array.isArray(response?.data) ? response.data : []);
        if (!cancelled) setDoctors(list);
      } catch (error) {
        if (!cancelled) {
          setDoctors([]);
          showToast.error(getErrorMessage(error, 'Failed to load doctors'));
        }
      }
    };
    fetchDoctors();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch Appointments (ignores stale responses)
  const fetchAppointments = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setIsLoading(true);
    setListError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (doctorFilter !== 'all') params.doctorId = doctorFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (dateFilter) params.date = dateFilter;

      const response = await appointmentService.getAppointments(params);
      if (requestId !== listRequestId.current) return;
      setAppointments(Array.isArray(response?.data) ? response.data : []);
      if (response?.meta) {
        setPagination((prev) => ({
          ...prev,
          total: response.meta.total ?? 0,
          totalPages: response.meta.totalPages || 1,
        }));
      }
    } catch (error) {
      if (requestId !== listRequestId.current) return;
      setAppointments([]);
      setListError(getErrorMessage(error, 'Failed to load appointments'));
    } finally {
      if (requestId === listRequestId.current) setIsLoading(false);
    }
  }, [debouncedSearch, doctorFilter, statusFilter, priorityFilter, dateFilter, pagination.page, pagination.limit, sortBy, sortOrder]);

  // Fetch Token Queue Data
  const fetchTokenQueue = useCallback(async () => {
    try {
      const params = {};
      if (doctorFilter !== 'all') params.doctorId = doctorFilter;
      if (dateFilter) params.date = dateFilter;
      const response = await appointmentService.getCurrentToken(params);
      setTokenQueueData(response?.data || null);
    } catch {
      setTokenQueueData(null);
    }
  }, [doctorFilter, dateFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    fetchTokenQueue();
  }, [fetchTokenQueue]);

  const refreshAll = () => {
    fetchAppointments();
    fetchTokenQueue();
  };

  // Form Submit Handler
  const handleFormSubmit = async (formData) => {
    setErrorWarning(null);
    try {
      if (selectedAptForEdit) {
        const response = await appointmentService.updateAppointment(selectedAptForEdit._id, formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to update appointment');
        showToast.success('Appointment updated');
      } else {
        const response = await appointmentService.createAppointment(formData);
        if (!response?.success) throw new Error(response?.message || 'Failed to create appointment');
        showToast.success(
          response.data?.tokenNumber != null
            ? `Appointment created (Token #${response.data.tokenNumber})`
            : 'Appointment created'
        );
      }
      setIsFormOpen(false);
      setSelectedAptForEdit(null);
      refreshAll();
    } catch (error) {
      const msg = getErrorMessage(error, 'Failed to save appointment');
      setErrorWarning(msg);
      showToast.error(msg);
    }
  };

  // Status Change Handler
  const handleStatusChange = async (aptId, nextStatus) => {
    try {
      const response = await appointmentService.updateStatus(aptId, nextStatus);
      if (!response?.success) throw new Error(response?.message || 'Failed to update status');
      showToast.success(`Appointment status updated to ${nextStatus}`);
      refreshAll();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to update appointment status'));
    }
  };

  // Token queues are per doctor (each doctor has their own token numbers), so the server
  // needs a doctorId. In "All Doctors (Combined Queue)" mode we act on the doctor of the
  // relevant appointment: the next waiting patient for "Call Next", the patient currently
  // being called for "Recall".
  const doctorIdOf = (apt) => {
    const d = apt?.doctorId;
    return d ? String(d._id || d) : undefined;
  };

  const resolveQueueDoctorId = (action) => {
    if (doctorFilter !== 'all') return doctorFilter;
    if (action === 'next') return doctorIdOf(tokenQueueData?.waitingQueue?.[0]);
    return doctorIdOf(tokenQueueData?.activeAppointment);
  };

  // Call Next Token Action
  const handleCallNextToken = async () => {
    const docId = resolveQueueDoctorId('next');
    if (!docId) {
      showToast.info('No waiting patients in the queue');
      return;
    }
    setTokenLoading(true);
    try {
      const response = await appointmentService.callNextToken(docId);
      if (!response?.success) throw new Error(response?.message || 'Failed to call next token');
      if (response.data?.nextToken) {
        showToast.success(`Calling Token #${response.data.nextToken}`);
      } else {
        showToast.info('No more waiting patients in queue');
      }
      refreshAll();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to call next token'));
    } finally {
      setTokenLoading(false);
    }
  };

  // Recall Token Action
  const handleRecallToken = async () => {
    const docId = resolveQueueDoctorId('recall');
    if (!docId) {
      showToast.info('No patient is currently being called');
      return;
    }
    try {
      const response = await appointmentService.recallToken(docId);
      if (!response?.success) throw new Error(response?.message || 'Failed to recall token');
      showToast.success(response.message || `Recalling Token #${response.data?.recalledToken ?? ''}`);
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to recall token'));
    }
  };

  // Skip Patient Action
  const handleSkipToken = async () => {
    if (!tokenQueueData?.activeAppointment) return;
    handleStatusChange(tokenQueueData.activeAppointment._id, 'No Show');
  };

  // Cancel Appointment Confirmation
  const [isCancelling, setIsCancelling] = useState(false);
  const handleCancelConfirm = async () => {
    if (!selectedAptForCancel || isCancelling) return;
    setIsCancelling(true);
    try {
      const response = await appointmentService.cancelAppointment(selectedAptForCancel._id);
      if (!response?.success) throw new Error(response?.message || 'Failed to cancel appointment');
      showToast.success('Appointment cancelled');
      setSelectedAptForCancel(null);
      refreshAll();
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to cancel appointment'));
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSort = (field) => {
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
              Appointment & Token Management
            </h2>
            <Badge variant="info" dot>{role} Access</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage daily consultation schedules, auto-assign queue tokens, and drive patient queue flow
          </p>
        </div>
      </div>

      {/* 5 KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Total (Filtered)</p>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">{pagination.total}</h3>
            </div>
            <div className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
              <CalendarIcon className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Patients Waiting</p>
              <h3 className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {appointments.filter((a) => a.status === 'Waiting').length}
              </h3>
            </div>
            <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">In Consultation</p>
              <h3 className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
                {appointments.filter((a) => a.status === 'In Consultation').length}
              </h3>
            </div>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-lg">
              <Stethoscope className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Completed Today</p>
              <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {appointments.filter((a) => a.status === 'Completed').length}
              </h3>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Cancelled Today</p>
              <h3 className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {appointments.filter((a) => a.status === 'Cancelled').length}
              </h3>
            </div>
            <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Doctor Token Queue Controller Widget */}
      <TokenQueueWidget
        tokenData={tokenQueueData}
        doctors={doctors}
        selectedDoctorId={doctorFilter}
        onDoctorChange={setDoctorFilter}
        onCallNext={handleCallNextToken}
        onRecall={handleRecallToken}
        onSkip={handleSkipToken}
        isLoading={tokenLoading}
      />

      {/* Filter Panel */}
      <AppointmentFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        doctorFilter={doctorFilter}
        onDoctorChange={setDoctorFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        dateFilter={dateFilter}
        onDateChange={setDateFilter}
        onResetFilters={() => {
          setSearchQuery('');
          setDoctorFilter('all');
          setStatusFilter('all');
          setPriorityFilter('all');
          setDateFilter(todayStr);
        }}
        onNewAppointmentClick={() => {
          setSelectedAptForEdit(null);
          setErrorWarning(null);
          setIsFormOpen(true);
        }}
        doctors={doctors}
      />

      {/* Appointment Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('tokenNumber')}>
                    <div className="flex items-center gap-1">
                      <span>Token</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">APT ID</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Visit Type</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && appointments.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-500">Loading appointments...</td>
                  </tr>
                )}
                {!isLoading && listError && (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-rose-600 dark:text-rose-400">{listError}</td>
                  </tr>
                )}
                {!isLoading && !listError && appointments.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-slate-500">No appointments found.</td>
                  </tr>
                )}
                {appointments.map((apt) => {
                  const patient = apt.patientId && typeof apt.patientId === 'object' ? apt.patientId : null;
                  const patientName =
                    patient?.fullName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || '—';
                  const doctorName = (apt.doctorId && typeof apt.doctorId === 'object' && apt.doctorId.name) || '—';

                  const priorityColors = {
                    Normal: 'info',
                    Urgent: 'warning',
                    Emergency: 'danger',
                  };

                  const statusColors = {
                    Waiting: 'warning',
                    'In Consultation': 'info',
                    Completed: 'success',
                    Cancelled: 'danger',
                    'No Show': 'default',
                  };

                  return (
                    <tr key={apt._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-1 rounded-full bg-primary-600 text-white font-black text-xs shadow-xs">
                          #{apt.tokenNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {apt.appointmentId}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                        {patient && canViewPatientHistory ? (
                          <button
                            type="button"
                            onClick={() => setHistoryPatient(patient)}
                            className="font-bold text-left hover:text-primary-700 dark:hover:text-primary-300 hover:underline cursor-pointer"
                            title="Open visit history"
                          >
                            {patientName}
                          </button>
                        ) : (
                          patientName
                        )}
                        {apt.patientId && typeof apt.patientId === 'object' && (
                          <span className="text-[10px] text-slate-400 font-mono block font-normal">
                            {apt.patientId.patientId || '—'} • {apt.patientId.phone || '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        {apt.doctorId && typeof apt.doctorId === 'object' && apt.doctorId._id ? (
                          <button
                            type="button"
                            onClick={() => setHistoryDoctor(apt.doctorId)}
                            className="font-semibold text-left hover:text-primary-700 dark:hover:text-primary-300 hover:underline cursor-pointer"
                            title="Open doctor history"
                          >
                            {doctorName}
                          </button>
                        ) : (
                          doctorName
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{apt.department || '—'}</td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300 font-bold">
                        {apt.appointmentTime}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-300">{apt.visitType}</td>
                      <td className="px-4 py-3">
                        <Badge variant={priorityColors[apt.priority] || 'info'}>{apt.priority}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusColors[apt.status] || 'default'} dot>
                          {apt.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* Print Token Slip */}
                          <PermissionGuard permission="appointments.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => setSelectedAptForPrint(apt)}
                              title="Print Token Slip"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Quick Workflow Status Transitions */}
                          <PermissionGuard permission="appointments.edit">
                            {apt.status === 'Waiting' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 text-purple-600 hover:text-purple-800"
                                onClick={() => handleStatusChange(apt._id, 'In Consultation')}
                                title="Start Consultation"
                              >
                                <Play className="w-4 h-4" />
                              </Button>
                            )}
                            {apt.status === 'In Consultation' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 text-emerald-600 hover:text-emerald-800"
                                onClick={() => handleStatusChange(apt._id, 'Completed')}
                                title="Mark Consultation Completed"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </Button>
                            )}
                          </PermissionGuard>

                          {/* Edit Appointment */}
                          <PermissionGuard permission="appointments.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => {
                                setSelectedAptForEdit(apt);
                                setErrorWarning(null);
                                setIsFormOpen(true);
                              }}
                              title="Edit Appointment"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Cancel Appointment */}
                          <PermissionGuard
                            permission="appointments.delete"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires appointments.delete permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedAptForCancel(apt)}
                              title="Cancel Appointment"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Appointment Form Modal (Schedule / Edit) */}
      <AppointmentFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setErrorWarning(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={selectedAptForEdit}
        doctors={doctors}
        errorWarning={errorWarning}
      />

      {/* Patient & doctor history */}
      <PatientHistoryModal isOpen={!!historyPatient} onClose={() => setHistoryPatient(null)} patient={historyPatient} />
      <DoctorHistoryModal isOpen={!!historyDoctor} onClose={() => setHistoryDoctor(null)} doctor={historyDoctor} />

      {/* Printable Queue Token Slip Modal */}
      <PrintTokenModal
        isOpen={!!selectedAptForPrint}
        onClose={() => setSelectedAptForPrint(null)}
        appointmentData={selectedAptForPrint}
      />

      {/* Confirmation Dialog for Cancel */}
      <ConfirmationDialog
        isOpen={!!selectedAptForCancel}
        onClose={() => setSelectedAptForCancel(null)}
        onConfirm={handleCancelConfirm}
        title={`Cancel Appointment - ${selectedAptForCancel?.appointmentId}`}
        message={`Cancel token #${selectedAptForCancel?.tokenNumber} for this patient? The patient will be removed from today's queue.`}
        isDanger
        isLoading={isCancelling}
        confirmLabel="Cancel Appointment"
        cancelLabel="Keep Appointment"
      />
    </div>
  );
};

export default AppointmentsPage;
