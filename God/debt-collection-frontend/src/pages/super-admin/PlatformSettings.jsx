import { useEffect, useState } from 'react';
import { Activity, Database, RefreshCw, Save, Server, Settings } from 'lucide-react';

import {
    getPlatformSettings,
    updatePlatformSetting,
    getPlatformHealth
} from '../../services/platformSettingsService';
import { downloadPlatformBackup, getPlatformBackups, runPlatformBackup } from '../../services/platformBackupService';
import ApiAccessManager from './ApiAccessManager';

function PlatformSettings() {
    const [settings, setSettings] = useState([]);
    const [values, setValues] = useState({});
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [health, setHealth] = useState(null);
    const [healthLoading, setHealthLoading] = useState(false);
    const [backups, setBackups] = useState([]);
    const [backupsLoading, setBackupsLoading] = useState(false);
    const [backupRunning, setBackupRunning] = useState(false);
    const [backupMessage, setBackupMessage] = useState('');

    useEffect(() => {
        loadSettings();
        loadHealth();
        loadBackups();
    }, []);

    const loadBackups = async () => {
        try { setBackupsLoading(true); const response = await getPlatformBackups(); setBackups(response.data || []); }
        catch (error) { setBackupMessage(error.response?.data?.message || 'Unable to load backup history.'); }
        finally { setBackupsLoading(false); }
    };

    const handleRunBackup = async () => {
        setBackupRunning(true); setBackupMessage('');
        try { const response = await runPlatformBackup(); setBackupMessage(response.message || 'Backup completed.'); await loadBackups(); }
        catch (error) { setBackupMessage(error.response?.data?.message || 'Backup failed.'); await loadBackups(); }
        finally { setBackupRunning(false); }
    };

    const handleDownloadBackup = async (backup) => {
        try { const response = await downloadPlatformBackup(backup.backup_run_id); const url = URL.createObjectURL(response.data); const anchor = document.createElement('a'); anchor.href = url; anchor.download = backup.file_name; anchor.click(); URL.revokeObjectURL(url); }
        catch (error) { setBackupMessage(error.response?.data?.message || 'Unable to download this backup.'); }
    };

    const loadHealth = async () => {
        try {
            setHealthLoading(true);
            const response = await getPlatformHealth();
            setHealth(response.data || null);
        } catch (error) {
            setHealth({ status: 'unavailable', database: 'unavailable', message: error.response?.data?.message || 'Health information is unavailable.' });
        } finally {
            setHealthLoading(false);
        }
    };

    const loadSettings = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getPlatformSettings();

            const platformSettings = (response.data || []).filter((setting) => setting.setting_key !== 'database_backup_last_local_date');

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
        if (key === 'require_superadmin_mfa') return 'Require Super Admin Two-Factor Authentication';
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

        if (setting.setting_key === 'platform_business_address') {
            return <textarea rows={3} value={value} onChange={(event) => handleChange(setting.setting_id, event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white" />;
        }

        if (['maintenance_mode','require_superadmin_mfa','database_backups_enabled'].includes(setting.setting_key)) {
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

        if (setting.setting_key === 'database_backup_time') return <input type="time" value={value} onChange={(event) => handleChange(setting.setting_id, event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white" />;

        const numericSettings = ['trial_period_days','minimum_password_length','password_expiry_days','session_timeout_minutes','login_attempt_limit','lockout_minutes','ptp_max_days','follow_up_interval_hours','max_contact_attempts','escalation_after_days','default_campaign_duration_days','audit_log_retention_days','database_backup_retention_days'];
        if (numericSettings.includes(setting.setting_key)) {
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
                type={{ platform_logo_url: 'url', platform_contact_email: 'email', platform_contact_phone: 'tel' }[setting.setting_key] || 'text'}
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
                                        {setting.setting_key === 'platform_logo_url' && values[setting.setting_id] && <img src={values[setting.setting_id]} alt="Platform logo preview" className="mt-3 h-12 max-w-48 rounded border border-gray-200 bg-white object-contain p-1 dark:border-gray-700" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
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

            <ApiAccessManager />

            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white"><Activity size={18}/>System Health</h2>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Live process and database connectivity summary for the platform.</p>
                    </div>
                    <button type="button" onClick={loadHealth} disabled={healthLoading} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200"><RefreshCw size={15} className={healthLoading ? 'animate-spin' : ''}/>Refresh status</button>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <HealthItem icon={<Activity size={17}/>} label="Platform" value={healthLoading ? 'Checking…' : health?.status || 'Unknown'} />
                    <HealthItem icon={<Database size={17}/>} label="Database" value={healthLoading ? 'Checking…' : health?.database || 'Unknown'} />
                    <HealthItem icon={<Server size={17}/>} label="Process uptime" value={health ? `${Math.floor(Number(health.uptime_seconds || 0) / 3600)}h ${Math.floor((Number(health.uptime_seconds || 0) % 3600) / 60)}m` : '—'} />
                    <HealthItem icon={<Server size={17}/>} label="Node runtime" value={health?.node_version || '—'} />
                </div>
                {health?.checked_at && <p className="mt-4 text-xs text-gray-400">Last checked: {new Date(health.checked_at).toLocaleString()}</p>}
                {health?.message && <p role="alert" className="mt-3 text-sm text-amber-700">{health.message}</p>}
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div><h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white"><Database size={18}/>Database Backups</h2><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Compressed logical backups are saved under the current user’s LocalAppData folder in <code>CollectPro/Backups</code>. Enable the scheduled backup and set retention above.</p><p className="mt-1 text-xs text-gray-400">The scheduler uses the platform time zone. Restoring a backup is an operator action; this screen never overwrites a live database.</p></div>
                    <button type="button" onClick={handleRunBackup} disabled={backupRunning || backupsLoading} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"><Database size={15}/>{backupRunning ? 'Creating backup…' : 'Run backup now'}</button>
                </div>
                {backupMessage && <p role="status" className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-300">{backupMessage}</p>}
                <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-700"><th className="py-2 pr-4">Started</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">File</th><th className="py-2 pr-4">Size</th><th className="py-2">Action</th></tr></thead><tbody>{backupsLoading && backups.length === 0 ? <tr><td colSpan="5" className="py-5 text-gray-500">Loading backup history…</td></tr> : backups.length === 0 ? <tr><td colSpan="5" className="py-5 text-gray-500">No database backups yet.</td></tr> : backups.map((backup) => <tr key={backup.backup_run_id} className="border-b border-gray-50 dark:border-gray-700/70"><td className="py-3 pr-4">{new Date(backup.started_at).toLocaleString()}</td><td className="py-3 pr-4 font-medium">{backup.status}{backup.error_message ? <span className="block max-w-xs text-xs font-normal text-red-600">{backup.error_message}</span> : null}</td><td className="py-3 pr-4">{backup.file_name || '—'}</td><td className="py-3 pr-4">{backup.file_size_bytes ? `${(Number(backup.file_size_bytes) / 1048576).toFixed(2)} MB` : '—'}</td><td className="py-3">{backup.status === 'SUCCEEDED' && <button type="button" onClick={() => handleDownloadBackup(backup)} className="text-blue-600 hover:underline">Download</button>}</td></tr>)}</tbody></table></div>
            </section>

        </div>
    );
}

function HealthItem({ icon, label, value }) {
    return <div className="rounded-lg border border-gray-100 p-4 dark:border-gray-700"><div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-500">{icon}{label}</div><p className="mt-2 text-sm font-semibold capitalize text-gray-900 dark:text-white">{value}</p></div>;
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
