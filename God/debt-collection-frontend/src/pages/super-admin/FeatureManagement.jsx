import { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Save, ShieldCheck, ToggleLeft } from 'lucide-react';
import { getTenants } from '../../services/tenantService';
import { getModuleCatalog, getTenantModules, saveTenantModules } from '../../services/tenantModuleService';

export default function FeatureManagement() {
  const [tenants, setTenants] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [tenantId, setTenantId] = useState('');
  const [targetTenantIds, setTargetTenantIds] = useState([]);
  const [modules, setModules] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const selectedTenant = useMemo(() => tenants.find((tenant) => String(tenant.tenant_id) === String(tenantId)), [tenants, tenantId]);

  useEffect(() => {
    Promise.all([getTenants(), getModuleCatalog()]).then(([tenantResponse, catalogResponse]) => {
      const nextTenants = tenantResponse?.data || [];
      setTenants(nextTenants);
      setCatalog(catalogResponse?.data || []);
      if (nextTenants.length) setTenantId(String(nextTenants[0].tenant_id));
    }).catch((err) => setError(err.response?.data?.message || 'Unable to load feature management.')).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!tenantId) return;
    setLoading(true); setError(''); setSuccess('');
    getTenantModules(tenantId).then((response) => setModules(response?.data?.modules || {})).catch((err) => setError(err.response?.data?.message || 'Unable to load tenant modules.')).finally(() => setLoading(false));
  }, [tenantId]);

  const save = async () => {
    setSaving(true); setError(''); setSuccess('');
    try { const response = await saveTenantModules(tenantId, modules); setModules(response?.data || modules); setSuccess(`Features updated for ${selectedTenant?.tenant_name || 'tenant'}.`); }
    catch (err) { setError(err.response?.data?.message || 'Unable to save feature access.'); }
    finally { setSaving(false); }
  };

  const applyToTenants = async () => {
    const ids = targetTenantIds.length ? targetTenantIds : tenants.map((tenant) => String(tenant.tenant_id));
    if (!ids.length) return;
    setSaving(true); setError(''); setSuccess('');
    try {
      for (const id of ids) await saveTenantModules(id, modules);
      setSuccess(`Feature access updated for ${ids.length} tenant${ids.length === 1 ? '' : 's'}.`);
    } catch (err) { setError(err.response?.data?.message || 'Could not apply feature access to every selected tenant.'); }
    finally { setSaving(false); }
  };
  return <div className="mx-auto max-w-5xl space-y-6 pb-10">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium text-blue-600 dark:text-blue-400">SUPER ADMIN</p><h1 className="mt-1 font-serif text-3xl font-semibold text-slate-900 dark:text-white">Feature Management</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Control which optional modules each tenant can access. Disabling a module keeps its configuration and history.</p></div><button type="button" onClick={save} disabled={loading || saving || !tenantId} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{saving ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>}Save changes</button></header>
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}
    {success && <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"><Check size={16}/>{success}</div>}
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><label className="block max-w-xl text-sm font-medium text-slate-700 dark:text-slate-300">Tenant<select className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" value={tenantId} onChange={(event) => setTenantId(event.target.value)} disabled={loading}><option value="">Select a tenant</option>{tenants.map((tenant) => <option key={tenant.tenant_id} value={tenant.tenant_id}>{tenant.tenant_name} · {tenant.status}</option>)}</select></label></section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900 dark:text-white">Apply these feature settings to tenants</h2><p className="mt-1 text-xs text-slate-500">Choose specific tenants, or leave the selection empty to apply to all tenants.</p></div><button type="button" onClick={applyToTenants} disabled={loading || saving || !modules || !tenants.length} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 disabled:opacity-50 dark:border-blue-900 dark:text-blue-300">{saving ? 'Applying…' : targetTenantIds.length ? `Apply to ${targetTenantIds.length} selected` : 'Apply to all tenants'}</button></div><div className="mt-4 flex flex-wrap gap-2">{tenants.map((tenant) => <label key={tenant.tenant_id} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"><input type="checkbox" checked={targetTenantIds.includes(String(tenant.tenant_id))} onChange={(event) => setTargetTenantIds((previous) => event.target.checked ? [...previous, String(tenant.tenant_id)] : previous.filter((id) => id !== String(tenant.tenant_id)))}/>{tenant.tenant_name}</label>)}</div></section>    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><div className="border-b border-slate-100 p-5 dark:border-slate-800"><h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-slate-900 dark:text-white"><ShieldCheck size={19} className="text-blue-600"/>Available modules</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Disabled modules are blocked by protected APIs and hidden from tenant navigation.</p></div>{loading ? <div className="flex min-h-44 items-center justify-center gap-2 text-sm text-slate-500"><RefreshCw size={16} className="animate-spin"/>Loading tenant modules…</div> : <div className="divide-y divide-slate-100 dark:divide-slate-800">{catalog.map((module) => <label key={module.key} className="flex cursor-pointer items-center justify-between gap-4 p-5 hover:bg-slate-50 dark:hover:bg-slate-800/40"><span className="flex min-w-0 items-start gap-3"><ToggleLeft size={19} className="mt-0.5 shrink-0 text-blue-600"/><span><span className="block text-sm font-semibold text-slate-900 dark:text-white">{module.name}</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{module.description}</span></span></span><input type="checkbox" className="h-5 w-5 shrink-0 accent-blue-600" checked={Boolean(modules[module.key])} onChange={(event) => setModules((previous) => ({ ...previous, [module.key]: event.target.checked }))}/></label>)}</div>}</section>
  </div>;
}
