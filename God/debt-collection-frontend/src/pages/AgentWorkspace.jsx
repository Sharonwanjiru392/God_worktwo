import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Activity, AlertCircle, ArrowUpRight, Bell, CalendarClock, RefreshCw, Target, UserRound, Wallet, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import './agentWorkspace.css';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';
import { getAgentAccountHistory, getAgentMe, getAgentWorkspace, logAgentInteraction, updateMyAgentStatus } from '../services/agentWorkspaceService';
import AgentDashboard from './AgentDashboard';
import AgentCampaigns from './AgentCampaigns';
import AgentAccounts from './AgentAccounts';
import AgentTasks from './AgentTasks';
import AgentPaymentHistory from './AgentPaymentHistory';
import AgentPerformanceRange from './AgentPerformanceRange';
import AgentNotifications from './AgentNotifications';
import AgentSettings from './AgentSettings';
import AgentCommunications from './AgentCommunications';
import AgentTickets from './AgentTickets';
import AgentAccountDrawer from './AgentAccountDrawer';

const money = (value) => new Intl.NumberFormat(undefined,{style:'currency',currency:localStorage.getItem('activeTenantCurrency')||'KES',maximumFractionDigits:0}).format(Number(value||0));
const day = (value) => value ? new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric'}) : 'No date';
const EMPTY_LIST=[];
const nav = [
  {path:'/',label:'Dashboard',icon:Activity}, {path:'/my-accounts',label:'My Accounts',icon:UserRound},
  {path:'/my-campaigns',label:'My Campaigns',icon:Target}, {path:'/my-tasks',label:'My Tasks',icon:CalendarClock},
  {path:'/my-payments',label:'Payments',icon:Wallet}, {path:'/my-performance',label:'My Performance',icon:ArrowUpRight},
  {path:'/my-notifications',label:'Notifications',icon:Bell}, {path:'/my-profile',label:'My Account',icon:UserRound}
];

