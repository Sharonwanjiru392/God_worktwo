import api from './api';

export const getAuditLogs = async () => {
    const response = await api.get('/audit-logs');
    return response.data;
};

export const getAuditLogById = async (id) => {
    const response = await api.get(`/audit-logs/${id}`);
    return response.data;
};