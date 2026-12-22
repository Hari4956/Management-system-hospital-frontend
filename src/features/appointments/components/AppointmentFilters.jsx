import React from 'react';
import { Search, Plus, RefreshCw, Calendar as CalendarIcon } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const AppointmentFilters = ({
  searchQuery,
  onSearchChange,
  doctorFilter,
  onDoctorChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  dateFilter,
  onDateChange,
  onResetFilters,
  onNewAppointmentClick,
  doctors = [],
}) => {
  const doctorOptions = [
    { value: 'all', label: 'All Doctors' },
    ...doctors.map((d) => ({ value: d._id, label: d.department ? `${d.name} (${d.department})` : d.name })),
  ];

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Waiting', label: 'Waiting Queue' },
    { value: 'In Consultation', label: 'In Consultation' },
    { value: 'Completed', label: 'Completed' },
    { value: 'Cancelled', label: 'Cancelled' },
    { value: 'No Show', label: 'No Show' },
  ];

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    { value: 'Normal', label: 'Normal' },
    { value: 'Urgent', label: 'Urgent' },
    { value: 'Emergency', label: 'Emergency' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-60">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Patient, Doctor, APT ID..."
            leftIcon={Search}
          />
        </div>

        <div className="w-40">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => onDateChange(e.target.value)}
            leftIcon={CalendarIcon}
          />
        </div>

        <div className="w-44">
          <Select
            value={doctorFilter}
            onChange={(e) => onDoctorChange(e.target.value)}
            options={doctorOptions}
            placeholder=""
          />
        </div>

        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            options={statusOptions}
            placeholder=""
          />
        </div>

        <div className="w-36">
          <Select
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value)}
            options={priorityOptions}
            placeholder=""
          />
        </div>

        {(searchQuery || doctorFilter !== 'all' || statusFilter !== 'all' || priorityFilter !== 'all' || dateFilter) && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* New Appointment Button */}
      <div className="flex items-center gap-2 shrink-0">
        <PermissionGuard permission="appointments.create">
          <Button size="sm" onClick={onNewAppointmentClick} leftIcon={Plus}>
            New Appointment
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default AppointmentFilters;
