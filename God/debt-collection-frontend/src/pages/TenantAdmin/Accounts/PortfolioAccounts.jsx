import { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';

import api from '../../../services/api';

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const getAccountId = (account) =>
    account.account_id ?? account.id;

const getAccountNumber = (account) =>
    account.account_number ?? '—';

const getCustomerName = (account) =>
    account.customer_name ??
    account.customer?.customer_name ??
    account.customer?.name ??
    '—';

const getOutstandingBalance = (account) =>
    Number(
        account.outstanding_balance ??
        account.balance ??
        account.total_outstanding ??
        0
    );

const getStatus = (account) =>
    account.status ??
    account.account_status ??
    '—';

export default function PortfolioAccounts() {
    const { id } = useParams();

    const [accounts, setAccounts] = useState([]);
    const [portfolio, setPortfolio] = useState(null);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);

    const pageSize = 10;

    const loadAccounts = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get('/accounts');

            const responseData =
                response.data?.data ?? response.data;

            const allAccounts = Array.isArray(responseData)
                ? responseData
                : [];

            const portfolioId = String(id);

            const portfolioAccounts = allAccounts.filter((account) => {
                const accountPortfolioId =
                    account.portfolio_id ??
                    account.portfolio?.portfolio_id;

                return String(accountPortfolioId) === portfolioId;
            });

            setAccounts(portfolioAccounts);

            if (portfolioAccounts.length > 0) {
                setPortfolio(portfolioAccounts[0].portfolio ?? null);
            } else {
                try {
                    const portfolioResponse = await api.get(
                        `/portfolios/${id}`
                    );

                    setPortfolio(
                        portfolioResponse.data?.data ??
                        portfolioResponse.data
                    );
                } catch {
                    setPortfolio(null);
                }
            }
        } catch (err) {
            console.error('Failed to load portfolio accounts:', err);

            setError(
                err.response?.data?.message ||
                'Failed to load accounts. Please check your connection and try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAccounts();
    }, [id]);

    const filteredAccounts = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return accounts;

        return accounts.filter((account) => {
            const searchableValues = [
                getAccountNumber(account),
                getCustomerName(account),
                account.cfid,
                account.angaza_id,
                account.randomised_id,
                account.region,
                account.area,
                getStatus(account),
            ];

            return searchableValues.some((value) =>
                String(value ?? '').toLowerCase().includes(term)
            );
        });
    }, [accounts, search]);

    const totalOutstanding = filteredAccounts.reduce(
        (total, account) =>
            total + getOutstandingBalance(account),
        0
    );

    const totalPages = Math.max(
        1,
        Math.ceil(filteredAccounts.length / pageSize)
    );

    const currentPage = Math.min(page, totalPages);

    const paginatedAccounts = filteredAccounts.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    useEffect(() => {
        setPage(1);
    }, [search]);

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        to={`/portfolios/${id}`}
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800"
                    >
                        <ArrowLeft size={16} />
                        Back to Portfolio
                    </Link>

                    <h1 className="text-2xl font-bold tracking-tight">
                        Portfolio Accounts
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        {portfolio?.portfolio_name ||
                            `Portfolio #${id}`}
                        {' '}· View and search accounts in this portfolio.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadAccounts}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <div>
                        <p className="font-semibold">
                            Could not load accounts
                        </p>
                        <p className="mt-1">{error}</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Total accounts
                            </p>
                            <p className="mt-2 text-2xl font-bold">
                                {loading
                                    ? '—'
                                    : filteredAccounts.length.toLocaleString('en-KE')}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                {search
                                    ? 'Matching your search'
                                    : 'Accounts in this portfolio'}
                            </p>
                        </div>

                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                            <Users size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Outstanding balance
                            </p>
                            <p className="mt-2 text-2xl font-bold">
                                {loading
                                    ? '—'
                                    : formatMoney(totalOutstanding)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                Based on the accounts returned by the API
                            </p>
                        </div>

                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                            <Wallet size={23} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-bold">All Accounts</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Search by account number, customer, region or status.
                        </p>
                    </div>

                    <div className="relative w-full sm:max-w-sm">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search accounts..."
                            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
                        <RefreshCw size={18} className="animate-spin" />
                        Loading portfolio accounts...
                    </div>
                ) : error ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                        Resolve the error above and refresh the page.
                    </div>
                ) : filteredAccounts.length === 0 ? (
                    <div className="p-12 text-center">
                        <Users
                            size={36}
                            className="mx-auto text-slate-300"
                        />
                        <h3 className="mt-3 font-semibold">
                            No accounts found
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            {search
                                ? 'Try a different search term.'
                                : 'There are no accounts returned for this portfolio.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">
                                            Account number
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Customer name
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Region
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Outstanding balance
                                        </th>
                                        <th className="px-5 py-4 font-semibold">
                                            Status
                                        </th>
                                        <th className="px-5 py-4 text-right font-semibold">
                                            Action
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {paginatedAccounts.map((account, index) => {
                                        const status = getStatus(account);

                                        return (
                                            <tr
                                                key={
                                                    getAccountId(account) ??
                                                    `${getAccountNumber(account)}-${index}`
                                                }
                                                className="transition hover:bg-slate-50"
                                            >
                                                <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                                                    {getAccountNumber(account)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="font-medium text-slate-700">
                                                        {getCustomerName(account)}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-slate-600">
                                                    {account.region || '—'}
                                                </td>

                                                <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                                                    {formatMoney(
                                                        getOutstandingBalance(account)
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                                        {String(status).replaceAll('_', ' ')}
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4 text-right">
                                                    <Link
                                                        to={`/accounts/${getAccountId(account)}`}
                                                        title="View account details"
                                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                                                    >
                                                        <Eye size={15} />
                                                        View
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-500">
                                Showing{' '}
                                {(currentPage - 1) * pageSize + 1}
                                {' '}to{' '}
                                {Math.min(
                                    currentPage * pageSize,
                                    filteredAccounts.length
                                )}
                                {' '}of{' '}
                                {filteredAccounts.length.toLocaleString('en-KE')}
                                {' '}accounts
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() =>
                                        setPage((previous) => previous - 1)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={16} />
                                    Previous
                                </button>

                                <span className="px-2 text-sm text-slate-600">
                                    {currentPage} / {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages}
                                    onClick={() =>
                                        setPage((previous) => previous + 1)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
