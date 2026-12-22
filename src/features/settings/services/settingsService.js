import API from '@/services/api';
import notificationService from '@/features/notifications/services/notificationService';

export const settingsService = {
  getSettings: async (params = {}) => {
    const response = await API.get('/settings', { params });
    return response;
  },

  updateSettings: async (settingsData) => {
    const response = await API.put('/settings', settingsData);
    return response;
  },

  getAuditLogs: async (params = {}) => {
    const response = await API.get('/audit-logs', { params });
    return response;
  },

  /** @deprecated use features/notifications/services/notificationService */
  getNotifications: (params = {}) => notificationService.getNotifications(params),

  /** @deprecated use features/notifications/services/notificationService */
  markNotificationRead: (id) => notificationService.markRead(id),

  createBackup: async () => {
    const response = await API.post('/backups');
    return response;
  },

  getBackupHistory: async () => {
    const response = await API.get('/backups/history');
    return response;
  },

  /** Destructive: server requires explicit { confirm: true }. */
  restoreBackup: async (backupId) => {
    const response = await API.post('/backups/restore', { backupId, confirm: true });
    return response;
  },
};

export default settingsService;
