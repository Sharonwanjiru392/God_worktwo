import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileWarning,
  RefreshCw,
  Users,
  XCircle,
} from 'lucide-react';

import {
  getDashboardSummary,
  getAgentPerformance,
  getMonthlyCollectionPerformance,
  getTargetVsActual,
  getPortfolioPerformance,
  getDebtAging,
  getCampaignPerformance,
  getPTPOverview,
  getAlerts,
  getRecentActivity,
} from '../services/reportService';

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

const formatMoney = (value) =>
  `KES ${Number(value || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

const formatCompact = (value) =>
  new Intl.NumberFormat('en-KE', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value || 0));

const formatNumber = (value) => Number(value || 0).toLocaleString('en-KE');

const formatTimeAgo = (value) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

// Rounds a value up to a "nice" axis maximum (1, 2, 5 x 10^n).
const niceCeil = (value) => {
  if (value <= 0) return 1;
  const exponent = Math.pow(10, Math.floor(Math.log10(value)));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
};

const rateColor = (rate) =>
  rate >= 50 ? 'bg-emerald-500' : rate >= 25 ? 'bg-amber-500' : 'bg-red-500';

// Older debt reads warmer.
const agingColors = [
  'bg-emerald-500',
  'bg-sky-500',
  'bg-amber-500',
  'bg-orange-500',
  'bg-red-500',
];

const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const TenantAdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [agents, setAgents] = useState([]);
  const [monthlyCollections, setMonthlyCollections] = useState([]);
  const [targetVsActual, setTargetVsActual] = useState(null);
  const [portfolios, setPortfolios] = useState([]);
  const [aging, setAging] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [ptp, setPtp] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [activity, setActivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [partialErrors, setPartialErrors] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);

  const loadDashboard = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError('');

      const sections = [
        { label: 'summary figures', request: getDashboardSummary, apply: (d) => setDashboard(d || null) },
        { label: 'agent performance', request: getAgentPerformance, apply: (d) => setAgents(d || []) },
        { label: 'monthly collections', request: getMonthlyCollectionPerformance, apply: (d) => setMonthlyCollections(d || []) },
        { label: 'monthly target', request: getTargetVsActual, apply: (d) => setTargetVsActual(d || null) },
        { label: 'portfolios', request: getPortfolioPerformance, apply: (d) => setPortfolios(d || []) },
        { label: 'debt aging', request: getDebtAging, apply: (d) => setAging(d || []) },
        { label: 'campaigns', request: getCampaignPerformance, apply: (d) => setCampaigns(d || []) },
        { label: 'promises to pay', request: getPTPOverview, apply: (d) => setPtp(d || null) },
        { label: 'alerts', request: getAlerts, apply: (d) => setAlerts(d || null) },
        { label: 'recent activity', request: getRecentActivity, apply: (d) => setActivity(d || []) },
      ];

      // One failing report should not blank the whole dashboard.
      const results = await Promise.allSettled(
        sections.map((section) => section.request())
      );

      // The summary drives the hero, so without it there is nothing useful to show.
      if (results[0].status === 'rejected') throw results[0].reason;

      const failed = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          sections[index].apply(result.value?.data);
        } else {
          console.error(`Dashboard section failed (${sections[index].label}):`, result.reason);
          failed.push(sections[index].label);
        }
      });

      setPartialErrors(failed);
      setUpdatedAt(new Date());
    } catch (err) {
      console.error('Tenant dashboard error:', err);
      setError(err.response?.data?.message || 'Unable to load the tenant dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  /* ---- derived figures ---- */

  const collectionRate = useMemo(() => {
    const total = Number(dashboard?.debt?.total || 0);
    const recovered = Number(dashboard?.debt?.recovered || 0);
    if (!total) return 0;
    return Math.min((recovered / total) * 100, 100);
  }, [dashboard]);

  const chart = useMemo(() => {
    const max = Math.max(0, ...monthlyCollections.map((m) => Number(m.collections || 0)));
    const ceiling = niceCeil(max);
    const ticks = [0, 1, 2, 3, 4].map((i) => (ceiling / 4) * i);

    let latestIndex = -1;
    monthlyCollections.forEach((m, i) => {
      if (Number(m.collections || 0) > 0) latestIndex = i;
    });

    let change = null;
    if (latestIndex > 0) {
      const latest = Number(monthlyCollections[latestIndex].collections || 0);
      const previous = Number(monthlyCollections[latestIndex - 1].collections || 0);
      if (previous > 0) {
        change = {
          pct: ((latest - previous) / previous) * 100,
          from: monthlyCollections[latestIndex - 1].month,
        };
      }
    }

    return { ceiling, ticks, latestIndex, change };
  }, [monthlyCollections]);

  const pace = useMemo(() => {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const expected = (now.getDate() / daysInMonth) * 100;
    const achieved = Number(targetVsActual?.achievement || 0);
    const gap = expected - achieved;

    let verdict = 'On pace';
    if (achieved >= 100) verdict = 'Target reached';
    else if (gap > 5) verdict = `${Math.round(gap)} points behind pace`;
    else if (gap < -5) verdict = `${Math.round(Math.abs(gap))} points ahead of pace`;

    return { expected, achieved, verdict, day: now.getDate(), daysInMonth, gap };
  }, [targetVsActual]);

  const totalAgingBalance = useMemo(
    () => aging.reduce((total, item) => total + Number(item.amount || 0), 0),
    [aging]
  );

  const topAgents = useMemo(
    () =>
      [...agents]
        .sort((a, b) => Number(b.debt?.recovered || 0) - Number(a.debt?.recovered || 0))
        .slice(0, 5),
    [agents]
  );

  const topRecovered = Number(topAgents[0]?.debt?.recovered || 0);

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.campaign?.status === 'ACTIVE').length,
    [campaigns]
  );

  const outcomes = useMemo(() => {
    const items = [
      { label: 'Paid', value: dashboard?.collection?.paid, icon: CheckCircle2, bar: 'bg-emerald-500', text: 'text-emerald-500' },
      { label: 'Promised to pay', value: dashboard?.collection?.promised_to_pay, icon: Clock3, bar: 'bg-amber-500', text: 'text-amber-500' },
      { label: 'Follow-up required', value: dashboard?.collection?.follow_up_required, icon: RefreshCw, bar: 'bg-blue-500', text: 'text-blue-500' },
      { label: 'Unreachable', value: dashboard?.collection?.unreachable, icon: XCircle, bar: 'bg-slate-400', text: 'text-slate-400' },
      { label: 'Refused to pay', value: dashboard?.collection?.refused_to_pay, icon: FileWarning, bar: 'bg-red-500', text: 'text-red-500' },
      { label: 'Disputes', value: dashboard?.collection?.disputes, icon: AlertTriangle, bar: 'bg-orange-500', text: 'text-orange-500' },
    ];
    const total = items.reduce((sum, item) => sum + Number(item.value || 0), 0);
    return { items, total };
  }, [dashboard]);

  /* ---- loading / error ---- */

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="flex min-h-[500px] items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400">
            <AlertTriangle size={26} />
          </div>

          <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-white">
            Dashboard unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{error}</p>

          <button
            onClick={() => loadDashboard()}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  /* ---- render ---- */

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      {/* HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Tenant dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {todayLabel()}
            {updatedAt &&
              `, updated ${updatedAt.toLocaleTimeString('en-KE', {
                hour: '2-digit',
                minute: '2-digit',
              })}`}
          </p>
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      {partialErrors.length > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300"
        >
          <span className="flex items-start gap-2">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            Some sections could not be loaded: {partialErrors.join(', ')}.
          </span>
          <button
            onClick={() => loadDashboard(true)}
            className="self-start font-semibold underline underline-offset-2 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* HERO: the portfolio ledger */}
      <section className="rounded-xl bg-slate-900 p-6 text-white ring-1 ring-inset ring-white/10 sm:p-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm text-slate-400">
              Portfolio value across {formatNumber(dashboard?.accounts?.total)} accounts
            </p>
            <p className="mt-2 break-words font-serif text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">
              {formatMoney(dashboard?.debt?.total)}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-8">
            <div>
              <dt className="text-sm text-slate-400">Collected</dt>
              <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-emerald-400">
                {formatMoney(dashboard?.debt?.recovered)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-400">Outstanding</dt>
              <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-amber-300">
                {formatMoney(dashboard?.debt?.outstanding)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate-400">Recovery rate</dt>
              <dd className="mt-1 font-serif text-xl font-semibold tabular-nums">
                {collectionRate.toFixed(1)}%
              </dd>
            </div>
          </dl>
        </div>

        <div
          className="mt-8 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuenow={Math.round(collectionRate)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Share of portfolio value collected"
        >
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-700"
            style={{ width: `${collectionRate}%` }}
          />
        </div>

        <div className="mt-3 flex flex-col gap-1 text-xs text-slate-400 sm:flex-row sm:justify-between">
          <span>{formatNumber(dashboard?.payments?.total_transactions)} payments recorded</span>
          <span>{formatNumber(dashboard?.accounts?.unassigned)} accounts not yet assigned</span>
        </div>
      </section>

      {/* STAT STRIP */}
      <section className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        <Stat
          label="Accounts assigned"
          value={`${formatNumber(dashboard?.accounts?.assigned)} of ${formatNumber(dashboard?.accounts?.total)}`}
        />
        <Stat
          label="Active agents"
          value={formatNumber(dashboard?.agents?.active)}
          note={`${activeCampaigns} active ${activeCampaigns === 1 ? 'campaign' : 'campaigns'}`}
        />
        <Stat
          label="Interactions today"
          value={formatNumber(dashboard?.interactions?.today)}
        />
        <Stat
          label="Payments today"
          value={formatMoney(dashboard?.payments?.today_amount)}
        />
      </section>

      {/* COLLECTIONS CHART + TARGET */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card
          title="Collections by month"
          subtitle="Amounts received this year"
          className="xl:col-span-2"
        >
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="break-words font-serif text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(dashboard?.payments?.total_amount)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Total recorded collections
              </p>
            </div>

            {chart.change && (
              <p
                className={`text-sm font-medium ${
                  chart.change.pct >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {chart.change.pct >= 0 ? 'Up' : 'Down'} {Math.abs(chart.change.pct).toFixed(1)}% on{' '}
                {chart.change.from}
              </p>
            )}
          </div>

          {monthlyCollections.length === 0 ? (
            <EmptyState icon={Activity} text="No monthly collection data available yet." />
          ) : (
            <div className="flex gap-3">
              {/* Y axis */}
              <div className="relative h-64 w-12 shrink-0" aria-hidden="true">
                {chart.ticks.map((tick, i) => (
                  <span
                    key={i}
                    className="absolute right-0 translate-y-1/2 text-[11px] tabular-nums text-slate-400 dark:text-slate-500"
                    style={{ bottom: `${(i / 4) * 100}%` }}
                  >
                    {formatCompact(tick)}
                  </span>
                ))}
              </div>

              <div className="min-w-0 flex-1 overflow-x-auto pb-1">
                <div className="min-w-[480px]">
                  <div className="relative h-64">
                    {/* gridlines */}
                    {chart.ticks.map((_, i) => (
                      <div
                        key={i}
                        className="absolute inset-x-0 border-t border-dashed border-slate-200 dark:border-slate-800"
                        style={{ bottom: `${(i / 4) * 100}%` }}
                      />
                    ))}

                    {/* bars */}
                    <div className="absolute inset-0 flex items-end gap-2 sm:gap-3">
                      {monthlyCollections.map((item, index) => {
                        const amount = Number(item.collections || 0);
                        const height = (amount / chart.ceiling) * 100;
                        const isLatest = index === chart.latestIndex;

                        return (
                          <div
                            key={item.month}
                            tabIndex={0}
                            aria-label={`${item.month}: ${formatMoney(amount)}`}
                            className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                          >
                            <div
                              className={`w-full max-w-9 rounded-t-md transition-colors ${
                                isLatest
                                  ? 'bg-blue-600 dark:bg-blue-400'
                                  : 'bg-blue-500/60 group-hover:bg-blue-600 group-focus:bg-blue-600 dark:bg-blue-500/50 dark:group-hover:bg-blue-400'
                              }`}
                              style={{ height: `${height}%`, minHeight: amount > 0 ? '3px' : '0' }}
                            />

                            <div
                              className="pointer-events-none absolute z-10 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white shadow-lg group-hover:block group-focus:block dark:bg-slate-700"
                              style={{ bottom: `calc(${height}% + 8px)` }}
                            >
                              {formatMoney(amount)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-2 flex gap-2 sm:gap-3">
                    {monthlyCollections.map((item) => (
                      <span
                        key={item.month}
                        className="min-w-0 flex-1 text-center text-[11px] text-slate-400 sm:text-xs dark:text-slate-500"
                      >
                        {item.month}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card title="Monthly target" subtitle={targetVsActual?.month || 'Current month'}>
          <p className="font-serif text-5xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {pace.achieved.toFixed(0)}%
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">of target collected</p>

          <div className="relative mt-6">
            <Meter value={pace.achieved} className="h-2.5" color="bg-blue-600" />

            {Number(targetVsActual?.target) > 0 && (
              <span
                className="absolute -top-1 bottom-[-4px] w-px bg-slate-900 dark:bg-white"
                style={{ left: `${Math.min(pace.expected, 100)}%` }}
                title={`Day ${pace.day} of ${pace.daysInMonth}`}
              />
            )}
          </div>

          {Number(targetVsActual?.target) > 0 && (
            <p
              className={`mt-3 text-sm font-medium ${
                pace.achieved >= 100 || pace.gap < -5
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : pace.gap > 5
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {pace.verdict}
              <span className="font-normal text-slate-400 dark:text-slate-500">
                {' '}
                (day {pace.day} of {pace.daysInMonth})
              </span>
            </p>
          )}

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <Row label="Target" value={formatMoney(targetVsActual?.target)} />
            <Row label="Collected" value={formatMoney(targetVsActual?.actual)} />
            <Row label="Remaining" value={formatMoney(targetVsActual?.remaining)} strong />
          </dl>
        </Card>
      </div>

      {/* CAMPAIGNS + PORTFOLIOS */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card
          title="Campaigns"
          subtitle="Recovery against campaign debt"
          action={`${campaigns.length} total`}
        >
          {campaigns.length === 0 ? (
            <EmptyState icon={BriefcaseBusiness} text="No campaigns available yet." />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {campaigns.slice(0, 5).map((item) => {
                const campaign = item.campaign;
                const debt = Number(item.debt?.total || 0);
                const recovered = Number(item.debt?.recovered || 0);
                const progress = debt > 0 ? Math.min((recovered / debt) * 100, 100) : 0;

                return (
                  <li key={campaign.campaign_id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                          {campaign.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatNumber(item.accounts?.total)} accounts,{' '}
                          {formatNumber(item.accounts?.promised_to_pay)} promised to pay
                        </p>
                      </div>
                      <StatusPill status={campaign.status} />
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <Meter value={progress} color={rateColor(progress)} className="flex-1" />
                      <span className="w-12 text-right text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {progress.toFixed(1)}%
                      </span>
                    </div>

                    <p className="mt-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatMoney(recovered)} recovered of {formatMoney(debt)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Portfolios"
          subtitle="Recovery rate and balance outstanding"
          action={`${portfolios.length} total`}
        >
          {portfolios.length === 0 ? (
            <EmptyState icon={BriefcaseBusiness} text="No portfolios available yet." />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {portfolios.slice(0, 5).map((item) => {
                const portfolio = item.portfolio;
                const rate = Number(item.debt?.recovery_rate || 0);

                return (
                  <li key={portfolio.portfolio_id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {portfolio.name}
                      </p>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {rate.toFixed(1)}% recovered
                      </span>
                    </div>

                    <Meter value={rate} color={rateColor(rate)} className="mt-3" />

                    <div className="mt-2 flex flex-col gap-0.5 text-xs text-slate-500 sm:flex-row sm:justify-between dark:text-slate-400">
                      <span>{formatNumber(item.accounts?.total)} accounts</span>
                      <span className="tabular-nums">
                        {formatMoney(item.debt?.outstanding)} outstanding
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* AGENTS + AGING */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card
          title="Top agents"
          subtitle="Ranked by amount recovered"
          action={`${agents.length} active`}
          className="xl:col-span-2"
        >
          {topAgents.length === 0 ? (
            <EmptyState icon={Users} text="No active agents available." />
          ) : (
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-100 text-left dark:border-slate-800">
                    {['Agent', 'Accounts', 'Interactions', 'Promises'].map((heading) => (
                      <th
                        key={heading}
                        className="pb-3 pr-4 text-xs font-medium text-slate-500 dark:text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                    <th className="pb-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400">
                      Recovered
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {topAgents.map((item, index) => {
                    const recovered = Number(item.debt?.recovered || 0);
                    const share = topRecovered > 0 ? (recovered / topRecovered) * 100 : 0;

                    return (
                      <tr
                        key={item.agent.agent_id}
                        className="border-b border-slate-50 last:border-0 dark:border-slate-800/70"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <span className="w-4 text-center font-serif text-sm text-slate-400 dark:text-slate-500">
                              {index + 1}
                            </span>
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                              {getInitials(item.agent.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[180px] truncate text-sm font-semibold text-slate-900 dark:text-white">
                                {item.agent.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-500">
                                {item.agent.extension_number
                                  ? `Ext. ${item.agent.extension_number}`
                                  : 'No extension'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 pr-4 text-sm tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNumber(item.accounts?.assigned)}
                        </td>

                        <td className="py-3.5 pr-4 text-sm tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNumber(item.interactions?.total)}
                        </td>

                        <td className="py-3.5 pr-4 text-sm tabular-nums text-slate-700 dark:text-slate-300">
                          {formatNumber(item.accounts?.promised_to_pay)}
                        </td>

                        <td className="py-3.5 text-right">
                          <p className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatMoney(recovered)}
                          </p>
                          <div className="ml-auto mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${share}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Debt aging" subtitle="Outstanding balance by age">
          {aging.length === 0 ? (
            <EmptyState icon={Clock3} text="No aging data available." />
          ) : (
            <ul className="space-y-5">
              {aging.map((item, index) => {
                const amount = Number(item.amount || 0);
                const percentage = totalAgingBalance > 0 ? (amount / totalAgingBalance) * 100 : 0;

                return (
                  <li key={item.age}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {item.age} days
                      </span>
                      <span className="text-right text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(amount)}
                      </span>
                    </div>

                    <Meter
                      value={percentage}
                      color={agingColors[Math.min(index, agingColors.length - 1)]}
                      className="mt-2"
                    />

                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatNumber(item.accounts)} accounts, {percentage.toFixed(0)}% of balance
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* OUTCOMES + PTP + ATTENTION */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Account outcomes" subtitle="Where accounts currently stand">
          {outcomes.total > 0 && (
            <div
              className="mb-5 flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              aria-hidden="true"
            >
              {outcomes.items.map((item) => (
                <div
                  key={item.label}
                  className={item.bar}
                  style={{ width: `${(Number(item.value || 0) / outcomes.total) * 100}%` }}
                />
              ))}
            </div>
          )}

          <ul className="space-y-1">
            {outcomes.items.map(({ label, value, icon: Icon, text }) => (
              <li
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon size={16} className={`${text} shrink-0`} />
                  <span className="truncate text-sm text-slate-600 dark:text-slate-300">{label}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(value)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Promises to pay" subtitle="Commitments from customers">
          <div className="grid grid-cols-2 gap-3">
            <PtpMetric label="Total" value={ptp?.total_ptps} />
            <PtpMetric label="Due today" value={ptp?.due_today} tone="amber" />
            <PtpMetric label="Overdue" value={ptp?.overdue} tone="red" />
            <PtpMetric label="Upcoming" value={ptp?.upcoming} />
          </div>

          <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/40 dark:bg-blue-950/30">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Total promised amount
            </p>
            <p className="mt-1 break-words font-serif text-xl font-semibold tabular-nums text-blue-900 dark:text-blue-200">
              {formatMoney(ptp?.promised_amount)}
            </p>
          </div>
        </Card>

        <Card title="Needs attention" subtitle="Items to follow up today">
          <ul className="space-y-2">
            <AlertRow label="Promises due today" value={alerts?.ptps_due_today} icon={Clock3} tone="text-amber-600 dark:text-amber-400" />
            <AlertRow label="Overdue promises" value={alerts?.overdue_ptps} icon={AlertTriangle} tone="text-red-600 dark:text-red-400" />
            <AlertRow label="Agents offline" value={alerts?.offline_agents} icon={Users} tone="text-slate-600 dark:text-slate-300" />
            <AlertRow label="Unassigned accounts" value={dashboard?.accounts?.unassigned} icon={BriefcaseBusiness} tone="text-blue-600 dark:text-blue-400" />
          </ul>
        </Card>
      </div>

      {/* RECENT ACTIVITY */}
      <Card
        title="Recent activity"
        subtitle="Latest payments and interactions across your tenant"
        action={`${activity.length} recent`}
      >
        {activity.length === 0 ? (
          <EmptyState icon={Activity} text="No recent collection activity." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {activity.map((item) => {
              const isPayment = item.type === 'PAYMENT';

              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      isPayment
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                        : 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400'
                    }`}
                  >
                    {isPayment ? <CreditCard size={16} /> : <Activity size={16} />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium text-slate-900 dark:text-white">
                      {item.activity}
                    </p>
                    <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-500">
                      {item.name}
                    </p>
                  </div>

                  <span className="self-start whitespace-nowrap text-xs text-slate-400 sm:self-auto dark:text-slate-500">
                    {formatTimeAgo(item.timestamp)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

const Card = ({ title, subtitle, action, className = '', children }) => (
  <section
    className={`min-w-0 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div className="min-w-0">
        <h2 className="font-serif text-base font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>

      {action && (
        <span className="self-start whitespace-nowrap text-xs text-slate-500 sm:self-auto dark:text-slate-400">
          {action}
        </span>
      )}
    </div>

    <div className="p-5">{children}</div>
  </section>
);

const Stat = ({ label, value, note }) => (
  <div className="min-w-0 px-5 py-4">
    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
      {value}
    </p>
    {note && <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{note}</p>}
  </div>
);

const Meter = ({ value, color = 'bg-blue-600', className = '' }) => (
  <div
    className={`h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
    role="progressbar"
    aria-valuenow={Math.round(value)}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <div
      className={`h-full rounded-full transition-all duration-500 ${color}`}
      style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
    />
  </div>
);

const Row = ({ label, value, strong }) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
    <dd
      className={`text-right tabular-nums ${
        strong
          ? 'font-semibold text-slate-900 dark:text-white'
          : 'text-slate-700 dark:text-slate-300'
      }`}
    >
      {value}
    </dd>
  </div>
);

const pillStyles = {
  ACTIVE: { badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400', dot: 'bg-emerald-500' },
  PAUSED: { badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400', dot: 'bg-amber-500' },
  COMPLETED: { badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400', dot: 'bg-blue-500' },
  CANCELLED: { badge: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400', dot: 'bg-red-500' },
  DRAFT: { badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400', dot: 'bg-slate-400' },
  INACTIVE: { badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400', dot: 'bg-slate-400' },
};

const StatusPill = ({ status }) => {
  const key = String(status || '').toUpperCase();
  const style = pillStyles[key] || pillStyles.DRAFT;
  const label = key ? key.charAt(0) + key.slice(1).toLowerCase() : 'Unknown';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
};

const PtpMetric = ({ label, value, tone }) => {
  const box =
    tone === 'red'
      ? 'border-red-100 bg-red-50 dark:border-red-900/40 dark:bg-red-950/20'
      : tone === 'amber'
      ? 'border-amber-100 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20'
      : 'border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60';

  const text =
    tone === 'red'
      ? 'text-red-600 dark:text-red-400'
      : tone === 'amber'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-slate-900 dark:text-white';

  return (
    <div className={`rounded-lg border p-3 sm:p-4 ${box}`}>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${text}`}>
        {formatNumber(value)}
      </p>
    </div>
  );
};

const AlertRow = ({ label, value, icon: Icon, tone }) => {
  const count = Number(value || 0);

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
      <span className="flex min-w-0 items-center gap-3">
        <Icon size={16} className={`${count > 0 ? tone : 'text-slate-400 dark:text-slate-500'} shrink-0`} />
        <span className="truncate text-sm text-slate-700 dark:text-slate-300">{label}</span>
      </span>
      <span
        className={`shrink-0 text-sm font-semibold tabular-nums ${
          count > 0 ? tone : 'text-slate-400 dark:text-slate-500'
        }`}
      >
        {formatNumber(count)}
      </span>
    </li>
  );
};

const EmptyState = ({ icon: Icon, text }) => (
  <div className="flex flex-col items-center justify-center py-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
      <Icon size={19} />
    </div>
    <p className="mt-3 text-sm text-slate-500 dark:text-slate-500">{text}</p>
  </div>
);

const DashboardSkeleton = () => {
  const block = 'animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-10">
      <div className="animate-pulse space-y-3">
        <div className="h-8 w-64 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-80 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="h-52 animate-pulse rounded-xl bg-slate-800" />
      <div className={`h-20 ${block}`} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className={`h-96 xl:col-span-2 ${block}`} />
        <div className={`h-96 ${block}`} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className={`h-80 ${block}`} />
        <div className={`h-80 ${block}`} />
      </div>
    </div>
  );
};

export default TenantAdminDashboard;