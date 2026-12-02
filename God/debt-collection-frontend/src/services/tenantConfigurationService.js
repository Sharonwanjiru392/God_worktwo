import api from './api';
export const getTenantConfiguration = async (tenantId) => (await api.get(`/tenant-configuration/${tenantId}`)).data;
export const saveTenantConfiguration = async (tenantId, settings) => (await api.patch(`/tenant-configuration/${tenantId}`, { settings })).data;
