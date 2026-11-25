import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Ban,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Flag,
  Handshake,
  Pause,
  Pencil,
  Percent,
  Phone,
  Play,
  RefreshCw,
  Search,
  Settings,
  Target,
  Trash2,
  Undo2,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';

import api from '../../../services/api';
import { transferCampaignAccount } from '../../../services/campaignService';
/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const DAY = 86400000;

const num = (value) => Number(value) || 0;

const formatMoney = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(num(amount));

const formatCompact = (value) =>
  new Intl.NumberFormat('en-KE', { notation: 'compact', maximumFractionDigits: 1 }).format(
    num(value)
  );

const formatNumber = (value) => num(value).toLocaleString('en-KE');

const formatPercent = (value) => `${num(value).toFixed(1)}%`;

const parseDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDate = (value) => {
  const parsed = parseDate(value);
  return parsed
    ? parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Not set';
};

const formatDateTime = (value) => {
  const parsed = parseDate(value);
  return parsed
    ? parsed.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Not recorded';
};

const titleCase = (value = '') =>
  String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const clamp = (value, min = 0, max = 100) => Math.min(Math.max(value, min), max);

const personName = (p) =>
  !p
    ? ''
    : p.name ||
      p.agent_name ||
      p.full_name ||
      `${p.first_name || ''} ${p.last_name || ''}`.trim();

/* account field readers: the API has used a few names for these */
const getBalance = (a) => num(a.current_balance ?? a.outstanding_balance ?? a.debt_amount);
const getDpd = (a) => {
  const v = a.days_past_due ?? a.dpd ?? a.days_overdue;
  return v == null ? null : num(v);
};
const getTeamId = (a) => a.team_id ?? a.team?.team_id ?? null;
const getTeamName = (a) => a.team?.team_name ?? a.team_name ?? '';
const getAgentId = (a) => a.assigned_agent_id ?? a.agent_id ?? a.agent?.agent_id ?? null;
const getAgentName = (a) => personName(a.agent) || a.agent_name || '';
const getStatusKey = (a) => String(a.collection_status || a.status || 'UNKNOWN').toUpperCase();

const STATUS_COLORS = {
  PAID: '#10b981',
  PROMISED_TO_PAY: '#f59e0b',
  FOLLOW_UP_REQUIRED: '#3b82f6',
  UNREACHABLE: '#94a3b8',
  REFUSED_TO_PAY: '#ef4444',
  DISPUTE: '#f97316',
  DISPUTED: '#f97316',
  NEW: '#6366f1',
  UNKNOWN: '#cbd5e1',
};
const FALLBACK_COLORS = ['#6366f1', '#14b8a6', '#a855f7', '#ec4899', '#84cc16'];
const statusColor = (key, index) => STATUS_COLORS[key] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];

const campaignStatusStyles = {
  ACTIVE: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/30 dark:text-emerald-400 dark:ring-emerald-500/20', dot: 'bg-emerald-500' },
  PAUSED: { badge: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/30 dark:text-amber-400 dark:ring-amber-500/20', dot: 'bg-amber-500' },
  COMPLETED: { badge: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/30 dark:text-blue-400 dark:ring-blue-500/20', dot: 'bg-blue-500' },
  CANCELLED: { badge: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/30 dark:text-red-400 dark:ring-red-500/20', dot: 'bg-red-500' },
  DRAFT: { badge: 'bg-slate-100 text-slate-600 ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30', dot: 'bg-slate-400' },
};

const priorityStyles = {
  LOW: 'text-slate-600 dark:text-slate-300',
  MEDIUM: 'text-blue-700 dark:text-blue-300',
  HIGH: 'text-amber-700 dark:text-amber-300',
  URGENT: 'text-red-700 dark:text-red-300',
};

const TABS = [
  { id: 'overview', label: 'Overview', icon: Target },
  { id: 'accounts', label: 'Accounts', icon: Users },
  { id: 'teams', label: 'Teams & Agents', icon: UserCheck },
  { id: 'performance', label: 'Performance', icon: BarChart3 },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

// What a campaign can move to from each status.
const TRANSITIONS = {
  DRAFT: [
    { to: 'ACTIVE', label: 'Activate', icon: Play, tone: 'primary', desc: 'Start working the accounts in this campaign now.' },
    { to: 'CANCELLED', label: 'Cancel', icon: Ban, tone: 'danger', desc: 'Discard this campaign before it starts.' },
  ],
  ACTIVE: [
    { to: 'PAUSED', label: 'Pause', icon: Pause, tone: 'neutral', desc: 'Temporarily stop work. Progress and assignments are kept.' },
    { to: 'COMPLETED', label: 'Mark completed', icon: CheckCircle2, tone: 'primary', desc: 'Close the campaign as finished and lock its results.' },
    { to: 'CANCELLED', label: 'Cancel', icon: Ban, tone: 'danger', desc: 'Stop the campaign permanently.' },
  ],
  PAUSED: [
    { to: 'ACTIVE', label: 'Resume', icon: Play, tone: 'primary', desc: 'Pick up where the campaign left off.' },
    { to: 'COMPLETED', label: 'Mark completed', icon: CheckCircle2, tone: 'neutral', desc: 'Close the campaign as finished and lock its results.' },
    { to: 'CANCELLED', label: 'Cancel', icon: Ban, tone: 'danger', desc: 'Stop the campaign permanently.' },
  ],
  COMPLETED: [],
  CANCELLED: [],
};

const card = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
const muted = 'text-slate-500 dark:text-slate-400';

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const CampaignDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : 'overview';
  const setActiveTab = (tab) => setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });

  const [campaign, setCampaign] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [error, setError] = useState('');

  const [activity, setActivity] = useState({ items: [], loading: false, loaded: false, unavailable: false });

  const [actionLoading, setActionLoading] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [transferAccount, setTransferAccount] = useState(null);
  const [activeCampaigns, setActiveCampaigns] = useState([]);
  const [transferDestination, setTransferDestination] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState('');

  const notify = useCallback((type, message) => {
    clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => setToast(null), type === 'error' ? 6000 : 4000);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* ---- data ---- */

  const fetchCampaign = useCallback(async () => {
    try {
      setError('');
      const response = await api.get(`/campaigns/${id}`);
      setCampaign(response.data?.data ?? response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load campaign details. Please try again.');
    }
  }, [id]);

  const fetchAccounts = useCallback(async () => {
    try {
      setAccountsLoading(true);
      const response = await api.get(`/campaigns/${id}/accounts`);
      const data = response.data?.data ?? response.data;
      setAccounts(Array.isArray(data) ? data : data?.accounts ?? []);
    } catch (err) {
      console.error('Failed to load campaign accounts', err);
      setAccounts([]);
    } finally {
      setAccountsLoading(false);
    }
  }, [id]);

  const fetchActivity = useCallback(async () => {
    setActivity((prev) => ({ ...prev, loading: true }));
    try {
      const response = await api.get(`/campaigns/${id}/activity`);
      const data = response.data?.data ?? response.data;
      const list = Array.isArray(data) ? data : data?.activity ?? data?.activities ?? data?.items ?? [];
      setActivity({ items: list, loading: false, loaded: true, unavailable: false });
    } catch (err) {
      console.error('Campaign activity unavailable', err);
      setActivity({ items: [], loading: false, loaded: true, unavailable: true });
    }
  }, [id]);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);

      await Promise.all([fetchCampaign(), fetchAccounts()]);

      setLoading(false);
      setRefreshing(false);
    },
    [fetchCampaign, fetchAccounts]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === 'activity' && !activity.loaded && !activity.loading) {
      fetchActivity();
    }
  }, [activeTab, activity.loaded, activity.loading, fetchActivity]);

  const refresh = async () => {
    await loadAll(true);
    if (activity.loaded) await fetchActivity();
  };

  /* ---- derived data (hooks stay above the early returns) ---- */

  const stats = useMemo(() => {
    const statusMap = new Map();
    const teamMap = new Map();
    const agentMap = new Map();
    const aging = [
      { label: '0 to 30 days', min: 0, max: 30, count: 0, amount: 0 },
      { label: '31 to 60', min: 31, max: 60, count: 0, amount: 0 },
      { label: '61 to 90', min: 61, max: 90, count: 0, amount: 0 },
      { label: '90+', min: 91, max: Infinity, count: 0, amount: 0 },
    ];
    const bands = [
      { label: 'Under 10K', min: 0, max: 10000, count: 0, amount: 0 },
      { label: '10K to 50K', min: 10000, max: 50000, count: 0, amount: 0 },
      { label: '50K to 100K', min: 50000, max: 100000, count: 0, amount: 0 },
      { label: '100K+', min: 100000, max: Infinity, count: 0, amount: 0 },
    ];

    let totalBalance = 0;
    let largest = 0;
    let unassigned = 0;
    let hasAging = false;

    accounts.forEach((a) => {
      const balance = getBalance(a);
      totalBalance += balance;
      largest = Math.max(largest, balance);

      const statusKey = getStatusKey(a);
      const s = statusMap.get(statusKey) || { key: statusKey, count: 0, balance: 0 };
      s.count += 1;
      s.balance += balance;
      statusMap.set(statusKey, s);

      const teamId = getTeamId(a);
      const teamName = getTeamName(a);
      const agentId = getAgentId(a);
      const teamKey = teamId ?? (teamName || 'none');
      const t = teamMap.get(teamKey) || { id: teamId, name: teamName, count: 0, balance: 0, agents: new Set() };
      t.count += 1;
      t.balance += balance;
      if (agentId != null) t.agents.add(agentId);
      teamMap.set(teamKey, t);

      if (agentId == null) {
        unassigned += 1;
      } else {
        const g = agentMap.get(agentId) || { id: agentId, name: '', count: 0, balance: 0, paid: 0, promised: 0 };
        g.count += 1;
        g.balance += balance;
        if (statusKey === 'PAID') g.paid += 1;
        if (statusKey === 'PROMISED_TO_PAY') g.promised += 1;
        if (!g.name) g.name = getAgentName(a);
        agentMap.set(agentId, g);
      }

      const dpd = getDpd(a);
      if (dpd != null) {
        hasAging = true;
        const bucket = aging.find((b) => Math.floor(Math.max(dpd, 0)) >= b.min && Math.floor(Math.max(dpd, 0)) <= b.max);
        if (bucket) {
          bucket.count += 1;
          bucket.amount += balance;
        }
      }

      const band = bands.find((b) => balance >= b.min && balance < b.max);
      if (band) {
        band.count += 1;
        band.amount += balance;
      }
    });

    console.log('CAMPAIGN ACCOUNT STATS:', {
  accounts,
  statuses: [...statusMap.values()],
  bands
});

    return {
      totalBalance,
      averageBalance: accounts.length ? totalBalance / accounts.length : 0,
      largest,
      unassigned,
      hasAging,
      aging,
      bands,
      statuses: [...statusMap.values()].sort((x, y) => y.count - x.count),
      teams: [...teamMap.values()]
        .map((t) => ({ ...t, agents: t.agents.size }))
        .sort((x, y) => y.balance - x.balance),
      agents: [...agentMap.values()].sort((x, y) => y.balance - x.balance),
    };
  }, [accounts]);

  const teamRows = useMemo(() => {
    const paid = campaign?.payments_by_team || [];
    const recoveredFor = (teamId) =>
      num(paid.find((p) => String(p.team_id) === String(teamId))?.amount_recovered);

    const rows = (campaign?.teams || []).map((team) => {
      const teamId = team.team_id ?? team.id;
      const s = stats.teams.find((x) => x.id != null && String(x.id) === String(teamId));
      return {
        id: teamId,
        name: team.team_name || team.name || `Team ${teamId}`,
        status: team.status,
        count: s?.count || 0,
        balance: s?.balance || 0,
        agents: s?.agents || 0,
        recovered: recoveredFor(teamId),
      };
    });

    stats.teams.forEach((s) => {
      if (s.id == null && !s.name) return;
      if (!rows.some((r) => String(r.id) === String(s.id))) {
        rows.push({
          id: s.id,
          name: s.name || `Team ${s.id}`,
          count: s.count,
          balance: s.balance,
          agents: s.agents,
          recovered: recoveredFor(s.id),
        });
      }
    });

    paid.forEach((p) => {
      if (!rows.some((r) => String(r.id) === String(p.team_id))) {
        rows.push({
          id: p.team_id,
          name: p.team_name || `Team ${p.team_id}`,
          count: 0,
          balance: 0,
          agents: 0,
          recovered: num(p.amount_recovered),
        });
      }
    });

    return rows.sort((a, b) => b.recovered - a.recovered || b.balance - a.balance);
  }, [campaign, stats]);

  const agentRows = useMemo(() => {
    const rows = new Map();

    const ensure = (agentId, name) => {
      const key = String(agentId);
      if (!rows.has(key)) {
        rows.set(key, {
          id: agentId,
          name: name || `Agent ${agentId}`,
          count: 0,
          balance: 0,
          paid: 0,
          promised: 0,
          recovered: 0,
          interactions: 0,
          promises: 0,
          promisedAmount: 0,
        });
      }
      const row = rows.get(key);
      if (name && row.name.startsWith('Agent ')) row.name = name;
      return row;
    };

    (campaign?.agents || []).forEach((agent) => ensure(agent.agent_id ?? agent.id, personName(agent)));

    stats.agents.forEach((g) => {
      Object.assign(ensure(g.id, g.name), { count: g.count, balance: g.balance, paid: g.paid, promised: g.promised });
    });

    (campaign?.payments_by_agent || []).forEach((p) => {
      ensure(p.agent_id, p.agent_name).recovered = num(p.amount_recovered);
    });

    (campaign?.interactions_by_agent || []).forEach((i) => {
      const row = ensure(i.agent_id, i.agent_name);
      row.interactions = num(i.interactions_count);
      row.promises = num(i.promises_to_pay_count);
      row.promisedAmount = num(i.promised_amount);
    });

    return [...rows.values()].sort(
      (a, b) => b.recovered - a.recovered || b.balance - a.balance || b.count - a.count
    );
  }, [campaign, stats]);

  const teamNameById = useMemo(
    () => Object.fromEntries(teamRows.filter((t) => t.id != null).map((t) => [String(t.id), t.name])),
    [teamRows]
  );

  const agentNameById = useMemo(
    () => Object.fromEntries(agentRows.map((a) => [String(a.id), a.name])),
    [agentRows]
  );

