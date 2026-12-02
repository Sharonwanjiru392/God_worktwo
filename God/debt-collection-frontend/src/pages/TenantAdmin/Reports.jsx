import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, BarChart3, CalendarDays, Download, FileText, RefreshCw, ShieldCheck, Target, Users, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  getAgentPerformance, getAlerts, getCampaignPerformance, getCollectionPerformance,
  getDebtAging, getMonthlyCollectionPerformance, getPaymentReport,
  getPortfolioPerformance, getPTPOverview, getRecentActivity, getRecentPayments,
  getTargetVsActual, getTeamPerformance, getPTPDetails,
} from '../../services/reportService';
import { getTenantAuditLogs } from '../../services/auditLogService';
import { getQualityEvaluations } from '../../services/tenantModuleService';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getReportSchedules, createReportSchedule, deleteReportSchedule, updateReportSchedule, getReportRuns } from '../../services/reportScheduleService';
import { getReportDefinitions, createReportDefinition, updateReportDefinition, deleteReportDefinition } from '../../services/reportDefinitionService';

const SECTIONS = [
  ['overview', 'Overview Dashboard'], ['collection', 'Collection Performance'],
  ['campaigns', 'Campaign Reports'], ['agents', 'Agent & Team Reports'],
  ['payments', 'Payment Reports'], ['accounts', 'Account & Portfolio Reports'],
  ['ptp', 'Promise to Pay Reports'], ['qa', 'Quality Assurance Reports'],
  ['activity', 'Activity & Productivity'], ['builder', 'Custom Report Builder'], ['schedules', 'Report Scheduling'],
];
const COLORS = ['#2563eb', '#0d9488', '#f59e0b', '#8b5cf6', '#e11d48', '#64748b'];
const money = (value) => `${localStorage.getItem('activeTenantCurrency') || 'KES'} ${Number(value || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
const unwrap = (result) => result?.value?.data ?? null;
const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const fmtDate = (value) => { if (!value) return '—'; const date = new Date(value); if (Number.isNaN(date.getTime())) return '—'; const timezone=localStorage.getItem('activeTenantTimezone')||'Africa/Nairobi'; const format=localStorage.getItem('activeTenantDateFormat')||'DD/MM/YYYY'; const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(date).map(part=>[part.type,part.value])); const dateLabel=format.replaceAll('DD',parts.day).replaceAll('MM',parts.month).replaceAll('YYYY',parts.year); return `${dateLabel} ${parts.hour}:${parts.minute}`; };

export default function Reports() {
  const { tenantModules, user } = useAuth();
  const { isDark } = useTheme();
  const canViewQa = Boolean(tenantModules.quality_assurance) && ['TENANT_ADMIN','MANAGER'].includes(user?.role);
  const canManageSchedules = ['TENANT_ADMIN','MANAGER'].includes(user?.role);
  const canManageReportViews = ['TENANT_ADMIN','MANAGER'].includes(user?.role);
  const visibleSections = SECTIONS.filter(([id]) => (id !== 'qa' || canViewQa) && (id !== 'schedules' || canManageSchedules));
  const now = new Date();
  const [active, setActive] = useState('overview');
  const [range, setRange] = useState({ start_date: dateValue(new Date(now.getFullYear(), now.getMonth(), 1)), end_date: dateValue(now) });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [partial, setPartial] = useState([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditQuery, setAuditQuery] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [builderSource, setBuilderSource] = useState('agents');
  const [builderName, setBuilderName] = useState('');
  const [selectedColumns, setSelectedColumns] = useState(() => builderColumns('agents'));
  const [savedReports, setSavedReports] = useState([]);
  const [savedReportsLoading, setSavedReportsLoading] = useState(true);
  const [savedReportError, setSavedReportError] = useState('');
  const [savedReportNotice, setSavedReportNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const params = range.start_date && range.end_date ? range : {};
    const requests = [
      getCollectionPerformance(params), getPaymentReport(params), getMonthlyCollectionPerformance(),
      getAgentPerformance(params), getPortfolioPerformance(), getDebtAging(), getTargetVsActual(),
      getCampaignPerformance(params), getPTPOverview(), getAlerts(), getRecentActivity(),
      getRecentPayments(params), getTenantAuditLogs({ ...params, page: auditPage, limit: 100, ...(auditQuery ? { search: auditQuery } : {}) }), canViewQa ? getQualityEvaluations({ ...params, page: 1, limit: 100 }) : Promise.resolve({ data: [] }), getTeamPerformance(params), getPTPDetails(params),
    ];
    const names = ['collection', 'payments', 'monthly', 'agents', 'portfolios', 'aging', 'target', 'campaigns', 'ptp', 'alerts', 'activity', 'recentPayments', 'audit', 'quality', 'teams', 'ptpDetails'];
    const results = await Promise.allSettled(requests);
    if (results[0].status === 'rejected') setError(results[0].reason?.response?.data?.message || 'Unable to load collection reports.');
    const failed = [];
    const next = {};
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') next[names[index]] = result.value?.data ?? null;
      else { next[names[index]] = null; failed.push(names[index]); }
    });
    if (results[12].status === 'fulfilled') next.auditPagination = results[12].value?.pagination || null;
    setReport(next); setPartial(failed); setLoading(false);
  }, [range, canViewQa, auditPage, auditQuery]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const timer = setTimeout(() => setAuditQuery(auditSearch.trim()), 300); return () => clearTimeout(timer); }, [auditSearch]);
  useEffect(() => { let active = true; setSavedReportsLoading(true); getReportDefinitions().then((response) => { if (active) setSavedReports(response.data || []); }).catch((e) => { if (active) setSavedReportError(e.response?.data?.message || 'Unable to load saved report views.'); }).finally(() => { if (active) setSavedReportsLoading(false); }); return () => { active = false; }; }, [user?.tenant_id, user?.tenantId]);

  const methods = Object.entries(report?.payments?.by_method || {}).map(([name, value]) => ({ name, value: Number(value || 0) })).filter((item) => item.value > 0);
  const monthly = (report?.monthly || []).map((row) => ({ ...row, collections: Number(row.collections || 0) }));
  const auditRows = Array.isArray(report?.audit) ? report.audit : (report?.audit?.data || []);
  const filteredAudit = auditRows;
  const builderRows = useMemo(() => ({
    agents: (report?.agents || []).map((x) => [x.agent?.name, x.accounts?.assigned, x.debt?.recovered, x.debt?.outstanding, x.interactions?.total]),
    teams: (report?.teams || []).map((x) => [x.team?.name, x.team?.status, x.members, x.accounts, x.debt?.recovered, x.debt?.outstanding, x.interactions]),
    portfolios: (report?.portfolios || []).map((x) => [x.portfolio?.name, x.accounts?.total, x.debt?.recovery_rate, x.debt?.recovered, x.debt?.outstanding]),
    campaigns: (report?.campaigns || []).map((x) => [x.campaign?.name, x.campaign?.status, x.accounts?.total, x.accounts?.paid, x.debt?.recovered, x.debt?.outstanding]),
    aging: (report?.aging || []).map((x) => [x.age, x.accounts, x.amount]),
    payments: (report?.recentPayments || []).map((x) => [x.payment_date, x.account_number, x.payment_method, x.transaction_reference, x.status, x.amount]),
    ptp: (report?.ptpDetails || []).map((x) => [x.promise_date, x.account?.account_number, x.account?.customer_name, `${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`, x.promise_amount, x.account?.current_balance, x.notes]),
    quality: (report?.quality || []).map((x) => [x.createdAt, `${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`, x.score, x.result, x.notes]),
    audit: auditRows.map((x) => [x.created_at,x.user?.email || 'System',x.user?.role,x.action,x.entity_type,x.entity_id,x.description]),
    activity: (report?.activity || []).map((x) => [x.timestamp,x.type,x.name,x.activity]),
  }[builderSource] || []), [report, builderSource, auditRows]);
  const builderColumnIndexes = builderColumns(builderSource).map((column,index) => selectedColumns.includes(column) ? index : -1).filter((index) => index >= 0);
  const builderPreviewColumns = builderColumnIndexes.map((index) => builderColumns(builderSource)[index]);
  const builderPreviewRows = builderRows.map((row) => builderColumnIndexes.map((index) => row[index]));

  const exportCsv = (filename, rows) => {
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
  };
  const exportCurrent = () => {
    if (!report) return;
    const summary = [['Collection report', `${range.start_date} to ${range.end_date}`], ['Metric', 'Value'], ['Total debt', report.collection?.total_debt], ['Recovered', report.collection?.total_recovered], ['Outstanding', report.collection?.outstanding], ['Recovery rate (%)', report.collection?.recovery_rate], ['Payment transactions', report.collection?.payment_transactions], ['Interactions', report.collection?.interactions], ['Payments collected', report.payments?.total_collected], ['Payment count', report.payments?.total_transactions], ['PTP total', report.ptp?.total_ptps], ['PTP overdue', report.ptp?.overdue]];
    const agentRows = [['Agent', 'Assigned accounts', 'Recovered', 'Outstanding', 'Interactions'], ...builderRowsFor('agents')];
    const portfolioRows = [['Portfolio', 'Accounts', 'Recovery rate', 'Recovered', 'Outstanding'], ...builderRowsFor('portfolios')];
    const campaignRows = [['Campaign', 'Status', 'Accounts', 'Paid', 'Recovered', 'Outstanding'], ...builderRowsFor('campaigns')];
    const agingRows = [['Debt age', 'Accounts', 'Amount'], ...builderRowsFor('aging')];
    const teamRows = [['Team', 'Status', 'Members', 'Accounts', 'Recovered', 'Outstanding', 'Interactions'], ...(report.teams || []).map((x) => [x.team?.name,x.team?.status,x.members,x.accounts,x.debt?.recovered,x.debt?.outstanding,x.interactions])];
    const paymentRows = [['Date','Account','Method','Reference','Status','Amount'], ...(report.recentPayments || []).map((x) => [x.payment_date,x.account_number,x.payment_method,x.transaction_reference,x.status,x.amount])];
    const ptpRows = [['Promise date','Account','Customer','Agent','Promised amount','Current balance','Notes'], ...(report.ptpDetails || []).map((x) => [x.promise_date,x.account?.account_number,x.account?.customer_name,`${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`,x.promise_amount,x.account?.current_balance,x.notes])];
    const qaRows = [['Evaluation date','Agent','Score','Result','Notes'], ...(report.quality || []).map((x) => [x.createdAt,`${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`,x.score,x.result,x.notes])];
    const auditExport = [['When', 'Who', 'Role', 'Action', 'Entity', 'Record ID', 'Details'], ...auditRows.map((x) => [x.created_at, x.user?.email || 'System', x.user?.role, x.action, x.entity_type, x.entity_id, x.description])];
    exportCsv(`reports-${range.start_date}-to-${range.end_date}.csv`, [...summary, [], ...agentRows, [], ...teamRows, [], ...portfolioRows, [], ...campaignRows, [], ...agingRows, [], ...paymentRows, [], ...ptpRows, [], ...qaRows, [], ...auditExport]);
  };
  const builderRowsFor = (source) => ({
    agents: (report?.agents || []).map((x) => [x.agent?.name, x.accounts?.assigned, x.debt?.recovered, x.debt?.outstanding, x.interactions?.total]),
    portfolios: (report?.portfolios || []).map((x) => [x.portfolio?.name, x.accounts?.total, x.debt?.recovery_rate, x.debt?.recovered, x.debt?.outstanding]),
    campaigns: (report?.campaigns || []).map((x) => [x.campaign?.name, x.campaign?.status, x.accounts?.total, x.accounts?.paid, x.debt?.recovered, x.debt?.outstanding]),
    aging: (report?.aging || []).map((x) => [x.age, x.accounts, x.amount]),
  }[source] || []);
  const saveBuilder = async () => {
    const name = builderName.trim(); if (!name || !canManageReportViews || !selectedColumns.length) return;
    setSavedReportError(''); setSavedReportNotice('');
    const payload = { name, source: builderSource, columns: selectedColumns, start_date: range.start_date || null, end_date: range.end_date || null };
    const existing = savedReports.find((item) => item.name.toLowerCase() === name.toLowerCase());
    try {
      const response = existing ? await updateReportDefinition(existing.report_definition_id,payload) : await createReportDefinition(payload);
      setSavedReports((current) => existing ? current.map((item) => item.report_definition_id === existing.report_definition_id ? response.data : item) : [...current,response.data].sort((a,b)=>a.name.localeCompare(b.name)));
      setBuilderName(''); setSavedReportNotice('Saved report view is available to this tenant.');
    } catch (e) { setSavedReportError(e.response?.data?.message || 'Unable to save report view.'); }
  };
  const loadBuilder = (item) => { setBuilderSource(item.source); setSelectedColumns(item.columns || builderColumns(item.source)); setBuilderName(item.name); setRange({ start_date: item.start_date || '', end_date: item.end_date || '' }); setActive('builder'); };
  const removeBuilder = async (item) => { try { await deleteReportDefinition(item.report_definition_id); setSavedReports((current)=>current.filter((saved)=>saved.report_definition_id!==item.report_definition_id)); setSavedReportNotice('Saved report view deleted.'); } catch(e) { setSavedReportError(e.response?.data?.message || 'Unable to delete report view.'); } };

  return <div className="mx-auto max-w-[1500px] space-y-6 pb-10">
    <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"><div><p className="text-sm font-medium text-blue-600 dark:text-blue-400">TENANT REPORTS</p><h1 className="mt-1 font-serif text-3xl font-semibold text-slate-900 dark:text-white">Reports</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Collection, account, payment, campaign, productivity, and audit reporting.</p></div><div className="flex flex-wrap items-end gap-2"><label className="text-xs text-slate-500">From<input type="date" value={range.start_date} max={range.end_date} onChange={(e) => setRange((v) => ({ ...v, start_date: e.target.value }))} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"/></label><label className="text-xs text-slate-500">To<input type="date" value={range.end_date} min={range.start_date} onChange={(e) => setRange((v) => ({ ...v, end_date: e.target.value }))} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"/></label><button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:text-slate-200"><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/>Refresh</button><button type="button" onClick={exportCurrent} disabled={!report || loading} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><Download size={15}/>Export CSV</button></div></header>
    {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}
    {partial.length > 0 && <p className="text-xs text-amber-600">Some sections did not load: {partial.join(', ')}.</p>}
    <nav aria-label="Report submodules" className="flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">{visibleSections.map(([id,label]) => <button key={id} type="button" onClick={() => setActive(id)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${active === id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}>{label}</button>)}</nav>
    {active === 'overview' && <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[[Wallet,'Total debt',money(report?.collection?.total_debt)],[Target,'Recovered',money(report?.collection?.total_recovered)],[Activity,'Outstanding',money(report?.collection?.outstanding)],[Users,'Payments',Number(report?.payments?.total_transactions || 0).toLocaleString()]].map(([Icon,label,value]) => <Stat key={label} Icon={Icon} label={label} value={loading ? '—' : value}/>)}</div><OverviewCharts monthly={monthly} methods={methods} loading={loading} isDark={isDark}/></>}
    {active === 'collection' && <div className="grid gap-6 xl:grid-cols-2"><CollectionCard report={report} loading={loading}/><Panel title="Monthly collections" subtitle="Recorded collections by month">{chart(monthly, 'collections')}</Panel></div>}
    {active === 'campaigns' && <DataTable title="Campaign performance" columns={['Campaign','Status','Accounts','Paid','Promised','Recovered','Outstanding']} rows={(report?.campaigns || []).map((x) => [<Link className="font-medium text-blue-600 hover:underline" to={`/campaigns/${x.campaign?.campaign_id}`}>{x.campaign?.name}</Link>,x.campaign?.status,x.accounts?.total,x.accounts?.paid,x.accounts?.promised_to_pay,money(x.debt?.recovered),money(x.debt?.outstanding)])} loading={loading}/>}
    {active === 'agents' && <><DataTable title="Agent performance" columns={['Agent','Status','Assigned','Paid','Promised','Recovered','Outstanding','Interactions']} rows={(report?.agents || []).map((x) => [x.agent?.name,x.agent?.status,x.accounts?.assigned,x.accounts?.paid,x.accounts?.promised_to_pay,money(x.debt?.recovered),money(x.debt?.outstanding),x.interactions?.total])} loading={loading}/><DataTable title="Team performance" columns={['Team','Status','Members','Accounts','Recovered','Outstanding','Interactions']} rows={(report?.teams || []).map((x) => [x.team?.name,x.team?.status,x.members,x.accounts,money(x.debt?.recovered),money(x.debt?.outstanding),x.interactions])} loading={loading}/></>}
    {active === 'payments' && <div className="grid gap-6 xl:grid-cols-2"><Panel title="Payment methods" subtitle={`${localStorage.getItem('activeTenantCurrency') || 'KES'} ${Number(report?.payments?.total_collected || 0).toLocaleString()} collected`}>{chart(methods, 'value', 'name')}</Panel><DataTable title="Recent payments" columns={['Date','Account','Method','Reference','Status','Amount']} rows={(report?.recentPayments || []).map((x) => [fmtDate(x.payment_date),<Link className="font-medium text-blue-600 hover:underline" to={`/accounts/${x.account_id}`}>{x.account_number}</Link>,x.payment_method,x.transaction_reference,x.status,money(x.amount)])} loading={loading}/></div>}
    {active === 'accounts' && <div className="grid gap-6 xl:grid-cols-2"><DataTable title="Portfolio performance" columns={['Portfolio','Accounts','Paid','Promised','Recovery rate','Recovered','Outstanding']} rows={(report?.portfolios || []).map((x) => [<Link className="font-medium text-blue-600 hover:underline" to={`/portfolios/${x.portfolio?.portfolio_id}`}>{x.portfolio?.name}</Link>,x.accounts?.total,x.accounts?.paid,x.accounts?.promised_to_pay,`${Number(x.debt?.recovery_rate || 0).toFixed(1)}%`,money(x.debt?.recovered),money(x.debt?.outstanding)])} loading={loading}/><Aging rows={report?.aging || []} loading={loading}/></div>}
    {active === 'ptp' && <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat Icon={CalendarDays} label="Total promises" value={report?.ptp?.total_ptps ?? '—'}/><Stat Icon={CalendarDays} label="Due today" value={report?.ptp?.due_today ?? '—'}/><Stat Icon={AlertTriangle} label="Overdue" value={report?.ptp?.overdue ?? '—'}/><Stat Icon={CalendarDays} label="Promised amount" value={money(report?.ptp?.promised_amount)}/></div><DataTable title="Promise to pay history" columns={['Promise date','Account','Customer','Agent','Promise amount','Balance','Notes']} rows={(report?.ptpDetails || []).map((x) => [fmtDate(x.promise_date),<Link className="font-medium text-blue-600 hover:underline" to={`/accounts/${x.account?.account_id}`}>{x.account?.account_number}</Link>,x.account?.customer_name,`${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`,money(x.promise_amount),money(x.account?.current_balance),x.notes])} loading={loading}/></div>}
    {active === 'qa' && <><DataTable title="Quality evaluation history" columns={['Date','Agent','Score','Result','Evaluator notes']} rows={(report?.quality || []).map((x) => [fmtDate(x.createdAt),`${x.agent?.first_name || ''} ${x.agent?.last_name || ''}`,`${x.score}%`,x.result,x.notes])} loading={loading}/><p className="text-sm text-slate-500">Reviews recorded: {(report?.quality || []).length} · Average score: {(report?.quality || []).length ? Math.round(report.quality.reduce((sum,x)=>sum+Number(x.score||0),0)/report.quality.length) : 0}%</p></>}
    {active === 'activity' && <div className="space-y-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-white">Who did what · Audit trail</h2><p className="text-sm text-slate-500">Tenant administrative changes within the selected period.</p></div><input value={auditSearch} onChange={(e) => { setAuditPage(1); setAuditSearch(e.target.value); }} placeholder="Search actor, action, record…" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"/><button type="button" onClick={() => exportCsv('tenant-audit-trail.csv', [['When','Who','Role','Action','Entity','ID','Details'],...filteredAudit.map((x) => [fmtDate(x.created_at),x.user?.email,x.user?.role,x.action,x.entity_type,x.entity_id,x.description])])} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:text-slate-200"><Download size={15}/>Export page</button></div><DataTable title="System activity audit trail" columns={['When','Who','Role','Action','Entity','ID','Details']} rows={filteredAudit.map((x) => [fmtDate(x.created_at),x.user?.email || 'System',x.user?.role,x.action,x.entity_type,x.entity_id,x.description])} loading={loading}/><div className="flex items-center justify-between text-sm text-slate-500"><span>Page {report?.auditPagination?.page || auditPage} of {Math.max(1,report?.auditPagination?.pages || 1)} · {report?.auditPagination?.total || 0} events</span><div className="flex gap-2"><button type="button" disabled={auditPage<=1||loading} onClick={()=>setAuditPage(page=>Math.max(1,page-1))} className="rounded border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700">Previous</button><button type="button" disabled={loading||auditPage>=(report?.auditPagination?.pages||1)} onClick={()=>setAuditPage(page=>page+1)} className="rounded border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700">Next</button></div></div><DataTable title="Recent collection activity" columns={['When','Type','Person','Activity']} rows={(report?.activity || []).map((x) => [fmtDate(x.timestamp),x.type,x.name,x.activity])} loading={loading}/></div>}
    {active === 'schedules' && <ReportSchedules />}
    {active === 'builder' && <div className="space-y-5"><Panel title="Custom report builder" subtitle="Choose a data source, select columns, set the date range above, and save a tenant-shared view."><div className="flex flex-col gap-3 lg:flex-row lg:items-end"><label className="text-sm text-slate-600 dark:text-slate-300">Data source<select value={builderSource} onChange={(e) => { const source=e.target.value; setBuilderSource(source); setSelectedColumns(builderColumns(source)); }} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"><option value="agents">Agent performance</option><option value="teams">Team performance</option><option value="portfolios">Portfolio performance</option><option value="campaigns">Campaign performance</option><option value="aging">Debt aging</option><option value="payments">Recent payments</option><option value="ptp">Promise to pay</option>{canViewQa&&<option value="quality">QA evaluations</option>}<option value="audit">Audit trail</option><option value="activity">Collection activity</option></select></label>{canManageReportViews&&<><label className="text-sm text-slate-600 dark:text-slate-300">View name<input value={builderName} maxLength={100} onChange={(e) => setBuilderName(e.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"/></label><button type="button" onClick={saveBuilder} disabled={!builderName.trim()||!selectedColumns.length} className="self-end rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:text-slate-200">Save view</button></>}<button type="button" onClick={() => exportCsv(`custom-${builderSource}.csv`, [builderPreviewColumns,...builderPreviewRows])} disabled={!builderPreviewColumns.length} className="inline-flex self-end items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50"><Download size={14}/>Export custom</button></div><div className="mt-4"><p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Included columns</p><div className="flex flex-wrap gap-2">{builderColumns(builderSource).map((column)=><label key={column} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:text-slate-300"><input type="checkbox" checked={selectedColumns.includes(column)} onChange={(e)=>setSelectedColumns((current)=>e.target.checked?[...current,column]:current.filter((value)=>value!==column))}/>{column}</label>)}</div></div>{savedReportError&&<p role="alert" className="mt-3 text-sm text-red-600">{savedReportError}</p>}{savedReportNotice&&<p role="status" className="mt-3 text-sm text-emerald-700">{savedReportNotice}</p>}</Panel><DataTable title={`Preview · ${builderSource}`} columns={builderPreviewColumns} rows={builderPreviewRows} loading={loading}/><Panel title="Saved tenant report views" subtitle="Available to users in this tenant with Reports access.">{savedReportsLoading?<p className="text-sm text-slate-500">Loading saved views…</p>:savedReports.length===0?<p className="text-sm text-slate-500">No saved report views yet.</p>:<div className="flex flex-wrap gap-2">{savedReports.map((item)=><div key={item.report_definition_id} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 dark:border-slate-700"><button type="button" onClick={()=>loadBuilder(item)} className="text-xs text-slate-700 hover:text-blue-600 dark:text-slate-200">{item.name}</button>{canManageReportViews&&<button type="button" onClick={()=>removeBuilder(item)} aria-label={`Delete ${item.name}`} className="text-xs text-red-600">×</button>}</div>)}</div>}</Panel></div>}
    <p className="text-xs text-slate-400">The selected range filters dated collection, payment, campaign, agent interaction, team interaction, PTP history, QA, and audit records. Portfolio balances and debt aging show current account state. Select linked campaign, portfolio, or account rows to open their detail pages.</p>
  </div>;
}
function OverviewCharts({ monthly, methods, loading, isDark }) {
  const monthlyTotal = monthly.reduce((total, row) => total + Number(row.collections || 0), 0);
  const paymentTotal = methods.reduce((total, item) => total + item.value, 0);
  const axis = isDark ? '#94a3b8' : '#64748b';
  const grid = isDark ? '#263449' : '#e8edf5';
  const tooltip = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    borderRadius: 12,
    boxShadow: '0 12px 30px rgba(15, 23, 42, .16)',
    color: isDark ? '#f8fafc' : '#0f172a',
    padding: '10px 12px',
  };

  return <div className="grid gap-6 xl:grid-cols-5">
    <div className="xl:col-span-3"><Panel title="Monthly collections" subtitle="Recovered value across the current calendar year">
      <div className="mb-3 flex items-end justify-between gap-3"><div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Collected this year</p><p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-white">{loading ? '—' : money(monthlyTotal)}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">Monthly trend</span></div>
      <div className="h-[290px] w-full">
        {monthly.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{ top: 10, right: 8, left: 4, bottom: 0 }}>
          <defs><linearGradient id="monthlyCollectionGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1"/><stop offset="100%" stopColor="#3b82f6"/></linearGradient></defs>
          <CartesianGrid vertical={false} stroke={grid} strokeDasharray="4 6"/>
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: axis, fontSize: 11 }} tickFormatter={(value) => String(value).slice(0, 3)} interval={0} minTickGap={0} dy={10}/>
          <YAxis axisLine={false} tickLine={false} tick={{ fill: axis, fontSize: 11 }} tickFormatter={(value) => `${currencyLabel()} ${compactAmount(value)}`} width={74}/>
          <Tooltip cursor={{ fill: isDark ? 'rgba(99,102,241,.10)' : 'rgba(99,102,241,.08)' }} contentStyle={tooltip} labelStyle={{ color: axis, fontSize: 12, marginBottom: 4 }} formatter={(value) => [money(value), 'Collected']}/>
          <Bar dataKey="collections" name="Collected" fill="url(#monthlyCollectionGradient)" radius={[7, 7, 2, 2]} maxBarSize={44}/>
        </BarChart></ResponsiveContainer> : <Empty loading={loading}/>}
      </div>
    </Panel></div>
    <div className="xl:col-span-2"><Panel title="Payment methods" subtitle="How recorded payments were received">
      {methods.length ? <>
        <div className="relative mx-auto h-[225px] w-full max-w-[320px]">
          <ResponsiveContainer width="100%" height="100%"><PieChart>
            <Pie data={methods} dataKey="value" nameKey="name" innerRadius={67} outerRadius={92} paddingAngle={3} stroke={isDark ? '#0f172a' : '#ffffff'} strokeWidth={3}>
              {methods.map((item, index) => <Cell key={item.name} fill={COLORS[index % COLORS.length]}/>)}
            </Pie>
            <Tooltip contentStyle={tooltip} formatter={(value, name) => [money(value), name]} itemStyle={{ color: isDark ? '#e2e8f0' : '#334155' }}/>
          </PieChart></ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-xs font-medium text-slate-500">Total collected</span><strong className="mt-1 max-w-[150px] truncate text-lg font-semibold tabular-nums text-slate-900 dark:text-white">{loading ? '—' : money(paymentTotal)}</strong></div>
        </div>
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {[...methods].sort((a, b) => b.value - a.value).map((item) => {
            const index = methods.findIndex((entry) => entry.name === item.name);
            const share = paymentTotal ? Math.round(item.value / paymentTotal * 100) : 0;
            return <div key={item.name} className="flex items-center gap-2.5 text-sm"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}/><span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">{item.name.replaceAll('_', ' ')}</span><span className="text-xs text-slate-400">{share}%</span><span className="min-w-[88px] text-right text-sm font-medium tabular-nums text-slate-800 dark:text-slate-100">{money(item.value)}</span></div>;
          })}
        </div>
      </> : <div className="flex h-[290px] items-center justify-center"><Empty loading={loading}/></div>}
    </Panel></div>
  </div>;
}

function currencyLabel() { try { return localStorage.getItem('activeTenantCurrency') || 'KES'; } catch { return 'KES'; } }
function compactAmount(value) { const amount = Number(value || 0); if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}m`; if (amount >= 10_000) return `${Math.round(amount / 1_000)}k`; if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}k`; return amount.toLocaleString(); }
function builderColumns(source) { return ({ agents:['Agent','Assigned','Recovered','Outstanding','Interactions'], teams:['Team','Status','Members','Accounts','Recovered','Outstanding','Interactions'], portfolios:['Portfolio','Accounts','Recovery %','Recovered','Outstanding'], campaigns:['Campaign','Status','Accounts','Paid','Recovered','Outstanding'], aging:['Age','Accounts','Amount'], payments:['Date','Account','Method','Reference','Status','Amount'], ptp:['Promise date','Account','Customer','Agent','Promise amount','Balance','Notes'], quality:['Date','Agent','Score','Result','Notes'], audit:['When','Who','Role','Action','Entity','ID','Details'], activity:['When','Type','Person','Activity'] })[source] || []; }
function Stat({ Icon, label, value }) { return <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><Icon size={17} className="text-blue-600"/></div><p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{value}</p></div>; }
function Panel({ title, subtitle, children }) { return <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>{subtitle && <p className="mb-4 mt-1 text-sm text-slate-500">{subtitle}</p>}{children}</section>; }
function DataTable({ title, columns, rows, loading }) { return <Panel title={title}><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{columns.map((column) => <th key={column} className="whitespace-nowrap border-b border-slate-100 px-3 py-2 text-xs font-medium uppercase text-slate-500 dark:border-slate-800">{column}</th>)}</tr></thead><tbody>{rows.map((row,index) => <tr key={`${title}-${index}`} className="border-b border-slate-50 text-slate-700 dark:border-slate-800 dark:text-slate-300">{row.map((value,cell) => <td key={cell} className="max-w-xs whitespace-nowrap px-3 py-2">{value ?? '—'}</td>)}</tr>)}{!rows.length && <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-slate-400">{loading ? 'Loading…' : 'No data available.'}</td></tr>}</tbody></table></div></Panel>; }
function Empty({ loading }) { return <div className="flex min-h-32 items-center justify-center text-sm text-slate-400">{loading ? 'Loading report…' : 'No report data available.'}</div>; }
function chart(data, dataKey, nameKey = 'month') { return data.length ? <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey={nameKey}/><YAxis/><Tooltip formatter={(value) => money(value)}/><Bar dataKey={dataKey} fill="#2563eb" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div> : <Empty loading={false}/>; }
function CollectionCard({ report, loading }) { return <Panel title="Collection performance" subtitle="Selected collection summary"><dl className="space-y-4">{[['Total debt',money(report?.collection?.total_debt)],['Recovered',money(report?.collection?.total_recovered)],['Outstanding',money(report?.collection?.outstanding)],['Recovery rate',`${Number(report?.collection?.recovery_rate || 0).toFixed(1)}%`],['Accounts paid',report?.collection?.accounts_paid],['Accounts promised',report?.collection?.accounts_promised],['Interactions',report?.collection?.interactions]].map(([label,value]) => <div key={label} className="flex justify-between gap-4 text-sm"><dt className="text-slate-500">{label}</dt><dd className="font-medium text-slate-900 dark:text-white">{loading ? '—' : value ?? '—'}</dd></div>)}</dl></Panel>; }
function Aging({ rows, loading }) { return <Panel title="Debt aging" subtitle="Outstanding balance by debt age">{rows.length ? <div className="space-y-4">{rows.map((item,index) => { const max=Math.max(1,...rows.map((row)=>Number(row.amount||0))); const pct=Number(item.amount||0)/max*100; return <div key={item.age}><div className="flex justify-between text-sm"><span>{item.age} days</span><span>{money(item.amount)} · {item.accounts} accounts</span></div><div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-2 rounded-full" style={{width:`${pct}%`,background:COLORS[index%COLORS.length]}}/></div></div>; })}</div> : <Empty loading={loading}/>}</Panel>; }

function ReportSchedules() {
  const [rows,setRows]=useState([]);const [runs,setRuns]=useState([]);const [form,setForm]=useState({frequency:'WEEKLY',schedule_time:'08:00'});const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const load=async()=>{setLoading(true);try{const [s,r]=await Promise.all([getReportSchedules(),getReportRuns()]);setRows(s.data||[]);setRuns(r.data||[]);}catch(e){setError(e.response?.data?.message||'Unable to load schedules and generated reports.');}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  const save=async(e)=>{e.preventDefault();setSaving(true);setError('');setNotice('');try{const r=await createReportSchedule(form);setRows((current)=>[r.data,...current]);setNotice(r.message||'In-app schedule activated.');}catch(err){setError(err.response?.data?.message||'Unable to save schedule.');}finally{setSaving(false);}};
  const remove=async(id)=>{try{await deleteReportSchedule(id);setRows((current)=>current.filter((x)=>x.schedule_id!==id));}catch(e){setError(e.response?.data?.message||'Unable to delete schedule.');}};
  const toggle=async(row)=>{try{const r=await updateReportSchedule(row.schedule_id,{enabled:!row.enabled});setRows((current)=>current.map((x)=>x.schedule_id===row.schedule_id?r.data:x));}catch(e){setError(e.response?.data?.message||'Unable to update schedule.');}};
  const download=(run)=>{const payload=run.payload||{};const rows=[['Scheduled collection summary'],['Period start',fmtDate(run.period_start)],['Period end',fmtDate(run.period_end)],['Generated at',fmtDate(run.generated_at)],[],['Metric','Value'],['Accounts',payload.accounts?.total],['Total debt',payload.accounts?.total_debt],['Recovered',payload.accounts?.recovered],['Outstanding',payload.accounts?.outstanding],['Payments',payload.payments?.transactions],['Payments collected',payload.payments?.total_collected],['Interactions',payload.activity?.interactions],['Active agents',payload.agents?.active],[],['Collection status','Accounts'],...Object.entries(payload.accounts?.by_status||{}).map(([status,count])=>[status,count.count])];const csv=rows.map((row)=>row.map((value)=>`"${String(value??'').replaceAll('"','""')}"`).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`scheduled-report-${run.report_run_id}.csv`;a.click();URL.revokeObjectURL(url);};
  return <div className="space-y-6"><Panel title="In-app report schedule" subtitle="Choose when this tenant’s aggregate collection summary is generated. Reports stay in this tenant and are not emailed."><form onSubmit={save} className="grid gap-4 sm:grid-cols-3"><label className="text-sm text-slate-600 dark:text-slate-300">Frequency<select value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})} className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option></select></label><label className="text-sm text-slate-600 dark:text-slate-300">Time<input required type="time" value={form.schedule_time} onChange={e=>setForm({...form,schedule_time:e.target.value})} className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"/></label><button disabled={saving} className="self-end rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving?'Saving…':'Create schedule'}</button></form>{error&&<p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}{notice&&<p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}</Panel><DataTable title="Saved schedules" columns={['Frequency','Time','State','Next run','Last run','']} rows={rows.map(x=>[x.frequency,x.schedule_time,x.enabled?'Active':'Paused',fmtDate(x.next_run_at),fmtDate(x.last_run_at),<div className="flex gap-3"><button key={`toggle-${x.schedule_id}`} onClick={()=>toggle(x)} className="text-blue-600">{x.enabled?'Pause':'Resume'}</button><button key={`delete-${x.schedule_id}`} onClick={()=>remove(x.schedule_id)} className="text-red-600">Delete</button></div>])} loading={loading}/><DataTable title="Generated report history" columns={['Generated','Period','Accounts','Payments','Collected','Interactions','']} rows={runs.map(x=>[fmtDate(x.generated_at),`${fmtDate(x.period_start)} – ${fmtDate(x.period_end)}`,x.payload?.accounts?.total,x.payload?.payments?.transactions,money(x.payload?.payments?.total_collected),x.payload?.activity?.interactions,<button key={`run-${x.report_run_id}`} onClick={()=>download(x)} className="inline-flex items-center gap-1 text-blue-600"><Download size={14}/>CSV</button>])} loading={loading}/></div>;
}
