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
    { newPassword }
  );

  return response.data;
};

// Delete user
export const deleteUser = async (id) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};

// Upload profile photo
export const uploadProfilePhoto = async (id, photoFile) => {
  const formData = new FormData();
  formData.append('photo', photoFile);

  const response = await api.post(
    `/users/${id}/profile-photo`,
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    }
  );

  return response.data;
};

// Import users from a CSV file
export const importUsers = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/users/import', formData);

  return response.data;
};

// Export users to a CSV file
export const exportUsers = async () => {
  const response = await api.get('/users/export', {
    responseType: 'blob',
  });

  return response.data;
};

// Resend an account activation invitation
export const resendInvitation = async (userId) => {
  const response = await api.post(
    `/users/${userId}/resend-invitation`
  );

  return response.data;
};