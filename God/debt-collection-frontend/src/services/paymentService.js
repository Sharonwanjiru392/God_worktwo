
import api from "./api";

const paymentService = {

    // Get all payments
    getAllPayments: async () => {
        const response = await api.get("/payments");

        return response.data;
    },

    // Get payment details
    getPaymentById: async (paymentId) => {
        const response = await api.get(
            `/payments/${paymentId}`
        );

        return response.data;
    },

    // Get payments by account
    getPaymentsByAccount: async (accountId) => {
        const response = await api.get(
            `/payments/account/${accountId}`
        );

        return response.data;
    },

    // Record payment
    createPayment: async (paymentData) => {
        const response = await api.post(
            "/payments",
            paymentData
        );

        return response.data;
    },

    // Get payment analytics
    getPaymentAnalytics: async (filters = {}) => {

        const params = Object.fromEntries(
            Object.entries(filters).filter(
                ([, value]) =>
                    value !== "" &&
                    value !== null &&
                    value !== undefined
            )
        );

        const response = await api.get(
            "/payments/analytics",
            { params }
        );

        return response.data;
    },
};

export default paymentService;
