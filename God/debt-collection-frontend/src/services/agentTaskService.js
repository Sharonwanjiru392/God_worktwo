import api from './api';
export const getTenantAgentTasks=async()=> (await api.get('/agent-tasks')).data;
export const createTenantAgentTask=async(data)=> (await api.post('/agent-tasks',data)).data;
