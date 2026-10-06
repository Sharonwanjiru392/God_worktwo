import api from './api';

// ======================================================
// RENEW SUBSCRIPTION
// ======================================================

export const renewSubscription = async (data) => {
    const response = await api.post(
        '/subscription-renewals',
        data
    );

    return response.data;
};