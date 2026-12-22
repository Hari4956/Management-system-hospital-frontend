import API from '@/services/api';

export const scheduleService = {
  /** Duty board + week grid for all doctors. start = YYYY-MM-DD */
  getOverview: (start, days = 7) => API.get('/doctor-schedules', { params: { start, days } }),
  /** Slots for one doctor on a date, or (without doctorId) a summary of every doctor. */
  getAvailability: (date, doctorId) => API.get('/doctor-schedules/availability', { params: { date, ...(doctorId ? { doctorId } : {}) } }),
  getDoctorSchedule: (doctorId) => API.get(`/doctor-schedules/${doctorId}`),
  saveDoctorSchedule: (doctorId, payload) => API.put(`/doctor-schedules/${doctorId}`, payload),
  addLeave: (doctorId, payload) => API.post(`/doctor-schedules/${doctorId}/leaves`, payload),
  removeLeave: (doctorId, leaveId) => API.delete(`/doctor-schedules/${doctorId}/leaves/${leaveId}`),
};

export default scheduleService;