const metrics = useMemo(() => {
  const recoveryGoal = num(campaign?.recovery_goal);
  const amountRecovered = num(campaign?.amount_recovered);

  const recoveryProgress = recoveryGoal > 0
    ? (amountRecovered / recoveryGoal) * 100
    : 0;

  const originalDebt = stats.totalBalance + num(campaign?.total_paid_before_campaign);

  const collectionRate = originalDebt > 0
    ? (amountRecovered / originalDebt) * 100
    : 0;

  return {
    recoveryGoal,
    amountRecovered,
    recoveryProgress,
    remainingBalance: stats.totalBalance,
    promisedAmount: num(campaign?.promised_amount),
    collectionRate,
    promises: num(campaign?.promises_to_pay_count),
    interactions: num(campaign?.interactions_count),
    contacts: num(campaign?.contacts_count ?? campaign?.interactions_count),
  };
}, [campaign, stats.totalBalance]);

  const pace = useMemo(() => {
    const start = parseDate(campaign?.start_date);
    const end = parseDate(campaign?.end_date);
    if (!start || !end || end <= start) return null;

    const totalDays = Math.max(1, Math.round((end - start) / DAY));
    const elapsedDays = clamp(Math.round((Date.now() - start) / DAY), 0, totalDays);
    const expected = (elapsedDays / totalDays) * 100;
    const gap = expected - metrics.recoveryProgress;
    const running = campaign?.status === 'ACTIVE' || campaign?.status === 'PAUSED';
    const started = Date.now() >= start.getTime();

    let verdict = 'On pace';
    if (!started) verdict = 'Not started yet';
    else if (metrics.recoveryProgress >= 100) verdict = 'Goal reached';
    else if (gap > 5) verdict = `${Math.round(gap)} points behind pace`;
    else if (gap < -5) verdict = `${Math.round(Math.abs(gap))} points ahead of pace`;

    // Straight-line projection, only meaningful once some of the window has passed.
    const projected =
      running && started && elapsedDays >= 3 && metrics.recoveryGoal > 0
        ? (metrics.amountRecovered / (elapsedDays / totalDays))
        : null;

    return {
      totalDays,
      elapsedDays,
      daysLeft: totalDays - elapsedDays,
      expected,
      gap,
      verdict,
      started,
      projected,
      projectedPct: projected != null && metrics.recoveryGoal > 0 ? (projected / metrics.recoveryGoal) * 100 : null,
    };
  }, [campaign, metrics]);

  /* ---- actions ---- */


const openTransferModal = async (account) => {
    setTransferAccount(account);
    setTransferDestination('');
    setTransferReason('');
    setTransferError('');
    setActiveCampaigns([]);
    setTransferLoading(true);

    try {
        const response = await api.get('/campaigns');
        const data = response.data?.data ?? response.data;

        const campaigns = Array.isArray(data)
            ? data
            : data?.campaigns ?? [];

        const destinations = campaigns.filter(
            (c) =>
                c.status === 'ACTIVE' &&
                String(c.campaign_id) !== String(id)
        );

        setActiveCampaigns(destinations);
    } catch (err) {
        setTransferError(
            err.response?.data?.message ||
            'Failed to load destination campaigns.'
        );
    } finally {
        setTransferLoading(false);
    }
};


