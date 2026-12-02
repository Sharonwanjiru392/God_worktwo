import api from './api';

export const getPlatformBackups = async () => (await api.get('/platform/backups')).data;
export const runPlatformBackup = async () => (await api.post('/platform/backups/run')).data;
export const downloadPlatformBackup = async (id) => (await api.get(`/platform/backups/${id}/download`, { responseType: 'blob' }));
