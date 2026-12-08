import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { getTenantAuditLogs } from '../../services/auditLogService';

const toDateInput = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const timestamp = (value) => value ? new Date(value).toLocaleString() : '—';

export default function TenantAuditLogs() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', start_date: '', end_date: '' });
  const [draft, setDraft] = useState(filters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (page = 1, applied = filters) => {
    setLoading(true); setError('');
    try {
      const result = await getTenantAuditLogs({ ...applied, page, limit: 25 });
      setRows(result.data || []);
      setPagination(result.pagination || { page, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your organization audit trail.');
      setRows([]);
    } finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(1, filters); }, [load]);

  const applyFilters = (event) => { event.preventDefault(); setFilters(draft); };
  const exportPage = () => {
    const values = [['When', 'Who', 'Role', 'Action', 'Record type', 'Record ID', 'Details'], ...rows.map(row => [timestamp(row.created_at), row.user?.email || 'System', row.user?.role || '', row.action, row.entity_type, row.entity_id, row.description])];
    const csv = values.map(line => line.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'organization-audit-trail.csv'; link.click(); URL.revokeObjectURL(url);
  };

  const control = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';
  return <div className="mx-auto max-w-[1500px] space-y-5 pb-10">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-600 dark:text-blue-400">Organization oversight</p><h1 className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">Audit & Activity</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Review administrative and system changes recorded for your organization.</p></div><div className="flex gap-2"><button type="button" onClick={() => load(pagination.page)} disabled={loading} className={`${control} inline-flex items-center gap-2`}><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh</button><button type="button" onClick={exportPage} disabled={!rows.length} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><Download size={15}/>Export page</button></div></header>
    <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-200"><ShieldCheck size={18} className="mt-0.5 shrink-0"/><p>This view is restricted to audit entries belonging to your tenant. Super Admin platform-wide logs are not shown here.</p></div>
    <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 xl:grid-cols-4"><label className="relative sm:col-span-2 xl:col-span-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={draft.search} onChange={e => setDraft({ ...draft, search: e.target.value })} placeholder="Search who, action, details" className={`${control} w-full pl-9`}/></label><label className="text-xs text-slate-500">From<input type="date" value={draft.start_date} max={draft.end_date || toDateInput(new Date())} onChange={e => setDraft({ ...draft, start_date: e.target.value })} className={`${control} mt-1 block w-full`}/></label><label className="text-xs text-slate-500">To<input type="date" value={draft.end_date} min={draft.start_date || undefined} max={toDateInput(new Date())} onChange={e => setDraft({ ...draft, end_date: e.target.value })} className={`${control} mt-1 block w-full`}/></label><button type="submit" className="self-end rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500">Apply filters</button></form>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950"><tr>{['When', 'Who', 'Role', 'Action', 'Record', 'Details'].map(col => <th key={col} className="px-4 py-3">{col}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{rows.map(row => <tr key={row.audit_id} className="align-top hover:bg-slate-50 dark:hover:bg-slate-800/40"><td className="whitespace-nowrap px-4 py-3 text-slate-500">{timestamp(row.created_at)}</td><td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{row.user?.email || 'System'}</td><td className="px-4 py-3 text-slate-500">{row.user?.role || '—'}</td><td className="px-4 py-3"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">{row.action}</span></td><td className="px-4 py-3 text-slate-500">{row.entity_type || '—'}{row.entity_id ? ` · ${row.entity_id}` : ''}</td><td className="max-w-xl whitespace-normal px-4 py-3 text-slate-600 dark:text-slate-300">{row.description || '—'}</td></tr>)}{!rows.length && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500">{loading ? 'Loading audit activity…' : 'No audit events match these filters.'}</td></tr>}</tbody></table></div>
    <footer className="flex items-center justify-between text-sm text-slate-500"><span>Page {pagination.page} of {Math.max(1, pagination.pages)} · {pagination.total} events</span><div className="flex gap-2"><button type="button" disabled={loading || pagination.page <= 1} onClick={() => load(pagination.page - 1)} className={`${control} disabled:opacity-40`}>Previous</button><button type="button" disabled={loading || pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)} className={`${control} disabled:opacity-40`}>Next</button></div></footer>
  </div>;
}
