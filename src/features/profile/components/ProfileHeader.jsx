import React from 'react';
import { BadgeCheck, Building2, CalendarDays, Clock, IdCard, Pencil, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/utils/dateFormatter';
import { ProfileAvatar } from './ProfileAvatar';
import { timeAgo } from '../profileUtils';

const Meta = ({ icon: Icon, children, title }) => (
  <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400" title={title}>
    <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
    {children}
  </span>
);

export const ProfileHeader = ({ profile, completeness, onEdit }) => {
  const active = String(profile.status || '').toLowerCase() === 'active';
  const roleName = profile.role?.roleName || 'User';

  return (
    <Card className="overflow-hidden hover:shadow-sm">
      {/* gradient banner */}
      <div className="relative h-24 sm:h-28 bg-gradient-to-r from-primary-600 via-primary-700 to-accent-700 dark:from-primary-900 dark:via-slate-900 dark:to-accent-950">
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="absolute -bottom-16 -right-10 w-56 h-56 rounded-full bg-accent-400/30 blur-3xl" />
      </div>

      <div className="px-5 sm:px-6 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5">
          <ProfileAvatar name={profile.name} photo={profile.profilePhoto} size="lg" className="relative z-10 -mt-12" />

          <div className="flex-1 min-w-0 sm:pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 truncate" data-testid="profile-name">
                {profile.name}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-accent-50 text-accent-700 border border-accent-200 dark:bg-accent-950/60 dark:text-accent-300 dark:border-accent-800">
                <ShieldCheck className="w-3.5 h-3.5" />
                {roleName}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                {active ? 'Active' : profile.status || 'Inactive'}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {[profile.designation, profile.specialization].filter(Boolean).join(' · ') || profile.email}
            </p>
          </div>

          <div className="sm:pt-3">
            <Button variant="outline" size="sm" leftIcon={Pencil} onClick={onEdit}>
              Edit profile
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <Meta icon={IdCard}>{profile.employeeId || 'No employee ID'}</Meta>
          <Meta icon={Building2}>{profile.department || 'No department'}</Meta>
          <Meta icon={Clock} title={profile.lastLogin ? formatDate(profile.lastLogin, 'datetime') : undefined}>
            {profile.lastLogin ? `Last login ${timeAgo(profile.lastLogin)}` : 'No login recorded'}
          </Meta>
          <Meta icon={CalendarDays}>Member since {formatDate(profile.createdAt, 'long')}</Meta>
          <Meta icon={BadgeCheck}>
            <span className="inline-flex items-center gap-2">
              Profile {completeness.percent}% complete
              <span className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                <span className="block h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500" style={{ width: `${completeness.percent}%` }} />
              </span>
            </span>
          </Meta>
        </div>
      </div>
    </Card>
  );
};

export default ProfileHeader;
