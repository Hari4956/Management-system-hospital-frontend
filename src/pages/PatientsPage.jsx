import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  HeartPulse,
  Plus,
  Eye,
  Edit2,
  Trash2,
  Printer,
  Lock,
  ArrowUpDown,
  UserCheck,
  History,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import PermissionGuard from '@/components/common/PermissionGuard';
import useAuth from '@/hooks/useAuth';
import patientService from '@/features/patients/services/patientService';
import PatientFilters from '@/features/patients/components/PatientFilters';
import PatientFormModal from '@/features/patients/components/PatientFormModal';
import PatientDetailsModal from '@/features/patients/components/PatientDetailsModal';
import PatientCardModal from '@/features/patients/components/PatientCardModal';
import { PatientHistoryModal } from '@/features/patients/components/PatientHistoryModal';
import { showToast } from '@/utils/toastUtility';
import { formatDate } from '@/utils/dateFormatter';
import { getPatientName } from '@/features/patients/utils/patientHelpers';
import { useDebouncedValue, useLatestRequest, errorText, downloadCsv } from '@/features/patients/utils/listHelpers';
import { todayIso } from '@/utils/localDate';

export const PatientsPage = () => {
  const { role } = useAuth();
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [bloodGroupFilter, setBloodGroupFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedPatientForEdit, setSelectedPatientForEdit] = useState(null);
  const [selectedPatientForView, setSelectedPatientForView] = useState(null);
  const [selectedPatientForCard, setSelectedPatientForCard] = useState(null);
  const [selectedPatientForHistory, setSelectedPatientForHistory] = useState(null);
  const [selectedPatientForDelete, setSelectedPatientForDelete] = useState(null);

  // Duplicate Warning State
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [pendingFormData, setPendingFormData] = useState(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const listReq = useLatestRequest();

  const resetToFirstPage = () => setPagination((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));

  // Fetch Patients
  const fetchPatients = useCallback(async () => {
    const reqId = listReq.next();
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await patientService.getPatients({
        search: debouncedSearch.trim() || undefined,
        gender: genderFilter,
        bloodGroup: bloodGroupFilter,
        page: pagination.page,
        limit: pagination.limit,
        sortBy,
        sortOrder,
      });
      if (!listReq.isLatest(reqId)) return;

      if (response?.success) {
        setPatients(response.data || []);
        if (response.meta) {
          setPagination((prev) => ({
            ...prev,
            total: response.meta.total ?? 0,
            totalPages: response.meta.totalPages || 1,
          }));
        }
      } else {
        setPatients([]);
        setLoadError(response?.message || 'Failed to load patients');
      }
    } catch (error) {
      if (!listReq.isLatest(reqId)) return;
      const msg = errorText(error, 'Failed to load patients');
      setPatients([]);
      setPagination((prev) => ({ ...prev, total: 0, totalPages: 1 }));
      setLoadError(msg);
      showToast.error(msg);
    } finally {
      if (listReq.isLatest(reqId)) setIsLoading(false);
    }
  }, [debouncedSearch, genderFilter, bloodGroupFilter, pagination.page, pagination.limit, sortBy, sortOrder, listReq]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  // Form Submit Handler — the form stays open (with the user's input) on failure
  const handleFormSubmit = async (formData, force = false) => {
    setDuplicateWarning(null);
    try {
      let response;
      if (selectedPatientForEdit) {
        response = await patientService.updatePatient(selectedPatientForEdit._id, formData);
      } else {
        const payload = force ? { ...formData, forceCreate: true } : formData;
        response = await patientService.createPatient(payload);
      }
      if (!response?.success) {
        showToast.error(response?.message || 'Failed to save patient record');
        return;
      }
      showToast.success(
        selectedPatientForEdit
          ? 'Patient record updated'
          : `Patient registered${response.data?.patientId ? ` (ID: ${response.data.patientId})` : ''}`
      );
      setIsFormOpen(false);
      setSelectedPatientForEdit(null);
      setPendingFormData(null);
      fetchPatients();
    } catch (error) {
      const data = error?.response?.data;
      if (data?.isDuplicateWarning) {
        setDuplicateWarning(data.message);
        setPendingFormData(formData);
      } else {
        showToast.error(errorText(error, 'Failed to save patient record'));
      }
    }
  };

  // Force Submit Duplicate Override
  const handleForceSubmit = (formData) => {
    handleFormSubmit(formData || pendingFormData, true);
  };

  // Delete Handler
  const handleDeleteConfirm = async () => {
    if (!selectedPatientForDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await patientService.deletePatient(selectedPatientForDelete._id);
      if (response?.success) {
        showToast.success(response.message || 'Patient record deleted');
        setSelectedPatientForDelete(null);
        fetchPatients();
      } else {
        showToast.error(response?.message || 'Failed to delete patient');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to delete patient'));
    } finally {
      setIsDeleting(false);
    }
  };

  // CSV Export (current page)
  const handleExportCSV = () => {
    if (patients.length === 0) {
      showToast.info('No patients to export');
      return;
    }
    const headers = ['Patient ID', 'Full Name', 'Age', 'Gender', 'Blood Group', 'Phone', 'Email', 'Address', 'Status', 'Registered Date'];
    const rows = patients.map((p) => [
      p.patientId,
      getPatientName(p),
      p.age ?? '',
      p.gender || '',
      p.bloodGroup || '',
      p.phone || '',
      p.email || '',
      p.address || '',
      p.status || '',
      formatDate(p.createdAt, 'short'),
    ]);
    downloadCsv(`Patients_${todayIso()}.csv`, headers, rows);
    showToast.success(`Exported ${rows.length} patient(s) to CSV`);
  };

  const todayStr = new Date().toDateString();
  const registeredTodayOnPage = patients.filter((p) => p.createdAt && new Date(p.createdAt).toDateString() === todayStr).length;

  const handleExportExcel = () => {
    handleExportCSV();
  };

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
              Patient Management Module
            </h2>
            <Badge variant="info" dot>{role} Portal</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Register patient records, issue health cards, and maintain medical history profiles
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Matching Patients</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{pagination.total ?? patients.length}</h3>
            </div>
            <div className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Active (this page)</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {patients.filter((p) => p.status === 'Active').length}
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <UserCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Rare Blood Groups O-/AB- (this page)</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {patients.filter((p) => p.bloodGroup === 'O-' || p.bloodGroup === 'AB-').length}
              </h3>
            </div>
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-xl">
              <HeartPulse className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Registered Today (this page)</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{registeredTodayOnPage}</h3>
            </div>
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl">
              <Plus className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Panel */}
      <PatientFilters
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          resetToFirstPage();
        }}
        genderFilter={genderFilter}
        onGenderChange={(v) => {
          setGenderFilter(v);
          resetToFirstPage();
        }}
        bloodGroupFilter={bloodGroupFilter}
        onBloodGroupChange={(v) => {
          setBloodGroupFilter(v);
          resetToFirstPage();
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setGenderFilter('all');
          setBloodGroupFilter('all');
          resetToFirstPage();
        }}
        onExportCSV={handleExportCSV}
        onExportExcel={handleExportExcel}
        onRegisterClick={() => {
          setSelectedPatientForEdit(null);
          setDuplicateWarning(null);
          setIsFormOpen(true);
        }}
      />

      {/* Patient Table Card */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-t-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('patientId')}>
                    <div className="flex items-center gap-1">
                      <span>Patient ID</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('firstName')}>
                    <div className="flex items-center gap-1">
                      <span>Patient Name</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Gender</th>
                  <th className="px-4 py-3">Blood Group</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {isLoading && patients.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-400">Loading patients...</td>
                  </tr>
                )}
                {!isLoading && loadError && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-rose-600 font-semibold">
                      {loadError}{' '}
                      <button type="button" className="underline cursor-pointer" onClick={fetchPatients}>
                        Retry
                      </button>
                    </td>
                  </tr>
                )}
                {!isLoading && !loadError && patients.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-6 text-center text-slate-400">No patients found.</td>
                  </tr>
                )}
                {patients.map((p) => {
                  const fullName = getPatientName(p, '—');
                  return (
                    <tr key={p._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-primary-600 dark:text-primary-400">
                        {p.patientId}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">
                        {fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-medium">{p.age !== undefined && p.age !== null ? `${p.age} Yrs` : '—'}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{p.gender}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800">
                          {p.bloodGroup || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{p.phone}</td>
                      <td className="px-4 py-3 text-slate-500 text-[11px]">{formatDate(p.createdAt, 'short')}</td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === 'Active' ? 'success' : 'danger'} dot>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {/* View Record */}
                          <PermissionGuard permission="patients.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              onClick={() => setSelectedPatientForView(p)}
                              title="View Patient Record"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Visit history: appointments, consultations, prescriptions */}
                          <PermissionGuard permission="patients.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-700 hover:text-primary-900 dark:text-primary-300 dark:hover:text-primary-100"
                              onClick={() => setSelectedPatientForHistory(p)}
                              title="Visit history"
                              aria-label={`Visit history for ${p.firstName || 'patient'}`}
                            >
                              <History className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Print Health Card */}
                          <PermissionGuard permission="patients.view">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-primary-600 hover:text-primary-800"
                              onClick={() => setSelectedPatientForCard(p)}
                              title="Print Patient Card"
                            >
                              <Printer className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Edit Patient */}
                          <PermissionGuard permission="patients.edit">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-amber-600 hover:text-amber-800"
                              onClick={() => {
                                setSelectedPatientForEdit(p);
                                setDuplicateWarning(null);
                                setIsFormOpen(true);
                              }}
                              title="Edit Patient Record"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </PermissionGuard>

                          {/* Delete Patient */}
                          <PermissionGuard
                            permission="patients.delete"
                            fallback={
                              <span className="p-1 text-slate-400 opacity-40 cursor-not-allowed" title="Requires patients.delete permission">
                                <Lock className="w-4 h-4" />
                              </span>
                            }
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1 text-rose-600 hover:text-rose-800"
                              onClick={() => setSelectedPatientForDelete(p)}
                              title="Delete Patient Record"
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

      {/* Patient Form Modal (Create / Edit) */}
      {isFormOpen && (
      <PatientFormModal
        key={selectedPatientForEdit?._id || 'new'}
        isOpen
        onClose={() => {
          setIsFormOpen(false);
          setSelectedPatientForEdit(null);
          setDuplicateWarning(null);
          setPendingFormData(null);
        }}
        onSubmit={handleFormSubmit}
        onForceSubmit={handleForceSubmit}
        initialData={selectedPatientForEdit}
        duplicateWarning={duplicateWarning}
      />
      )}

      {/* Patient Details Tab Modal */}
      <PatientDetailsModal
        isOpen={!!selectedPatientForView}
        onClose={() => setSelectedPatientForView(null)}
        patientData={selectedPatientForView}
        onPrintCard={(p) => {
          setSelectedPatientForView(null);
          setSelectedPatientForCard(p);
        }}
      />

      {/* Patient Health ID Card Printable Modal */}
      <PatientHistoryModal
        isOpen={!!selectedPatientForHistory}
        onClose={() => setSelectedPatientForHistory(null)}
        patient={selectedPatientForHistory}
      />

      <PatientCardModal
        isOpen={!!selectedPatientForCard}
        onClose={() => setSelectedPatientForCard(null)}
        patientData={selectedPatientForCard}
      />

      {/* Confirmation Dialog for Deletion */}
      <ConfirmationDialog
        isOpen={!!selectedPatientForDelete}
        onClose={() => setSelectedPatientForDelete(null)}
        onConfirm={handleDeleteConfirm}
        title={`Delete Patient - ${getPatientName(selectedPatientForDelete)}`}
        message={`Are you sure you want to delete patient record ${selectedPatientForDelete?.patientId}? Patients with appointments, consultations or bills cannot be deleted.`}
        isDanger
        isLoading={isDeleting}
        confirmLabel="Delete Patient Record"
      />
    </div>
  );
};

export default PatientsPage;
