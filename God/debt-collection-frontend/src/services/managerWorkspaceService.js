import api from './api';

export const getManagerWorkspace = (params = {}) => api.get('/manager-workspace', { params });
export const getManagedAccountHistory = (id) => api.get(`/manager-workspace/accounts/${id}`);
export const logManagedAccountInteraction = (id, payload) => api.post(`/manager-workspace/accounts/${id}/interactions`, payload);
export const recordManagedAccountPayment = (id, payload) => api.post(`/manager-workspace/accounts/${id}/payments`, payload);
