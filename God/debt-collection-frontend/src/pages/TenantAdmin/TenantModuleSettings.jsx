import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, Check, PlugZap, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getTenantModuleConfig, saveTenantModuleConfig, testTenantModuleConnection } from '../../services/tenantModuleService';

const definitions = {
  communication_telephony: { title: 'Communication & Telephony', description: 'Configure SMS, WhatsApp, Vicidial, or Yeastar access.', fields: [['provider','Provider','select',['vicidial','yeastar','whatsapp','sms']],['base_url','API or service URL','url'],['username','Username','text'],['password','Password / token','password'],['api_key','API key','password'],['api_secret','API secret','password']] },
  email_services: { title: 'Email Services', description: 'Configure the SMTP connection used for tenant email.', fields: [['host','SMTP host','text'],['port','SMTP port','number'],['secure','Use TLS','checkbox'],['username','SMTP username','text'],['password','SMTP password','password'],['from_email','Sender email','email']] },
  tickets_support: { title: 'Ticketing & Support', description: 'Set the default support queue and escalation window.', fields: [['support_email','Support email','email'],['default_queue','Default queue','text'],['escalation_hours','Escalate after (hours)','number']] },
  quality_assurance: { title: 'Quality Assurance', description: 'Set the tenant’s call review and scoring defaults.', fields: [['minimum_score','Passing score (%)','number'],['evaluations_per_agent','Reviews per agent','number'],['review_frequency','Review frequency','select',['daily','weekly','monthly']],['auto_flag_below','Flag scores below (%)','number']] },
  customer_portal: { title: 'Customer Self-Service Portal', description: 'Set portal address and customer actions available to this tenant.', fields: [['portal_url','Portal URL','url'],['allow_payment','Allow payments','checkbox'],['allow_dispute','Allow disputes','checkbox'],['allow_ptp','Allow promises to pay','checkbox']] },
};
const inputClass = 'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

export default function TenantModuleSettings() {
  const { moduleKey = '' } = useParams();
  const { tenantModules, tenantModulesLoading } = useAuth();
  const definition = definitions[moduleKey];
  const [config, setConfig] = useState({});
  const [secrets, setSecrets] = useState({});
  const [connectionStatus, setConnectionStatus] = useState('NOT_TESTED');
  const [lastTested, setLastTested] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const enabled = Boolean(tenantModules[moduleKey]);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const response = await getTenantModuleConfig(moduleKey);
      setConfig(response.data?.config || {});
      setSecrets(response.data?.secrets_configured || {});
      setConnectionStatus(response.data?.connection_status || 'NOT_TESTED');
      setLastTested(response.data?.last_tested_at || null);
    } catch (err) { setError(err.response?.data?.message || 'Unable to load this module configuration.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (enabled && definition) load(); else setLoading(false); }, [moduleKey, enabled]);

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try {
      const payload = { ...config };
      for (const [key, value] of Object.entries(payload)) if (typeof value === 'string' && value.trim() === '' && secrets[key]) delete payload[key];
      const response = await saveTenantModuleConfig(moduleKey, payload);
      setConfig(response.data?.config || config);
      setSecrets(response.data?.secrets_configured || secrets);
      setConnectionStatus('NOT_TESTED');
      setNotice('Configuration saved securely.');
    } catch (err) { setError(err.response?.data?.message || 'Unable to save configuration.'); }
    finally { setSaving(false); }
  };

  const testConnection = async () => {
    setTesting(true); setError(''); setNotice('');
    try { const response = await testTenantModuleConnection(moduleKey); setConnectionStatus('CONNECTED'); setLastTested(new Date().toISOString()); setNotice(response.message || 'Connection verified.'); }
    catch (err) { setConnectionStatus('FAILED'); setError(err.response?.data?.message || 'Connection test failed.'); }
    finally { setTesting(false); }
  };

  const title = useMemo(() => definition?.title || moduleKey.replaceAll('_', ' '), [definition, moduleKey]);
  if (tenantModulesLoading) return <div className="flex min-h-48 items-center justify-center text-sm text-slate-500">Loading module access…</div>;  if (!definition) return <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"><h1 className="text-xl font-semibold text-slate-900 dark:text-white">Module configuration unavailable</h1><p className="mt-2 text-sm text-slate-500">This module does not have a tenant configuration screen yet.</p></div>;
  if (!enabled) return <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"><ShieldCheck size={18} className="mb-2"/>This module has not been enabled for your tenant. Ask your Super Admin to enable it.</div>;

  return <div className="mx-auto max-w-4xl space-y-6 pb-10">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium uppercase tracking-wide text-blue-600 dark:text-blue-400">Enabled tenant module</p><h1 className="mt-1 font-serif text-3xl font-semibold capitalize text-slate-900 dark:text-white">{title}</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{definition.description}</p></div><div className="flex gap-2">{moduleKey === 'quality_assurance' && <a href="/tenant-modules/quality_assurance/evaluations" className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white">Quality review workspace</a>}<button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:text-slate-200"><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh</button>{moduleKey === 'email_services' && <button type="button" onClick={testConnection} disabled={testing || saving || loading} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 disabled:opacity-50 dark:border-blue-900 dark:text-blue-300"><PlugZap size={15}/>{testing ? 'Testing…' : 'Test connection'}</button>}</div></header>
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">Configuration</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Credentials are encrypted at rest. Saved secrets are never sent back to the browser.</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${connectionStatus === 'CONNECTED' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : connectionStatus === 'FAILED' ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{connectionStatus.replaceAll('_',' ')}</span></div>
      {error && <div role="alert" className="mb-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"><AlertCircle size={16} className="shrink-0"/>{error}</div>}{notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">{notice}</div>}
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">{definition.fields.map(([key,label,type,options]) => <label key={key} className={`block text-sm font-medium text-slate-700 dark:text-slate-300 ${type === 'checkbox' ? 'flex items-center gap-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700' : ''}`}>{type === 'checkbox' ? <><input type="checkbox" checked={Boolean(config[key])} onChange={(event) => setConfig((value) => ({ ...value, [key]: event.target.checked }))} className="h-4 w-4 accent-blue-600"/>{label}</> : <>{label}{type === 'select' ? <select className={inputClass} value={config[key] ?? options[0]} onChange={(event) => setConfig((value) => ({ ...value, [key]: event.target.value }))}>{options.map((option) => <option key={option} value={option}>{option.replaceAll('_',' ').toUpperCase()}</option>)}</select> : <><input className={inputClass} type={type} value={type === 'password' ? config[key] || '' : config[key] ?? ''} min={type === 'number' ? 1 : undefined} placeholder={type === 'password' && secrets[key] ? 'Saved securely · leave blank to keep' : ''} onChange={(event) => setConfig((value) => ({ ...value, [key]: type === 'checkbox' ? event.target.checked : event.target.value }))}/>{type === 'password' && secrets[key] && <span className="mt-1 block text-xs text-emerald-600">A secret is saved</span>}</>}</>}</label>)}<div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:col-span-2 dark:border-slate-800"><span className="text-xs text-slate-400">{lastTested ? `Last test: ${new Date(lastTested).toLocaleString()}` : 'Connection has not been tested.'}</span><button type="submit" disabled={loading || saving || testing} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{saving ? <RefreshCw size={16} className="animate-spin"/> : <Save size={16}/>}Save configuration</button></div></form>
    </section>
  </div>;
}

