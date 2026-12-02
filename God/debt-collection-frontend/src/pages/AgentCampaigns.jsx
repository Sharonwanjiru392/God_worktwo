import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarClock, Phone, Search, Target, Wallet } from 'lucide-react';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';

const money = (value) => {
  const currency = localStorage.getItem('activeTenantCurrency') || 'KES';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(value || 0));
};
const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No end date';
const statusTone = { ACTIVE: 'bg-emerald-500/10 text-emerald-300', PAUSED: 'bg-amber-500/10 text-amber-200', COMPLETED: 'bg-slate-500/10 text-slate-300' };

export default function AgentCampaigns({ campaigns = [], accounts = [], campaignId, onOpenAccount, onStartPayment }) {
  const { t } = useAgentLanguage();
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(true);
  const campaign = campaigns.find((item) => String(item.campaign_id) === String(campaignId));

  if (campaignId) {
    return campaign ? (
      <CampaignWorkView
        campaign={campaign}
        accounts={accounts.filter((account) => String(account.campaign_id) === String(campaign.campaign_id))}
        onOpenAccount={onOpenAccount}
        onStartPayment={onStartPayment}
      />
    ) : (
      <section className="rounded-2xl border border-white/10 bg-[#111b31] p-8 text-center">
        <h2 className="font-semibold">Campaign not available</h2>
        <p className="mt-2 text-sm text-slate-400">This campaign is not assigned to your agent profile.</p>
        <Link className="mt-4 inline-flex text-sm text-indigo-300" to="/my-campaigns">Back to My Campaigns</Link>
      </section>
    );
  }

  const visibleCampaigns = campaigns.filter((item) => {
    const matchesSearch = item.campaign_name.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (!activeOnly || item.status === 'ACTIVE');
  });
  const activeCount = campaigns.filter((item) => item.status === 'ACTIVE').length;
  const remainingAccounts = campaigns.reduce((total, item) => total + Math.max(0, Number(item.account_count || 0) - Number(item.worked_accounts || 0)), 0);
  const collectedThisMonth = campaigns.reduce((total, item) => total + Number(item.collected_month || 0), 0);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Assigned to you</p>
        <h2 className="mt-1 text-xl font-semibold">{t('My Campaigns')}</h2>
        <p className="mt-1 text-sm text-slate-400">Campaigns currently assigned to you.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard icon={<Target size={17} />} label="Active campaigns" value={activeCount} />
        <SummaryCard icon={<CalendarClock size={17} />} label="Accounts still to work" value={remainingAccounts} />
        <SummaryCard icon={<Wallet size={17} />} label="Collected in campaigns this month" value={money(collectedThisMonth)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{campaigns.length} campaign{campaigns.length === 1 ? '' : 's'} assigned</p>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111b31] px-3 py-2">
            <Search size={15} className="text-slate-500" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search campaigns" className="w-44 bg-transparent text-sm outline-none placeholder:text-slate-500" />
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#111b31] px-3 py-2 text-sm text-slate-300">
            <input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} className="accent-indigo-500" />
            Active only
          </label>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {visibleCampaigns.map((item) => {
          const progress = item.account_count ? Math.min(100, Number(item.worked_accounts || 0) / item.account_count * 100) : 0;
          return (
            <article key={item.campaign_id} className="rounded-2xl border border-white/10 bg-[#111b31] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-semibold">{item.campaign_name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{item.priority} priority · ends {dateLabel(item.end_date)}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[item.status] || statusTone.COMPLETED}`}>{item.status}</span>
              </div>
              {item.description && <p className="mt-3 line-clamp-2 text-sm text-slate-400">{item.description}</p>}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-white/[.03] p-3"><p className="text-xs text-slate-500">My accounts</p><p className="mt-1 font-semibold">{item.account_count}</p></div>
                <div className="rounded-lg bg-white/[.03] p-3"><p className="text-xs text-slate-500">Collected by me</p><p className="mt-1 font-semibold">{money(item.collected)}</p></div>
              </div>
              <div className="mt-4 flex justify-between text-xs text-slate-400"><span>My progress</span><span>{item.worked_accounts || 0} / {item.account_count} accounts worked</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-indigo-400" style={{ width: `${progress}%` }} /></div>
              <Link to={`/my-campaigns/${item.campaign_id}`} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400">
                {item.status === 'ACTIVE' ? 'Work Campaign' : 'View Accounts'} <ArrowRight size={15} />
              </Link>
            </article>
          );
        })}
      </div>
      {visibleCampaigns.length === 0 && <Empty text={campaigns.length ? 'No campaigns match your filters.' : 'No campaigns are assigned to you yet.'} />}
    </div>
  );
}

function CampaignWorkView({ campaign, accounts, onOpenAccount, onStartPayment }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('OPEN');
  const [sort, setSort] = useState('BALANCE');
  const averageBalance = accounts.length ? accounts.reduce((total, account) => total + Number(account.current_balance || 0), 0) / accounts.length : 0;
  const contactedCount = accounts.filter((account) => !account.never_contacted).length;
  const promiseCount = accounts.filter((account) => account.ptp_status === 'MADE').length;

  const visibleAccounts = useMemo(() => accounts
    .filter((account) => `${account.customer_name} ${account.account_number}`.toLowerCase().includes(query.toLowerCase()))
    .filter((account) => {
      if (filter === 'OPEN') return Number(account.current_balance)>0&&!['PAID','CLOSED','SETTLED'].includes(account.collection_status);
      if (filter === 'NOT_CONTACTED') return account.never_contacted;
      if (filter === 'PTP_DUE') return account.ptp_status === 'MADE' && account.next_action_date;
      if (filter === 'HIGH_BALANCE') return Number(account.current_balance) >= averageBalance;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'LAST_CONTACT') return new Date(a.last_contact_at || 0) - new Date(b.last_contact_at || 0);
      if (sort === 'PRIORITY') return priorityScore(b.campaign_priority) - priorityScore(a.campaign_priority);
      return Number(b.current_balance || 0) - Number(a.current_balance || 0);
    }), [accounts, averageBalance, filter, query, sort]);

  return (
    <div className="space-y-5">
      <Link to="/my-campaigns" className="inline-flex items-center gap-2 text-sm text-indigo-300 hover:text-white"><ArrowLeft size={15} /> Back to My Campaigns</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Campaign worklist</p>
          <h2 className="mt-1 text-2xl font-semibold">{campaign.campaign_name}</h2>
          <p className="mt-1 text-sm text-slate-400">{campaign.description || 'Work only the accounts assigned to you in this campaign.'}</p>
        </div>
        <div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs ${statusTone[campaign.status] || statusTone.COMPLETED}`}>{campaign.status}</span><span className="text-xs text-slate-400">{campaign.priority} priority · ends {dateLabel(campaign.end_date)}</span></div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Accounts assigned to me" value={accounts.length} />
        <SummaryCard label="Accounts contacted" value={contactedCount} />
        <SummaryCard label="Promises to pay I created" value={promiseCount} />
        <SummaryCard label="Amount I collected" value={money(campaign.collected)} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111b31]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 p-4">
          <div><h3 className="font-semibold">My accounts in this campaign</h3><p className="mt-1 text-xs text-slate-400">{visibleAccounts.length} of {accounts.length} accounts</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2"><Search size={14} className="text-slate-500"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts" className="w-36 bg-transparent text-sm outline-none"/></label>
            <select value={filter} onChange={(event) => setFilter(event.target.value)} className={selectClass}><option value="OPEN">Open work</option><option value="ALL">All accounts</option><option value="NOT_CONTACTED">Not contacted</option><option value="PTP_DUE">PTP due</option><option value="HIGH_BALANCE">High balance</option></select>
            <select value={sort} onChange={(event) => setSort(event.target.value)} className={selectClass}><option value="BALANCE">Sort: balance</option><option value="LAST_CONTACT">Sort: last contact</option><option value="PRIORITY">Sort: priority</option></select>
          </div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-white/[.025] text-[11px] uppercase tracking-wide text-slate-500"><tr>{['Account / customer','Outstanding','Status','Last contact','PTP status','Priority','Actions'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
          <tbody>{visibleAccounts.map((account) => <tr key={account.account_id} className="border-t border-white/5">
            <td className="px-4 py-3"><button onClick={() => onOpenAccount(account)} className="text-left font-medium hover:text-indigo-300">{account.account_number || `#${account.account_id}`}</button><span className="block text-xs text-slate-400">{account.customer_name}</span></td>
            <td className="px-4 py-3 font-semibold">{money(account.current_balance)}</td><td className="px-4 py-3 text-xs">{(account.collection_status || 'NO_STATUS').replaceAll('_',' ')}</td>
            <td className="px-4 py-3 text-xs text-slate-400">{account.last_contact_at ? `${dateLabel(account.last_contact_at)} · ${(account.last_contact_outcome || '').replaceAll('_',' ')}` : 'Never'}</td>
            <td className="px-4 py-3 text-xs">{account.ptp_status || 'NONE'}</td><td className="px-4 py-3 text-xs">{account.campaign_priority || '—'}</td>
            <td className="px-4 py-3"><div className="flex items-center gap-2">{account.customer_phone && <a aria-label={`Call ${account.customer_name}`} href={`tel:${account.customer_phone}`} className="rounded-md border border-white/10 p-2 text-indigo-200"><Phone size={14}/></a>}<button onClick={() => onStartPayment(account)} className="rounded-md bg-indigo-500/15 px-2 py-1.5 text-xs text-indigo-200">Log Payment</button><button onClick={() => onOpenAccount(account)} className="rounded-md border border-white/10 px-2 py-1.5 text-xs">Add Note / View</button></div></td>
          </tr>)}</tbody>
        </table></div>
        {visibleAccounts.length === 0 && <Empty text="No assigned accounts match these filters." />}
      </section>
      <p className="text-xs text-slate-500">High balance uses the average balance of your assigned campaign accounts. Interactions and payments are saved against the account record.</p>
    </div>
  );
}

function SummaryCard({ icon, label, value }) { return <article className="rounded-xl border border-white/10 bg-[#111b31] p-4"><div className="flex items-center gap-2 text-xs text-slate-400">{icon}{label}</div><p className="mt-2 text-xl font-semibold text-white">{value}</p></article>; }
function Empty({ text }) { return <p className="px-4 py-10 text-center text-sm text-slate-500">{text}</p>; }
function priorityScore(priority) { return ({ HIGH: 3, MEDIUM: 2, LOW: 1 })[priority] || 0; }
const selectClass = 'rounded-lg border border-white/10 bg-[#0c1528] px-3 py-2 text-xs text-slate-200';
