import api from './api';
export const getTickets=async()=> (await api.get('/tickets')).data;
export const createTicket=async(data)=> (await api.post('/tickets',data)).data;
export const getMyTickets=async()=> (await api.get('/agent-workspace/tickets')).data;
export const updateMyTicket=async(id,data)=> (await api.patch(`/agent-workspace/tickets/${id}`,data)).data;