export default function AgentWorkspace() {
  const location=useLocation(), {user,tenantModules,updateUser}=useAuth();
  const {t,setLanguage}=useAgentLanguage();
  const {isDark}=useTheme();
  const [data,setData]=useState(null), [profile,setProfile]=useState(null), [selected,setSelected]=useState(null), [history,setHistory]=useState(null), [error,setError]=useState(''), [loading,setLoading]=useState(true), [notice,setNotice]=useState('');
  const [activityForm,setActivityForm]=useState({interaction_type:'CALL',outcome:'',notes:'',promise_amount:'',promise_date:'',next_action_date:''});
  const [paymentAccountId,setPaymentAccountId]=useState('');
  const [homeView,setHomeView]=useState(localStorage.getItem('agentHomeView')||'overview');
  const [statusSaving,setStatusSaving]=useState(false);
  const section=location.pathname;
  const campaignId=section.startsWith('/my-campaigns/')?section.split('/')[2]:null;
  const refresh=useCallback(async()=>{setLoading(true);setError('');try{const [workspace,me]=await Promise.all([getAgentWorkspace(),getAgentMe()]);setData(workspace.data);setProfile(me.data);setHomeView(me.data?.user?.agent_preferences?.default_landing_page||localStorage.getItem('agentHomeView')||'overview');}catch(e){setError(e.response?.data?.message||'Could not load your collection workspace.')}finally{setLoading(false)}},[]);
  useEffect(()=>{
    let active=true;
    Promise.all([getAgentWorkspace(),getAgentMe()]).then(async([workspace,me])=>{
      if(!active)return;
      let workspaceData=workspace.data;
      let profileData=me.data;
      if(sessionStorage.getItem('agentPresenceSession')!=='active'){
        if(workspaceData?.agent?.status==='OFFLINE'){
          try{await updateMyAgentStatus('AVAILABLE');workspaceData={...workspaceData,agent:{...workspaceData.agent,status:'AVAILABLE'}};profileData={...profileData,agent:{...profileData.agent,status:'AVAILABLE'}};}catch{/* Keep the stored status if the presence update fails. */}
        }
        sessionStorage.setItem('agentPresenceSession','active');
      }
      setData(workspaceData);
      setProfile(profileData);
      const displayName = [profileData?.agent?.first_name, profileData?.agent?.last_name].filter(Boolean).join(' ');
      updateUser({ profile_photo: profileData?.user?.profile_photo || null, display_name: displayName });
      setLanguage(profileData?.user?.agent_preferences?.language||'en');
      setHomeView(me.data?.user?.agent_preferences?.default_landing_page||localStorage.getItem('agentHomeView')||'overview');
      setError('');
    }).catch(error=>{
      if(active)setError(error.response?.data?.message||'Could not load your collection workspace.');
    }).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[setLanguage,updateUser]);
  useEffect(()=>{
    const refreshWhenVisible=()=>{
      if(document.visibilityState==='visible')refresh();
    };
    window.addEventListener('focus',refreshWhenVisible);
    document.addEventListener('visibilitychange',refreshWhenVisible);
    return ()=>{
      window.removeEventListener('focus',refreshWhenVisible);
      document.removeEventListener('visibilitychange',refreshWhenVisible);
    };
  },[refresh]);
  const selectedAccountId=selected?.account_id;
  const openAccount=useCallback(account=>{setHistory(null);setSelected(account)},[]);
  useEffect(()=>{
    if(!selectedAccountId)return undefined;
    let active=true;
    getAgentAccountHistory(selectedAccountId).then(result=>{
      if(active)setHistory(result.data);
    }).catch(error=>{
      if(active)setNotice(error.response?.data?.message||'Could not load account history.');
    });
    return ()=>{active=false};
  },[selectedAccountId]);
  const accounts=data?.accounts||EMPTY_LIST, campaigns=data?.campaigns||EMPTY_LIST, summary=data?.summary||{};
  const queue=useMemo(()=>[...accounts].filter(a=>Number(a.current_balance)>0&&!['PAID','CLOSED','SETTLED'].includes(a.collection_status)&&(!a.contacted_today||a.ptp_status==='BROKEN'||(a.next_action_date&&new Date(a.next_action_date)<new Date()))).sort((a,b)=>{const rank=x=>x.ptp_status==='BROKEN'?0:x.collection_status==='PROMISED_TO_PAY'?1:x.next_action_date&&new Date(x.next_action_date)<new Date()?2:x.never_contacted?3:x.next_action_date?4:5;return rank(a)-rank(b)||(new Date(a.next_action_date||'2999')-new Date(b.next_action_date||'2999'))}),[accounts]);
  const label=campaignId?'My Campaigns':nav.find(x=>x.path===section)?.label||({ '/agent-telephony':'Telephony','/agent-sms':'SMS','/agent-tickets':'My Tickets'}[section]||'Dashboard');
  const logActivity=async(e)=>{e.preventDefault();try{await logAgentInteraction(selected.account_id,{...activityForm,promise_amount:activityForm.promise_amount?Number(activityForm.promise_amount):null,promise_date:activityForm.promise_date||null,next_action_date:activityForm.next_action_date||null});setNotice('Collection activity saved to the account.');setActivityForm({interaction_type:'CALL',outcome:'',notes:'',promise_amount:'',promise_date:'',next_action_date:''});await refresh();const h=await getAgentAccountHistory(selected.account_id);setHistory(h.data)}catch(err){setNotice(err.response?.data?.message||'Could not save collection activity.')}};
  const startPayment=account=>{setPaymentAccountId(String(account.account_id));openAccount(account)};
  const refreshAfterPayment=async()=>{const workspace=await getAgentWorkspace();setData(workspace.data);const updated=workspace.data?.accounts?.find(account=>Number(account.account_id)===Number(selected?.account_id));if(updated)setSelected(updated);const result=await getAgentAccountHistory(selected.account_id);setHistory(result.data)};
  const changeAvailability=async(value)=>{const nextStatus=typeof value==='string'?value:value.target.value;setStatusSaving(true);try{await updateMyAgentStatus(nextStatus);setData(current=>({...current,agent:{...current?.agent,status:nextStatus}}));setProfile(current=>({...current,agent:{...current?.agent,status:nextStatus}}));}catch(error){setError(error.response?.data?.message||'Could not update your availability.')}finally{setStatusSaving(false)}};

  if(loading&&!data)return <div className="flex min-h-96 items-center justify-center text-slate-400">Loading your workspace…</div>;
  return <div className={`agent-workspace -m-3 min-h-full p-4 sm:-m-4 sm:p-6 lg:-m-6 lg:p-8 ${isDark ? 'bg-[#0b1224] text-slate-100' : 'agent-workspace-light bg-slate-50 text-slate-900'}`}>
<header className="mb-7 flex flex-wrap items-center justify-between gap-4">
  <div>
    <p className="text-xs font-bold uppercase tracking-[.22em] text-indigo-300">
      CollectPro · Agent Workspace
    </p>

    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
      {label === 'Dashboard'
        ? `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${data?.agent?.first_name || user?.email?.split('@')[0] || 'Agent'}`
        : t(label)}
    </h1>

    <p className="mt-1 text-sm text-slate-400">
      {new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })}
      <span className="mx-2 text-slate-600">·</span>
      Stay focused on the next best customer action.
    </p>
  </div>

  <div className="flex items-center gap-3">
    <button
      type="button"
      onClick={refresh}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
      {loading ? 'Refreshing...' : 'Refresh'}
    </button>

    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">
      <span className={`h-2 w-2 rounded-full ${data?.agent?.status==='OFFLINE'?'bg-slate-500':'bg-emerald-400'}`} />
      <span className="sr-only">Availability status</span>
      <select aria-label="Availability status" value={data?.agent?.status||'OFFLINE'} onChange={changeAvailability} disabled={statusSaving} className="max-w-32 bg-transparent font-medium text-slate-200 outline-none disabled:opacity-60">
        {['AVAILABLE','BUSY','LUNCH','BREAK','OFFLINE'].map(status=><option key={status} value={status} className="bg-[#0c1528]">{status==='AVAILABLE'?'Online · Available':status.replaceAll('_',' ')}</option>)}
      </select>
    </label>

    <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/5 font-semibold text-indigo-200">
      {(data?.agent?.first_name?.[0] || 'A') + (data?.agent?.last_name?.[0] || '')}
    </div>
  </div>
