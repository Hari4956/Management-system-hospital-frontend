import API from '@/services/api';

/**
 * Notifications API (/api/v1/notifications). Every call resolves to the server
 * envelope `{ success, message, data, meta }` (see services/api.js).
 */
export const notificationService = {
  /** params: { status, type, severity, search, startDate, endDate, page, limit } */
  getNotifications: (params = {}) => API.get('/notifications', { params }),

  getUnreadCount: () => API.get('/notifications/unread-count'),

  markRead: (id) => API.patch(`/notifications/${id}/read`),

  markUnread: (id) => API.patch(`/notifications/${id}/unread`),

  /** Optional filters scope which notifications are marked (same keys as getNotifications). */
  markAllRead: (params = {}) => API.patch('/notifications/read-all', {}, { params }),

  /** Personal notifications are deleted; broadcasts are hidden for the current user only. */
  dismiss: (id) => API.delete(`/notifications/${id}`),

  /** Requires notifications.manage. body: { title, message, severity, audienceRoles, link, expiresInDays } */
  createAnnouncement: (body) => API.post('/notifications', body),
};

export default notificationService;
