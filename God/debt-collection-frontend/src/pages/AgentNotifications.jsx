import { useEffect, useState } from 'react';
import { Bell, Check, RefreshCw } from 'lucide-react';
import { getTenantNotifications, markTenantNotificationRead } from '../services/tenantNotificationService';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

export default function AgentNotifications(){
  const {t}=useAgentLanguage();
  const [notifications,setNotifications]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[filter,setFilter]=useState('ALL'),[search,setSearch]=useState('');
  const load=async()=>{setLoading(true);setError('');try{const result=await getTenantNotifications();setNotifications(result.data||[])}catch(e){setError(e.response?.data?.message||'Could not load your notifications.')}finally{setLoading(false)}};
  useEffect(()=>{
    let active=true;
    getTenantNotifications().then(result=>{
      if(active)setNotifications(result.data||[]);
    }).catch(error=>{
      if(active)setError(error.response?.data?.message||'Could not load your notifications.');
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[]);
  const markRead=async(item)=>{try{await markTenantNotificationRead(item.notification_id);setNotifications(current=>current.map(row=>row.notification_id===item.notification_id?{...row,is_read:true}:row))}catch(e){setError(e.response?.data?.message||'Could not update this notification.')}};
  const visible=notifications.filter(item=>(filter==='ALL'||(filter==='UNREAD'?!item.is_read:item.is_read))&&`${item.title} ${item.message}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-4"><header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Your updates</p><h2 className="mt-1 text-xl font-semibold">{t('Notification center')}</h2><p className="mt-1 text-sm text-slate-400">New and read notifications for your agent account.</p></div><button onClick={load} disabled={loading} aria-label="Refresh notifications" className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-50"><RefreshCw size={15} className={loading?'animate-spin':''}/></button></header><div className="flex flex-wrap items-center gap-2"><div className="flex gap-2">{[['ALL','All'],['UNREAD','Unread'],['READ','Read']].map(([key,label])=><button key={key} onClick={()=>setFilter(key)} className={`rounded-lg px-3 py-2 text-xs ${filter===key?'bg-indigo-500 text-white':'border border-white/10 text-slate-300'}`}>{t(label)}{key==='UNREAD'?` (${notifications.filter(item=>!item.is_read).length})`:''}</button>)}</div><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search notifications" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111b31] px-3 py-2 text-sm outline-none focus:border-indigo-400"/></div>{error&&<p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}{visible.map(item=><article key={item.notification_id} className={`rounded-xl border p-4 ${item.is_read?'border-white/5 bg-[#101a2e]':'border-indigo-400/20 bg-[#111b31]'}`}><div className="flex items-start justify-between gap-4"><div className="flex gap-3"><Bell size={17} className="mt-0.5 shrink-0 text-indigo-300"/><div><h3 className="font-medium">{item.title}</h3><p className="mt-1 text-sm text-slate-400">{item.message}</p><p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p></div></div>{!item.is_read&&<button onClick={()=>markRead(item)} aria-label="Mark notification as read" className="rounded-lg border border-white/10 p-2 text-indigo-200"><Check size={15}/></button>}</div></article>)}{!loading&&!visible.length&&<p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">{notifications.length?'No notifications match this view.':'No notifications right now.'}</p>}{loading&&<p className="text-center text-sm text-slate-400">Loading your notifications…</p>}</div>;
}
