import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Search,
    RefreshCw,
    Users,
    Wallet,
    AlertCircle,
    Eye,
    ChevronLeft,
    ChevronRight,
    Phone,
    X,
} from 'lucide-react';

import api from '../../../services/api';

const PAGE_SIZE = 10;

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const displayValue = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') {
        return '—';
    }

    return String(value);
};

const getAccountId = (account) => account?.account_id ?? account?.id ?? null;

const getAccountNumber = (account) =>
    displayValue(account?.account_number ?? account?.account_no);

const getCustomerName = (account) =>
    displayValue(
        account?.customer_name ??
        account?.customer?.customer_name ??
        account?.customer?.name
    );

const getPhoneNumber = (account) =>
    displayValue(
        account?.customer_phone ??
        account?.customer_phone_number ??
        account?.phone_number ??
        account?.phone ??
        account?.customer?.phone
    );

const getBalanceToCollect = (account) =>
    Number(
        account?.debt_amount ??
        account?.balance_to_collect ??
        account?.balance_to_be_collected ??
        account?.total_debt ??
        0
    ) || 0;

const getStatus = (account) =>
    account?.collection_status ??
    account?.status ??
    account?.account_status ??
    'NO_STATUS';

const getPortfolioId = (account) =>
    account?.portfolio_id ?? account?.portfolio?.portfolio_id;

const getPortfolioFromResponse = (response) => {
    let data = response?.data ?? response;

    if (data?.data !== undefined) data = data.data;
    if (data?.portfolio !== undefined) return data.portfolio;

    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
};

/**
 * Supports common API response shapes, including:
 * { data: [...] }
 * { data: { accounts: [...] } }
 * { accounts: [...] }
 * { data: { data: [...] } }
 */
const getAccountsFromResponse = (response) => {
    let data = response?.data ?? response;

    for (let depth = 0; depth < 4 && data && !Array.isArray(data); depth += 1) {
        if (Array.isArray(data.accounts)) return data.accounts;
        if (Array.isArray(data.rows)) return data.rows;
        if (Array.isArray(data.results)) return data.results;

        if (data.data !== undefined) {
            data = data.data;
            continue;
        }

        break;
    }

    return Array.isArray(data) ? data : null;
};

const formatStatus = (status) =>
    String(status || 'NO_STATUS')
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());

const getStatusClasses = (status) => {
    const normalized = String(status || '').toUpperCase();

    if (['PAID', 'COMPLETED', 'CLOSED', 'RESOLVED'].includes(normalized)) {
        return 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300';
    }

    if (['PROMISE_TO_PAY', 'FOLLOW_UP', 'IN_PROGRESS', 'CONTACTED'].includes(normalized)) {
        return 'border-amber-400/25 bg-amber-500/10 text-amber-300';
    }

    if (['DEFAULTED', 'DISPUTED', 'ESCALATED', 'BROKEN_PROMISE'].includes(normalized)) {
        return 'border-red-400/25 bg-red-500/10 text-red-300';
    }

    return 'border-blue-400/25 bg-blue-500/10 text-blue-300';
};

