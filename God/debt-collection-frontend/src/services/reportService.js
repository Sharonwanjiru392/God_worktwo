import api from './api';

export const getDashboardSummary = async () => {
  const response = await api.get('/reports/dashboard');
  return response.data;
};

export const getAgentPerformance = async (params = {}) => {
  const response = await api.get('/reports/agents', { params });
  return response.data;
};

export const getCollectionPerformance = async (params = {}) => {
  const response = await api.get('/reports/collection', { params });
  return response.data;
};

export const getMonthlyCollectionPerformance = async () => {
  const response = await api.get('/reports/collection/monthly');
  return response.data;
};

export const getTargetVsActual = async () => {
  const response = await api.get('/reports/collection/target-vs-actual');
  return response.data;
};

export const getRecentPayments = async (params = {}) => {
  const response = await api.get('/reports/payments/recent', { params });
  return response.data;
};

export const getPaymentReport = async (params = {}) => {
  const response = await api.get('/reports/payments', { params });
  return response.data;
};

export const getPortfolioPerformance = async () => {
  const response = await api.get('/reports/portfolios');
  return response.data;
};

export const getDebtAging = async () => {
  const response = await api.get('/reports/aging');
  return response.data;
};

export const getCampaignPerformance = async (params = {}) => {
  const response = await api.get('/reports/campaigns', { params });
  return response.data;
};

export const getPTPOverview = async () => {
  const response = await api.get('/reports/ptp');
  return response.data;
};

export const getAlerts = async () => {
  const response = await api.get('/reports/alerts');
  return response.data;
};

export const getRecentActivity = async () => {
  const response = await api.get('/reports/activity/recent');
  return response.data;
};
export const getTeamPerformance = async (params = {}) => (await api.get('/reports/teams', { params })).data;
export const getPTPDetails = async (params = {}) => (await api.get('/reports/ptp/details', { params })).data;
