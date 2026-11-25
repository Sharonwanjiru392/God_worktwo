import api from "./api";

const paymentReversalService = {

    requestReversal: async (data) => {
        const response = await api.post(
            "/payment-reversals",
            data
        );

        return response.data;
    },

    getAllReversals: async (filters = {}) => {
        const params = Object.fromEntries(
            Object.entries(filters).filter(
                ([, value]) =>
                    value !== "" &&
                    value !== null &&
                    value !== undefined
            )
        );

        const response = await api.get(
            "/payment-reversals",
            { params }
        );

        return response.data;
    },

    getReversalById: async (reversalId) => {
        const response = await api.get(
            `/payment-reversals/${reversalId}`
        );

        return response.data;
    },

    getPaymentReversals: async (paymentId) => {
        const response = await api.get(
            `/payment-reversals/payment/${paymentId}`
        );

        return response.data;
    },

    approveReversal: async (reversalId, data) => {
        const response = await api.patch(
            `/payment-reversals/${reversalId}/approve`,
            data
        );

        return response.data;
    },

    rejectReversal: async (reversalId, data) => {
        const response = await api.patch(
            `/payment-reversals/${reversalId}/reject`,
            data
        );

        return response.data;
    }
};

export default paymentReversalService;