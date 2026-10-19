import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FolderOpen,
    Plus,
    Search,
    RefreshCw,
    Eye,
    Pencil,
    BriefcaseBusiness,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    X,
    Building2,
} from 'lucide-react';

import {
    getPortfolios,
    updatePortfolioStatus,
} from '../../../services/portfolioService';

const STATUSES = [
    'DRAFT',
    'UPLOADED',
    'ONGOING',
    'COMPLETED',
    'CLOSED',
];

const STATUS_STYLES = {
    DRAFT: 'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700 dark:text-slate-300',
    UPLOADED: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300',
    ONGOING: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-300',
    COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300',
    CLOSED: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300',
};

const PortfolioStatus = ({ status }) => (
    <span
        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
            STATUS_STYLES[status] ||
            'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-700 dark:text-slate-300'
        }`}
    >
        {status || 'UNKNOWN'}
    </span>
);

const Portfolios = () => {
    const navigate = useNavigate();

    const [portfolios, setPortfolios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingId, setUpdatingId] = useState(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadPortfolios = useCallback(async (showRefresh = false) => {
        if (showRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError('');

        try {
            const response = await getPortfolios();

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Failed to load portfolios.'
                );
            }

            const data = Array.isArray(response)
                ? response
                : response?.data;

            if (!Array.isArray(data)) {
                throw new Error(
                    'The server returned an unexpected portfolios response.'
                );
            }

            setPortfolios(data);
        } catch (err) {
            console.error('Load portfolios error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to load portfolios.'
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadPortfolios();
    }, [loadPortfolios]);

    const filteredPortfolios = useMemo(() => {
        const term = search.trim().toLowerCase();

        return portfolios.filter((portfolio) => {
            const name = String(portfolio.portfolio_name || '');
            const clientName =
                portfolio.client?.client_name ||
                portfolio.Client?.client_name ||
                '';

            const id = String(
                portfolio.portfolio_id ?? portfolio.id ?? ''
            );

            const matchesSearch =
                !term ||
                name.toLowerCase().includes(term) ||
                clientName.toLowerCase().includes(term) ||
                id.toLowerCase().includes(term);

            const matchesStatus =
                statusFilter === 'ALL' ||
                portfolio.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [portfolios, search, statusFilter]);

    const counts = useMemo(() => ({
        total: portfolios.length,
        draft: portfolios.filter((p) => p.status === 'DRAFT').length,
        uploaded: portfolios.filter((p) => p.status === 'UPLOADED').length,
        ongoing: portfolios.filter((p) => p.status === 'ONGOING').length,
        completed: portfolios.filter((p) => p.status === 'COMPLETED').length,
        closed: portfolios.filter((p) => p.status === 'CLOSED').length,
    }), [portfolios]);

    const handleStatusChange = async (portfolio, newStatus) => {
        if (newStatus === portfolio.status) return;

        const portfolioId = portfolio.portfolio_id ?? portfolio.id;

        if (!portfolioId) {
            setError('Could not identify this portfolio.');
            return;
        }

        const confirmed = window.confirm(
            `Change "${portfolio.portfolio_name}" from ${portfolio.status} to ${newStatus}?`
        );

        if (!confirmed) return;

        setUpdatingId(portfolioId);
        setError('');
        setNotice('');

        try {
            const response = await updatePortfolioStatus(
                portfolioId,
                newStatus
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Failed to update portfolio status.'
                );
            }

            setPortfolios((current) =>
                current.map((item) =>
                    (item.portfolio_id ?? item.id) === portfolioId
                        ? { ...item, status: newStatus }
                        : item
                )
            );

            setNotice('Portfolio status updated successfully.');
        } catch (err) {
            console.error('Update portfolio status error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to update portfolio status.'
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const summaryCards = [
        {
            label: 'Total Portfolios',
            value: counts.total,
            description: 'All registered portfolios',
            icon: FolderOpen,
            iconStyle: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
        },
        {
            label: 'Draft',
            value: counts.draft,
            description: 'Awaiting processing',
            icon: Clock,
            iconStyle: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
        },
        {
            label: 'Ongoing',
            value: counts.ongoing,
            description: 'Currently in progress',
            icon: BriefcaseBusiness,
            iconStyle: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
        },
        {
            label: 'Completed',
            value: counts.completed,
            description: 'Successfully completed',
            icon: CheckCircle2,
            iconStyle: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
        },
    ];

    const cardStyle =
        'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';

    const mutedText = 'text-slate-500 dark:text-slate-400';

    const inputStyle =
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className={`mb-2 flex items-center gap-2 text-sm ${mutedText}`}>
                        <FolderOpen size={16} />
                        <span>Client Operations</span>
                        <span>/</span>
                        <span>Portfolios</span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Portfolios
                    </h1>

                    <p className={`mt-1 text-sm ${mutedText}`}>
                        Manage client portfolios and track collection progress.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => loadPortfolios(true)}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/portfolios/create')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Create Portfolio
                    </button>
                </div>
            </div>

            {/* Notifications */}
            {notice && (
                <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 size={18} className="shrink-0" />
                        {notice}
                    </div>

                    <button
                        type="button"
                        onClick={() => setNotice('')}
                        aria-label="Dismiss notification"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />

                    <div className="flex-1">{error}</div>

                    <button
                        type="button"
                        onClick={() => setError('')}
                        aria-label="Dismiss error"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div key={card.label} className={`${cardStyle} p-5`}>
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className={`text-sm font-medium ${mutedText}`}>
                                        {card.label}
                                    </p>

                                    <p className="mt-2 text-3xl font-bold">
                                        {card.value}
                                    </p>
                                </div>

                                <div className={`rounded-xl p-3 ${card.iconStyle}`}>
                                    <Icon size={23} />
                                </div>
                            </div>

                            <p className={`mt-2 text-xs ${mutedText}`}>
                                {card.description}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Search and filters */}
            <div className={`${cardStyle} p-4 sm:p-5`}>
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search portfolio, client or ID..."
                            className={`${inputStyle} pl-10`}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        className={`${inputStyle} md:w-52`}
                    >
                        <option value="ALL">All statuses</option>

                        {STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {status}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Portfolio directory */}
            <div className={`${cardStyle} overflow-hidden`}>
                <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold">All Portfolios</h2>

                        <p className={`mt-1 text-xs ${mutedText}`}>
                            Showing {filteredPortfolios.length} of {portfolios.length} portfolios
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-blue-50 px-3 py-1.5 font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                            Uploaded: {counts.uploaded}
                        </span>

                        <span className="rounded-full bg-rose-50 px-3 py-1.5 font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                            Closed: {counts.closed}
                        </span>
                    </div>
                </div>

                {loading ? (
                    <div className={`flex items-center justify-center gap-3 p-12 text-sm ${mutedText}`}>
                        <RefreshCw size={19} className="animate-spin text-blue-600" />
                        Loading portfolios...
                    </div>
                ) : filteredPortfolios.length === 0 ? (
                    <div className="px-5 py-14 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            {search || statusFilter !== 'ALL' ? (
                                <Search size={26} />
                            ) : (
                                <FolderOpen size={26} />
                            )}
                        </div>

                        <h3 className="font-semibold">
                            {search || statusFilter !== 'ALL'
                                ? 'No matching portfolios'
                                : 'No portfolios yet'}
                        </h3>

                        <p className={`mx-auto mt-1 max-w-sm text-sm ${mutedText}`}>
                            {search || statusFilter !== 'ALL'
                                ? 'Try changing your search or status filter.'
                                : 'Create your first portfolio to organise a client’s collection accounts.'}
                        </p>

                        {!search && statusFilter === 'ALL' && (
                            <button
                                type="button"
                                onClick={() => navigate('/portfolios/create')}
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                <Plus size={17} />
                                Create Portfolio
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Desktop table */}
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">Portfolio</th>
                                        <th className="px-5 py-4 font-semibold">Client</th>
                                        <th className="px-5 py-4 font-semibold">Created</th>
                                        <th className="px-5 py-4 font-semibold">Status</th>
                                        <th className="px-5 py-4 font-semibold">Change Status</th>
                                        <th className="px-5 py-4 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredPortfolios.map((portfolio) => {
                                        const id =
                                            portfolio.portfolio_id ?? portfolio.id;

                                        const clientName =
                                            portfolio.client?.client_name ||
                                            portfolio.Client?.client_name ||
                                            'Client not available';

                                        return (
                                            <tr
                                                key={id}
                                                className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                            <FolderOpen size={19} />
                                                        </div>

                                                        <div>
                                                            <p className="font-semibold">
                                                                {portfolio.portfolio_name}
                                                            </p>

                                                            <p className={`mt-1 text-xs ${mutedText}`}>
                                                                ID: {id ?? 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                        <Building2 size={15} className="shrink-0 text-slate-400" />
                                                        {clientName}
                                                    </span>
                                                </td>

                                                <td className={`px-5 py-4 ${mutedText}`}>
                                                    {portfolio.createdAt
                                                        ? new Date(portfolio.createdAt).toLocaleDateString()
                                                        : '—'}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <PortfolioStatus status={portfolio.status} />
                                                </td>

                                                <td className="px-5 py-4">
                                                    <select
                                                        value={portfolio.status || 'DRAFT'}
                                                        disabled={updatingId === id}
                                                        onChange={(event) =>
                                                            handleStatusChange(
                                                                portfolio,
                                                                event.target.value
                                                            )
                                                        }
                                                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-blue-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                                                        aria-label={`Change status for ${portfolio.portfolio_name}`}
                                                    >
                                                        {STATUSES.map((status) => (
                                                            <option key={status} value={status}>
                                                                {status}
                                                            </option>
                                                        ))}
                                                    </select>

                                                    {updatingId === id && (
                                                        <span className={`ml-2 text-xs ${mutedText}`}>
                                                            Saving...
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            title="View portfolio"
                                                            onClick={() => navigate(`/portfolios/${id}`)}
                                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/10"
                                                        >
                                                            <Eye size={17} />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            title="Edit portfolio"
                                                            onClick={() => navigate(`/portfolios/${id}/edit`)}
                                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10"
                                                        >
                                                            <Pencil size={17} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile and tablet cards */}
                        <div className="space-y-3 p-4 lg:hidden">
                            {filteredPortfolios.map((portfolio) => {
                                const id =
                                    portfolio.portfolio_id ?? portfolio.id;

                                const clientName =
                                    portfolio.client?.client_name ||
                                    portfolio.Client?.client_name ||
                                    'Client not available';

                                return (
                                    <div
                                        key={id}
                                        className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                    <FolderOpen size={21} />
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="break-words font-semibold">
                                                        {portfolio.portfolio_name}
                                                    </h3>

                                                    <p className={`mt-1 text-xs ${mutedText}`}>
                                                        Portfolio ID: {id ?? 'N/A'}
                                                    </p>
                                                </div>
                                            </div>

                                            <PortfolioStatus status={portfolio.status} />
                                        </div>

                                        <div className={`mt-4 flex items-center gap-2 text-sm ${mutedText}`}>
                                            <Building2 size={16} />
                                            <span className="break-words">{clientName}</span>
                                        </div>

                                        <p className={`mt-2 text-xs ${mutedText}`}>
                                            Created:{' '}
                                            {portfolio.createdAt
                                                ? new Date(portfolio.createdAt).toLocaleDateString()
                                                : '—'}
                                        </p>

                                        <div className="mt-4">
                                            <label
                                                htmlFor={`portfolio-status-${id}`}
                                                className={`mb-2 block text-xs font-medium ${mutedText}`}
                                            >
                                                Change status
                                            </label>

                                            <select
                                                id={`portfolio-status-${id}`}
                                                value={portfolio.status || 'DRAFT'}
                                                disabled={updatingId === id}
                                                onChange={(event) =>
                                                    handleStatusChange(
                                                        portfolio,
                                                        event.target.value
                                                    )
                                                }
                                                className={inputStyle}
                                            >
                                                {STATUSES.map((status) => (
                                                    <option key={status} value={status}>
                                                        {status}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/portfolios/${id}`)}
                                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium transition hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                            >
                                                <Eye size={15} />
                                                View
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => navigate(`/portfolios/${id}/edit`)}
                                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium transition hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                            >
                                                <Pencil size={15} />
                                                Edit
                                            </button>
                                        </div>

                                        {updatingId === id && (
                                            <p className={`mt-2 text-xs ${mutedText}`}>
                                                Saving status...
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Portfolios;