export default function PortfolioAccounts() {
    const { id } = useParams();

    const [accounts, setAccounts] = useState([]);
    const [portfolio, setPortfolio] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);

    const loadAccounts = useCallback(async () => {
        if (!id) {
            setError('A portfolio ID was not provided in the page URL.');
            setAccounts([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const [accountsResult, portfolioResult] = await Promise.allSettled([
                api.get('/accounts'),
                api.get(`/portfolios/${id}`),
            ]);

            if (accountsResult.status === 'rejected') {
                throw accountsResult.reason;
            }

            const allAccounts = getAccountsFromResponse(accountsResult.value);

            if (!allAccounts) {
                throw new Error(
                    'The accounts API returned an unexpected response. Please check the GET /api/accounts response.'
                );
            }

            const portfolioAccounts = allAccounts.filter(
                (account) => String(getPortfolioId(account)) === String(id)
            );

            setAccounts(portfolioAccounts);

            if (portfolioResult.status === 'fulfilled') {
                setPortfolio(getPortfolioFromResponse(portfolioResult.value));
            } else {
                const linkedPortfolio = portfolioAccounts.find((account) => account.portfolio)?.portfolio;
                setPortfolio(linkedPortfolio ?? null);
            }
        } catch (err) {
            console.error('Failed to load portfolio accounts:', err);
            setAccounts([]);
            setError(
                err?.response?.data?.message ||
                err?.message ||
                'Failed to load accounts. Please check your connection and try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadAccounts();
    }, [loadAccounts]);

    const filteredAccounts = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return accounts;

        return accounts.filter((account) => {
            const searchableValues = [
                getAccountNumber(account),
                getCustomerName(account),
                getPhoneNumber(account),
                account?.secondary_phone,
                account?.secondary_phone_number,
                account?.alternate_contact_1,
                account?.alternate_contact_2,
                account?.cfid,
                account?.angaza_id,
                account?.randomised_id,
                account?.customer_id_number,
                account?.id_number,
                account?.area,
                account?.product_name,
                getStatus(account),
            ];

            return searchableValues.some((value) =>
                String(value ?? '').toLowerCase().includes(term)
            );
        });
    }, [accounts, search]);

    const totalBalanceToCollect = useMemo(
        () => filteredAccounts.reduce((total, account) => total + getBalanceToCollect(account), 0),
        [filteredAccounts]
    );

    const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);

    const paginatedAccounts = useMemo(
        () => filteredAccounts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
        [filteredAccounts, currentPage]
    );

    useEffect(() => {
        setPage(1);
    }, [search, id]);

    const showingStart = filteredAccounts.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const showingEnd = Math.min(currentPage * PAGE_SIZE, filteredAccounts.length);

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <Link
                        to={`/portfolios/${id}`}
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                    >
                        <ArrowLeft size={16} />
                        Back to Portfolio
                    </Link>

                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
                        CollectPro / Portfolios
                    </p>

                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                        Portfolio Accounts
                    </h1>

                    <p className="mt-2 max-w-2xl break-words text-sm text-slate-400">
                        {portfolio?.portfolio_name || `Portfolio #${id}`}
                        {' · '}
                        View and search the accounts assigned to this portfolio.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadAccounts}
                    disabled={loading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500/50 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200"
                >
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold">Could not load portfolio accounts</p>
                        <p className="mt-1 break-words text-red-200/90">{error}</p>
                        <button
                            type="button"
                            onClick={loadAccounts}
                            disabled={loading}
                            className="mt-3 rounded-lg border border-red-400/30 px-3 py-2 font-semibold transition hover:bg-red-900/40 disabled:opacity-60"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg shadow-black/10">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Total Accounts</p>
                            <p className="mt-2 text-2xl font-bold text-white">
                                {loading ? '—' : filteredAccounts.length.toLocaleString('en-KE')}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                {search.trim() ? 'Accounts matching your search' : 'Accounts in this portfolio'}
                            </p>
                        </div>
                        <div className="rounded-xl border border-blue-400/20 bg-blue-500/15 p-3 text-blue-400">
                            <Users size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-lg shadow-black/10">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-400">Balance to Collect</p>
                            <p className="mt-2 break-words text-xl font-bold text-white sm:text-2xl">
                                {loading ? '—' : formatMoney(totalBalanceToCollect)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">Original debt total for matching accounts</p>
                        </div>
                        <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/15 p-3 text-indigo-300">
                            <Wallet size={23} />
                        </div>
                    </div>
                </div>

            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl shadow-black/10">
                <div className="flex flex-col gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="font-bold text-white">All Accounts</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Search by account number, customer, phone number or status.
                        </p>
                    </div>

                    <div className="flex w-full gap-2 lg:max-w-md">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={18}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search portfolio accounts..."
                                aria-label="Search portfolio accounts"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Clear search"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-12 text-sm text-slate-400">
                        <RefreshCw size={22} className="animate-spin text-blue-400" />
                        <span>Loading portfolio accounts...</span>
                    </div>
                ) : error ? (
                    <div className="p-10 text-center text-sm text-slate-400">
                        Use Refresh or Try again after checking the connection.
                    </div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                        <div className="rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
                            {search.trim() ? (
                                <Search size={28} className="text-slate-400" />
                            ) : (
                                <Users size={28} className="text-slate-400" />
                            )}
                        </div>
                        <h3 className="mt-4 font-semibold text-white">
                            {search.trim() ? 'No matching accounts' : 'No accounts in this portfolio yet'}
                        </h3>
                        <p className="mt-1 max-w-md text-sm text-slate-400">
                            {search.trim()
                                ? 'Try a different search term or clear your search.'
                                : 'Accounts linked to this portfolio will appear here once they have been created or imported.'}
                        </p>
                        {search.trim() && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                            >
                                <X size={15} />
                                Clear search
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[760px] text-left text-sm">
                                <thead className="bg-slate-800/70 text-xs uppercase tracking-wide text-slate-400">
                                    <tr>
                                        <th scope="col" className="whitespace-nowrap px-5 py-4 font-semibold">Account Number</th>
                                        <th scope="col" className="px-5 py-4 font-semibold">Customer</th>
                                        <th scope="col" className="px-5 py-4 font-semibold">Phone Number</th>
                                        <th scope="col" className="whitespace-nowrap px-5 py-4 text-right font-semibold">Balance to Collect</th>
                                        <th scope="col" className="px-5 py-4 font-semibold">Status</th>
                                        <th scope="col" className="px-5 py-4 text-right font-semibold">Action</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-800">
                                    {paginatedAccounts.map((account, index) => {
                                        const accountId = getAccountId(account);
                                        const status = getStatus(account);

                                        return (
                                            <tr
                                                key={accountId ?? `${getAccountNumber(account)}-${index}`}
                                                className="transition-colors hover:bg-slate-800/50"
                                            >
                                                <td className="whitespace-nowrap px-5 py-4 font-semibold text-white">
                                                    {getAccountNumber(account)}
                                                </td>
                                                <td className="max-w-56 px-5 py-4 font-medium text-slate-200">
                                                    <span className="block truncate" title={getCustomerName(account)}>
                                                        {getCustomerName(account)}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                                                    <span className="inline-flex items-center gap-2">
                                                        <Phone size={14} className="shrink-0 text-slate-500" />
                                                        {getPhoneNumber(account)}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 text-right font-medium text-slate-200">
                                                    {formatMoney(getBalanceToCollect(account))}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(status)}`}>
                                                        {formatStatus(status)}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 text-right">
                                                    {accountId ? (
                                                        <Link
                                                            to={`/accounts/${accountId}`}
                                                            aria-label={`View account ${getAccountNumber(account)}`}
                                                            className="inline-flex items-center gap-2 rounded-lg border border-blue-400/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:border-blue-400/60 hover:bg-blue-500/20"
                                                        >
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

                        <div className="flex flex-col gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-400">
                                Showing <span className="font-medium text-slate-200">{showingStart}</span>
                                {' '}to <span className="font-medium text-slate-200">{showingEnd}</span>
                                {' '}of <span className="font-medium text-slate-200">{filteredAccounts.length.toLocaleString('en-KE')}</span>
                                {' '}accounts
                            </p>

                            <div className="flex items-center gap-2 self-end sm:self-auto">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={16} />
                                    Previous
                                </button>

                                <span className="min-w-16 text-center text-sm tabular-nums text-slate-400">
                                    {currentPage} / {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages}
                                    onClick={() => setPage((previous) => Math.min(totalPages, previous + 1))}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
