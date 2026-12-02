import api from './api';

export const getReportDefinitions = async () => (await api.get('/report-definitions')).data;
export const createReportDefinition = async (definition) => (await api.post('/report-definitions', definition)).data;
export const updateReportDefinition = async (id, definition) => (await api.put(`/report-definitions/${id}`, definition)).data;
export const deleteReportDefinition = async (id) => (await api.delete(`/report-definitions/${id}`)).data;
