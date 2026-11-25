
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Search,
    RefreshCw,
    Plus,
    Eye,
    Users,
    Wallet,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Phone,
    Building2,
    FolderOpen,
    Upload,
    UsersRound,
    CheckCircle,
    X,
    UserCheck,
    Shuffle,
} from 'lucide-react';

import api from '../../../services/api';

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? '—'
        : date.toLocaleDateString('en-KE', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
};

const getAccountId = (account) => account.account_id ?? account.id;

const getOutstanding = (account) =>
    Number(account.current_balance ?? account.outstanding_balance ?? 0) || 0;

const getOriginalDebt = (account) =>
    Number(account.debt_amount ?? account.balance_to_collect ?? 0) || 0;

const getTotalPaid = (account) => Number(account.total_paid ?? 0) || 0;

const getStatus = (account) =>
    account.collection_status ?? account.status ?? 'NO_STATUS';

const getAgentName = (account) => {
    if (account.agent) {
        const name = [
            account.agent.first_name,
            account.agent.last_name,
        ].filter(Boolean).join(' ');

        return name || `Agent #${account.assigned_agent_id}`;
    }

    return account.assigned_agent_id
        ? `Agent #${account.assigned_agent_id}`
        : 'Unassigned';
};

const getTeamName = (account) =>
    account.team?.team_name ||
account.portfolio?.teams?.map(team => team.team_name).join(', ') ||
    (account.team_id ? `Team #${account.team_id}` : 'Unassigned');

const getClientName = (account) =>
    account.client?.client_name ||
    (account.client_id ? `Client #${account.client_id}` : '—');

const getPortfolioName = (account) =>
    account.portfolio?.portfolio_name ||
    (account.portfolio_id ? `Portfolio #${account.portfolio_id}` : '—');

const uniqueById = (items, getId) => {
    const unique = new Map();

    items.forEach((item) => {
        const id = getId(item);
        if (id != null) unique.set(String(id), item);
    });

    return Array.from(unique.values());
};

const sortByName = (items, getName) =>
    [...items].sort((a, b) =>
        String(getName(a) || '').localeCompare(String(getName(b) || ''))
    );

const unwrapData = (response) =>
    response?.data?.data ?? response?.data ?? {};

const getList = (data, keys = []) => {
    if (Array.isArray(data)) return data;

    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
    }

    return [];
};

const getAgentId = (agent) =>
    agent.agent_id ?? agent.id ?? agent.Agent?.agent_id;

const getAgentLabel = (agent) => {
    const source = agent.Agent ?? agent.agent ?? agent;
    const name = [
        source.first_name,
        source.last_name,
    ].filter(Boolean).join(' ');

    return name || `Agent #${getAgentId(agent)}`;
};

