import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Search } from 'lucide-react';
import { getMyAgentPayments } from '../services/agentWorkspaceService';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

const money=value=>{
  const currency=localStorage.getItem('activeTenantCurrency')||'KES';
  return new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:0}).format(Number(value||0));
};
const dateLabel=value=>value?new Date(value).toLocaleString(): '—';

export default function AgentPaymentHistory(){
  const {t}=useAgentLanguage();
  const [payments,setPayments]=useState([]);
  const [search,setSearch]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');

  useEffect(()=>{
    let active=true;
    getMyAgentPayments().then(result=>{
      if(active)setPayments(result.data||[]);
    }).catch(requestError=>{
      if(active)setError(requestError.response?.data?.message||'Unable to load your payment history.');
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[]);

  const visible=useMemo(()=>payments.filter(payment=>{
    const account=payment.account||{};
    const query=search.trim().toLowerCase();
    return !query||`${account.customer_name||''} ${account.account_number||payment.account_id} ${payment.transaction_reference||''}`.toLowerCase().includes(query);
  }),[payments,search]);
  const total=visible.reduce((sum,payment)=>sum+Number(payment.amount||0),0);

  return <div className="space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-widest text-indigo-300">{t('Your records')}</p><h2 className="mt-1 text-xl font-semibold">{t('Payments')}</h2><p className="mt-1 text-sm text-slate-400">Payments recorded by you and payments posted to your assigned accounts appear here. Record a payment from the account you are working on.</p></header>
    {error&&<p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2"><Summary label="Payments shown" value={visible.length}/><Summary label="Amount shown" value={money(total)}/></div>
    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111b31] px-3"><Search size={15} className="text-slate-500"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search account, customer, or reference" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"/></label>
    <section className="overflow-hidden rounded-xl border border-white/10 bg-[#111b31]">
      <div className="hidden overflow-x-auto sm:block"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-white/[.025] text-[11px] uppercase text-slate-500"><tr>{['Date','Account','Method','Reference','Amount','Status','Recorded by'].map(label=><th key={label} className="px-4 py-3">{label}</th>)}</tr></thead><tbody>{visible.map(payment=><tr key={payment.payment_id} className="border-t border-white/5"><td className="px-4 py-3 text-slate-400">{dateLabel(payment.payment_date)}</td><td>{payment.account?.customer_name||`Account #${payment.account_id}`}<span className="block text-xs text-slate-500">{payment.account?.account_number||`#${payment.account_id}`}</span></td><td>{payment.payment_method}</td><td>{payment.transaction_reference||'—'}</td><td className="font-semibold">{money(payment.amount)}</td><td>{payment.status}</td><td>{payment.recorded_by_me?'Me':'Organization'}</td></tr>)}</tbody></table></div>
      <div className="divide-y divide-white/5 sm:hidden">{visible.map(payment=><article key={payment.payment_id} className="space-y-2 p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-medium">{payment.account?.customer_name||`Account #${payment.account_id}`}</p><p className="text-xs text-slate-400">{dateLabel(payment.payment_date)} · {payment.payment_method}</p></div><strong>{money(payment.amount)}</strong></div><p className="text-xs text-slate-500">{payment.transaction_reference||'No reference'} · {payment.status} · {payment.recorded_by_me?'Recorded by me':'Recorded by organization'}</p></article>)}</div>
      {!loading&&!visible.length&&<p className="p-8 text-center text-sm text-slate-500"><CreditCard className="mx-auto mb-2 opacity-50" size={22}/>{search?'No payments match that search.':'Payments you record from an account will appear here.'}</p>}
      {loading&&<p className="p-8 text-center text-sm text-slate-400">Loading your payment history…</p>}
    </section>
    <p className="text-xs text-slate-500">Showing up to the latest 500 payments recorded by you or posted to your assigned accounts.</p>
  </div>;
}

function Summary({label,value}){return <article className="rounded-xl border border-white/10 bg-[#111b31] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-xl font-semibold">{value}</p></article>}
