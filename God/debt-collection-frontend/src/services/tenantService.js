import api from './api';

export const getTenants = async (params = {}) => {
  const response = await api.get('/tenants', { params });
  return response.data;
};

export const getTenantById = async (id) => {
  const response = await api.get(`/tenants/${id}`);
  return response.data;
};

export const createTenant = async (data) => {
  const response = await api.post('/tenants', data);
  return response.data;
};

export const updateTenant = async (id, data) => {
  const response = await api.patch(`/tenants/${id}/collection-target`, data);
  return response.data;
};

export const activateTenant = async (id) => {
  const response = await api.patch(`/tenants/${id}/activate`);
  return response.data;
};

export const deactivateTenant = async (id) => {
  const response = await api.patch(`/tenants/${id}/deactivate`);
  return response.data;
};
export const resetTenantAdminPassword = async (id, data) => {
  const response = await api.put(`/tenants/${id}/admin-password`, data);
  return response.data;
};
export const uploadTenantLogo = async (id, logo) => {
  const body = new FormData();
  body.append('logo', logo);
  const response = await api.post(`/tenants/${id}/logo`, body);
  return response.data;
};
export const deleteTenant = async (id, confirm_name) => {
  const response = await api.delete(`/tenants/${id}`, { data: { confirm_name } });
  return response.data;
};
export const updateTenantProfile = async (id, data) => {
  const response = await api.patch(`/tenants/${id}/profile`, data);
  return response.data;
};
