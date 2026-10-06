import { useEffect, useState } from 'react';
import { RefreshCw, Save, Settings } from 'lucide-react';

import {
    getPlatformSettings,
    updatePlatformSetting
} from '../../services/platformSettingsService';

function PlatformSettings() {
    const [settings, setSettings] = useState([]);
    const [values, setValues] = useState({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getPlatformSettings();

            const platformSettings = response.data || [];

            setSettings(platformSettings);

            const initialValues = {};

            platformSettings.forEach((setting) => {
                initialValues[setting.setting_id] =
                    setting.setting_value || '';
            });

            setValues(initialValues);
        } catch (error) {
            console.error('Failed to load platform settings:', error);

            setError(
                error.response?.data?.message ||
                'Failed to load platform settings.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (settingId, value) => {
        setValues((previous) => ({
            ...previous,
            [settingId]: value
        }));

        setSuccess('');
    };

    const handleSave = async (setting) => {
        try {
            setSavingId(setting.setting_id);
            setError('');
            setSuccess('');

            await updatePlatformSetting(
                setting.setting_id,
                values[setting.setting_id]
            );

            setSuccess(
                `${formatSettingName(setting.setting_key)} updated successfully.`
            );

            await loadSettings();
        } catch (error) {
            console.error('Failed to update platform setting:', error);

            setError(
                error.response?.data?.message ||
                'Failed to update platform setting.'
            );
        } finally {
            setSavingId(null);
        }
    };

    const formatSettingName = (key) => {
        return key
            .split('_')
            .map(
                (word) =>
                    word.charAt(0).toUpperCase() + word.slice(1)
            )
            .join(' ');
    };

    const renderSettingInput = (setting) => {
        const value = values[setting.setting_id] ?? '';

        if (setting.setting_key === 'maintenance_mode') {
            return (
                <select
                    value={value}
                    onChange={(event) =>
                        handleChange(
                            setting.setting_id,
                            event.target.value
                        )
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                >
                    <option value="false">Disabled</option>
                    <option value="true">Enabled</option>
                </select>
            );
        }

        if (setting.setting_key === 'trial_period_days') {
            return (
                <input
                    type="number"
                    min="0"
                    value={value}
                    onChange={(event) =>
                        handleChange(
                            setting.setting_id,
                            event.target.value
                        )
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                />
            );
        }

        return (
            <input
                type="text"
                value={value}
                onChange={(event) =>
                    handleChange(
                        setting.setting_id,
                        event.target.value
                    )
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            />
        );
    };

    return (
        <div className="space-y-6">

            {/* HEADER */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                            <Settings size={20} />
                        </div>

                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Platform Settings
                        </h1>
                    </div>

                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Manage global settings for the CollectPro platform.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadSettings}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? 'animate-spin' : ''}
                    />

                    Refresh
                </button>

            </div>

            {/* SUCCESS */}
            {success && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400">
                    {success}
                </div>
            )}

            {/* ERROR */}
            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* SETTINGS */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">

                {loading ? (

                    <div className="flex min-h-[250px] items-center justify-center">

                        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">

                            <RefreshCw
                                size={18}
                                className="animate-spin"
                            />

                            Loading platform settings...

                        </div>

                    </div>

                ) : settings.length === 0 ? (

                    <div className="flex min-h-[250px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                        No platform settings found.
                    </div>

                ) : (

                    <div className="divide-y divide-gray-100 dark:divide-gray-700">

                        {settings.map((setting) => (

                            <div
                                key={setting.setting_id}
                                className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between"
                            >

                                <div className="max-w-xl">

                                    <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                                        {formatSettingName(
                                            setting.setting_key
                                        )}
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        {setting.description}
                                    </p>

                                </div>

                                <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-[420px]">

                                    <div className="flex-1">
                                        {renderSettingInput(setting)}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSave(setting)
                                        }
                                        disabled={
                                            savingId ===
                                            setting.setting_id
                                        }
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {savingId ===
                                        setting.setting_id ? (
                                            <RefreshCw
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Save size={16} />
                                        )}

                                        Save
                                    </button>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>
    );
}

export default PlatformSettings;

//Think of it this way:

//**Platform Settings = settings for CollectPro itself.
//**Subscription Settings = settings for a specific customer/tenant.

//Imagine you own CollectPro

//You are the Super Admin.

//You have 100 companies using your software:

//CollectPro
//│
//├── ABC Collections
//├── Identity Collections
//├── XYZ Collections
//├── Nairobi Collections
//└── ...100 more tenants
//Platform Settings

//These are rules that apply to CollectPro as a whole.

//For example:

//Setting	What it controls
//Platform Name	What the system is called
//Default Currency	Currency used when creating new subscriptions
//Trial Period	How many days new tenants get for free
//Maintenance Mode	Temporarily prevent tenants from using CollectPro
//Support Email	Where customers contact CollectPro support

//So if you change:

//Trial Period = 14 days → 30 days

//that affects new trials across CollectPro.

//It does not mean:

//"ABC Collections has paid."###
