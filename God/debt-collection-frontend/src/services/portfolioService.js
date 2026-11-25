import api from './api';

// Get all portfolios
export const getPortfolios = async (params = {}) => {
    const response = await api.get('/portfolios', { params });
    return response.data;
};

// Get one portfolio
export const getPortfolioById = async (id) => {
    const response = await api.get(`/portfolios/${id}`);
    return response.data;
};

// Create a portfolio
export const createPortfolio = async (portfolioData) => {
    const response = await api.post('/portfolios', portfolioData);
    return response.data;
};

// Assign teams to a portfolio
export const assignTeamsToPortfolio = async (portfolioId, team_ids) => {
    const response = await api.put(
        `/portfolios/${portfolioId}/teams`,
        { team_ids }
    );

    return response.data;
};

// Update a portfolio
export const updatePortfolio = async (id, portfolioData) => {
    const response = await api.patch(
        `/portfolios/${id}`,
        portfolioData
    );
    return response.data;
};

// Update portfolio status
export const updatePortfolioStatus = async (id, status) => {
    const response = await api.patch(
        `/portfolios/${id}/status`,
        { status }
    );
    return response.data;
};