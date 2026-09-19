import api from './api';

// Get all users
export const getUsers = async (params = {}) => {
  const response = await api.get('/users', { params });
  return response.data;
};

// Get one user by ID
export const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

// Create a new user
export const createUser = async (data) => {
  const response = await api.post('/users', data);
  return response.data;
};

// Update user
export const updateUser = async (id, data) => {
  const response = await api.patch(`/users/${id}`, data);
  return response.data;
};

// Reset user password
export const resetUserPassword = async (id, newPassword) => {
  const response = await api.patch(
    `/users/${id}/reset-password`,
    {
      newPassword,
    }
  );

  return response.data;
};

// Delete user
export const deleteUser = async (id) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};