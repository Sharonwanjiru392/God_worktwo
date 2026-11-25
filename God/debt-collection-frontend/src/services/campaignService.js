
import api from './api';

export const getCampaigns = async () => {
    const response = await api.get('/campaigns');
    return response.data;
};

export const getCampaignById = async (id) => {
    const response = await api.get(`/campaigns/${id}`);
    return response.data;
};

export const createCampaign = async (campaignData) => {
    const response = await api.post('/campaigns', campaignData);
    return response.data;
};

export const updateCampaign = async (id, campaignData) => {
    const response = await api.patch(`/campaigns/${id}`, campaignData);
    return response.data;
};

export const deleteCampaign = async (id) => {
    const response = await api.delete(`/campaigns/${id}`);
    return response.data;
};


export const transferCampaignAccount = async (destinationCampaignId, accountId, reason) => {
    const response = await api.post(
        `/campaigns/${destinationCampaignId}/transfer-account`,
        {
            account_id: accountId,
            reason: reason.trim()
        }
    );

    return response.data;
};
