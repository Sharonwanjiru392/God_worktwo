import { useEffect, useState } from 'react';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { getMyTickets, updateMyTicket } from '../services/ticketService';

export default function AgentTickets(){
  const [tickets,setTickets]=useState([]),[responses,setResponses]=useState({}),[error,setError]=useState(''),[loading,setLoading]=useState(true),[notice,setNotice]=useState('');
  const load=async()=>{setLoading(true);setError('');try{const result=await getMyTickets();setTickets(result.data||[])}catch(e){setError(e.response?.data?.message||'Could not load tickets assigned to you.')}finally{setLoading(false)}};
  useEffect(()=>{
    let active=true;
    getMyTickets().then(result=>{
      if(active)setTickets(result.data||[]);
    }).catch(error=>{
      if(active)setError(error.response?.data?.message||'Could not load tickets assigned to you.');
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[]);
  const update=async(id,data)=>{setError('');setNotice('');try{const result=await updateMyTicket(id,data);setTickets(current=>current.map(ticket=>ticket.ticket_id===id?result.data:ticket));setNotice('Ticket updated.')}catch(e){setError(e.response?.data?.message||'Could not update this ticket.')}};
  const sendResponse=async(event,ticket)=>{event.preventDefault();const response=responses[ticket.ticket_id]||'';if(!response.trim())return;await update(ticket.ticket_id,{response});setResponses(current=>({...current,[ticket.ticket_id]:''}))};
  return <div className="space-y-4"><header className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Support queue</p><h2 className="mt-1 text-xl font-semibold">My Tickets</h2><p className="mt-1 text-sm text-slate-400">Tickets assigned to your agent account.</p></div><button onClick={load} className="rounded-lg border border-white/10 p-2"><RefreshCw size={15} className={loading?'animate-spin':''}/></button></header>{error&&<p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}{notice&&<p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}
    {tickets.map(ticket=><article key={ticket.ticket_id} className="rounded-xl border border-white/10 bg-[#111b31] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><MessageSquare size={16} className="text-indigo-300"/><h3 className="font-semibold">{ticket.title}</h3><span className="rounded bg-amber-400/10 px-2 py-1 text-[10px] text-amber-200">{ticket.priority}</span></div><p className="mt-1 text-sm text-slate-400">{ticket.customer_name||'Customer'}{ticket.account_id?` · Account #${ticket.account_id}`:''} · Due {ticket.due_at?new Date(ticket.due_at).toLocaleString():'No due date'}</p></div><select aria-label="Ticket status" value={ticket.status} onChange={event=>update(ticket.ticket_id,{status:event.target.value})} className={control}>{['OPEN','IN_PROGRESS','RESOLVED'].map(status=><option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</select></div><p className="mt-4 whitespace-pre-wrap text-sm text-slate-300">{ticket.description}</p>{(ticket.messages||[]).map((message,index)=><p key={`${ticket.ticket_id}-${index}`} className="mt-2 rounded-lg bg-white/[.035] p-3 text-sm text-slate-400"><span className="font-medium text-indigo-200">{message.author==='AGENT'?'You':'Team'}:</span> {message.message}<span className="ml-2 text-xs text-slate-600">{message.created_at?new Date(message.created_at).toLocaleString():''}</span></p>)}{ticket.status!=='RESOLVED'&&<form onSubmit={event=>sendResponse(event,ticket)} className="mt-4 flex gap-2"><input value={responses[ticket.ticket_id]||''} onChange={event=>setResponses(current=>({...current,[ticket.ticket_id]:event.target.value}))} placeholder="Write a response" maxLength={4000} className={`${control} flex-1`}/><button className="rounded-lg bg-indigo-500 px-4 text-sm font-semibold">Send</button></form>}</article>)}{!loading&&!tickets.length&&<p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">No tickets are assigned to you.</p>}</div>;
}
const control='rounded-lg border border-white/10 bg-[#0c1528] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400';