const submitTransfer = async () => {
    if (!transferAccount || transferLoading) return;

    if (!transferDestination) {
        setTransferError('Please select a destination campaign.');
        return;
    }

    if (!transferReason.trim()) {
        setTransferError('Please provide a reason for the transfer.');
        return;
    }

    try {
        setTransferLoading(true);
        setTransferError('');

        await transferCampaignAccount(
            Number(transferDestination),
            transferAccount.account_id,
            transferReason.trim()
        );

        setTransferAccount(null);
        setTransferDestination('');
        setTransferReason('');

        await loadAll(true);

        if (activity.loaded) {
            await fetchActivity();
        }

        notify('success', 'Account transferred successfully.');
    } catch (err) {
        setTransferError(
            err.response?.data?.message ||
            'Failed to transfer account. Please try again.'
        );
    } finally {
        setTransferLoading(false);
    }
};

const goToEdit = () => navigate(`/campaigns/${id}/edit`);
  const applyStatus = async (nextStatus) => {
    try {
      setActionLoading(true);
      await api.patch(`/campaigns/${id}`, { status: nextStatus });
      await loadAll(true);
      notify('success', `Campaign is now ${titleCase(nextStatus)}.`);
      setConfirm(null);
    } catch (err) {
      notify('error', err.response?.data?.message || 'Failed to update status.');
      setConfirm(null);
    } finally {
      setActionLoading(false);
    }
  };

  const requestTransition = (t) =>
    setConfirm({
      title: `${t.label} this campaign?`,
      message: t.desc,
      confirmLabel: t.label,
      tone: t.tone === 'danger' ? 'danger' : 'primary',
      onConfirm: () => applyStatus(t.to),
    });

  const requestDelete = () =>
    setConfirm({
      title: 'Delete this campaign?',
      message: `${campaign.campaign_name} will be removed. Accounts stay in their portfolios, but the campaign's targets and history cannot be recovered.`,
      confirmLabel: 'Delete campaign',
      tone: 'danger',
      onConfirm: async () => {
        try {
          setActionLoading(true);
          await api.delete(`/campaigns/${id}`);
          navigate('/campaigns');
        } catch (err) {
          notify('error', err.response?.data?.message || 'Failed to delete campaign.');
          setConfirm(null);
        } finally {
          setActionLoading(false);
        }
      },
    });

  /* ---- loading / error ---- */

  if (loading) return <PageSkeleton />;

  if (error || !campaign) {
    return (
      <div className={`${card} border-red-200 p-6 dark:border-red-900/50`}>
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertCircle size={20} />
          <p>{error || 'Campaign not found.'}</p>
        </div>
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => loadAll()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Try again
          </button>
          <Link
            to="/campaigns"
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Back to campaigns
          </Link>
        </div>
      </div>
    );
  }

  const status = campaign.status || 'DRAFT';
  const statusStyle = campaignStatusStyles[status] || campaignStatusStyles.DRAFT;
  const transitions = TRANSITIONS[status] || [];
  const quickAction = transitions.find((t) => t.to !== 'CANCELLED' && t.to !== 'COMPLETED');
  const teams = campaign.teams || [];
  const portfolios = campaign.portfolios || [];
  const accountCount = accounts.length || num(campaign.accounts_count);

  const ctx = {
    campaign, accounts, accountsLoading, stats, metrics, pace, teamRows, agentRows,
    teamNameById, agentNameById, portfolios, status, activity, transitions,
    goToEdit, requestTransition, requestDelete, fetchActivity,
  };

  const kpis = [
    { label: 'Recovery goal', value: formatMoney(metrics.recoveryGoal), icon: Target },
    { label: 'Recovered', value: formatMoney(metrics.amountRecovered), icon: Wallet, note: `${formatPercent(metrics.recoveryProgress)} of goal` },
    { label: 'Outstanding', value: metrics.remainingBalance != null ? formatMoney(metrics.remainingBalance) : accountsLoading ? '...' : formatMoney(stats.totalBalance), icon: BriefcaseBusiness, note: accounts.length ? `Avg ${formatCompact(stats.averageBalance)} per account` : undefined },
    { label: 'Accounts', value: formatNumber(accountCount), icon: Users, note: stats.unassigned > 0 ? `${formatNumber(stats.unassigned)} without an agent` : undefined },
    { label: 'Promises to pay', value: formatNumber(metrics.promises), icon: Handshake, note: metrics.promisedAmount > 0 ? `${formatCompact(metrics.promisedAmount)} promised` : num(campaign.promise_to_pay_goal) ? `Goal ${formatNumber(campaign.promise_to_pay_goal)}` : undefined },
    { label: 'Interactions', value: formatNumber(metrics.interactions), icon: Phone, note: num(campaign.contact_goal) ? `Contact goal ${formatNumber(campaign.contact_goal)}` : undefined },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            to="/campaigns"
            className={`inline-flex items-center gap-2 text-sm font-medium ${muted} hover:text-blue-600 dark:hover:text-blue-400`}
          >
            <ArrowLeft size={16} />
            Back to campaigns
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {campaign.campaign_name}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
              {titleCase(status)}
            </span>
            {campaign.priority && (
              <span
                className={`inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium dark:bg-slate-800 ${
                  priorityStyles[campaign.priority] || ''
                }`}
              >
                <Flag size={12} />
                {titleCase(campaign.priority)} priority
              </span>
            )}
          </div>

          <p className={`mt-2 max-w-2xl text-sm ${muted}`}>
            {campaign.description || 'No description provided.'}
          </p>

          <div className={`mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs ${muted}`}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDate(campaign.start_date)} to {formatDate(campaign.end_date)}
            </span>
            {pace && pace.started && (status === 'ACTIVE' || status === 'PAUSED') && (
              <span>
                Day {pace.elapsedDays} of {pace.totalDays}
                {pace.daysLeft > 0 ? `, ${pace.daysLeft} left` : ', due now'}
              </span>
            )}
            <span>
              {teams.length} {teams.length === 1 ? 'team' : 'teams'}, {agentRows.length}{' '}
              {agentRows.length === 1 ? 'agent' : 'agents'}
            </span>
            {campaign.updated_at && <span>Updated {formatDateTime(campaign.updated_at)}</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>

          {quickAction && (
            <button
              onClick={() => requestTransition(quickAction)}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <quickAction.icon size={15} />
              {quickAction.label}
            </button>
          )}

          <button
            onClick={goToEdit}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Pencil size={15} />
            Edit
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((item) => (
          <div key={item.label} className={`${card} p-4`}>
            <div className="flex items-center justify-between gap-2">
              <p className={`text-xs font-medium ${muted}`}>{item.label}</p>
              <item.icon size={16} className="shrink-0 text-blue-600 dark:text-blue-400" />
            </div>
            <p className="mt-2 break-words text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </p>
            {item.note && <p className={`mt-0.5 text-xs ${muted}`}>{item.note}</p>}
          </div>
        ))}
      </div>

      {/* Recovery progress with pace marker */}
      <div className={`${card} p-5`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Recovery progress</h3>
            <p className={`text-sm tabular-nums ${muted}`}>
              {formatMoney(metrics.amountRecovered)} of {formatMoney(metrics.recoveryGoal)}
            </p>
          </div>
          <p className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {formatPercent(metrics.recoveryProgress)}
          </p>
        </div>

        <div className="relative mt-4">
          <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${clamp(metrics.recoveryProgress)}%` }}
            />
          </div>
          {pace && pace.started && (
            <span
              className="absolute -bottom-1 -top-1 w-0.5 rounded bg-slate-900 dark:bg-white"
              style={{ left: `${clamp(pace.expected)}%` }}
              title={`Expected by today: ${pace.expected.toFixed(0)}%`}
            />
          )}
        </div>

        {pace && (
          <p className={`mt-3 text-xs ${muted}`}>
            <span
              className={`font-semibold ${
                pace.gap > 5 && metrics.recoveryProgress < 100
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {pace.verdict}.
            </span>{' '}
            The marker shows where the campaign should be today ({pace.expected.toFixed(0)}% of the way through its dates).
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav role="tablist" aria-label="Campaign sections" className="-mb-px flex gap-6 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count =
              tab.id === 'accounts' ? accountCount : tab.id === 'teams' ? teamRows.length : null;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                }`}
              >
                <Icon size={16} />
                {tab.label}
                {count != null && count > 0 && (
                  <span className="rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {formatNumber(count)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'overview' && <OverviewTab {...ctx} />}
      {activeTab === 'accounts' && <AccountsTab {...ctx} onManage={goToEdit}
      onTransfer={openTransferModal} />}
      {activeTab === 'teams' && <TeamsTab {...ctx} />}
      {activeTab === 'performance' && <PerformanceTab {...ctx} />}
      {activeTab === 'activity' && <ActivityTab {...ctx} />}
      {activeTab === 'settings' && <SettingsTab {...ctx} />}
      

{transferAccount && (
    <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        role="presentation"
        onMouseDown={(e) => {
            if (e.target === e.currentTarget && !transferLoading) {
                setTransferAccount(null);
            }
        }}
    >
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transfer-modal-title"
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900"
        >
            <div className="flex items-center justify-between">
                <h2
                    id="transfer-modal-title"
                    className="text-lg font-semibold text-slate-900 dark:text-white"
                >
                    Transfer Account
                </h2>

                <button
                    type="button"
                    onClick={() => setTransferAccount(null)}
                    disabled={transferLoading}
                    aria-label="Close transfer dialog"
                    className="text-slate-400 hover:text-slate-700 disabled:opacity-50"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="mt-5 rounded-lg bg-slate-50 p-4 dark:bg-slate-800">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Account
                </p>
                <p className="font-semibold text-slate-900 dark:text-white">
                    {transferAccount.account_number || transferAccount.account_id}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                    {transferAccount.customer_name || 'Unknown customer'}
                </p>
            </div>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    submitTransfer();
                }}
                className="mt-5 space-y-4"
            >
                <div>
                    <label
                        htmlFor="transfer-destination"
                        className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                        Destination Campaign
                    </label>

                    <select
                        id="transfer-destination"
                        value={transferDestination}
                        onChange={(e) => setTransferDestination(e.target.value)}
                        disabled={transferLoading}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                        <option value="">Select an active campaign</option>

                        {activeCampaigns.map((c) => (
                            <option
                                key={c.campaign_id}
                                value={c.campaign_id}
                            >
                                {c.campaign_name}
                            </option>
                        ))}
                    </select>

                    {!transferLoading && activeCampaigns.length === 0 && !transferError && (
                        <p className="mt-2 text-xs text-amber-600">
                            No other active campaigns are available.
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="transfer-reason"
                        className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                        Reason for Transfer
                    </label>

                    <textarea
                        id="transfer-reason"
                        value={transferReason}
                        onChange={(e) => setTransferReason(e.target.value)}
                        rows={3}
                        required
                        disabled={transferLoading}
                        placeholder="Explain why this account is being transferred..."
                        className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                </div>

                {transferError && (
                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-400"
                    >
                        {transferError}
                    </div>
                )}

                <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                    <button
                        type="button"
                        onClick={() => setTransferAccount(null)}
                        disabled={transferLoading}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={
                            transferLoading ||
                            !transferDestination ||
                            !transferReason.trim()
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={transferLoading ? 'animate-spin' : ''}
                        />
                        {transferLoading ? 'Processing...' : 'Confirm Transfer'}
                    </button>
                </div>
            </form>
        </div>
    </div>
)}


      {confirm && <ConfirmDialog config={confirm} busy={actionLoading} onCancel={() => setConfirm(null)} />}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

const OverviewTab = ({ campaign, stats, metrics, pace, teamRows, portfolios, accounts }) => (
  <div className="grid gap-6 lg:grid-cols-3">
    <div className="space-y-6 lg:col-span-2">
      <PaceCard pace={pace} metrics={metrics} campaign={campaign} />

      <Section title="Goals against actual" subtitle="How far each target has come">
        <GoalsList campaign={campaign} metrics={metrics} />
      </Section>

      <Section title="Account outcomes" subtitle="Where the accounts in this campaign stand">
        {stats.statuses.length === 0 ? (
          <EmptyNote text="No accounts have been added yet." />
        ) : (
          <>
            <StackedBar segments={stats.statuses.map((s, i) => ({ ...s, color: statusColor(s.key, i) }))} total={accounts.length} />
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {stats.statuses.map((s, i) => (
                <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: statusColor(s.key, i) }} />
                    <span className="truncate text-slate-700 dark:text-slate-300">{titleCase(s.key)}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-slate-900 dark:text-white">
                    {formatNumber(s.count)} <span className={muted}>({((s.count / accounts.length) * 100).toFixed(0)}%)</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Campaign information">
        <dl className="grid gap-5 sm:grid-cols-2">
          <InfoItem icon={CalendarDays} label="Start date" value={formatDate(campaign.start_date)} />
          <InfoItem icon={CalendarDays} label="End date" value={formatDate(campaign.end_date)} />
          <InfoItem icon={Flag} label="Priority" value={campaign.priority ? titleCase(campaign.priority) : 'Not set'} />
          <InfoItem icon={Target} label="Collection rate goal" value={campaign.collection_rate_goal != null ? `${num(campaign.collection_rate_goal)}%` : 'Not set'} />
          <InfoItem icon={CalendarDays} label="Created" value={formatDateTime(campaign.created_at)} />
          <InfoItem icon={CalendarDays} label="Last updated" value={formatDateTime(campaign.updated_at)} />
        </dl>
      </Section>
    </div>

    <div className="space-y-6">
      <Section title="Balance summary">
        <dl className="space-y-3 text-sm">
          <SummaryRow label="Total outstanding" value={formatMoney(metrics.remainingBalance ?? stats.totalBalance)} strong />
          <SummaryRow label="Recovered so far" value={formatMoney(metrics.amountRecovered)} />
          <SummaryRow label="Promised, not yet paid in" value={formatMoney(metrics.promisedAmount)} />
          <SummaryRow label="Average per account" value={formatMoney(stats.averageBalance)} />
          <SummaryRow label="Largest account" value={formatMoney(stats.largest)} />
          <SummaryRow label="Accounts without an agent" value={formatNumber(stats.unassigned)} />
        </dl>
      </Section>

      <Section title="Assigned teams" action={`${teamRows.length}`}>
        {teamRows.length === 0 ? (
          <EmptyNote text="No teams assigned." />
        ) : (
          <ul className="space-y-3">
            {teamRows.map((team) => (
              <li key={team.id ?? team.name} className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <Users size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{team.name}</p>
                  <p className={`text-xs tabular-nums ${muted}`}>
                    {formatNumber(team.count)} accounts, {formatCompact(team.balance)} outstanding
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Portfolios" action={`${portfolios.length}`}>
        {portfolios.length === 0 ? (
          <EmptyNote text="No portfolios linked." />
        ) : (
          <ul className="space-y-2">
            {portfolios.map((p) => (
              <li
                key={p.portfolio_id ?? p.id}
                className="flex items-center gap-3 rounded-lg border border-slate-100 p-3 text-sm dark:border-slate-800"
              >
                <BriefcaseBusiness size={16} className="shrink-0 text-blue-600 dark:text-blue-400" />
                <span className="truncate text-slate-800 dark:text-slate-200">
                  {p.name || p.portfolio_name || `Portfolio ${p.portfolio_id ?? p.id}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 10;

const AccountsTab = ({ accounts, accountsLoading, stats, teamRows, teamNameById, agentNameById, campaign, onManage, onTransfer }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [sort, setSort] = useState({ key: 'balance', dir: 'desc' });
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [search, statusFilter, teamFilter, sort]);

  const teamOf = (a) => getTeamName(a) || teamNameById[String(getTeamId(a))] || '';
  const agentOf = (a) => getAgentName(a) || agentNameById[String(getAgentId(a))] || '';

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = accounts.filter((a) => {
      if (statusFilter !== 'ALL' && getStatusKey(a) !== statusFilter) return false;
      if (teamFilter !== 'ALL' && String(getTeamId(a)) !== teamFilter) return false;
      if (!q) return true;
      return (
        String(a.account_number || '').toLowerCase().includes(q) ||
        String(a.customer_name || '').toLowerCase().includes(q)
      );
    });

    const factor = sort.dir === 'asc' ? 1 : -1;
    const value = (a) => {
      switch (sort.key) {
        case 'balance': return getBalance(a);
        case 'dpd': return getDpd(a) ?? -1;
        case 'customer': return String(a.customer_name || '').toLowerCase();
        case 'status': return getStatusKey(a);
        default: return String(a.account_number || '').toLowerCase();
      }
    };

    return [...filtered].sort((x, y) => (value(x) < value(y) ? -1 : value(x) > value(y) ? 1 : 0) * factor);
  }, [accounts, search, statusFilter, teamFilter, sort]);

  const hasDpd = accounts.some((a) => getDpd(a) != null);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const filteredTotal = rows.reduce((s, a) => s + getBalance(a), 0);
  const filtersOn = search || statusFilter !== 'ALL' || teamFilter !== 'ALL';

  const toggleSort = (key) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'balance' || key === 'dpd' ? 'desc' : 'asc' }));

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Account', 'Customer', 'Balance', 'Days past due', 'Team', 'Agent', 'Status'];
    const lines = [
      header.map(esc).join(','),
      ...rows.map((a) =>
        [a.account_number, a.customer_name, getBalance(a), getDpd(a) ?? '', teamOf(a), agentOf(a), titleCase(getStatusKey(a))]
          .map(esc)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${String(campaign.campaign_name || 'campaign').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-accounts.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const SortHead = ({ k, children, align = 'left' }) => (
    <th scope="col" className={`px-4 py-3 text-xs font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onClick={() => toggleSort(k)}
        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
      >
        {children}
        {sort.key === k && <span aria-hidden="true">{sort.dir === 'asc' ? '↑' : '↓'}</span>}
      </button>
    </th>
  );

  return (
    <div className={card}>
      <div className="space-y-4 border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">Campaign accounts</h3>
            <p className={`text-sm tabular-nums ${muted}`}>
              {formatNumber(rows.length)} {rows.length === 1 ? 'account' : 'accounts'}
              {filtersOn && ` of ${formatNumber(accounts.length)}`}, {formatMoney(filteredTotal)} outstanding
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={exportCsv}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download size={15} />
              Export CSV
            </button>
            <button
              onClick={onManage}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Pencil size={15} />
              Manage accounts
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 lg:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by account number or customer"
              aria-label="Search accounts"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="ALL">All statuses</option>
            {stats.statuses.map((s) => (
              <option key={s.key} value={s.key}>
                {titleCase(s.key)} ({s.count})
              </option>
            ))}
          </select>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter by team"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="ALL">All teams</option>
            {teamRows.filter((t) => t.id != null).map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.name}
              </option>
            ))}
          </select>

          {filtersOn && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
                setTeamFilter('ALL');
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {accountsLoading ? (
        <div className="space-y-3 p-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={`p-12 text-center text-sm ${muted}`}>
          {accounts.length === 0 ? 'No accounts have been added to this campaign.' : 'No accounts match your filters.'}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <SortHead k="account">Account</SortHead>
                  <SortHead k="customer">Customer</SortHead>
                  <SortHead k="balance" align="right">Balance</SortHead>
                  {hasDpd && <SortHead k="dpd" align="right">Days past due</SortHead>}
                  <th className="px-4 py-3 text-xs font-medium">Team</th>
                  <th className="px-4 py-3 text-xs font-medium">Agent</th>
                  <SortHead k="status">Status</SortHead>
                  <th className="px-4 py-3 text-right text-xs font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visible.map((a, index) => {
                  const key = getStatusKey(a);
                  const dpd = getDpd(a);
                  const statusIndex = stats.statuses.findIndex((s) => s.key === key);

                  return (
                    <tr key={a.account_id || a.id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-blue-600 dark:text-blue-400">{a.account_number || '—'}</td>
                      <td className="px-4 py-3 text-slate-900 dark:text-white">{a.customer_name || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(getBalance(a))}
                      </td>
                      {hasDpd && (
                        <td
                          className={`px-4 py-3 text-right tabular-nums ${
                            dpd != null && dpd > 90
                              ? 'font-medium text-red-600 dark:text-red-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {dpd ?? '—'}
                        </td>
                      )}
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{teamOf(a) || '—'}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{agentOf(a) || <span className="text-amber-600 dark:text-amber-400">Unassigned</span>}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColor(key, statusIndex) }} />
                          {titleCase(key)}
                        </span>
                      </td>
<td className="px-4 py-3">
    <div className="flex items-center justify-end gap-2">
        <Link
            to={`/accounts/${a.account_id || a.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
            <Eye size={14} />
            View
        </Link>

        {campaign.status === 'ACTIVE' && (
            <button
                type="button"
                onClick={() => onTransfer(a)}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/30"
            >
                <RefreshCw size={14} />
                Transfer
            </button>
        )}
    </div>
</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={`flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm dark:border-slate-800 ${muted}`}>
            <span className="tabular-nums">
              {(current - 1) * PAGE_SIZE + 1} to {Math.min(current * PAGE_SIZE, rows.length)} of {formatNumber(rows.length)}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(current - 1)}
                disabled={current === 1}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 tabular-nums">
                Page {current} of {pages}
              </span>
              <button
                onClick={() => setPage(current + 1)}
                disabled={current === pages}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Teams & Agents                                                      */
/* ------------------------------------------------------------------ */

const TeamsTab = ({ teamRows, agentRows, stats, goToEdit, accounts }) => {
  const maxTeamBalance = Math.max(1, ...teamRows.map((t) => t.balance));
  const totalAccounts = accounts.length || 1;

  return (
    <div className="space-y-6">
      <Section
        title="Assigned teams"
        subtitle="Workload and balance handled by each team"
        action={
          <button onClick={goToEdit} className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            Manage teams
          </button>
        }
      >
        {teamRows.length === 0 ? (
          <EmptyNote text="No teams are assigned to this campaign." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {teamRows.map((team) => (
              <div key={team.id ?? team.name} className="rounded-lg border border-slate-100 p-4 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <Users size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-white">{team.name}</p>
                    <p className={`text-xs ${muted}`}>
                      {formatNumber(team.agents)} {team.agents === 1 ? 'agent' : 'agents'} working accounts
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <dt className={`text-xs ${muted}`}>Accounts</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatNumber(team.count)}
                      <span className={`ml-1 text-xs font-normal ${muted}`}>
                        ({((team.count / totalAccounts) * 100).toFixed(0)}%)
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className={`text-xs ${muted}`}>Outstanding</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCompact(team.balance)}
                    </dd>
                  </div>
                  <div>
                    <dt className={`text-xs ${muted}`}>Recovered</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCompact(team.recovered)}
                    </dd>
                  </div>
                </dl>

                <Meter value={(team.balance / maxTeamBalance) * 100} className="mt-4" />
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Agents working this campaign"
        subtitle="Accounts, balances and outcomes per agent"
        action={`${agentRows.length} ${agentRows.length === 1 ? 'agent' : 'agents'}`}
      >
        {agentRows.length === 0 ? (
          <EmptyNote text="No agents are assigned to this campaign yet." />
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className={`border-b border-slate-100 text-xs font-medium dark:border-slate-800 ${muted}`}>
                  <th className="pb-3 pr-4">Agent</th>
                  <th className="pb-3 pr-4 text-right">Accounts</th>
                  <th className="pb-3 pr-4 text-right">Outstanding</th>
                  <th className="pb-3 pr-4 text-right">Recovered</th>
                  <th className="pb-3 pr-4 text-right">Interactions</th>
                  <th className="pb-3 pr-4 text-right">Promises</th>
                  <th className="pb-3 text-right">Paid rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/70">
                {agentRows.map((agent) => {
                  const paidRate = agent.count ? (agent.paid / agent.count) * 100 : 0;
                  return (
                    <tr key={agent.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            {initials(agent.name)}
                          </div>
                          <span className="max-w-[200px] truncate font-medium text-slate-900 dark:text-white">{agent.name}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatNumber(agent.count)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatMoney(agent.balance)}</td>
                      <td className="py-3 pr-4 text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(agent.recovered)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatNumber(agent.interactions)}</td>
                      <td className="py-3 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatNumber(agent.promises || agent.promised)}</td>
                      <td className="py-3 text-right">
                        <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{paidRate.toFixed(0)}%</span>
                        <div className="ml-auto mt-1 w-20">
                          <Meter value={paidRate} color="bg-emerald-500" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {stats.unassigned > 0 && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            {formatNumber(stats.unassigned)} {stats.unassigned === 1 ? 'account has' : 'accounts have'} no agent assigned and
            will not be worked until one is set.
          </p>
        )}
      </Section>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Performance                                                         */
/* ------------------------------------------------------------------ */

const PerformanceTab = ({ campaign, accounts, stats, metrics, pace, agentRows }) => {
  const segments = stats.statuses.map((s, i) => ({ ...s, color: statusColor(s.key, i) }));

  const byTeam = (campaign.payments_by_team || [])
    .map((t) => ({ id: t.team_id, name: t.team_name || `Team ${t.team_id}`, amount: num(t.amount_recovered) }))
    .sort((a, b) => b.amount - a.amount);

  const byAgent = (campaign.payments_by_agent || [])
    .map((a) => ({ id: a.agent_id, name: a.agent_name || `Agent ${a.agent_id}`, amount: num(a.amount_recovered) }))
    .sort((a, b) => b.amount - a.amount);

  const teamTotal = byTeam.reduce((sum, t) => sum + t.amount, 0);
  const agentTotal = byAgent.reduce((sum, a) => sum + a.amount, 0);
  const topAgent = byAgent[0];

  const scorecard = agentRows.filter((a) => a.interactions > 0 || a.recovered > 0);
  const maxInteractions = Math.max(1, ...scorecard.map((a) => a.interactions));

  const remaining = stats.totalBalance;
  const rateGoal = num(campaign.collection_rate_goal);
  const recoveryTarget = metrics.recoveryGoal;
  const stillToTarget = Math.max(recoveryTarget - metrics.amountRecovered, 0);

  const summary = [
    {
      label: 'Amount recovered',
      value: formatMoney(metrics.amountRecovered),
      icon: Wallet,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400',
      note: `${formatPercent(metrics.recoveryProgress)} of goal`,
    },
    {
      label: 'Outstanding balance',
      value: formatMoney(remaining),
      icon: Target,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400',
      note: accounts.length ? `Across ${formatNumber(accounts.length)} accounts` : undefined,
    },
    {
      label: 'Promised amount',
      value: formatMoney(metrics.promisedAmount),
      icon: Handshake,
      tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400',
      note: `${formatNumber(metrics.promises)} promises to pay`,
    },
    {
      label: 'Collection rate',
      value: metrics.collectionRate != null ? formatPercent(metrics.collectionRate) : 'No data',
      icon: Percent,
      tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400',
      note: rateGoal > 0 ? `Target ${formatPercent(rateGoal)}` : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => (
          <div key={item.label} className={`${card} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className={`text-sm ${muted}`}>{item.label}</p>
              <div className={`rounded-lg p-2 ${item.tone}`}>
                <item.icon size={18} />
              </div>
            </div>
            <p className="mt-3 break-words text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{item.value}</p>
            {item.note && <p className={`mt-1 text-xs ${muted}`}>{item.note}</p>}
          </div>
        ))}
      </div>

      {/* Recovery + pace */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Recovery performance"
          subtitle="Actual collections compared with the recovery target"
          action={
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
              {formatPercent(metrics.recoveryProgress)} achieved
            </span>
          }
        >
          <div className="flex justify-between text-sm">
            <span className={`font-medium ${muted}`}>Amount recovered</span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatMoney(metrics.amountRecovered)}</span>
          </div>

          <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-700"
              style={{ width: `${clamp(metrics.recoveryProgress)}%` }}
            />
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className={`text-xs ${muted}`}>Recovery target</dt>
              <dd className="mt-1 font-semibold tabular-nums text-slate-900 dark:text-white">{formatMoney(recoveryTarget)}</dd>
            </div>
            <div>
              <dt className={`text-xs ${muted}`}>Recovered</dt>
              <dd className="mt-1 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(metrics.amountRecovered)}</dd>
            </div>
            <div>
              <dt className={`text-xs ${muted}`}>Still to reach target</dt>
              <dd className="mt-1 font-semibold tabular-nums text-amber-600 dark:text-amber-400">{formatMoney(stillToTarget)}</dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-baseline justify-between text-sm">
              <span className={muted}>Collection rate</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                {metrics.collectionRate != null ? formatPercent(metrics.collectionRate) : 'No data'}
                {rateGoal > 0 && <span className={`ml-1 font-normal ${muted}`}>of {formatPercent(rateGoal)} target</span>}
              </span>
            </div>
            {rateGoal > 0 && metrics.collectionRate != null && (
              <Meter
                value={(metrics.collectionRate / rateGoal) * 100}
                color={metrics.collectionRate >= rateGoal ? 'bg-emerald-500' : 'bg-violet-500'}
              />
            )}
            <div className="flex items-baseline justify-between text-sm">
              <span className={muted}>Promises to pay</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatNumber(metrics.promises)}
                <span className={`ml-1 font-normal ${muted}`}>worth {formatMoney(metrics.promisedAmount)}</span>
              </span>
            </div>
          </div>
        </Section>

        <PaceCard pace={pace} metrics={metrics} campaign={campaign} />
      </div>

      {/* Collections by team and by agent */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Collections by team" subtitle="Payments recorded by each team" action={`${formatMoney(teamTotal)} total`}>
          <RankedBars items={byTeam} total={teamTotal} color="bg-indigo-600" empty="No team collections recorded yet." />
        </Section>

        <Section title="Collections by agent" subtitle="Payments recorded by each agent" action={`${formatMoney(agentTotal)} total`}>
          {topAgent && agentTotal > 0 && (
            <p className="mb-5 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
              <span className="font-semibold">{topAgent.name}</span> accounts for {((topAgent.amount / agentTotal) * 100).toFixed(0)}% of
              collections so far.
            </p>
          )}
          <RankedBars items={byAgent.slice(0, 8)} total={agentTotal} color="bg-emerald-600" empty="No agent collections recorded yet." />
          {byAgent.length > 8 && <p className={`mt-4 text-xs ${muted}`}>Showing the top 8 of {byAgent.length} agents.</p>}
        </Section>
      </div>

      {/* Agent scorecard */}
      <Section
        title="Agent scorecard"
        subtitle="Effort and results side by side"
        action={`${scorecard.length} ${scorecard.length === 1 ? 'agent' : 'agents'}`}
      >
        {scorecard.length === 0 ? (
          <EmptyNote text="No agent interactions or collections recorded yet." />
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className={`border-b border-slate-100 text-xs font-medium dark:border-slate-800 ${muted}`}>
                  <th className="pb-3 pr-4">Agent</th>
                  <th className="pb-3 pr-4 text-right">Recovered</th>
                  <th className="pb-3 pr-4 text-right">Interactions</th>
                  <th className="pb-3 pr-4 text-right">Promises</th>
                  <th className="pb-3 pr-4 text-right">Promised amount</th>
                  <th className="pb-3 pr-4 text-right">Recovered per interaction</th>
                  <th className="pb-3">Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/70">
                {scorecard.map((agent) => (
                  <tr key={agent.id}>
                    <td className="py-3.5 pr-4 font-medium text-slate-900 dark:text-white">{agent.name}</td>
                    <td className="py-3.5 pr-4 text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatMoney(agent.recovered)}
                    </td>
                    <td className="py-3.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatNumber(agent.interactions)}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatNumber(agent.promises)}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatMoney(agent.promisedAmount)}</td>
                    <td className="py-3.5 pr-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {agent.interactions > 0 && agent.recovered > 0 ? formatMoney(agent.recovered / agent.interactions) : '—'}
                    </td>
                    <td className="py-3.5">
                      <div className="w-28">
                        <Meter value={(agent.interactions / maxInteractions) * 100} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* Goals + outcomes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Goals against actual" subtitle="Progress on every target set for this campaign">
          <GoalsList campaign={campaign} metrics={metrics} />
        </Section>

        <Section title="Account outcomes" subtitle="Share of accounts by collection status">
          {segments.length === 0 ? (
            <EmptyNote text="Charts appear once accounts are added." />
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <Donut segments={segments} total={accounts.length} />
              <ul className="w-full space-y-2.5">
                {segments.map((s) => (
                  <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="truncate text-slate-700 dark:text-slate-300">{titleCase(s.key)}</span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="font-medium text-slate-900 dark:text-white">{formatNumber(s.count)}</span>
                      <span className={`ml-2 text-xs ${muted}`}>{formatCompact(s.balance)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      </div>

      {/* Balance distribution */}
      <div className={`grid gap-6 ${stats.hasAging ? 'lg:grid-cols-2' : ''}`}>
        <Section title="Balance by account size" subtitle="How the outstanding amount is spread">
          {accounts.length === 0 ? <EmptyNote text="No accounts yet." /> : <ColumnChart items={stats.bands} />}
        </Section>

        {stats.hasAging && (
          <Section title="Balance by days past due" subtitle="Older debt is harder to recover">
            <ColumnChart items={stats.aging} colors={['#10b981', '#0ea5e9', '#f59e0b', '#ef4444']} />
          </Section>
        )}
      </div>
    </div>
  );
};

const RankedBars = ({ items, total, color, empty }) => {
  if (items.length === 0) return <EmptyNote text={empty} />;

  const max = Math.max(1, ...items.map((item) => item.amount));

  return (
    <ul className="space-y-4">
      {items.map((item, index) => (
        <li key={item.id ?? item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className={`w-4 text-center text-xs tabular-nums ${muted}`}>{index + 1}</span>
              <span className="truncate font-medium text-slate-800 dark:text-slate-200">{item.name}</span>
            </span>
            <span className="shrink-0 tabular-nums text-slate-900 dark:text-white">{formatMoney(item.amount)}</span>
          </div>
          <Meter value={(item.amount / max) * 100} color={color} className="mt-2" />
          <p className={`mt-1 text-xs tabular-nums ${muted}`}>
            {total > 0 ? ((item.amount / total) * 100).toFixed(1) : '0.0'}% of collections
          </p>
        </li>
      ))}
    </ul>
  );
};

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

const activityIcon = (type) => {
  if (/PAYMENT/.test(type)) return Wallet;
  if (/CALL|INTERACTION|CONTACT|SMS|EMAIL/.test(type)) return Phone;
  if (/PTP|PROMISE/.test(type)) return Handshake;
  if (/ASSIGN|TEAM|AGENT/.test(type)) return Users;
  return Activity;
};


const ActivityTab = ({ campaign, activity, fetchActivity }) => {
  const [typeFilter, setTypeFilter] = useState('ALL');

  const items = useMemo(
    () =>
      activity.items
        .map((item, index) => ({
          ...item,
          id: item.id ?? item.activity_id ?? index,
          type: String(item.type || item.activity_type || 'EVENT').toUpperCase(),
          text: item.description || item.activity || item.message || 'Activity recorded',
          who: item.user_name || item.agent_name || item.name || '',
          at: parseDate(item.timestamp || item.created_at),
        }))
        .sort((a, b) => (b.at?.getTime() || 0) - (a.at?.getTime() || 0)),
    [activity.items]
  );

  const types = useMemo(
    () => [...new Set(items.map((i) => i.type))],
    [items]
  );

  const shown = typeFilter === 'ALL'
    ? items
    : items.filter((i) => i.type === typeFilter);

  const groups = useMemo(() => {
    const map = new Map();

    shown.forEach((item) => {
      const label = item.at
        ? item.at.toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })
        : 'Undated';

      if (!map.has(label)) map.set(label, []);
      map.get(label).push(item);
    });

    return [...map.entries()];
  }, [shown]);

  const milestones = [
    { label: 'Campaign created', at: parseDate(campaign.created_at) },
    { label: 'Campaign starts', at: parseDate(campaign.start_date) },
    { label: 'Campaign ends', at: parseDate(campaign.end_date) },
    { label: 'Last updated', at: parseDate(campaign.updated_at) },
  ]
    .filter((m) => m.at)
    .sort((a, b) => a.at - b.at);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Section
          title="Campaign activity"
          subtitle="Payments, promises, calls and other collection activities"
          action={
            <button
              onClick={fetchActivity}
              disabled={activity.loading}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
            >
              <RefreshCw size={13} className={activity.loading ? 'animate-spin' : ''} />
              Reload
            </button>
          }
        >
          {activity.loading && items.length === 0 ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : activity.unavailable ? (
            <EmptyNote text="The activity feed could not be loaded. Check the campaign activity endpoint, then reload." />
          ) : items.length === 0 ? (
            <EmptyNote text="No activity has been recorded for this campaign yet." />
          ) : (
            <>
              {types.length > 1 && (
                <div className="mb-5 flex flex-wrap gap-2">
                  {['ALL', ...types].map((type) => (
                    <button
                      key={type}
                      onClick={() => setTypeFilter(type)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        typeFilter === type
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {type === 'ALL' ? 'All' : titleCase(type)}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-6">
                {groups.map(([day, entries]) => (
                  <div key={day}>
                    <p className={`mb-2 text-xs font-medium ${muted}`}>{day}</p>

                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {entries.map((entry) => {
                        const isPayment = entry.type === 'PAYMENT';
                        const isReversed = isPayment && entry.status === 'REVERSED';
                        const isRecorded = isPayment && entry.status === 'RECORDED';
                        const Icon = isReversed ? Undo2 : activityIcon(entry.type);

                        return (
                          <li key={entry.id} className="flex items-start gap-3 py-4">
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isReversed ? "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400" : "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400"}`}>
                              <Icon size={16} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="break-words text-sm font-medium text-slate-900 dark:text-white">
                                {isReversed ? 'Payment reversed' : isRecorded ? 'Payment recorded' : entry.text}
                                {isPayment && <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${isReversed ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' : isRecorded ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{isReversed ? 'Reversed' : isRecorded ? 'Recorded' : 'Unverified'}</span>}
                              </p>

                              <p className={`mt-1 text-xs ${muted}`}>
                                {titleCase(entry.type)}
                                {entry.who && ` · ${entry.who}`}
                                {entry.account_number && ` · Account ${entry.account_number}`}
                              </p>

                              {entry.type === 'PAYMENT' && (
                                <div className={`mt-2 space-y-1 text-xs ${muted}`}>
                                  {entry.amount != null && (
                                    <p>Original amount: <span className={isReversed ? 'line-through text-red-600 dark:text-red-400' : ''}>{formatMoney(entry.amount)}</span></p>
                                  )}
                                  {isReversed && <>
                                    <p className="font-medium text-red-600 dark:text-red-400">Excluded from campaign recovery</p>
                                    <p>Valid collection: {formatMoney(0)}</p>
                                    {entry.reversed_at && <p>Reversed at: {formatDateTime(entry.reversed_at)}</p>}
                                  </>}
                                  {isRecorded && <p className="text-emerald-600 dark:text-emerald-400">Valid collection: {formatMoney(entry.valid_collection_amount ?? entry.amount)}</p>}
                                  {!isRecorded && !isReversed && <p>Payment status could not be verified.</p>}
                                  {entry.payment_id != null && <Link to={`/payments/${entry.payment_id}`} className="text-blue-600 hover:underline dark:text-blue-400">View payment #{entry.payment_id}</Link>}
                                  {entry.payment_method && (
                                    <p>Method: {titleCase(entry.payment_method)}</p>
                                  )}
                                  {entry.transaction_reference && (
                                    <p>Reference: {entry.transaction_reference}</p>
                                  )}
                                  {entry.notes && <p>Notes: {entry.notes}</p>}
                                </div>
                              )}

                              {entry.type === 'INTERACTION' && (
                                <div className={`mt-2 space-y-1 text-xs ${muted}`}>
                                  {entry.promise_amount != null && (
                                    <p>Promised amount: {formatMoney(entry.promise_amount)}</p>
                                  )}
                                  {entry.promise_date && (
                                    <p>Promise date: {formatDate(entry.promise_date)}</p>
                                  )}
                                  {entry.next_action_date && (
                                    <p>Next action: {formatDate(entry.next_action_date)}</p>
                                  )}
                                  {entry.notes && <p>Notes: {entry.notes}</p>}
                                </div>
                              )}
                            </div>

                            <span className={`shrink-0 text-xs tabular-nums ${muted}`}>
                              {entry.at
                                ? entry.at.toLocaleTimeString('en-GB', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : ''}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>
      </div>

      <Section title="Key dates" subtitle="Lifecycle of this campaign">
        <ol className="relative space-y-6 border-l border-slate-200 pl-6 dark:border-slate-700">
          {milestones.map((m) => {
            const passed = m.at.getTime() <= Date.now();

            return (
              <li key={m.label} className="relative">
                <span
                  className={`absolute -left-[31px] top-0.5 h-3 w-3 rounded-full border-2 ${
                    passed
                      ? 'border-blue-600 bg-blue-600 dark:border-blue-400 dark:bg-blue-400'
                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                  }`}
                />

                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {m.label}
                </p>

                <p className={`text-xs ${muted}`}>
                  {formatDateTime(m.at)}
                </p>
              </li>
            );
          })}
        </ol>
      </Section>
    </div>
  );
};
/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const toneButton = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700',
  neutral: 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
  danger: 'border border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30',
};

const SettingsTab = ({ campaign, status, transitions, portfolios, goToEdit, requestTransition, requestDelete }) => {
  const canDelete = status === 'DRAFT' || status === 'CANCELLED';

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Section
          title="Configuration"
          subtitle="Core details of this campaign"
          action={
            <button onClick={goToEdit} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
              <Pencil size={13} /> Edit details
            </button>
          }
        >
          <dl className="grid gap-5 sm:grid-cols-2">
            <InfoItem icon={Target} label="Name" value={campaign.campaign_name} />
            <InfoItem icon={Flag} label="Priority" value={campaign.priority ? titleCase(campaign.priority) : 'Not set'} />
            <InfoItem icon={CalendarDays} label="Start date" value={formatDate(campaign.start_date)} />
            <InfoItem icon={CalendarDays} label="End date" value={formatDate(campaign.end_date)} />
            <InfoItem icon={Wallet} label="Recovery goal" value={formatMoney(campaign.recovery_goal)} />
            <InfoItem icon={Phone} label="Contact goal" value={formatNumber(campaign.contact_goal)} />
            <InfoItem icon={Handshake} label="Promise-to-pay goal" value={formatNumber(campaign.promise_to_pay_goal)} />
            <InfoItem icon={Percent} label="Collection rate goal" value={campaign.collection_rate_goal != null ? `${num(campaign.collection_rate_goal)}%` : 'Not set'} />
          </dl>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className={`text-xs font-medium ${muted}`}>Description</p>
            <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{campaign.description || 'No description provided.'}</p>
          </div>

          <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
            <div>
              <p className={`text-xs font-medium ${muted}`}>Portfolios</p>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                {portfolios.length
                  ? portfolios.map((p) => p.name || p.portfolio_name || `Portfolio ${p.portfolio_id ?? p.id}`).join(', ')
                  : 'None linked'}
              </p>
            </div>
            <div>
              <p className={`text-xs font-medium ${muted}`}>Campaign ID</p>
              <p className="mt-1 font-mono text-sm text-slate-800 dark:text-slate-200">{campaign.campaign_id}</p>
            </div>
          </div>
        </Section>

        <section className="rounded-xl border border-red-200 bg-white dark:border-red-900/50 dark:bg-slate-900">
          <div className="border-b border-red-100 px-5 py-4 dark:border-red-900/40">
            <h3 className="font-semibold text-red-700 dark:text-red-400">Danger zone</h3>
          </div>
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Delete this campaign</p>
              <p className={`mt-1 max-w-md text-sm ${muted}`}>
                {canDelete
                  ? 'Removes the campaign and its targets. Accounts stay in their portfolios.'
                  : 'Only draft or cancelled campaigns can be deleted. Cancel this campaign first if you no longer need it.'}
              </p>
            </div>
            <button
              onClick={requestDelete}
              disabled={!canDelete}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={15} />
              Delete campaign
            </button>
          </div>
        </section>
      </div>

      <Section title="Status" subtitle="Control whether the campaign is being worked">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${(campaignStatusStyles[status] || campaignStatusStyles.DRAFT).dot}`} />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{titleCase(status)}</p>
        </div>

        {transitions.length === 0 ? (
          <p className={`mt-4 text-sm ${muted}`}>
            This campaign is {titleCase(status).toLowerCase()}, so its status can no longer be changed.
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {transitions.map((t) => (
              <li key={t.to}>
                <button
                  onClick={() => requestTransition(t)}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${toneButton[t.tone]}`}
                >
                  <t.icon size={15} />
                  {t.label}
                </button>
                <p className={`mt-1.5 text-xs ${muted}`}>{t.desc}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Shared building blocks                                              */
/* ------------------------------------------------------------------ */

const Section = ({ title, subtitle, action, className = '', children }) => (
  <section className={`min-w-0 ${card} ${className}`}>
    {title && (
      <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className={`mt-0.5 text-xs ${muted}`}>{subtitle}</p>}
        </div>
        {action && <div className={`self-start text-xs sm:self-auto ${muted}`}>{action}</div>}
      </div>
    )}
    <div className="p-5">{children}</div>
  </section>
);

const Meter = ({ value, color = 'bg-blue-600', className = '' }) => (
  <div
    className={`h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
    role="progressbar"
    aria-valuenow={Math.round(clamp(value))}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${clamp(value)}%` }} />
  </div>
);

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3">
    <Icon size={17} className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />
    <div className="min-w-0">
      <dt className={`text-xs ${muted}`}>{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-slate-900 dark:text-white">{value}</dd>
    </div>
  </div>
);

const SummaryRow = ({ label, value, strong }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className={muted}>{label}</dt>
    <dd className={`text-right tabular-nums ${strong ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
      {value}
    </dd>
  </div>
);

const EmptyNote = ({ text }) => (
  <p className={`rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm dark:border-slate-700 ${muted}`}>{text}</p>
);

const GoalsList = ({ campaign, metrics }) => {
  const goals = [
    { label: 'Recovery', actual: metrics.amountRecovered, goal: metrics.recoveryGoal, fmt: formatMoney },
    { label: 'Contacts made', actual: metrics.contacts, goal: num(campaign.contact_goal), fmt: formatNumber },
    { label: 'Promises to pay', actual: metrics.promises, goal: num(campaign.promise_to_pay_goal), fmt: formatNumber },
  ].filter((g) => g.goal > 0);

  const rateGoal = num(campaign.collection_rate_goal);
  const rateActual = metrics.collectionRate != null ? metrics.collectionRate : campaign.collection_rate != null ? num(campaign.collection_rate) : null;

  if (goals.length === 0 && !rateGoal) return <EmptyNote text="No goals have been set for this campaign." />;

  return (
    <ul className="space-y-5">
      {goals.map((g) => {
        const pct = (g.actual / g.goal) * 100;
        return (
          <li key={g.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-200">{g.label}</span>
              <span className="tabular-nums text-slate-900 dark:text-white">{pct.toFixed(0)}%</span>
            </div>
            <Meter value={pct} color={pct >= 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-blue-600' : 'bg-amber-500'} className="mt-2" />
            <p className={`mt-1.5 text-xs tabular-nums ${muted}`}>
              {g.fmt(g.actual)} of {g.fmt(g.goal)}
            </p>
          </li>
        );
      })}

      {rateGoal > 0 && (
        <li>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-slate-800 dark:text-slate-200">Collection rate</span>
            <span className="tabular-nums text-slate-900 dark:text-white">
              {rateActual != null ? `${rateActual.toFixed(1)}%` : 'No data'}
            </span>
          </div>
          {rateActual != null && (
            <Meter value={(rateActual / rateGoal) * 100} color={rateActual >= rateGoal ? 'bg-emerald-500' : 'bg-blue-600'} className="mt-2" />
          )}
          <p className={`mt-1.5 text-xs ${muted}`}>Goal {rateGoal}%</p>
        </li>
      )}
    </ul>
  );
};

const PaceCard = ({ pace, metrics, campaign }) => {
  const elapsed = num(pace?.expected);
  const recovery = num(metrics.recoveryProgress);
  const gap = recovery - elapsed;

  const hasMeaningfulElapsedTime = elapsed >= 5;
  const verdict = !hasMeaningfulElapsedTime
    ? 'Campaign is just getting started'
    : gap >= 0
    ? `${gap.toFixed(1)} points ahead of pace`
    : `${Math.abs(gap).toFixed(1)} points behind pace`;

  const projected = pace?.projected;
  const projectedPct = pace?.projectedPct;

  return (
    <Section
      title="Pace and projection"
      subtitle="Recovery compared with the time elapsed"
    >
      {!pace ? (
        <EmptyNote text="Set a start and end date to track pace against the campaign window." />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className={`text-xs ${muted}`}>Time elapsed</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {elapsed.toFixed(1)}%
              </p>
              <p className={`text-xs ${muted}`}>
                Day {pace.elapsedDays} of {pace.totalDays}
              </p>
            </div>

            <div>
              <p className={`text-xs ${muted}`}>Goal recovered</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {recovery.toFixed(1)}%
              </p>
              <p className={`text-xs ${muted}`}>
                {formatMoney(metrics.amountRecovered)} collected
              </p>
            </div>

            <div>
              <p className={`text-xs ${muted}`}>Days left</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {Math.max(pace.daysLeft, 0)}
              </p>
              <p className={`text-xs ${muted}`}>
                to {formatDate(campaign.end_date)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className={`mb-1 flex justify-between text-xs ${muted}`}>
                <span>Time elapsed</span>
                <span>{elapsed.toFixed(1)}%</span>
              </div>
              <Meter value={elapsed} color="bg-slate-400 dark:bg-slate-500" />
            </div>

            <div>
              <div className={`mb-1 flex justify-between text-xs ${muted}`}>
                <span>Recovery progress</span>
                <span>{recovery.toFixed(1)}%</span>
              </div>
              <Meter value={recovery} color="bg-blue-600" />
            </div>
          </div>

          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <span className="font-semibold">{verdict}.</span>{' '}
            {hasMeaningfulElapsedTime && projected != null
              ? `At the current rate, the campaign is projected to collect approximately ${formatMoney(projected)} by its end date (${num(projectedPct).toFixed(1)}% of goal).`
              : 'A reliable pace comparison and projection will appear after the campaign has been running longer.'}
          </p>
        </div>
      )}
    </Section>
  );
};

const StackedBar = ({ segments, total }) => (
  <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
    {segments.map((s) => (
      <div key={s.key} style={{ width: `${total ? (s.count / total) * 100 : 0}%`, backgroundColor: s.color }} />
    ))}
  </div>
);

const Donut = ({ segments, total }) => {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative h-40 w-40 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label="Accounts by collection status">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="12" className="stroke-slate-100 dark:stroke-slate-800" />
        {segments.map((s) => {
          const length = total ? (s.count / total) * circumference : 0;
          const circle = (
            <circle
              key={s.key}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              strokeWidth="12"
              stroke={s.color}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
            />
          );
          offset += length;
          return circle;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{formatNumber(total)}</span>
        <span className={`text-xs ${muted}`}>accounts</span>
      </div>
    </div>
  );
};

const ColumnChart = ({ items, colors }) => {
  const max = Math.max(1, ...items.map((i) => i.amount));

  return (
    <div className="flex h-56 items-end gap-3">
      {items.map((item, index) => (
        <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
          <span className="mb-1 text-xs font-medium tabular-nums text-slate-700 dark:text-slate-300">
            {item.amount > 0 ? formatCompact(item.amount) : ''}
          </span>
          <div
            className="w-full max-w-14 rounded-t-md"
            style={{
              height: `${(item.amount / max) * 78}%`,
              minHeight: item.amount > 0 ? '4px' : '0',
              backgroundColor: colors?.[index] || '#3b82f6',
            }}
            title={`${item.label}: ${formatMoney(item.amount)}, ${item.count} accounts`}
          />
          <span className={`mt-2 text-center text-[11px] leading-tight ${muted}`}>{item.label}</span>
          <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">{item.count}</span>
        </div>
      ))}
    </div>
  );
};

const ConfirmDialog = ({ config, busy, onCancel }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const danger = config.tone === 'danger';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => !busy && onCancel()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <h2 id="confirm-title" className="text-lg font-semibold text-slate-900 dark:text-white">
          {config.title}
        </h2>
        <p className={`mt-2 text-sm ${muted}`}>{config.message}</p>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Not now
          </button>
          <button
            onClick={config.onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {busy && <RefreshCw size={14} className="animate-spin" />}
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const Toast = ({ toast, onDismiss }) => {
  const isError = toast.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 w-full max-w-sm" aria-live="polite">
      <div
        role={isError ? 'alert' : 'status'}
        className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      >
        <Icon size={18} className={`mt-0.5 shrink-0 ${isError ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`} />
        <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{toast.message}</p>
        <button onClick={onDismiss} aria-label="Dismiss" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

const PageSkeleton = () => {
  const block = 'animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      <div className="animate-pulse space-y-3">
        <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-8 w-72 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`h-24 ${block}`} />
        ))}
      </div>
      <div className={`h-28 ${block}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className={`h-72 lg:col-span-2 ${block}`} />
        <div className={`h-72 ${block}`} />
      </div>
    </div>
  );
};

export default CampaignDetails;