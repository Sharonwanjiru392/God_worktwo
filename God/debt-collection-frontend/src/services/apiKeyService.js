import api from './api';
export const getApiKeyCatalog = async () => (await api.get('/api-keys/catalog')).data;
export const getApiKeys = async () => (await api.get('/api-keys')).data;
export const createApiKey = async (data) => (await api.post('/api-keys', data)).data;
export const revokeApiKey = async (id) => (await api.delete(`/api-keys/${id}`)).data;
