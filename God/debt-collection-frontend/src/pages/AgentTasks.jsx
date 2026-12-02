import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Clock3, Phone, RefreshCw } from 'lucide-react';
import { completeAgentTask, getAgentTasks } from '../services/agentWorkspaceService';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

const money=(value)=>{const currency=localStorage.getItem('activeTenantCurrency')||'KES';return new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:0}).format(Number(value||0));};
const dueDate=(value)=>value?new Date(value):null;
const taskKind={PTP_DUE:'Promise to pay due',BROKEN_PROMISE:'Broken promise',FOLLOW_UP_CALL:'Follow-up call',HIGH_PRIORITY:'High-priority account',CALLBACK:'Callback request',OTHER:'Assigned task'};

export default function AgentTasks({onOpenAccount}){
  const {t}=useAgentLanguage();
  const [tasks,setTasks]=useState([]),[completedToday,setCompletedToday]=useState(0),[filter,setFilter]=useState('TODAY'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[completing,setCompleting]=useState(null),[note,setNote]=useState('');
  const load=async()=>{setLoading(true);setError('');try{const response=await getAgentTasks();setTasks(response.data||[]);setCompletedToday(Number(response.completed_today||0));}catch(e){setError(e.response?.data?.message||'Unable to load your tasks.')}finally{setLoading(false)}};
  useEffect(()=>{
    let active=true;
    getAgentTasks().then(response=>{
      if(!active)return;
      setTasks(response.data||[]);
      setCompletedToday(Number(response.completed_today||0));
    }).catch(error=>{
      if(active)setError(error.response?.data?.message||'Unable to load your tasks.');
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[]);
  const startOfToday=useMemo(()=>{const date=new Date();date.setHours(0,0,0,0);return date},[]);
  const endOfToday=new Date(startOfToday.getTime()+86400000);
  const pending=tasks.filter(task=>task.status==='PENDING');
  const dueToday=pending.filter(task=>{const date=dueDate(task.due_at);return !date||(date>=startOfToday&&date<endOfToday)});
  const overdue=pending.filter(task=>{const date=dueDate(task.due_at);return date&&date<startOfToday});
  const upcoming=pending.filter(task=>{const date=dueDate(task.due_at);return date&&date>=endOfToday});
  const visible=filter==='TODAY'?dueToday:filter==='OVERDUE'?overdue:filter==='UPCOMING'?upcoming:tasks.filter(task=>task.status==='COMPLETED');
  const finish=async(task)=>{try{await completeAgentTask(task.task_id,{note});setNotice('Task marked complete.');setNote('');setCompleting(null);await load()}catch(e){setError(e.response?.data?.message||'Could not complete this task.')}};

  return <div className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-300">{t('Your daily to-do list')}</p><h2 className="mt-1 text-xl font-semibold">{t('My Tasks')}</h2><p className="mt-1 text-sm text-slate-400">Follow-ups, promise dates, broken promises, and tasks assigned by your manager.</p></div><button type="button" onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"><RefreshCw size={15} className={loading?'animate-spin':''}/>{t('Refresh')}</button></header>
    {error&&<p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}{notice&&<p role="status" className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><Summary icon={<CalendarClock size={16}/>} label="Tasks due today" value={dueToday.length}/><Summary icon={<Clock3 size={16}/>} label="Overdue tasks" value={overdue.length}/><Summary icon={<CheckCircle2 size={16}/>} label="Completed today" value={completedToday}/></div>
    <div className="flex flex-wrap gap-2">{[['TODAY','Today'],['OVERDUE','Overdue'],['UPCOMING','Upcoming'],['COMPLETED','Completed']].map(([key,label])=><button key={key} onClick={()=>setFilter(key)} className={`rounded-lg px-3 py-2 text-sm ${filter===key?'bg-indigo-500 text-white':'border border-white/10 text-slate-300'}`}>{t(label)}</button>)}</div>
    <div className="space-y-3">{visible.map(task=>{
      const due=dueDate(task.due_at),isLate=due&&due<startOfToday;
      return <article key={task.task_id} className="rounded-xl border border-white/10 bg-[#111b31] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{task.title||taskKind[task.task_type]||'Collection task'}</h3><span className="rounded-full bg-indigo-400/10 px-2 py-1 text-[10px] text-indigo-200">{taskKind[task.task_type]||task.task_type}</span><span className={`rounded-full px-2 py-1 text-[10px] ${task.priority==='URGENT'||isLate?'bg-red-400/10 text-red-200':'bg-white/5 text-slate-300'}`}>{task.priority||'MEDIUM'}</span></div><p className="mt-1 text-sm text-slate-400">{task.account?.customer_name||'No linked account'}{task.account?.account_number?` · ${task.account.account_number}`:''} · {due?due.toLocaleString(): 'No due date'}</p>{task.account&&<p className="mt-1 text-xs text-slate-500">Outstanding {money(task.account.current_balance)}</p>}</div>
          <div className="flex items-center gap-2">{task.account?.account_id&&<button onClick={()=>onOpenAccount(task.account)} className="rounded-md border border-white/10 px-3 py-2 text-xs">View account</button>}{task.account?.customer_phone&&<a href={`tel:${task.account.customer_phone}`} className="rounded-md border border-white/10 p-2 text-indigo-200"><Phone size={14}/></a>}{task.status==='PENDING'&&<button onClick={()=>{setCompleting(String(task.task_id));setNote('')}} className="rounded-md bg-indigo-500 px-3 py-2 text-xs font-semibold">Mark done</button>}</div>
        </div>
        {completing===String(task.task_id)&&<form onSubmit={event=>{event.preventDefault();finish(task)}} className="mt-4 flex flex-wrap gap-2 border-t border-white/5 pt-3"><input value={note} onChange={event=>setNote(event.target.value)} maxLength={2000} placeholder="Completion note (optional)" className="min-w-[220px] flex-1 rounded-lg border border-white/10 bg-[#0c1528] px-3 py-2 text-sm outline-none"/><button className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold">Confirm complete</button><button type="button" onClick={()=>setCompleting(null)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Cancel</button></form>}
      </article>;
    })}{visible.length===0&&<p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">{loading?'Loading tasks…':`No ${filter.toLowerCase()} tasks.`}</p>}</div>
  </div>;
}

function Summary({icon,label,value}){return <article className="rounded-xl border border-white/10 bg-[#111b31] p-4"><div className="flex items-center gap-2 text-xs text-slate-400">{icon}{label}</div><p className="mt-2 text-xl font-semibold">{value}</p></article>}
