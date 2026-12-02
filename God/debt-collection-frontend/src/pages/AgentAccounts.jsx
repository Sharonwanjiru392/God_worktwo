import { useMemo, useState } from 'react';
import { Phone, Search, Wallet } from 'lucide-react';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

const money=(value)=>{const currency=localStorage.getItem('activeTenantCurrency')||'KES';return new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:0}).format(Number(value||0));};
const dateLabel=(value)=>value?new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Never';

export default function AgentAccounts({accounts=[],summary={},amountMonth=0,onOpenAccount,onStartPayment}){
  const {t}=useAgentLanguage();
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('OPEN');
  const [campaign,setCampaign]=useState('ALL');
  const [priority,setPriority]=useState('ALL');
  const [minBalance,setMinBalance]=useState('');
  const [maxBalance,setMaxBalance]=useState('');
  const statuses=[...new Set(accounts.map(account=>account.collection_status||'NO_STATUS'))];
  const campaigns=[...new Map(accounts.filter(account=>account.campaign_id).map(account=>[String(account.campaign_id),{id:account.campaign_id,name:account.campaign_name||`Campaign ${account.campaign_id}`}])).values()];
  const priorities=[...new Set(accounts.map(account=>account.campaign_priority).filter(Boolean))];
  const filtered=useMemo(()=>accounts.filter(account=>{
    const text=`${account.customer_name} ${account.account_number} ${account.customer_phone||''}`.toLowerCase();
    return text.includes(search.toLowerCase())
      &&(status==='ALL'||(status==='OPEN'?Number(account.current_balance)>0&&!['PAID','CLOSED','SETTLED'].includes(account.collection_status)&&!account.contacted_today:(account.collection_status||'NO_STATUS')===status))
      &&(campaign==='ALL'||String(account.campaign_id)===campaign)
      &&(priority==='ALL'||account.campaign_priority===priority)
      &&(minBalance===''||Number(account.current_balance)>=Number(minBalance))
      &&(maxBalance===''||Number(account.current_balance)<=Number(maxBalance));
  }),[accounts,search,status,campaign,priority,minBalance,maxBalance]);

  return <div className="space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-widest text-indigo-300">{t('Your assigned portfolio')}</p><h2 className="mt-1 text-xl font-semibold">{t('My Accounts')}</h2><p className="mt-1 text-sm text-slate-400">Account data is limited to assignments for your agent profile.</p></header>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Summary label={t('Total assigned accounts')} value={summary.assigned_accounts||0}/>
      <Summary label={t('Contacted today')} value={summary.contacted_today||0}/>
      <Summary label={t('Promises due today')} value={summary.ptp_today||0}/>
      <Summary label={t('Collected by me this month')} value={money(amountMonth)}/>
    </div>

    <section className="rounded-2xl border border-white/10 bg-[#111b31] p-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <label className="flex items-center gap-2 rounded-lg border border-white/10 px-3"><Search size={14} className="text-slate-500"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t('Search account or customer')} className="min-w-0 bg-transparent py-2.5 text-xs outline-none"/></label>
        <select value={status} onChange={event=>setStatus(event.target.value)} className={control}><option value="OPEN">{t('Open work')}</option><option value="ALL">{t('All statuses')}</option>{statuses.map(value=><option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select>
        <select value={campaign} onChange={event=>setCampaign(event.target.value)} className={control}><option value="ALL">All campaigns</option>{campaigns.map(value=><option key={value.id} value={value.id}>{value.name}</option>)}</select>
        <select value={priority} onChange={event=>setPriority(event.target.value)} className={control}><option value="ALL">All priorities</option>{priorities.map(value=><option key={value}>{value}</option>)}</select>
        <input type="number" min="0" placeholder="Min balance" value={minBalance} onChange={event=>setMinBalance(event.target.value)} className={control}/>
        <input type="number" min="0" placeholder="Max balance" value={maxBalance} onChange={event=>setMaxBalance(event.target.value)} className={control}/>
      </div>
    </section>

    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111b31]"><table className="w-full min-w-[1080px] text-left text-sm">
      <thead className="bg-white/[.025] text-[11px] uppercase tracking-wide text-slate-500"><tr>{['Account / customer','Outstanding','Status','Campaign','Last contact','PTP','Priority','Actions'].map(label=><th key={label} className="px-4 py-3">{t(label)}</th>)}</tr></thead>
      <tbody>{filtered.map(account=><tr key={account.account_id} className="border-t border-white/5">
        <td className="px-4 py-3"><button onClick={()=>onOpenAccount(account)} className="text-left font-medium hover:text-indigo-300">{account.account_number||`#${account.account_id}`}</button><span className="block text-xs text-slate-400">{account.customer_name}</span></td>
        <td className="px-4 py-3 font-semibold">{money(account.current_balance)}</td><td className="px-4 py-3 text-xs">{(account.collection_status||'NO_STATUS').replaceAll('_',' ')}</td>
        <td className="px-4 py-3 text-xs text-slate-300">{account.campaign_name||'—'}</td><td className="px-4 py-3 text-xs text-slate-400">{dateLabel(account.last_contact_at)}{account.last_contact_outcome&&<span className="block">{account.last_contact_outcome.replaceAll('_',' ')}</span>}</td>
        <td className="px-4 py-3 text-xs">{account.ptp_status||'NONE'}</td><td className="px-4 py-3 text-xs">{account.campaign_priority||'—'}</td>
        <td className="px-4 py-3"><div className="flex items-center gap-2">{account.customer_phone&&<a href={`tel:${account.customer_phone}`} aria-label={`Call ${account.customer_name}`} className="rounded-md border border-white/10 p-2 text-indigo-200"><Phone size={14}/></a>}<button onClick={()=>onStartPayment(account)} className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-1.5 text-xs text-indigo-200"><Wallet size={13}/>{t('Pay')}</button><button onClick={()=>onOpenAccount(account)} className="rounded-md border border-white/10 px-2 py-1.5 text-xs">{t('View / Note')}</button></div></td>
      </tr>)}</tbody>
    </table>{filtered.length===0&&<div role="status" className="flex flex-col items-center gap-3 p-8 text-center"><p className="text-sm text-slate-400">{status==='OPEN'?'No open accounts need attention right now. Paid, closed, settled, zero-balance, or already-contacted accounts are hidden from Open work.':'No assigned accounts match these filters.'}</p><button onClick={()=>{setStatus('ALL');setSearch('');setCampaign('ALL');setPriority('ALL');setMinBalance('');setMaxBalance('')}} className="rounded-lg border border-indigo-400/30 px-3 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-400/10">Show all assigned accounts</button></div>}</div>
  </div>;
}

function Summary({label,value}){return <article className="rounded-xl border border-white/10 bg-[#111b31] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-xl font-semibold">{value}</p></article>}
const control='w-full rounded-lg border border-white/10 bg-[#0c1528] px-3 py-2.5 text-xs text-slate-200 outline-none focus:border-indigo-400';
