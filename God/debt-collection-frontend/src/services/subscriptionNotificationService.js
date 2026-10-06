import api from './api';

// ======================================================
// GET ALL SUBSCRIPTION NOTIFICATIONS
// ======================================================

export const getSubscriptionNotifications = async (
    params = {}
) => {
    const response = await api.get(
        '/subscription-notifications',
        {
            params
        }
    );

    return response.data;
};


// ======================================================
// GET NOTIFICATION BY ID
// ======================================================

export const getSubscriptionNotificationById = async (
    id
) => {
    const response = await api.get(
        `/subscription-notifications/${id}`
    );

    return response.data;
};


// ======================================================
// CREATE NOTIFICATION
// ======================================================

export const createSubscriptionNotification = async (
    data
) => {
    const response = await api.post(
        '/subscription-notifications',
        data
    );

    return response.data;
};


// ======================================================
// UPDATE READ STATUS
// ======================================================

export const updateSubscriptionNotificationReadStatus =
    async (id, is_read) => {
        const response = await api.patch(
            `/subscription-notifications/${id}/read-status`,
            {
                is_read
            }
        );

        return response.data;
    };