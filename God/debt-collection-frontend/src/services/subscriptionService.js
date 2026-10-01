import api from './api';


// ======================================================
// GET ALL SUBSCRIPTIONS
// ======================================================

export const getSubscriptions = async (params = {}) => {
    const response = await api.get(
        '/subscriptions',
        {
            params
        }
    );

    return response.data;
};


// ======================================================
// GET SUBSCRIPTION BY ID
// ======================================================

export const getSubscriptionById = async (id) => {
    const response = await api.get(
        `/subscriptions/${id}`
    );

    return response.data;
};


// ======================================================
// CREATE SUBSCRIPTION
// ======================================================

export const createSubscription = async (data) => {
    const response = await api.post(
        '/subscriptions',
        data
    );

    return response.data;
};


// ======================================================
// PROCESS EXPIRED SUBSCRIPTIONS
// ======================================================

export const processExpiredSubscriptions = async () => {
    const response = await api.post(
        '/subscriptions/process-expired'
    );

    return response.data;
};