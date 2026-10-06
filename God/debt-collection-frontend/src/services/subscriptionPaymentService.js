import api from './api';

// ======================================================
// GET ALL SUBSCRIPTION PAYMENTS
// ======================================================

export const getSubscriptionPayments = async (params = {}) => {
    const response = await api.get(
        '/subscription-payments',
        {
            params
        }
    );

    return response.data;
};


// ======================================================
// GET SUBSCRIPTION PAYMENT BY ID
// ======================================================

export const getSubscriptionPaymentById = async (id) => {
    const response = await api.get(
        `/subscription-payments/${id}`
    );

    return response.data;
};


// ======================================================
// CREATE SUBSCRIPTION PAYMENT
// ======================================================

export const createSubscriptionPayment = async (data) => {
    const response = await api.post(
        '/subscription-payments',
        data
    );

    return response.data;
};


// ======================================================
// UPDATE PAYMENT STATUS
// ======================================================

export const updateSubscriptionPaymentStatus = async (
    id,
    status
) => {
    const response = await api.patch(
        `/subscription-payments/${id}/status`,
        {
            status
        }
    );

    return response.data;
};