import api from './api';
export const getTenantNotifications=async()=> (await api.get('/tenant-notifications')).data;
export const markTenantNotificationRead=async(id)=> (await api.patch(`/tenant-notifications/${id}/read`)).data;
