import { useEffect, useState } from 'react';
import { Activity, CalendarDays, CreditCard, Phone, RefreshCw, Target, Wallet } from 'lucide-react';
import { getAgentPerformance } from '../services/agentWorkspaceService';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

const dateInputText = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const todayText = () => dateInputText(new Date());
const monthStartText = () => {
  const today = new Date();
  return dateInputText(new Date(today.getFullYear(), today.getMonth(), 1));
};
const money = value => {
  const currency = localStorage.getItem('activeTenantCurrency') || 'KES';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(value || 0));
};

export default function AgentPerformanceRange() {
  const {t}=useAgentLanguage();
  const [startDate, setStartDate] = useState(monthStartText);
  const [endDate, setEndDate] = useState(todayText);
  const [appliedRange, setAppliedRange] = useState({ start_date: monthStartText(), end_date: todayText() });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAgentPerformance(appliedRange).then(response => {
      if (active) setReport(response.data);
    }).catch(requestError => {
      if (active) setError(requestError.response?.data?.message || 'Could not load performance for this period.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [appliedRange]);

  const applyRange = event => {
    event.preventDefault();
    if (startDate > endDate) {
      setError('The start date must be on or before the end date.');
      return;
    }
    setError('');
    setLoading(true);
    setAppliedRange({ start_date: startDate, end_date: endDate });
  };

  const daily = report?.daily || [];
  const maximum = Math.max(1, ...daily.map(day => Number(day.collected || 0)));
  const metrics = [
    { icon: Wallet, label: 'Collected in this period', value: money(report?.collected) },
    { icon: CreditCard, label: 'Payments recorded', value: report?.payment_count || 0 },
    { icon: Phone, label: 'Collection attempts', value: report?.interaction_count || 0 },
    { icon: Activity, label: 'Accounts contacted', value: report?.contacted_accounts || 0 },
    { icon: Target, label: 'Promises to pay', value: report?.promises_made || 0 },
    { icon: CalendarDays, label: 'Broken promises', value: report?.broken_promises || 0 },
  ];

  return <div className="space-y-5">
    <header>
      <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Personal results</p>
      <h2 className="mt-1 text-xl font-semibold">{t('My Performance')}</h2>
      <p className="mt-1 text-sm text-slate-400">Choose any date range to review your activity and collections.</p>
    </header>

    <form onSubmit={applyRange} className="grid gap-3 rounded-xl border border-white/10 bg-[#111b31] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="text-xs text-slate-400">{t('From')}<input required type="date" value={startDate} max={endDate} onChange={event => setStartDate(event.target.value)} className={field}/></label>
      <label className="text-xs text-slate-400">{t('Through')}<input required type="date" value={endDate} min={startDate} max={todayText()} onChange={event => setEndDate(event.target.value)} className={field}/></label>
      <button disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"><RefreshCw size={15} className={loading?'animate-spin':''}/>{t('Apply dates')}</button>
    </form>

    {error && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(({ icon: Icon, label, value }) => <article key={label} className="rounded-xl border border-white/10 bg-[#111b31] p-4"><div className="flex items-center gap-2 text-xs text-slate-400"><Icon size={16}/>{label}</div><p className="mt-2 text-xl font-semibold">{loading?'…':value}</p></article>)}</div>

    <section className="rounded-xl border border-white/10 bg-[#111b31] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Daily collections</h3><p className="mt-1 text-xs text-slate-400">{appliedRange.start_date} to {appliedRange.end_date}</p></div><p className="text-sm text-slate-400">Contact rate {report?.contact_rate ?? 0}% · Collection rate {report?.collection_rate ?? 0}%</p></div>
      {!daily.length ? <p className="py-10 text-center text-sm text-slate-500">No collection activity in this date range.</p> : <div className="mt-5 flex min-h-52 items-end gap-2 overflow-x-auto border-b border-white/10 pb-2">{daily.map(day => <div key={day.date} className="group flex min-w-12 flex-1 flex-col items-center justify-end gap-2" title={`${day.date}: ${money(day.collected)} collected, ${day.contacts} contact attempts`}><span className="hidden text-[10px] text-slate-400 group-hover:block">{money(day.collected)}</span><div className="w-full max-w-10 rounded-t bg-gradient-to-t from-blue-600 to-indigo-400" style={{ height: `${Math.max(4, Number(day.collected || 0) / maximum * 150)}px` }}/><span className="text-[10px] text-slate-500">{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></div>)}</div>}
    </section>
  </div>;
}

const field = 'mt-1.5 block w-full rounded-lg border border-white/10 bg-[#0c1528] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400';
