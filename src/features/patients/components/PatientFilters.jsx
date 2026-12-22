import React from 'react';
import { Search, Download, Plus, RefreshCw, FileSpreadsheet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import PermissionGuard from '@/components/common/PermissionGuard';

export const PatientFilters = ({
  searchQuery,
  onSearchChange,
  genderFilter,
  onGenderChange,
  bloodGroupFilter,
  onBloodGroupChange,
  onResetFilters,
  onExportCSV,
  onExportExcel,
  onRegisterClick,
}) => {
  const genderOptions = [
    { value: 'all', label: 'All Genders' },
    { value: 'Male', label: 'Male' },
    { value: 'Female', label: 'Female' },
    { value: 'Other', label: 'Other' },
  ];

  const bloodGroupOptions = [
    { value: 'all', label: 'All Blood Groups' },
    { value: 'A+', label: 'A+' },
    { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' },
    { value: 'B-', label: 'B-' },
    { value: 'AB+', label: 'AB+' },
    { value: 'AB-', label: 'AB-' },
    { value: 'O+', label: 'O+' },
    { value: 'O-', label: 'O-' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        <div className="w-full sm:w-64">
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by ID (PAT-000001), Name, Mobile..."
            leftIcon={Search}
          />
        </div>

        <div className="w-36">
          <Select
            value={genderFilter}
            onChange={(e) => onGenderChange(e.target.value)}
            options={genderOptions}
            placeholder=""
          />
        </div>

        <div className="w-40">
          <Select
            value={bloodGroupFilter}
            onChange={(e) => onBloodGroupChange(e.target.value)}
            options={bloodGroupOptions}
            placeholder=""
          />
        </div>

        {(searchQuery || genderFilter !== 'all' || bloodGroupFilter !== 'all') && (
          <Button variant="ghost" size="sm" onClick={onResetFilters} leftIcon={RefreshCw}>
            Reset
          </Button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={onExportCSV} leftIcon={Download}>
          Export CSV
        </Button>
        <Button variant="outline" size="sm" onClick={onExportExcel} leftIcon={FileSpreadsheet}>
          Export Excel
        </Button>

        <PermissionGuard permission="patients.create">
          <Button size="sm" onClick={onRegisterClick} leftIcon={Plus}>
            Register New Patient
          </Button>
        </PermissionGuard>
      </div>
    </div>
  );
};

export default PatientFilters;
