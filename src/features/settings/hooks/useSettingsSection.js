import { useState, useEffect, useCallback } from 'react';
import settingsService from '../services/settingsService';
import { showToast } from '@/utils/toastUtility';
import { getErrorMessage } from '@/utils/apiHelper';

/**
 * Load/save one settings section (hospital, tax, printer, numberSeries, preferences).
 * GET /settings -> data.sections[name]; PUT /settings with { [name]: values }.
 */
export const useSettingsSection = (name, defaults) => {
  const [values, setValues] = useState(defaults);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await settingsService.getSettings();
      const section = response?.data?.sections?.[name] || {};
      setValues({ ...defaults, ...section });
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load settings'));
    } finally {
      setIsLoading(false);
    }
    // defaults is a static object per panel
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (field, value) => setValues((prev) => ({ ...prev, [field]: value }));

  /** Returns true on success. Shows its own toasts. */
  const save = async (successMessage = 'Settings saved', overrides = null) => {
    const payload = overrides ? { ...values, ...overrides } : values;
    setIsSaving(true);
    try {
      const response = await settingsService.updateSettings({ [name]: payload });
      if (!response?.success) throw new Error(response?.message || 'Failed to save settings');
      const saved = response.data?.sections?.[name];
      setValues((prev) => ({ ...prev, ...payload, ...(saved || {}) }));
      showToast.success(successMessage);
      return true;
    } catch (error) {
      showToast.error(getErrorMessage(error, 'Failed to save settings'));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return { values, setField, setValues, isLoading, isSaving, loadError, reload: load, save };
};

export default useSettingsSection;
