import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { Building2, Save } from 'lucide-react';
import usePermission from '@/hooks/usePermission';
import useSettingsSection from '../hooks/useSettingsSection';
import SectionStatus from './SectionStatus';

const DEFAULTS = {
  hospitalName: '',
  address: '',
  phone: '',
  email: '',
  website: '',
  gstNumber: '',
  drugLicenseNumber: '',
  registrationNumber: '',
};

export const HospitalProfileForm = () => {
  const { hasAnyPermission } = usePermission();
  const canEdit = hasAnyPermission(['settings.edit', 'settings.manage']);
  const { values: profile, setField, isLoading, isSaving, loadError, reload, save } = useSettingsSection(
    'hospital',
    DEFAULTS
  );

  const handleSave = () => save('Hospital profile updated');
  const disabled = !canEdit || isLoading || !!loadError;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary-600" />
          Hospital Profile & Registration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SectionStatus isLoading={isLoading} loadError={loadError} onRetry={reload} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Hospital Name *" value={profile.hospitalName || ''} disabled={disabled} onChange={(e) => setField('hospitalName', e.target.value)} />
          <Input label="Phone Number" value={profile.phone || ''} disabled={disabled} onChange={(e) => setField('phone', e.target.value)} />
          <Input label="Email Address" type="email" value={profile.email || ''} disabled={disabled} onChange={(e) => setField('email', e.target.value)} />
          <Input label="Website" value={profile.website || ''} disabled={disabled} onChange={(e) => setField('website', e.target.value)} />
          <Input label="GST Number (GSTIN)" value={profile.gstNumber || ''} disabled={disabled} onChange={(e) => setField('gstNumber', e.target.value)} />
          <Input label="Drug License Number" value={profile.drugLicenseNumber || ''} disabled={disabled} onChange={(e) => setField('drugLicenseNumber', e.target.value)} />
          <Input label="Registration Number" value={profile.registrationNumber || ''} disabled={disabled} onChange={(e) => setField('registrationNumber', e.target.value)} />
        </div>
        <Textarea label="Hospital Address" rows={2} value={profile.address || ''} disabled={disabled} onChange={(e) => setField('address', e.target.value)} />
        {canEdit && (
          <div className="flex justify-end">
            <Button size="sm" onClick={handleSave} isLoading={isSaving} isDisabled={disabled || !profile.hospitalName?.trim()} leftIcon={Save}>
              Save Hospital Profile
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default HospitalProfileForm;
