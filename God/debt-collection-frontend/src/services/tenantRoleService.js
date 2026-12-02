import api from './api';
export const getTenantRoles=async()=> (await api.get('/tenant-roles')).data;
export const createTenantRole=async(payload)=> (await api.post('/tenant-roles',payload)).data;
export const updateTenantRole=async(id,payload)=> (await api.patch(`/tenant-roles/${id}`,payload)).data;
export const deleteTenantRole=async(id)=> (await api.delete(`/tenant-roles/${id}`)).data;
