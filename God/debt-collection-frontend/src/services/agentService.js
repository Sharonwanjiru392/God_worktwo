import api from './api';

// Get all agents
export const getAgents = async () => {
  const response = await api.get('/agents');
  return response.data;
};

// Get one agent
export const getAgentById = async (id) => {
  const response = await api.get(`/agents/${id}`);
  return response.data;
};

// Create agent
export const createAgent = async (agentData) => {
  const response = await api.post('/agents', agentData);
  return response.data;
};

// Update agent
export const updateAgent = async (id, agentData) => {
  const response = await api.patch(`/agents/${id}`, agentData);
  return response.data;
};

// Update agent status
export const updateAgentStatus = async (id, status) => {
  const response = await api.patch(`/agents/${id}/status`, {
    status,
  });

  return response.data;
};

// Deactivate agent
export const deactivateAgent = async (id) => {
  const response = await api.patch(`/agents/${id}/deactivate`);
  return response.data;
};