function Accounts() {
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [clientFilter, setClientFilter] = useState('ALL');
    const [portfolioFilter, setPortfolioFilter] = useState('ALL');
    const [teamFilter, setTeamFilter] = useState('ALL');
    const [agentFilter, setAgentFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Bulk distribution
    const [selectedAccountIds, setSelectedAccountIds] = useState([]);
    const [distributionOpen, setDistributionOpen] = useState(false);
    const [distributionTeamId, setDistributionTeamId] = useState('');
    const [distributionTeams, setDistributionTeams] = useState([]);
    const [distributionAgents, setDistributionAgents] = useState([]);
    const [selectedAgentIds, setSelectedAgentIds] = useState([]);
    const [loadingTeams, setLoadingTeams] = useState(false);
    const [loadingAgents, setLoadingAgents] = useState(false);
    const [distributionLoading, setDistributionLoading] = useState(false);
    const [distributionError, setDistributionError] = useState('');
    const [distributionSuccess, setDistributionSuccess] = useState('');

    const loadAccounts = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        setError('');

        try {
            const response = await api.get('/accounts');
            const data = unwrapData(response);

            setAccounts(
                getList(data, ['accounts', 'rows'])
            );
        } catch (err) {
            console.error('Load accounts error:', err);
            setError(
                err.response?.data?.message ||
                'Unable to load accounts. Please try again.'
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadAccounts();
    }, [loadAccounts]);

    const clients = useMemo(() => {
        const items = uniqueById(
            accounts.filter((account) => account.client).map((account) => account.client),
            (item) => item.client_id
        );

        return sortByName(items, (item) => item.client_name);
    }, [accounts]);

    const portfolios = useMemo(() => {
        const items = uniqueById(
            accounts.filter((account) => account.portfolio).map((account) => account.portfolio),
            (item) => item.portfolio_id
        );

        return sortByName(items, (item) => item.portfolio_name);
    }, [accounts]);

    const teams = useMemo(() => {
        const items = uniqueById(
            accounts.filter((account) => account.team).map((account) => account.team),
            (item) => item.team_id
        );

        return sortByName(items, (item) => item.team_name);
    }, [accounts]);

    const agents = useMemo(() => {
        const items = uniqueById(
            accounts.filter((account) => account.agent).map((account) => account.agent),
            (item) => item.agent_id
        );

        return sortByName(
            items,
            (item) => `${item.first_name || ''} ${item.last_name || ''}`.trim()
        );
    }, [accounts]);

    const statuses = useMemo(
        () => [...new Set(accounts.map(getStatus))].sort(),
        [accounts]
    );

    const filteredAccounts = useMemo(() => {
        const query = search.trim().toLowerCase();

        return accounts.filter((account) => {
            const searchableValues = [
                account.account_number,
                account.customer_name,
                account.customer_phone,
                account.secondary_phone,
                account.identification_number,
                account.region,
                account.area,
                account.product_name,
                account.cfid,
                account.angaza_id,
                account.randomised_id,
                getClientName(account),
                getPortfolioName(account),
                getTeamName(account),
                getAgentName(account),
                getStatus(account),
            ];

            const matchesSearch =
                !query ||
                searchableValues.some((value) =>
                    String(value ?? '').toLowerCase().includes(query)
                );

            return (
                matchesSearch &&
                (clientFilter === 'ALL' || String(account.client_id) === clientFilter) &&
                (portfolioFilter === 'ALL' || String(account.portfolio_id) === portfolioFilter) &&
                (teamFilter === 'ALL' || String(account.team_id) === teamFilter) &&
                (agentFilter === 'ALL' || String(account.assigned_agent_id) === agentFilter) &&
                (statusFilter === 'ALL' || getStatus(account) === statusFilter)
            );
        });
    }, [
        accounts,
        search,
        clientFilter,
        portfolioFilter,
        teamFilter,
        agentFilter,
        statusFilter,
    ]);

    const totalDebt = filteredAccounts.reduce(
        (total, account) => total + getOriginalDebt(account), 0
    );

    const totalOutstanding = filteredAccounts.reduce(
        (total, account) => total + getOutstanding(account), 0
    );

    const totalRecovered = filteredAccounts.reduce(
        (total, account) => total + getTotalPaid(account), 0
    );

    const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
    const safePage = Math.min(page, totalPages);

    const paginatedAccounts = filteredAccounts.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setPage(1);
    }, [
        search,
        clientFilter,
        portfolioFilter,
        teamFilter,
        agentFilter,
        statusFilter,
        pageSize,
    ]);

    // Selected accounts must belong to one portfolio for distribution.
    const selectedAccounts = useMemo(
        () => accounts.filter((account) =>
            selectedAccountIds.includes(Number(getAccountId(account)))
        ),
        [accounts, selectedAccountIds]
    );

    const selectedPortfolioIds = useMemo(
        () => [...new Set(selectedAccounts.map((account) => Number(account.portfolio_id)))],
        [selectedAccounts]
    );

    const selectedAccountsSharePortfolio =
        selectedAccountIds.length > 0 &&
        selectedPortfolioIds.length === 1 &&
        Number.isFinite(selectedPortfolioIds[0]) &&
        selectedPortfolioIds[0] > 0;

    const visibleAccountIds = paginatedAccounts
        .map(getAccountId)
        .filter((id) => id != null)
        .map(Number);

    const allVisibleSelected =
        visibleAccountIds.length > 0 &&
        visibleAccountIds.every((id) => selectedAccountIds.includes(id));

    const toggleAccount = (accountId) => {
        const id = Number(accountId);

        setSelectedAccountIds((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        );

        setDistributionError('');
        setDistributionSuccess('');
    };

    const toggleVisibleAccounts = () => {
        setSelectedAccountIds((current) => {
            if (allVisibleSelected) {
                return current.filter((id) => !visibleAccountIds.includes(id));
            }

            return [...new Set([...current, ...visibleAccountIds])];
        });

        setDistributionError('');
        setDistributionSuccess('');
    };

    const clearSelection = () => {
        setSelectedAccountIds([]);
        setSelectedAgentIds([]);
        setDistributionTeamId('');
        setDistributionTeams([]);
        setDistributionAgents([]);
        setDistributionOpen(false);
        setDistributionError('');
        setDistributionSuccess('');
    };

    // Load teams assigned to the portfolio of the selected accounts.
    const openDistribution = async () => {
        if (!selectedAccountsSharePortfolio) {
            setDistributionError(
                'Select accounts from one portfolio before distributing them.'
            );
            return;
        }

        setDistributionOpen(true);
        setDistributionError('');
        setDistributionSuccess('');
        setDistributionTeamId('');
        setDistributionAgents([]);
        setSelectedAgentIds([]);
        setDistributionTeams([]);
        setLoadingTeams(true);

        try {
            const portfolioId = selectedPortfolioIds[0];
            const response = await api.get(`/portfolios/${portfolioId}`);
            const portfolioData = unwrapData(response);

            const portfolioTeams = getList(portfolioData, ['teams'])
                .filter((team) => team.status == null || team.status === 'ACTIVE');

            setDistributionTeams(portfolioTeams);

            if (portfolioTeams.length === 0) {
                setDistributionError(
                    'No teams are assigned to this portfolio. Assign a team in Portfolio Details first.'
                );
            }
        } catch (err) {
            console.error('Load portfolio teams error:', err);
            setDistributionError(
                err.response?.data?.message ||
                'Could not load teams assigned to this portfolio.'
            );
        } finally {
            setLoadingTeams(false);
        }
    };

    // Load members when a team is selected.
    const handleDistributionTeamChange = async (teamId) => {
        setDistributionTeamId(teamId);
        setDistributionAgents([]);
        setSelectedAgentIds([]);
        setDistributionError('');
        setDistributionSuccess('');

        if (!teamId) return;

        setLoadingAgents(true);

        try {
            const response = await api.get(`/teams/${teamId}`);
            const teamData = unwrapData(response);

            const memberList =
                getList(teamData, ['members', 'agents', 'teamMembers', 'team_members']);

            const eligibleAgents = memberList
                .map((member) => member.Agent ?? member.agent ?? member)
                .filter((agent) => {
                    const id = getAgentId(agent);
                    return id != null && agent.is_active !== false;
                });

            setDistributionAgents(
                uniqueById(eligibleAgents, getAgentId)
            );

            if (eligibleAgents.length === 0) {
                setDistributionError(
                    'No eligible agents were returned for this team. Check the team details API response.'
                );
            }
        } catch (err) {
            console.error('Load team members error:', err);
            setDistributionError(
                err.response?.data?.message ||
                'Could not load members of the selected team.'
            );
        } finally {
            setLoadingAgents(false);
        }
    };

    const toggleAgent = (agentId) => {
        const id = Number(agentId);

        setSelectedAgentIds((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        );
    };

    const distributeAccounts = async () => {
        if (!selectedAccountsSharePortfolio) {
            setDistributionError(
                'Select accounts from one portfolio before distributing them.'
            );
            return;
        }

        if (!distributionTeamId) {
            setDistributionError('Choose a team first.');
            return;
        }

        if (selectedAgentIds.length === 0) {
            setDistributionError('Select at least one agent.');
            return;
        }

        const confirmed = window.confirm(
            `Distribute ${selectedAccountIds.length} account(s) among ${selectedAgentIds.length} selected agent(s)?`
        );

        if (!confirmed) return;

        setDistributionLoading(true);
        setDistributionError('');
        setDistributionSuccess('');

        try {
            await api.patch('/accounts/bulk-distribute', {
                account_ids: selectedAccountIds,
                team_id: Number(distributionTeamId),
                agent_ids: selectedAgentIds,
            });

            setDistributionSuccess(
                `${selectedAccountIds.length} account(s) distributed successfully.`
            );

            setSelectedAccountIds([]);
            setSelectedAgentIds([]);
            setDistributionOpen(false);
            setDistributionTeamId('');
            setDistributionTeams([]);
            setDistributionAgents([]);

            await loadAccounts(true);
        } catch (err) {
            console.error('Distribute accounts error:', err);
            setDistributionError(
                err.response?.data?.message ||
                'Unable to distribute accounts. Please check the selected team and agents.'
            );
        } finally {
            setDistributionLoading(false);
        }
    };

    const clearFilters = () => {
        setSearch('');
        setClientFilter('ALL');
        setPortfolioFilter('ALL');
        setTeamFilter('ALL');
        setAgentFilter('ALL');
        setStatusFilter('ALL');
        setPage(1);
    };

    const hasActiveFilters =
        search.trim() !== '' ||
        clientFilter !== 'ALL' ||
        portfolioFilter !== 'ALL' ||
        teamFilter !== 'ALL' ||
        agentFilter !== 'ALL' ||
        statusFilter !== 'ALL';

    const summaryCards = [
        {
            label: 'Total Accounts',
            value: loading ? '—' : filteredAccounts.length.toLocaleString('en-KE'),
            note: 'Accounts matching your filters',
            icon: Users,
            color: 'text-blue-400',
            background: 'bg-blue-500/10',
        },
        {
            label: 'Total Debt',
            value: loading ? '—' : formatMoney(totalDebt),
            note: 'Original debt assigned for collection',
            icon: Wallet,
            color: 'text-indigo-400',
            background: 'bg-indigo-500/10',
        },
        {
            label: 'Outstanding Balance',
            value: loading ? '—' : formatMoney(totalOutstanding),
            note: 'Amount remaining to be collected',
            icon: Building2,
            color: 'text-amber-400',
            background: 'bg-amber-500/10',
        },
        {
            label: 'Total Recovered',
            value: loading ? '—' : formatMoney(totalRecovered),
            note: 'Recorded payments on these accounts',
            icon: CheckCircle,
            color: 'text-emerald-400',
            background: 'bg-emerald-500/10',
        },
    ];

    return (
        <div className="min-h-screen min-w-0 overflow-x-hidden bg-slate-950 p-3 text-slate-100 sm:p-5 lg:p-6">
            <div className="mx-auto w-full max-w-[1700px] min-w-0 space-y-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-blue-400">
                            <FolderOpen size={16} />
                            <span>Collection Management</span>
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            Accounts
                        </h1>

                        <p className="mt-2 text-sm text-slate-400">
                            Manage customer debt, portfolios, teams and collection assignments.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => loadAccounts(true)}
                            disabled={loading || refreshing}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                        >
                            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                            Refresh
                        </button>

                        <Link
                            to="/accounts/import"
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
                        >
                            <Upload size={16} />
                            Import Accounts
                        </Link>

                        <Link
                            to="/accounts/create"
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                        >
                            <Plus size={17} />
                            Add Account
                        </Link>
                    </div>
                </div>

                {error && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <div className="flex-1">{error}</div>
                        <button type="button" onClick={() => loadAccounts(true)} className="font-semibold underline">
                            Retry
                        </button>
                    </div>
                )}

                {distributionSuccess && (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                        <CheckCircle size={18} />
                        <span className="flex-1">{distributionSuccess}</span>
                        <button type="button" onClick={() => setDistributionSuccess('')} aria-label="Dismiss success">
                            <X size={17} />
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <div key={card.label} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-sm text-slate-400">{card.label}</p>
                                    <div className={`rounded-xl p-2.5 ${card.background} ${card.color}`}>
                                        <Icon size={20} />
                                    </div>
                                </div>
                                <p className="mt-4 break-words text-2xl font-bold text-white">{card.value}</p>
                                <p className="mt-2 text-xs text-slate-500">{card.note}</p>
                            </div>
                        );
                    })}
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                    <div className="border-b border-slate-800 p-4 sm:p-5">
                        <div className="flex flex-col gap-4">
                            <div>
                                <h2 className="text-lg font-semibold text-white">Account Directory</h2>
                                <p className="mt-1 text-sm text-slate-400">
                                    Select accounts to distribute them to agents within a portfolio-assigned team.
                                </p>
                            </div>

                            <div className="relative w-full">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search account number, customer, phone, client, team or agent..."
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                                <select value={clientFilter} onChange={(event) => setClientFilter(event.target.value)} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500">
                                    <option value="ALL">All Clients</option>
                                    {clients.map((client) => (
                                        <option key={client.client_id} value={String(client.client_id)}>{client.client_name}</option>
                                    ))}
                                </select>

                                <select value={portfolioFilter} onChange={(event) => setPortfolioFilter(event.target.value)} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500">
                                    <option value="ALL">All Portfolios</option>
                                    {portfolios.map((portfolio) => (
                                        <option key={portfolio.portfolio_id} value={String(portfolio.portfolio_id)}>{portfolio.portfolio_name}</option>
                                    ))}
                                </select>

                                <select value={teamFilter} onChange={(event) => setTeamFilter(event.target.value)} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500">
                                    <option value="ALL">All Teams</option>
                                    {teams.map((team) => (
                                        <option key={team.team_id} value={String(team.team_id)}>{team.team_name}</option>
                                    ))}
                                </select>

                                <select value={agentFilter} onChange={(event) => setAgentFilter(event.target.value)} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500">
                                    <option value="ALL">All Agents</option>
                                    {agents.map((agent) => (
                                        <option key={agent.agent_id} value={String(agent.agent_id)}>
                                            {`${agent.first_name || ''} ${agent.last_name || ''}`.trim() || `Agent #${agent.agent_id}`}
                                        </option>
                                    ))}
                                </select>

                                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500">
                                    <option value="ALL">All Statuses</option>
                                    {statuses.map((status) => (
                                        <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
                                    ))}
                                </select>
                            </div>

                            {hasActiveFilters && (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm text-slate-400">
                                        Showing {filteredAccounts.length.toLocaleString('en-KE')} matching accounts
                                    </p>
                                    <button type="button" onClick={clearFilters} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800">
                                        <X size={15} />
                                        Clear filters
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {selectedAccountIds.length > 0 && (
                        <div className="border-b border-blue-500/20 bg-blue-500/5 p-4 sm:p-5">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <p className="font-semibold text-white">
                                        {selectedAccountIds.length} account(s) selected
                                    </p>
                                    <p className="mt-1 text-sm text-slate-400">
                                        Select accounts from one portfolio to distribute them to a team.
                                    </p>
                                    {!selectedAccountsSharePortfolio && (
                                        <p className="mt-2 text-sm text-amber-300">
                                            Your selection includes different portfolios. Clear it and select accounts from one portfolio.
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={openDistribution}
                                        disabled={!selectedAccountsSharePortfolio || distributionLoading}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Shuffle size={16} />
                                        Distribute to Agents
                                    </button>
                                    <button
                                        type="button"
                                        onClick={clearSelection}
                                        className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                                    >
                                        Clear selection
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {distributionOpen && (
                        <div className="border-b border-slate-800 bg-slate-950/70 p-4 sm:p-6">
                            <div className="mb-5 flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 text-blue-400">
                                        <UserCheck size={20} />
                                        <h3 className="text-lg font-semibold text-white">Distribute Accounts</h3>
                                    </div>
                                    <p className="mt-1 text-sm text-slate-400">
                                        Choose a team assigned to this portfolio, then select its agents.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDistributionOpen(false);
                                        setDistributionError('');
                                    }}
                                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                                    aria-label="Close distribution panel"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {distributionError && (
                                <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                    <span>{distributionError}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Step 1: Choose team
                                    </label>
                                    <select
                                        value={distributionTeamId}
                                        onChange={(event) => handleDistributionTeamChange(event.target.value)}
                                        disabled={loadingTeams || distributionLoading}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-50"
                                    >
                                        <option value="">
                                            {loadingTeams ? 'Loading portfolio teams...' : 'Select a team'}
                                        </option>
                                        {distributionTeams.map((team) => (
                                            <option key={team.team_id} value={String(team.team_id)}>
                                                {team.team_name}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-2 text-xs text-slate-500">
                                        Only teams assigned to the selected portfolio should appear here.
                                    </p>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Step 2: Select agents
                                    </label>

                                    <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-3">
                                        {!distributionTeamId ? (
                                            <p className="py-3 text-sm text-slate-500">Choose a team first.</p>
                                        ) : loadingAgents ? (
                                            <p className="flex items-center gap-2 py-3 text-sm text-slate-400">
                                                <RefreshCw size={15} className="animate-spin" />
                                                Loading team members...
                                            </p>
                                        ) : distributionAgents.length === 0 ? (
                                            <p className="py-3 text-sm text-slate-500">No agents available for this team.</p>
                                        ) : (
                                            distributionAgents.map((agent) => {
                                                const id = getAgentId(agent);

                                                return (
                                                    <label
                                                        key={id}
                                                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-slate-800"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedAgentIds.includes(Number(id))}
                                                            onChange={() => toggleAgent(id)}
                                                            disabled={distributionLoading}
                                                            className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-slate-200">
                                                            {getAgentLabel(agent)}
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>

                                    {selectedAgentIds.length > 0 && (
                                        <p className="mt-2 text-xs text-blue-300">
                                            {selectedAgentIds.length} agent(s) selected
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                                <p className="text-sm text-slate-400">
                                    {selectedAccountIds.length} account(s) will be distributed among the selected agents.
                                </p>
                                <button
                                    type="button"
                                    onClick={distributeAccounts}
                                    disabled={
                                        distributionLoading ||
                                        loadingTeams ||
                                        loadingAgents ||
                                        !distributionTeamId ||
                                        selectedAgentIds.length === 0
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {distributionLoading ? (
                                        <>
                                            <RefreshCw size={16} className="animate-spin" />
                                            Distributing...
                                        </>
                                    ) : (
                                        <>
                                            <Shuffle size={16} />
                                            Confirm Distribution
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-400">
                            <RefreshCw size={26} className="animate-spin text-blue-400" />
                            <p className="text-sm">Loading accounts...</p>
                        </div>
                    ) : error && accounts.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                            <AlertCircle size={30} className="mb-3 text-red-400" />
                            <h3 className="font-semibold text-white">Could not load accounts</h3>
                            <p className="mt-2 text-sm text-slate-400">Check the error above and try again.</p>
                        </div>
                    ) : filteredAccounts.length === 0 ? (
                        <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                            <div className="mb-4 rounded-2xl bg-slate-800 p-4 text-slate-400">
                                <FolderOpen size={30} />
                            </div>
                            <h3 className="text-lg font-semibold text-white">
                                {accounts.length === 0 ? 'No accounts yet' : 'No matching accounts'}
                            </h3>
                            <p className="mt-2 max-w-md text-sm text-slate-400">
                                {accounts.length === 0
                                    ? 'Add an account or import an account spreadsheet to get started.'
                                    : 'Try another search or adjust your filters.'}
                            </p>
                            {accounts.length > 0 && (
                                <button type="button" onClick={clearFilters} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500">
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Mobile account cards */}
                            <div className="space-y-3 p-3 sm:p-4 lg:hidden">
                                {paginatedAccounts.map((account) => {
                                    const accountId = getAccountId(account);
                                    const status = getStatus(account);
                                    const selected = selectedAccountIds.includes(Number(accountId));

                                    return (
                                        <div
                                            key={accountId}
                                            className={`rounded-xl border p-3 ${
                                                selected
                                                    ? 'border-blue-500/50 bg-blue-500/5'
                                                    : 'border-slate-800 bg-slate-950/60'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() => toggleAccount(accountId)}
                                                    aria-label={`Select account ${account.account_number || accountId}`}
                                                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="break-words font-semibold text-blue-300">
                                                        {account.account_number || '—'}
                                                    </p>
                                                    <p className="mt-1 break-words font-medium text-white">
                                                        {account.customer_name || '—'}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        ID: {accountId ?? '—'}
                                                    </p>
                                                </div>
                                                <span className="max-w-[45%] shrink-0 whitespace-normal rounded-full border border-slate-700 bg-slate-800 px-2 py-1 text-center text-xs font-medium text-slate-300">
                                                    {String(status).replace(/_/g, ' ')}
                                                </span>
                                            </div>

                                            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-800 pt-3 min-[420px]:grid-cols-2">
                                                <div className="min-w-0">
                                                    <p className="text-xs text-slate-500">Phone</p>
                                                    <p className="mt-1 flex items-start gap-2 break-words text-sm text-slate-300">
                                                        <Phone size={14} className="mt-0.5 shrink-0 text-slate-500" />
                                                        {account.customer_phone || '—'}
                                                    </p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs text-slate-500">Portfolio</p>
                                                    <p className="mt-1 break-words text-sm text-slate-300">{getPortfolioName(account)}</p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs text-slate-500">Assigned agent</p>
                                                    <p className="mt-1 break-words text-sm text-slate-300">{getAgentName(account)}</p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs text-slate-500">Outstanding</p>
                                                    <p className="mt-1 break-words text-sm font-semibold text-white">{formatMoney(getOutstanding(account))}</p>
                                                </div>
                                            </div>

                                            <div className="mt-3 flex justify-end border-t border-slate-800 pt-3">
                                                {accountId != null ? (
                                                    <Link
                                                        to={`/accounts/${accountId}`}
                                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-300 transition hover:border-blue-400/60 hover:bg-blue-500/20"
                                                    >
                                                        <Eye size={15} />
                                                        View account
                                                    </Link>
                                                ) : (
                                                    <span className="text-xs text-slate-500">Unavailable</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Full account table on tablets and desktops */}
                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[900px] text-left text-sm">
                                    <thead className="border-b border-slate-800 bg-slate-950 text-xs uppercase tracking-wide text-slate-400">
                                        <tr>
                                            <th className="px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={allVisibleSelected}
                                                    onChange={toggleVisibleAccounts}
                                                    aria-label="Select all accounts on this page"
                                                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500"
                                                />
                                            </th>
                                            <th className="px-3 py-3 font-semibold">Account / Customer</th>
                                            <th className="px-3 py-3 font-semibold">Phone</th>
                                            <th className="px-3 py-3 font-semibold">Portfolio</th>
                                            <th className="px-3 py-3 font-semibold">Assigned Agent</th>
                                            <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                                            <th className="px-3 py-3 font-semibold">Status</th>
                                            <th className="px-3 py-3 text-right font-semibold">Action</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-800">
                                        {paginatedAccounts.map((account) => {
                                            const accountId = getAccountId(account);
                                            const status = getStatus(account);
                                            const selected = selectedAccountIds.includes(Number(accountId));

                                            return (
                                                <tr key={accountId} className={`transition hover:bg-slate-800/40 ${selected ? 'bg-blue-500/5' : ''}`}>
                                                    <td className="px-3 py-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={selected}
                                                            onChange={() => toggleAccount(accountId)}
                                                            aria-label={`Select account ${account.account_number || accountId}`}
                                                            className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500"
                                                        />
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="font-semibold text-blue-300">{account.account_number || '—'}</div>
                                                        <div className="mt-1 font-medium text-white">{account.customer_name || '—'}</div>
                                                        <div className="mt-1 text-xs text-slate-500">ID: {accountId ?? '—'}</div>
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-300">
                                                        <div className="flex items-center gap-2">
                                                            <Phone size={14} className="shrink-0 text-slate-500" />
                                                            {account.customer_phone || '—'}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-300">{getPortfolioName(account)}</td>
                                                    <td className="px-3 py-3 text-slate-300">{getAgentName(account)}</td>
                                                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-white">{formatMoney(getOutstanding(account))}</td>
                                                    <td className="px-3 py-3">
                                                        <span className="inline-flex whitespace-nowrap rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                                                            {String(status).replace(/_/g, ' ')}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3 text-right">
                                                        {accountId != null ? (
                                                            <Link to={`/accounts/${accountId}`} className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:border-blue-400/60 hover:bg-blue-500/20">
                                                                <Eye size={15} />
                                                                View
                                                            </Link>
                                                        ) : (
                                                            <span className="text-xs text-slate-500">Unavailable</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-col gap-4 border-t border-slate-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <p className="text-sm text-slate-400">
                                    Showing <span className="font-medium text-white">{(safePage - 1) * pageSize + 1}</span>
                                    {' '}to <span className="font-medium text-white">{Math.min(safePage * pageSize, filteredAccounts.length)}</span>
                                    {' '}of <span className="font-medium text-white">{filteredAccounts.length}</span> accounts
                                </p>

                                <div className="flex flex-wrap items-center gap-3">
                                    <label className="flex items-center gap-2 text-sm text-slate-400">
                                        Rows
                                        <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-white outline-none focus:border-blue-500">
                                            <option value={10}>10</option>
                                            <option value={25}>25</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </select>
                                    </label>

                                    <button type="button" disabled={safePage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page">
                                        <ChevronLeft size={18} />
                                    </button>

                                    <span className="text-sm text-slate-300">Page {safePage} of {totalPages}</span>

                                    <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page">
                                        <ChevronRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <p className="text-center text-xs text-slate-500">
                    CollectPro · Account Management
                </p>
            </div>
        </div>
    );
}

export default Accounts;
