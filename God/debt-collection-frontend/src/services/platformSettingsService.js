import api from './api';

export const getPlatformSettings = async () => {
    const response = await api.get('/platform-settings');
    return response.data;
};

export const updatePlatformSetting = async (id, settingValue) => {
    const response = await api.put(
        `/platform-settings/${id}`,
        {
            setting_value: settingValue
        }
    );

    return response.data;
};

export const getPlatformHealth = async () => {
    const response = await api.get('/platform/health');
    return response.data;
};
