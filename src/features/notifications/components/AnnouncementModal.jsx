import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import userService from '@/features/users/services/userService';
import { getErrorMessage } from '@/utils/apiHelper';
import { showToast } from '@/utils/toastUtility';
import notificationService from '../services/notificationService';
import { SEVERITIES, SEVERITY_LABELS } from '../utils/notificationUi';

const FALLBACK_ROLES = ['Admin', 'Doctor', 'Pharmacist', 'Receptionist'];
const LINK_RE = /^\/[A-Za-z0-9\-._~/?=&%#]*$/;
const EMPTY = { title: '', message: '', severity: 'info', link: '', expiresInDays: '14', audienceRoles: [] };

const validate = (f) => {
  const e = {};
  if (!f.title.trim()) e.title = 'Title is required';
  else if (f.title.trim().length > 150) e.title = 'Keep the title under 150 characters';
  if (!f.message.trim()) e.message = 'Message is required';
  else if (f.message.trim().length > 1000) e.message = 'Keep the message under 1000 characters';
  const link = f.link.trim();
  if (link && (!LINK_RE.test(link) || link.startsWith('//'))) e.link = "Use an in-app path starting with '/', e.g. /inventory";
  return e;
};

/** Admin announcement form (POST /notifications, requires notifications.manage). */
export const AnnouncementModal = ({ isOpen, onClose, onCreated }) => {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [roles, setRoles] = useState(FALLBACK_ROLES);

  useEffect(() => {
    if (!isOpen) return undefined;
    setForm(EMPTY);
    setErrors({});
    let cancelled = false;
    userService
      .getRoles()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : res?.data?.roles || [];
        const names = list.map((r) => r.roleName).filter(Boolean);
        if (!cancelled && names.length) setRoles(names);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleRole = (role) =>
    set('audienceRoles', form.audienceRoles.includes(role) ? form.audienceRoles.filter((r) => r !== role) : [...form.audienceRoles, role]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSubmitting(true);
    try {
      await notificationService.createAnnouncement({
        title: form.title.trim(),
        message: form.message.trim(),
        severity: form.severity,
        link: form.link.trim(),
        audienceRoles: form.audienceRoles,
        expiresInDays: Number(form.expiresInDays),
      });
      showToast.success('Announcement published');
      onCreated?.();
      onClose();
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') setErrors(serverErrors);
      showToast.error(getErrorMessage(err, 'Failed to publish announcement'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      icon={Megaphone}
      isOpen={isOpen}
      onClose={submitting ? () => {} : onClose}
      title="New announcement"
      subtitle="Broadcast a message to everyone or to selected roles"
      maxWidth="max-w-xl"
      allowMaximize={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose} isDisabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} isLoading={submitting} leftIcon={Megaphone}>
            Publish
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Title"
          id="announcement-title"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          error={errors.title}
          maxLength={150}
          placeholder="e.g. Pharmacy stock audit on Saturday"
          autoFocus
        />
        <Textarea
          label="Message"
          id="announcement-message"
          value={form.message}
          onChange={(e) => set('message', e.target.value)}
          error={errors.message}
          helperText={`${form.message.length}/1000`}
          maxLength={1000}
          rows={4}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Severity"
            id="announcement-severity"
            value={form.severity}
            onChange={(e) => set('severity', e.target.value)}
            options={SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))}
            placeholder=""
            error={errors.severity}
          />
          <Select
            label="Visible for"
            id="announcement-expiry"
            value={form.expiresInDays}
            onChange={(e) => set('expiresInDays', e.target.value)}
            options={[
              { value: '1', label: '1 day' },
              { value: '7', label: '7 days' },
              { value: '14', label: '14 days' },
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
            ]}
            placeholder=""
            error={errors.expiresInDays}
          />
        </div>
        <Input
          label="Link (optional)"
          id="announcement-link"
          value={form.link}
          onChange={(e) => set('link', e.target.value)}
          error={errors.link}
          placeholder="/appointments"
          helperText="In-app page opened when the notification is clicked"
        />
        <fieldset>
          <legend className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Audience</legend>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => {
              const checked = form.audienceRoles.includes(role);
              return (
                <label
                  key={role}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    checked
                      ? 'border-primary-500 bg-primary-50 text-primary-700 dark:border-primary-500 dark:bg-primary-950/50 dark:text-primary-300'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <input type="checkbox" className="accent-primary-600" checked={checked} onChange={() => toggleRole(role)} />
                  {role}
                </label>
              );
            })}
          </div>
          <p className={`mt-1.5 text-xs ${errors.audienceRoles ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
            {errors.audienceRoles || (form.audienceRoles.length ? `Only ${form.audienceRoles.join(', ')} will see this.` : 'No role selected: everyone will see this.')}
          </p>
        </fieldset>
      </form>
    </Modal>
  );
};

export default AnnouncementModal;
