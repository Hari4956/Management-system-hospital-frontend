import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Receipt, Save } from 'lucide-react';
import usePermission from '@/hooks/usePermission';
import { showToast } from '@/utils/toastUtility';
import useSettingsSection from '../hooks/useSettingsSection';
import SectionStatus from './SectionStatus';
import ToggleRow from './Toggle';

const DEFAULTS = { defaultGstPercent: 12, roundOff: true };

export const TaxSettingsPanel = () => {
  const { hasAnyPermission } = usePermission();
  const canEdit = hasAnyPermission(['settings.edit', 'settings.manage']);
  const { values, setField, isLoading, isSaving, loadError, reload, save } = useSettingsSection('tax', DEFAULTS);
  const disabled = !canEdit || isLoading || !!loadError;

  const handleSave = () => {
    const gst = Number(values.defaultGstPercent);
    if (!Number.isFinite(gst) || gst < 0 || gst > 28) {
      showToast.error('Default GST must be between 0 and 28%');
      return;
    }
    save('Tax settings saved', { defaultGstPercent: gst });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Receipt className="w-4 h-4 text-primary-600" />
          GST & Tax Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SectionStatus isLoading={isLoading} loadError={loadError} onRetry={reload} />
        <Input
          label="Default GST Percentage (%)"
          type="number"
          step="0.5"
          min="0"
          max="28"
          disabled={disabled}
          value={values.defaultGstPercent ?? ''}
          onChange={(e) => setField('defaultGstPercent', e.target.value)}
        />

        <ToggleRow
          label="Round Off Invoice Totals"
          description="Automatically round grand total to nearest whole number"
          checked={values.roundOff}
          disabled={disabled}
          onChange={(v) => setField('roundOff', v)}
        />

        {canEdit && (
          <div className="flex justify-end">
            <Button size="sm" onClick={handleSave} isLoading={isSaving} isDisabled={disabled} leftIcon={Save}>
              Save Tax Settings
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TaxSettingsPanel;
