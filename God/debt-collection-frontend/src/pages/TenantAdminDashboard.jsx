import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  CreditCard,
  DollarSign,
  FileWarning,
  RefreshCw,
  Target,
  Users,
  Wallet,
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

const formatMoney = (value) => {
  const number = Number(value || 0);

  return `KES ${number.toLocaleString('en-KE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

const formatNumber = (value) => {
  return Number(value || 0).toLocaleString('en-KE');
};

const formatTimeAgo = (value) => {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const difference = Date.now() - date.getTime();
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return 'Just now';

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);

  return `${days} day${days === 1 ? '' : 's'} ago`;
};

const getInitials = (name = '') => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};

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

  const loadDashboard = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      const results = await Promise.all([
        getDashboardSummary(),
        getAgentPerformance(),
        getMonthlyCollectionPerformance(),
        getTargetVsActual(),
        getPortfolioPerformance(),
        getDebtAging(),
        getCampaignPerformance(),
        getPTPOverview(),
        getAlerts(),
        getRecentActivity(),
      ]);

      const [
        dashboardResponse,
        agentsResponse,
        monthlyResponse,
        targetResponse,
        portfoliosResponse,
        agingResponse,
        campaignsResponse,
        ptpResponse,
        alertsResponse,
        activityResponse,
      ] = results;

      setDashboard(dashboardResponse.data);
      setAgents(agentsResponse.data || []);
      setMonthlyCollections(monthlyResponse.data || []);
      setTargetVsActual(targetResponse.data);
      setPortfolios(portfoliosResponse.data || []);
      setAging(agingResponse.data || []);
      setCampaigns(campaignsResponse.data || []);
      setPtp(ptpResponse.data);
      setAlerts(alertsResponse.data);
      setActivity(activityResponse.data || []);
    } catch (err) {
      console.error('Tenant dashboard error:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load the tenant dashboard.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const collectionRate = useMemo(() => {
    if (!dashboard?.debt?.total) return 0;

    const total = Number(dashboard.debt.total);
    const recovered = Number(dashboard.debt.recovered);

    if (!total) return 0;

    return (recovered / total) * 100;
  }, [dashboard]);

  const monthlyMaximum = useMemo(() => {
    if (!monthlyCollections.length) return 1;

    const maximum = Math.max(
      ...monthlyCollections.map((item) =>
        Number(item.collections || 0)
      )
    );

    return maximum || 1;
  }, [monthlyCollections]);

  const totalAgingBalance = useMemo(() => {
    return aging.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );
  }, [aging]);

  const topAgents = useMemo(() => {
    return [...agents]
      .sort(
        (a, b) =>
          Number(b.debt?.recovered || 0) -
          Number(a.debt?.recovered || 0)
      )
      .slice(0, 5);
  }, [agents]);

  const activeCampaigns = useMemo(() => {
    return campaigns.filter(
      (campaign) =>
        campaign.campaign?.status === 'ACTIVE'
    ).length;
  }, [campaigns]);

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-40 rounded bg-gray-200 dark:bg-slate-800" />
          <div className="h-8 w-64 max-w-full rounded bg-gray-200 dark:bg-slate-800" />
          <div className="h-4 w-80 max-w-full rounded bg-gray-200 dark:bg-slate-800" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-32 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 h-96 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />

          <div className="h-96 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />

          <div className="h-80 rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[500px] flex items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
            <AlertTriangle size={26} />
          </div>

          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Dashboard unavailable
          </h2>

          <p className="text-sm text-gray-500 dark:text-slate-400 mt-2 leading-6">
            {error}
          </p>

          <button
            onClick={() => loadDashboard()}
            className="mt-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium mb-2">
            <Activity size={16} />
            <span>Collection Operations</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Tenant Dashboard
          </h1>

          <p className="text-sm sm:text-base text-gray-500 dark:text-slate-400 mt-1">
            Your company's collection performance at a glance.
          </p>
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
        <KpiCard
          title="Portfolio Value"
          value={formatMoney(dashboard?.debt?.total)}
          subtitle={`${formatNumber(
            dashboard?.accounts?.total
          )} accounts`}
          icon={BriefcaseBusiness}
          iconClass="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
        />

        <KpiCard
          title="Collected"
          value={formatMoney(dashboard?.debt?.recovered)}
          subtitle={`${formatNumber(
            dashboard?.payments?.total_transactions
          )} transactions`}
          icon={Wallet}
          iconClass="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
          trend="Recovered"
          trendUp
        />

        <KpiCard
          title="Outstanding"
          value={formatMoney(dashboard?.debt?.outstanding)}
          subtitle={`${formatNumber(
            dashboard?.accounts?.unassigned
          )} unassigned`}
          icon={DollarSign}
          iconClass="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
        />

        <KpiCard
          title="Recovery Rate"
          value={`${collectionRate.toFixed(1)}%`}
          subtitle={`${formatNumber(
            dashboard?.collection?.paid
          )} paid accounts`}
          icon={Target}
          iconClass="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400"
          trend={
            collectionRate >= 50
              ? 'Strong recovery'
              : 'Needs attention'
          }
          trendUp={collectionRate >= 50}
        />

        <KpiCard
          title="Active Agents"
          value={formatNumber(dashboard?.agents?.active)}
          subtitle={`${activeCampaigns} active campaigns`}
          icon={Users}
          iconClass="bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400"
        />
      </div>

      {/* COLLECTION PERFORMANCE + TARGET */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <DashboardCard
          title="Collection Performance"
          subtitle="Monthly collections for the current year"
          className="xl:col-span-2"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div className="min-w-0">
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white break-words">
                {formatMoney(dashboard?.payments?.total_amount)}
              </p>

              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                Total recorded collections
              </p>
            </div>

            <div className="self-start sm:self-auto inline-flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <ArrowUpRight size={15} />
              Live data
            </div>
          </div>

          {monthlyCollections.length === 0 ? (
            <EmptyState
              icon={Activity}
              text="No monthly collection data available."
            />
          ) : (
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[520px]">
                <div className="h-64 flex items-end gap-2 sm:gap-3">
                  {monthlyCollections.map((item) => {
                    const amount = Number(item.collections || 0);

                    const height =
                      amount === 0
                        ? 4
                        : Math.max(
                            8,
                            (amount / monthlyMaximum) * 100
                          );

                    return (
                      <div
                        key={item.month}
                        className="flex-1 h-full flex flex-col items-center justify-end group min-w-0"
                      >
                        <div className="relative w-full flex justify-center">
                          <div className="absolute -top-8 hidden group-hover:block bg-slate-900 text-white text-[10px] px-2 py-1 rounded-lg whitespace-nowrap z-10">
                            {formatMoney(amount)}
                          </div>

                          <div
                            className="w-full max-w-9 bg-blue-600 dark:bg-blue-500 rounded-t-lg transition-all duration-500 hover:bg-blue-700 dark:hover:bg-blue-400"
                            style={{
                              height: `${height}%`,
                              minHeight: '4px',
                            }}
                          />
                        </div>

                        <span className="text-[10px] sm:text-xs text-gray-400 dark:text-slate-500 mt-3">
                          {item.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Monthly Target"
          subtitle={targetVsActual?.month || 'Current month'}
        >
          <div className="flex flex-col items-center justify-center py-2 sm:py-4">
            <div className="relative w-36 h-36 sm:w-44 sm:h-44">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-gray-100 dark:text-slate-800"
                />

                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${
                    Math.min(
                      Number(targetVsActual?.achievement || 0),
                      100
                    ) * 3.01
                  } 301`}
                  className="text-blue-600 dark:text-blue-500"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                  {Number(
                    targetVsActual?.achievement || 0
                  ).toFixed(0)}
                  %
                </span>

                <span className="text-xs text-gray-500 dark:text-slate-400">
                  achieved
                </span>
              </div>
            </div>

            <div className="w-full mt-5 space-y-3">
              <TargetRow
                label="Monthly target"
                value={formatMoney(targetVsActual?.target)}
              />

              <TargetRow
                label="Collected"
                value={formatMoney(targetVsActual?.actual)}
              />

              <TargetRow
                label="Remaining"
                value={formatMoney(targetVsActual?.remaining)}
                highlight
              />
            </div>
          </div>
        </DashboardCard>
      </div>

      {/* CAMPAIGNS + PORTFOLIOS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <DashboardCard
          title="Campaign Command Center"
          subtitle="Current campaign performance"
          action={`${campaigns.length} campaigns`}
        >
          <div className="space-y-4">
            {campaigns.length === 0 ? (
              <EmptyState
                icon={BriefcaseBusiness}
                text="No campaigns available yet."
              />
            ) : (
              campaigns.slice(0, 5).map((item) => {
                const campaign = item.campaign;
                const debt = Number(item.debt?.total || 0);
                const recovered = Number(
                  item.debt?.recovered || 0
                );

                const progress =
                  debt > 0
                    ? Math.min((recovered / debt) * 100, 100)
                    : 0;

                return (
                  <div
                    key={campaign.campaign_id}
                    className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white break-words">
                          {campaign.name}
                        </h3>

                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                          {formatNumber(item.accounts?.total)}{' '}
                          accounts
                        </p>
                      </div>

                      <div className="self-start shrink-0">
                        <StatusBadge status={campaign.status} />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-gray-500 dark:text-slate-400">
                          Recovery
                        </span>

                        <span className="font-semibold text-gray-800 dark:text-slate-200">
                          {progress.toFixed(1)}%
                        </span>
                      </div>

                      <div className="h-2 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all"
                          style={{
                            width: `${progress}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                      <MiniMetric
                        label="Debt"
                        value={formatMoney(debt)}
                      />

                      <MiniMetric
                        label="Recovered"
                        value={formatMoney(recovered)}
                      />

                      <MiniMetric
                        label="PTP"
                        value={formatNumber(
                          item.accounts?.promised_to_pay
                        )}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Portfolio Health"
          subtitle="Outstanding balance by portfolio"
          action={`${portfolios.length} portfolios`}
        >
          <div className="space-y-4">
            {portfolios.length === 0 ? (
              <EmptyState
                icon={BriefcaseBusiness}
                text="No portfolios available yet."
              />
            ) : (
              portfolios.slice(0, 5).map((item) => {
                const portfolio = item.portfolio;

                const recoveryRate = Number(
                  item.debt?.recovery_rate || 0
                );

                return (
                  <div
                    key={portfolio.portfolio_id}
                    className="flex items-start gap-3 sm:gap-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <BriefcaseBusiness size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate min-w-0">
                          {portfolio.name}
                        </p>

                        <span className="text-xs font-semibold text-gray-700 dark:text-slate-300 shrink-0">
                          {recoveryRate.toFixed(1)}%
                        </span>
                      </div>

                      <div className="h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${Math.min(
                              recoveryRate,
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3 mt-2 text-xs text-gray-500 dark:text-slate-500">
                        <span>
                          {formatNumber(
                            item.accounts?.total
                          )}{' '}
                          accounts
                        </span>

                        <span className="break-words">
                          {formatMoney(
                            item.debt?.outstanding
                          )}{' '}
                          outstanding
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DashboardCard>
      </div>

      {/* AGENTS + AGING */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <DashboardCard
          title="Agent Operations"
          subtitle="Top active agents by recovered amount"
          action={`${agents.length} active`}
          className="xl:col-span-2"
        >
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[680px]">
              <thead>
                <tr className="text-left border-b border-gray-100 dark:border-slate-800">
                  <th className="pb-3 text-xs font-semibold text-gray-500 dark:text-slate-500">
                    Agent
                  </th>

                  <th className="pb-3 text-xs font-semibold text-gray-500 dark:text-slate-500">
                    Accounts
                  </th>

                  <th className="pb-3 text-xs font-semibold text-gray-500 dark:text-slate-500">
                    Interactions
                  </th>

                  <th className="pb-3 text-xs font-semibold text-gray-500 dark:text-slate-500">
                    PTP
                  </th>

                  <th className="pb-3 text-xs font-semibold text-gray-500 dark:text-slate-500 text-right">
                    Recovered
                  </th>
                </tr>
              </thead>

              <tbody>
                {topAgents.map((item) => (
                  <tr
                    key={item.agent.agent_id}
                    className="border-b border-gray-50 dark:border-slate-800/70 last:border-0"
                  >
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 flex items-center justify-center text-xs font-bold shrink-0">
                          {getInitials(item.agent.name)}
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-[180px]">
                            {item.agent.name}
                          </p>

                          <p className="text-xs text-gray-500 dark:text-slate-500">
                            {item.agent.extension_number ||
                              'No extension'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 text-sm text-gray-700 dark:text-slate-300">
                      {formatNumber(
                        item.accounts?.assigned
                      )}
                    </td>

                    <td className="py-4 text-sm text-gray-700 dark:text-slate-300">
                      {formatNumber(
                        item.interactions?.total
                      )}
                    </td>

                    <td className="py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                        {formatNumber(
                          item.accounts?.promised_to_pay
                        )}
                      </span>
                    </td>

                    <td className="py-4 text-sm font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                      {formatMoney(item.debt?.recovered)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {topAgents.length === 0 && (
              <EmptyState
                icon={Users}
                text="No active agents available."
              />
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Debt Aging"
          subtitle="Outstanding balance by age"
        >
          <div className="space-y-5">
            {aging.map((item) => {
              const amount = Number(item.amount || 0);

              const percentage =
                totalAgingBalance > 0
                  ? (amount / totalAgingBalance) * 100
                  : 0;

              return (
                <div key={item.age}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-300">
                      {item.age} days
                    </span>

                    <span className="text-sm font-semibold text-gray-900 dark:text-white text-right break-words">
                      {formatMoney(amount)}
                    </span>
                  </div>

                  <div className="h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-violet-500 rounded-full"
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                    {formatNumber(item.accounts)} accounts
                  </p>
                </div>
              );
            })}

            {aging.length === 0 && (
              <EmptyState
                icon={Clock3}
                text="No aging data available."
              />
            )}
          </div>
        </DashboardCard>
      </div>

      {/* COLLECTION STATUS + PTP + ALERTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <DashboardCard
          title="Collection Status"
          subtitle="Account outcome distribution"
        >
          <div className="space-y-3">
            <StatusRow
              label="Paid"
              value={dashboard?.collection?.paid}
              icon={CheckCircle2}
              iconClass="text-emerald-500"
            />

            <StatusRow
              label="Promised to Pay"
              value={dashboard?.collection?.promised_to_pay}
              icon={Clock3}
              iconClass="text-amber-500"
            />

            <StatusRow
              label="Follow-up Required"
              value={dashboard?.collection?.follow_up_required}
              icon={RefreshCw}
              iconClass="text-blue-500"
            />

            <StatusRow
              label="Unreachable"
              value={dashboard?.collection?.unreachable}
              icon={XCircle}
              iconClass="text-gray-400"
            />

            <StatusRow
              label="Refused to Pay"
              value={dashboard?.collection?.refused_to_pay}
              icon={FileWarning}
              iconClass="text-red-500"
            />

            <StatusRow
              label="Disputes"
              value={dashboard?.collection?.disputes}
              icon={AlertTriangle}
              iconClass="text-orange-500"
            />
          </div>
        </DashboardCard>

        <DashboardCard
          title="PTP Overview"
          subtitle="Promise-to-pay activity"
        >
          <div className="grid grid-cols-2 gap-3">
            <PtpMetric
              label="Total PTPs"
              value={ptp?.total_ptps}
            />

            <PtpMetric
              label="Due Today"
              value={ptp?.due_today}
              highlight
            />

            <PtpMetric
              label="Overdue"
              value={ptp?.overdue}
              danger
            />

            <PtpMetric
              label="Upcoming"
              value={ptp?.upcoming}
            />
          </div>

          <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40">
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
              Total promised amount
            </p>

            <p className="text-xl font-bold text-blue-900 dark:text-blue-200 mt-1 break-words">
              {formatMoney(ptp?.promised_amount)}
            </p>
          </div>
        </DashboardCard>

        <DashboardCard
          title="Attention Required"
          subtitle="Items requiring operational attention"
        >
          <div className="space-y-3">
            <AlertRow
              label="PTPs due today"
              value={alerts?.ptps_due_today}
              icon={Clock3}
              className="text-amber-600"
            />

            <AlertRow
              label="Overdue PTPs"
              value={alerts?.overdue_ptps}
              icon={AlertTriangle}
              className="text-red-600"
            />

            <AlertRow
              label="Offline agents"
              value={alerts?.offline_agents}
              icon={Users}
              className="text-gray-500"
            />

            <AlertRow
              label="Unassigned accounts"
              value={dashboard?.accounts?.unassigned}
              icon={BriefcaseBusiness}
              className="text-blue-600"
            />
          </div>
        </DashboardCard>
      </div>

      {/* RECENT ACTIVITY */}
      <DashboardCard
        title="Recent Collection Activity"
        subtitle="Latest activity across your tenant"
        action={`${activity.length} recent`}
      >
        <div className="space-y-1">
          {activity.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/60 transition"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  item.type === 'PAYMENT'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400'
                }`}
              >
                {item.type === 'PAYMENT' ? (
                  <CreditCard size={18} />
                ) : (
                  <Activity size={18} />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-white break-words">
                  {item.activity}
                </p>

                <p className="text-xs text-gray-500 dark:text-slate-500 mt-0.5 break-words">
                  {item.name}
                </p>
              </div>

              <span className="text-xs text-gray-400 dark:text-slate-500 whitespace-nowrap self-start sm:self-auto">
                {formatTimeAgo(item.timestamp)}
              </span>
            </div>
          ))}

          {activity.length === 0 && (
            <EmptyState
              icon={Activity}
              text="No recent collection activity."
            />
          )}
        </div>
      </DashboardCard>

      {/* FOOTER SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          label="Accounts Assigned"
          value={`${formatNumber(
            dashboard?.accounts?.assigned
          )} / ${formatNumber(
            dashboard?.accounts?.total
          )}`}
          icon={BriefcaseBusiness}
        />

        <SummaryCard
          label="Interactions Today"
          value={formatNumber(
            dashboard?.interactions?.today
          )}
          icon={Activity}
        />

        <SummaryCard
          label="Payments Today"
          value={formatMoney(
            dashboard?.payments?.today_amount
          )}
          icon={CreditCard}
        />
      </div>
    </div>
  );
};

const KpiCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
  trend,
  trendUp,
}) => {
  return (
    <div className="min-w-0 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            {title}
          </p>

          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-2 break-words">
            {value}
          </p>
        </div>

        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 mt-4">
        <p className="text-xs text-gray-400 dark:text-slate-500 min-w-0">
          {subtitle}
        </p>

        {trend && (
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold shrink-0 ${
              trendUp
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {trendUp ? (
              <ArrowUpRight size={12} />
            ) : (
              <ArrowDownRight size={12} />
            )}

            {trend}
          </span>
        )}
      </div>
    </div>
  );
};

const DashboardCard = ({
  title,
  subtitle,
  children,
  action,
  className = '',
}) => {
  return (
    <section
      className={`min-w-0 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden ${className}`}
    >
      <div className="px-4 sm:px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {title}
          </h2>

          {subtitle && (
            <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">
              {subtitle}
            </p>
          )}
        </div>

        {action && (
          <span className="self-start sm:self-auto text-xs font-medium text-gray-500 dark:text-slate-500 whitespace-nowrap">
            {action}
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
};

const TargetRow = ({ label, value, highlight }) => {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-gray-500 dark:text-slate-400">
        {label}
      </span>

      <span
        className={`font-semibold text-right break-words ${
          highlight
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-gray-900 dark:text-white'
        }`}
      >
        {value}
      </span>
    </div>
  );
};

const MiniMetric = ({ label, value }) => {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
        {label}
      </p>

      <p className="text-xs font-semibold text-gray-800 dark:text-slate-200 mt-1 truncate">
        {value}
      </p>
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const normalized = String(status || '').toUpperCase();

  const styles = {
    ACTIVE:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',

    INACTIVE:
      'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400',

    COMPLETED:
      'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400',

    PAUSED:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400',
  };

  return (
    <span
      className={`inline-flex px-2 py-1 rounded-lg text-[10px] font-bold ${
        styles[normalized] ||
        'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400'
      }`}
    >
      {status || 'UNKNOWN'}
    </span>
  );
};

const StatusRow = ({
  label,
  value,
  icon: Icon,
  iconClass,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={17} className={`${iconClass} shrink-0`} />

        <span className="text-sm text-gray-600 dark:text-slate-300 truncate">
          {label}
        </span>
      </div>

      <span className="text-sm font-bold text-gray-900 dark:text-white shrink-0">
        {formatNumber(value)}
      </span>
    </div>
  );
};

const PtpMetric = ({
  label,
  value,
  highlight,
  danger,
}) => {
  return (
    <div
      className={`rounded-xl p-3 sm:p-4 border ${
        danger
          ? 'bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/40'
          : highlight
          ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/40'
          : 'bg-gray-50 dark:bg-slate-800/60 border-gray-100 dark:border-slate-700'
      }`}
    >
      <p className="text-xs text-gray-500 dark:text-slate-400">
        {label}
      </p>

      <p
        className={`text-xl font-bold mt-1 ${
          danger
            ? 'text-red-600 dark:text-red-400'
            : highlight
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-gray-900 dark:text-white'
        }`}
      >
        {formatNumber(value)}
      </p>
    </div>
  );
};

const AlertRow = ({
  label,
  value,
  icon: Icon,
  className,
}) => {
  const numericValue = Number(value || 0);

  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60">
      <div className="flex items-center gap-3 min-w-0">
        <Icon
          size={17}
          className={`${className} shrink-0`}
        />

        <span className="text-sm text-gray-700 dark:text-slate-300 truncate">
          {label}
        </span>
      </div>

      <span
        className={`text-sm font-bold shrink-0 ${
          numericValue > 0
            ? className
            : 'text-gray-400 dark:text-slate-500'
        }`}
      >
        {formatNumber(numericValue)}
      </span>
    </div>
  );
};

const SummaryCard = ({
  label,
  value,
  icon: Icon,
}) => {
  return (
    <div className="min-w-0 flex items-center gap-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
      <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 flex items-center justify-center shrink-0">
        <Icon size={18} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-slate-500">
          {label}
        </p>

        <p className="text-sm font-bold text-gray-900 dark:text-white mt-1 break-words">
          {value}
        </p>
      </div>
    </div>
  );
};

const EmptyState = ({
  icon: Icon,
  text,
}) => {
  return (
    <div className="py-10 flex flex-col items-center justify-center text-center">
      <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 flex items-center justify-center">
        <Icon size={19} />
      </div>

      <p className="text-sm text-gray-500 dark:text-slate-500 mt-3">
        {text}
      </p>
    </div>
  );
};

export default TenantAdminDashboard;