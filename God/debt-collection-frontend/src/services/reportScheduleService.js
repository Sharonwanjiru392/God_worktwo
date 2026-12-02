import api from './api';
export const getReportSchedules = async () => (await api.get('/report-schedules')).data;
export const createReportSchedule = async (payload) => (await api.post('/report-schedules', payload)).data;
export const deleteReportSchedule = async (id) => (await api.delete(`/report-schedules/${id}`)).data;
export const updateReportSchedule = async (id, payload) => (await api.patch(`/report-schedules/${id}`, payload)).data;
export const getReportRuns = async () => (await api.get('/report-runs')).data;
