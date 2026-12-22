import React from 'react';
import { useDispatch } from 'react-redux';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Settings, Save, Sun, Moon, Monitor } from 'lucide-react';
import usePermission from '@/hooks/usePermission';
import { setTheme as setAppTheme } from '@/store/slices/themeSlice';
import useSettingsSection from '../hooks/useSettingsSection';
import SectionStatus from './SectionStatus';

const DEFAULTS = {
  theme: 'Light',
  language: 'English',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
};

const themeOptions = [
  { id: 'Light', icon: Sun, label: 'Light Mode' },
  { id: 'Dark', icon: Moon, label: 'Dark Mode' },
  { id: 'System', icon: Monitor, label: 'Match System' },
];

export const ApplicationPreferences = () => {
  const dispatch = useDispatch();
  const { hasAnyPermission } = usePermission();
  const canEdit = hasAnyPermission(['settings.edit', 'settings.manage']);
  const { values, setField, isLoading, isSaving, loadError, reload, save } = useSettingsSection(
    'preferences',
    DEFAULTS
  );
  const disabled = !canEdit || isLoading || !!loadError;

  const handleSave = async () => {
    const ok = await save('Application preferences saved');
    if (ok && ['Light', 'Dark', 'System'].includes(values.theme)) {
      dispatch(setAppTheme(values.theme.toLowerCase()));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary-600" />
          Application Preferences
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SectionStatus isLoading={isLoading} loadError={loadError} onRetry={reload} />
        {/* Theme Switcher */}
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase font-bold text-slate-500">Default UI Theme</span>
          <div className="flex gap-2">
            {themeOptions.map((opt) => {
              const IconComp = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setField('theme', opt.id)}
                  className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    values.theme === opt.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <IconComp className="w-4 h-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Language"
            options={[{ value: 'English', label: 'English' }]}
            value={values.language}
            disabled={disabled}
            onChange={(e) => setField('language', e.target.value)}
          />

          <Select
            label="Date Format"
            options={[
              { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
              { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
              { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)' },
            ]}
            value={values.dateFormat}
            disabled={disabled}
            onChange={(e) => setField('dateFormat', e.target.value)}
          />

          <Select
            label="Time Format"
            options={[
              { value: '12h', label: '12-Hour (AM/PM)' },
              { value: '24h', label: '24-Hour' },
            ]}
            value={values.timeFormat}
            disabled={disabled}
            onChange={(e) => setField('timeFormat', e.target.value)}
          />

          <Select
            label="Currency"
            options={[
              { value: 'INR', label: 'INR (₹) Indian Rupee' },
              { value: 'USD', label: 'USD ($) US Dollar' },
            ]}
            value={values.currency}
            disabled={disabled}
            onChange={(e) => setField('currency', e.target.value)}
          />

          <Select
            label="Timezone"
            options={[
              { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST +05:30)' },
              { value: 'UTC', label: 'UTC +00:00' },
            ]}
            value={values.timezone}
            disabled={disabled}
            onChange={(e) => setField('timezone', e.target.value)}
          />
        </div>

        <p className="text-[11px] text-slate-400">
          Preferences are stored centrally. Your current session theme can also be toggled from the top bar.
        </p>

        {canEdit && (
          <div className="flex justify-end">
            <Button size="sm" onClick={handleSave} isLoading={isSaving} isDisabled={disabled} leftIcon={Save}>
              Save Preferences
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ApplicationPreferences;
