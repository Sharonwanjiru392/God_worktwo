
import api from "./api";

const accountService = {
    getAllAccounts: async () => {
        const response = await api.get("/accounts");

        const data =
            response?.data?.data ?? response?.data ?? {};

        if (Array.isArray(data)) {
            return data;
        }

        if (Array.isArray(data.accounts)) {
            return data.accounts;
        }

        if (Array.isArray(data.rows)) {
            return data.rows;
        }

        throw new Error("Unexpected accounts response format");
    }
};

export default accountService;
