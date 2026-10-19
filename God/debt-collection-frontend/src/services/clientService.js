
import api from './api';

// Get all clients
export const getClients = async (params = {}) => {
    const response = await api.get('/clients', { params });
    return response.data;
};

// Get one client by ID
export const getClientById = async (id) => {
    const response = await api.get(`/clients/${id}`);
    return response.data;
};

// Create a client
export const createClient = async (clientData) => {
    const response = await api.post('/clients', clientData);
    return response.data;
};

// Update a client
export const updateClient = async (id, clientData) => {
    const response = await api.patch(`/clients/${id}`, clientData);
    return response.data;
};

// Activate or deactivate a client
export const updateClientStatus = async (id, status) => {
    const response = await api.patch(`/clients/${id}/status`, {
        status,
    });
    return response.data;
};
