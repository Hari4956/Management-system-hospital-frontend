import React from 'react';
import { Briefcase, ChevronRight, HeartPulse, Phone, Sparkles, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { formatDate } from '@/utils/dateFormatter';
import { isDoctorRole } from '../profileUtils';

const NotSet = ({ field, onEdit }) =>
  field ? (
    <button
      type="button"
      onClick={() => onEdit(field)}
      className="text-sm italic text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 underline decoration-dotted underline-offset-4 cursor-pointer"
    >
      Not set — add
    </button>
  ) : (
    <span className="text-sm italic text-slate-400 dark:text-slate-500">Not set</span>
  );

const Row = ({ label, value, field, onEdit, managed }) => (
  <div className="py-2.5 grid grid-cols-1 sm:grid-cols-[8.5rem_1fr] gap-0.5 sm:gap-4 border-b last:border-b-0 border-slate-100 dark:border-slate-800/70">
    <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:pt-0.5">{label}</dt>
    <dd className="min-w-0">
      {value ? (
        <span className="text-sm text-slate-900 dark:text-slate-100 break-words whitespace-pre-line">{value}</span>
      ) : (
        <NotSet field={managed ? null : field} onEdit={onEdit} />
      )}
    </dd>
  </div>
);

const Section = ({ icon: Icon, title, description, children }) => (
  <Card className="hover:shadow-sm">
    <CardHeader className="pb-0">
      <div className="flex items-center gap-2.5">
        <span className="p-1.5 rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
          <Icon className="w-4 h-4" />
        </span>
        <div>
          <CardTitle className="text-sm">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </div>
    </CardHeader>
    <CardContent className="pt-2">
      <dl>{children}</dl>
    </CardContent>
  </Card>
);

export const OverviewTab = ({ profile, completeness, onEditField }) => {
  const doctor = isDoctorRole(profile);
  const p = profile;
  const done = completeness.percent === 100;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      <div className="xl:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-5 content-start">
        <Section icon={User} title="Personal" description="About you">
          <Row label="Full name" value={p.name} field="name" onEdit={onEditField} />
          <Row label="Gender" value={p.gender} field="gender" onEdit={onEditField} />
          <Row label="Date of birth" value={p.dateOfBirth ? formatDate(p.dateOfBirth, 'long') : ''} field="dateOfBirth" onEdit={onEditField} />
          <Row label="Qualification" value={p.qualification} field="qualification" onEdit={onEditField} />
          <Row label="Bio" value={p.bio} field="bio" onEdit={onEditField} />
        </Section>

        <Section icon={Briefcase} title="Work" description="Managed by your administrator unless noted">
          <Row label="Employee ID" value={p.employeeId} managed />
          <Row label="Role" value={p.role?.roleName} managed />
          <Row label="Department" value={p.department} managed />
          <Row label="Designation" value={p.designation} managed />
          {doctor && <Row label="Specialization" value={p.specialization} field="specialization" onEdit={onEditField} />}
          {doctor && <Row label="Registration no." value={p.registrationNumber} field="registrationNumber" onEdit={onEditField} />}
        </Section>

        <Section icon={Phone} title="Contact" description="How the hospital reaches you">
          <Row label="Email" value={p.email} managed />
          <Row label="Phone" value={p.phone} field="phone" onEdit={onEditField} />
          <Row label="Address" value={p.address} field="address" onEdit={onEditField} />
        </Section>

        <Section icon={HeartPulse} title="Emergency contact" description="Used only in an emergency">
          <Row label="Name" value={p.emergencyContactName} field="emergencyContactName" onEdit={onEditField} />
          <Row label="Phone" value={p.emergencyContactPhone} field="emergencyContactPhone" onEdit={onEditField} />
        </Section>
      </div>

      {/* Completeness */}
      <Card className="hover:shadow-sm h-fit xl:sticky xl:top-4">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-950/60 dark:text-accent-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <CardTitle className="text-sm">Profile completeness</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100" data-testid="completeness">
                {completeness.percent}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {completeness.total - completeness.missing.length} of {completeness.total} details
              </span>
            </div>
            <div
              className="mt-2 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
              role="progressbar"
              aria-valuenow={completeness.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completeness"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-500"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
          </div>

          {done ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Your profile is complete. Nice work!</p>
          ) : (
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Add these to complete your profile:</p>
              <ul className="space-y-1">
                {completeness.missing.map((m) => (
                  <li key={m.key}>
                    <button
                      type="button"
                      onClick={() => onEditField(m.key)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-primary-50 hover:text-primary-700 dark:hover:bg-primary-950/40 dark:hover:text-primary-300 transition-colors cursor-pointer"
                    >
                      <span>{m.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default OverviewTab;
