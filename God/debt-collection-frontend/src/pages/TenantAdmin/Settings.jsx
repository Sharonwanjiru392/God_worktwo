import { useCallback, useEffect, useState } from 'react';
import { Building2, Globe2, RefreshCw, Save, Settings as SettingsIcon, Target } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getTenantById, updateTenant, updateTenantProfile } from '../../services/tenantService';
import TenantOperationalSettings from './TenantOperationalSettings';
import TenantRoleSettings from './TenantRoleSettings';

const card = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
const input = 'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white';
const blankProfile = { tenant_name: '', business_registration_number: '', business_address: '', official_email: '', contact_phone: '', website: '', logo_url: '', default_language: 'en', timezone: 'Africa/Nairobi', date_format: 'DD/MM/YYYY', currency: 'KES' };

export default function TenantSettings() {
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? user?.tenantId;
  const [tenant, setTenant] = useState(null);
  const [profile, setProfile] = useState(blankProfile);
  const [target, setTarget] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingTarget, setSavingTarget] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    if (!tenantId) { setError('Your account is not linked to a tenant.'); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const response = await getTenantById(tenantId);
      const data = response?.data?.data ?? response?.data;
      setTenant(data);
      setTarget(String(data?.monthly_collection_target ?? 0));
      setProfile(Object.fromEntries(Object.keys(blankProfile).map((key) => [key, data?.[key] ?? blankProfile[key]])));
    } catch (err) { setError(err.response?.data?.message || 'Unable to load tenant settings.'); }
    finally { setLoading(false); }
  }, [tenantId]);
  useEffect(() => { load(); }, [load]);

  const saveProfile = async (event) => {
    event.preventDefault(); setSavingProfile(true); setError(''); setSuccess('');
    try {
      const response = await updateTenantProfile(tenantId, profile);
      const data = response?.data?.data ?? response?.data;
      if(data?.currency)localStorage.setItem('activeTenantCurrency',data.currency); if(data?.timezone)localStorage.setItem('activeTenantTimezone',data.timezone); if(data?.date_format)localStorage.setItem('activeTenantDateFormat',data.date_format);
      setTenant((current) => ({ ...current, ...data }));
      setProfile((current) => ({ ...current, ...data }));
      setSuccess('Organization profile and regional preferences saved.');
    } catch (err) { setError(err.response?.data?.message || 'Unable to save organization profile.'); }
    finally { setSavingProfile(false); }
  };
  const saveTarget = async (event) => {
    event.preventDefault(); const amount = Number(target);
    if (!Number.isFinite(amount) || amount < 0) { setError('Enter a valid target of zero or more.'); return; }
    setSavingTarget(true); setError(''); setSuccess('');
    try {
      const response = await updateTenant(tenantId, { monthly_collection_target: amount });
      const data = response?.data?.data ?? response?.data;
      setTenant((current) => ({ ...current, ...data, monthly_collection_target: data?.monthly_collection_target ?? amount }));
      setSuccess('Monthly collection target saved.');
    } catch (err) { setError(err.response?.data?.message || 'Unable to save collection target.'); }
    finally { setSavingTarget(false); }
  };
  const change = (key, value) => setProfile((current) => ({ ...current, [key]: value }));
  const field = (key, label, type = 'text', extra = {}) => <label key={key} className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}<input className={input} type={type} value={profile[key] ?? ''} onChange={(event) => change(key, event.target.value)} disabled={loading || savingProfile} {...extra}/></label>;

  return <div className="mx-auto max-w-5xl space-y-6 pb-10">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"><SettingsIcon size={21}/></div><div><h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-white">Tenant Settings</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage this organization’s profile and collection target.</p></div></div><button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/>Refresh</button></header>
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}{success && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">{success}</div>}
    <form onSubmit={saveProfile} className={`${card} space-y-5 p-5 sm:p-6`}><div className="flex items-start gap-3"><Building2 className="mt-0.5 text-blue-600" size={20}/><div><h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">Organization Profile</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tenant administrators can edit only their own organization.</p></div></div><div className="grid gap-4 sm:grid-cols-2">{field('tenant_name','Organization name')}{field('business_registration_number','Business registration number')}{field('official_email','Official email','email')}{field('contact_phone','Contact phone','tel')}{field('website','Website','url')}{field('logo_url','Company logo URL','url')}<label className="block text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">Business address<textarea className={input} rows={2} value={profile.business_address} onChange={(event) => change('business_address', event.target.value)} disabled={loading || savingProfile}/></label></div>{profile.logo_url && <img src={profile.logo_url} alt="Organization logo preview" className="h-16 max-w-48 rounded border border-slate-200 object-contain p-1 dark:border-slate-700"/>}<div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800"><button type="submit" disabled={loading || savingProfile} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{savingProfile ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>}Save profile</button></div></form>
    <form onSubmit={saveProfile} className={`${card} space-y-5 p-5 sm:p-6`}><div className="flex items-start gap-3"><Globe2 className="mt-0.5 text-blue-600" size={20}/><div><h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">Regional Preferences</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Defaults for tenant-facing dates, currency, and language.</p></div></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700 dark:text-slate-300">System language<select className={input} value={profile.default_language} onChange={(e) => change('default_language',e.target.value)}><option value="en">English</option><option value="sw">Kiswahili</option></select></label>{field('timezone','Time zone')}<label className="text-sm font-medium text-slate-700 dark:text-slate-300">Date format<select className={input} value={profile.date_format} onChange={(e) => change('date_format',e.target.value)}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select></label><label className="text-sm font-medium text-slate-700 dark:text-slate-300">Currency<select className={input} value={profile.currency} onChange={(e) => change('currency',e.target.value)}><option>KES</option><option>USD</option><option>EUR</option><option>GBP</option><option>TZS</option><option>UGX</option></select></label></div><div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800"><button type="submit" disabled={loading || savingProfile} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>Save preferences</button></div></form>
    <section className={`${card} p-5 sm:p-6`}><div className="flex items-start gap-3"><Target className="mt-0.5 text-blue-600" size={20}/><div><h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">Collection Target</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Monthly recovery target used in dashboards and reports.</p></div></div><form onSubmit={saveTarget} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"><label className="block w-full max-w-sm text-sm font-medium text-slate-700 dark:text-slate-300">Monthly target ({profile.currency})<input className={input} type="number" min="0" step="0.01" value={target} onChange={(event) => setTarget(event.target.value)} disabled={loading || savingTarget}/></label><button type="submit" disabled={loading || savingTarget || !tenant} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{savingTarget ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>}Save target</button></form></section>
    <TenantOperationalSettings tenantId={tenantId}/>
    <TenantRoleSettings/>
  </div>;
}