</header>    {error&&<div role="alert" className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle size={17}/>{error}</div>}{notice&&<div role="status" className="mb-5 flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}
{section === '/' && (
  homeView === 'campaigns' ? (
    <AgentCampaigns campaigns={campaigns} accounts={accounts} onOpenAccount={openAccount} onStartPayment={startPayment}/>
  ) : homeView === 'tasks' ? (
    <div className="space-y-3">
      {queue.map(a => (
        <button
          key={a.account_id}
          onClick={() => openAccount(a)}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111b31] p-4 text-left hover:border-indigo-400/50"
        >
          <div>
            <p className="font-medium">{a.customer_name}</p>
            <p className="mt-1 text-sm text-slate-400">
              {taskReason(a)} · Follow-up {day(a.next_action_date)}
            </p>
          </div>
          <span>{money(a.current_balance)}</span>
        </button>
      ))}
      {!queue.length && (
        <Empty text="You're all caught up. No collection tasks need attention." />
      )}
    </div>
  ) : (
    <AgentDashboard
      data={data}
      summary={summary}
      queue={queue}
      campaigns={campaigns}
      recent={data?.interactions || []}
      onSelect={openAccount}
    />
  )
)}
    {section==='/my-accounts'&&<AgentAccounts accounts={accounts} summary={summary} amountMonth={summary.amount_month} onOpenAccount={openAccount} onStartPayment={startPayment}/>}
    {(section==='/my-campaigns'||campaignId)&&<AgentCampaigns campaigns={campaigns} accounts={accounts} campaignId={campaignId} onOpenAccount={openAccount} onStartPayment={startPayment}/>}
    {section==='/my-tasks'&&<AgentTasks onOpenAccount={openAccount}/>}
    {section==='/my-payments'&&<AgentPaymentHistory/>}
    {section==='/my-performance'&&<AgentPerformanceRange/>}
    {section==='/my-notifications'&&<AgentNotifications/>}
    {(section==='/my-profile'||section==='/my-settings')&&<AgentSettings profile={profile} tenantSettings={data?.tenant_settings} onLanguageChange={setLanguage} onPreferencesSaved={preferences=>{setProfile(current=>({...current,user:{...current?.user,agent_preferences:preferences}}));setHomeView(preferences.default_landing_page||'overview')}} onProfilePhotoUpdated={photo=>{setProfile(current=>({...current,user:{...current?.user,profile_photo:photo}}));updateUser({profile_photo:photo})}} onStatusChanged={changeAvailability}/>}
    {section==='/agent-telephony'&&<AgentCommunications mode="calls" enabled={tenantModules.communication_telephony} accounts={accounts} interactions={data?.interactions||[]} onOpenAccount={openAccount}/>}
    {section==='/agent-sms'&&<AgentCommunications mode="sms" enabled={tenantModules.communication_telephony} accounts={accounts} interactions={data?.interactions||[]} onOpenAccount={openAccount}/>}
    {section==='/agent-tickets'&&<AgentTickets/>}
    {selected&&<AgentAccountDrawer key={`${selected.account_id}-${paymentAccountId}`} account={selected} history={history} activityForm={activityForm} setActivityForm={setActivityForm} onLogActivity={logActivity} onPaymentRecorded={refreshAfterPayment} startWithActions={paymentAccountId===String(selected.account_id)} allowedPaymentMethods={data?.tenant_settings?.payments?.allowed_methods?.length?data.tenant_settings.payments.allowed_methods:['MPESA','BANK','CASH','CARD','OTHER']} onClose={()=>{setSelected(null);setPaymentAccountId('')}}/>}
  </div>;
}

function taskReason(a){if(a.collection_status==='PROMISED_TO_PAY')return 'Promise to pay';if(a.next_action_date&&new Date(a.next_action_date)<new Date())return 'Overdue follow-up';if(a.never_contacted)return 'Never contacted';if(a.next_action_date)return 'Scheduled follow-up';return 'Account needs attention'}
function Empty({text}){return <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">{text}</p>}
