import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Printer, Save } from 'lucide-react';
import usePermission from '@/hooks/usePermission';
import useSettingsSection from '../hooks/useSettingsSection';
import SectionStatus from './SectionStatus';
import ToggleRow from './Toggle';

const DEFAULTS = {
  defaultFormat: 'A4',
  invoiceTemplate: true,
  prescriptionTemplate: true,
  barcodePrinting: false,
  qrCodePrinting: false,
};

const TOGGLES = [
  { key: 'invoiceTemplate', label: 'Invoice Print Template' },
  { key: 'prescriptionTemplate', label: 'Prescription Print Template' },
  { key: 'barcodePrinting', label: 'Barcode Label Printing' },
  { key: 'qrCodePrinting', label: 'QR Code Label Printing' },
];

export const PrinterSettingsPanel = () => {
  const { hasAnyPermission } = usePermission();
  const canEdit = hasAnyPermission(['settings.edit', 'settings.manage']);
  const { values, setField, isLoading, isSaving, loadError, reload, save } = useSettingsSection('printer', DEFAULTS);
  const disabled = !canEdit || isLoading || !!loadError;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Printer className="w-4 h-4 text-primary-600" />
          Printer Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SectionStatus isLoading={isLoading} loadError={loadError} onRetry={reload} />
        <Select
          label="Default Printer Format"
          options={[
            { value: 'A4', label: 'A4 Standard Paper' },
            { value: '58mm Thermal', label: '58mm Thermal Receipt Printer' },
            { value: '80mm Thermal', label: '80mm Thermal Receipt Printer' },
          ]}
          value={values.defaultFormat}
          disabled={disabled}
          onChange={(e) => setField('defaultFormat', e.target.value)}
        />

        <div className="space-y-2">
          <span className="text-[10px] uppercase font-bold text-slate-500">Print Template Toggles</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TOGGLES.map((t) => (
              <ToggleRow
                key={t.key}
                label={t.label}
                checked={values[t.key]}
                disabled={disabled}
                onChange={(v) => setField(t.key, v)}
              />
            ))}
          </div>
        </div>

        {canEdit && (
          <div className="flex justify-end">
            <Button size="sm" onClick={() => save('Printer settings saved')} isLoading={isSaving} isDisabled={disabled} leftIcon={Save}>
              Save Printer Settings
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PrinterSettingsPanel;
