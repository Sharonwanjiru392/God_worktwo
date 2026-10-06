import { useEffect, useMemo, useState } from 'react';
import {
    Search,
    RefreshCw,
    Eye,
    CreditCard,
    CheckCircle,
    XCircle,
    Clock,
    AlertCircle,
    X
} from 'lucide-react';

import {
    getSubscriptions,
    getSubscriptionById
} from '../../services/subscriptionService';

const Subscriptions = () => {
    const [subscriptions, setSubscriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [plan, setPlan] = useState('');
    const [status, setStatus] = useState('');
    const [paymentStatus, setPaymentStatus] = useState('');

    const [selectedSubscription, setSelectedSubscription] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');

    const loadSubscriptions = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getSubscriptions();

            if (response?.success) {
                setSubscriptions(response.data || []);
            } else {
                setSubscriptions([]);
                setError(response?.message || 'Failed to load subscriptions.');
            }
        } catch (err) {
            console.error('Failed to load subscriptions:', err);
            setError(
                err?.response?.data?.message ||
                'Failed to load subscriptions.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSubscriptions();
    }, []);

    const stats = useMemo(() => {
        return {
            total: subscriptions.length,

            active: subscriptions.filter(
                (item) => item.status === 'ACTIVE'
            ).length,

            expired: subscriptions.filter(
                (item) => item.status === 'EXPIRED'
            ).length,

            pending: subscriptions.filter(
                (item) => item.payment_status === 'PENDING'
            ).length
        };
    }, [subscriptions]);

    const filteredSubscriptions = useMemo(() => {
        return subscriptions.filter((subscription) => {
            const tenantName =
                subscription.tenant?.tenant_name?.toLowerCase() || '';

            const subscriptionId =
                String(subscription.subscription_id || '').toLowerCase();

            const searchValue = search.toLowerCase();

            const matchesSearch =
                !searchValue ||
                tenantName.includes(searchValue) ||
                subscriptionId.includes(searchValue);

            const matchesPlan =
                !plan || subscription.plan === plan;

            const matchesStatus =
                !status || subscription.status === status;

            const matchesPayment =
                !paymentStatus ||
                subscription.payment_status === paymentStatus;

            return (
                matchesSearch &&
                matchesPlan &&
                matchesStatus &&
                matchesPayment
            );
        });
    }, [subscriptions, search, plan, status, paymentStatus]);

    const formatDate = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleDateString('en-KE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatDateTime = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleString('en-KE', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatAmount = (amount, currency = 'KES') => {
        return `${currency} ${Number(amount || 0).toLocaleString(
            'en-KE',
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    };

    const getStatusBadge = (statusValue) => {
        switch (statusValue) {
            case 'ACTIVE':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                        <CheckCircle size={13} />
                        ACTIVE
                    </span>
                );

            case 'EXPIRED':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-400">
                        <XCircle size={13} />
                        EXPIRED
                    </span>
                );

            case 'TRIAL':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                        <Clock size={13} />
                        TRIAL
                    </span>
                );

            case 'SUSPENDED':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-semibold text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                        <AlertCircle size={13} />
                        SUSPENDED
                    </span>
                );

            case 'CANCELLED':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <XCircle size={13} />
                        CANCELLED
                    </span>
                );

            default:
                return (
                    <span className="text-xs text-slate-500">
                        {statusValue || '—'}
                    </span>
                );
        }
    };

    const getPaymentBadge = (paymentValue) => {
        switch (paymentValue) {
            case 'PAID':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                        <CheckCircle size={13} />
                        PAID
                    </span>
                );

            case 'PENDING':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-semibold text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                        <Clock size={13} />
                        PENDING
                    </span>
                );

            case 'FAILED':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-400">
                        <XCircle size={13} />
                        FAILED
                    </span>
                );

            case 'REFUNDED':
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        REFUNDED
                    </span>
                );

            default:
                return (
                    <span className="text-xs text-slate-500">
                        {paymentValue || '—'}
                    </span>
                );
        }
    };

    const handleView = async (subscriptionId) => {
        try {
            setDetailsLoading(true);
            setDetailsError('');
            setSelectedSubscription(null);

            const response = await getSubscriptionById(subscriptionId);

            if (response?.success) {
                setSelectedSubscription(response.data);
            } else {
                setDetailsError(
                    response?.message ||
                    'Failed to load subscription details.'
                );
            }
        } catch (err) {
            console.error(
                'Failed to load subscription details:',
                err
            );

            setDetailsError(
                err?.response?.data?.message ||
                'Failed to load subscription details.'
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const closeDetails = () => {
        setSelectedSubscription(null);
        setDetailsError('');
    };

    return (
        <>
            <div className="space-y-6">

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            Subscriptions
                        </h1>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Manage tenant subscriptions, plans and payments.
                        </p>
                    </div>

                    <button
                        onClick={loadSubscriptions}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Total Subscriptions
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats.total}
                                </p>
                            </div>

                            <div className="rounded-lg bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                                <CreditCard size={20} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Active
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats.active}
                                </p>
                            </div>

                            <div className="rounded-lg bg-green-100 p-3 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                                <CheckCircle size={20} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Expired
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats.expired}
                                </p>
                            </div>

                            <div className="rounded-lg bg-red-100 p-3 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                                <XCircle size={20} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Pending Payments
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                    {stats.pending}
                                </p>
                            </div>

                            <div className="rounded-lg bg-yellow-100 p-3 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
                                <Clock size={20} />
                            </div>
                        </div>
                    </div>

                </div>

                {/* Filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">

                        <div className="relative xl:col-span-2">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                placeholder="Search tenant or subscription ID..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                            />
                        </div>

                        <select
                            value={plan}
                            onChange={(e) => setPlan(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                        >
                            <option value="">All Plans</option>
                            <option value="TRIAL">Trial</option>
                            <option value="MONTHLY">Monthly</option>
                            <option value="YEARLY">Yearly</option>
                        </select>

                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                        >
                            <option value="">All Statuses</option>
                            <option value="TRIAL">Trial</option>
                            <option value="ACTIVE">Active</option>
                            <option value="EXPIRED">Expired</option>
                            <option value="SUSPENDED">Suspended</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>

                        <select
                            value={paymentStatus}
                            onChange={(e) =>
                                setPaymentStatus(e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                        >
                            <option value="">All Payments</option>
                            <option value="PENDING">Pending</option>
                            <option value="PAID">Paid</option>
                            <option value="FAILED">Failed</option>
                            <option value="REFUNDED">Refunded</option>
                        </select>

                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Table */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="overflow-x-auto">
                        <table className="min-w-[1000px] w-full">
                            <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                                <tr>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Tenant
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Plan
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Status
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Start Date
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        End Date
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Amount
                                    </th>

                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Payment
                                    </th>

                                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Action
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">

                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan="8"
                                            className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                                        >
                                            Loading subscriptions...
                                        </td>
                                    </tr>
                                ) : filteredSubscriptions.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="8"
                                            className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                                        >
                                            No subscriptions found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSubscriptions.map(
                                        (subscription) => (
                                            <tr
                                                key={
                                                    subscription.subscription_id
                                                }
                                                className="hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                            >
                                                <td className="px-5 py-4">
                                                    <div>
                                                        <p className="font-medium text-slate-900 dark:text-white">
                                                            {subscription.tenant?.tenant_name ||
                                                                'Unknown Tenant'}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                            ID:{' '}
                                                            {
                                                                subscription.tenant_id
                                                            }
                                                        </p>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 text-sm font-medium text-slate-700 dark:text-slate-200">
                                                    {subscription.plan}
                                                </td>

                                                <td className="px-5 py-4">
                                                    {getStatusBadge(
                                                        subscription.status
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                                                    {formatDate(
                                                        subscription.start_date
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                                                    {formatDate(
                                                        subscription.end_date
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-sm font-medium text-slate-700 dark:text-slate-200">
                                                    {formatAmount(
                                                        subscription.amount,
                                                        subscription.currency
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    {getPaymentBadge(
                                                        subscription.payment_status
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-right">
                                                    <button
                                                        onClick={() =>
                                                            handleView(
                                                                subscription.subscription_id
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                                                    >
                                                        <Eye size={16} />
                                                        View
                                                    </button>
                                                </td>
                                            </tr>
                                        )
                                    )
                                )}

                            </tbody>
                        </table>
                    </div>
                </div>

            </div>

            {/* Subscription Details Modal */}
            {(detailsLoading ||
                detailsError ||
                selectedSubscription) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-800">

                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">

                            <div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Subscription Details
                                </h2>

                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    View complete subscription information
                                </p>
                            </div>

                            <button
                                onClick={closeDetails}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
                            >
                                <X size={20} />
                            </button>

                        </div>

                        {/* Modal Body */}
                        <div className="max-h-[75vh] overflow-y-auto p-6">

                            {detailsLoading && (
                                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                    Loading subscription details...
                                </div>
                            )}

                            {detailsError && !detailsLoading && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                                    {detailsError}
                                </div>
                            )}

                            {selectedSubscription &&
                                !detailsLoading && (
                                    <div className="space-y-6">

                                        {/* Tenant */}
                                        <div>
                                            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                Tenant Information
                                            </h3>

                                            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Tenant Name
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {selectedSubscription.tenant?.tenant_name ||
                                                            '—'}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Tenant ID
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {selectedSubscription.tenant_id}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Tenant Status
                                                    </p>

                                                    <div className="mt-1">
                                                        {getStatusBadge(
                                                            selectedSubscription
                                                                .tenant?.status
                                                        )}
                                                    </div>
                                                </div>

                                            </div>
                                        </div>

                                        {/* Subscription */}
                                        <div>
                                            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                Subscription Information
                                            </h3>

                                            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Subscription ID
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {
                                                            selectedSubscription.subscription_id
                                                        }
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Plan
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {
                                                            selectedSubscription.plan
                                                        }
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Status
                                                    </p>

                                                    <div className="mt-1">
                                                        {getStatusBadge(
                                                            selectedSubscription.status
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Payment Status
                                                    </p>

                                                    <div className="mt-1">
                                                        {getPaymentBadge(
                                                            selectedSubscription.payment_status
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Start Date
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {formatDateTime(
                                                            selectedSubscription.start_date
                                                        )}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        End Date
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {formatDateTime(
                                                            selectedSubscription.end_date
                                                        )}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Amount
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {formatAmount(
                                                            selectedSubscription.amount,
                                                            selectedSubscription.currency
                                                        )}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Currency
                                                    </p>

                                                    <p className="mt-1 font-medium text-slate-900 dark:text-white">
                                                        {
                                                            selectedSubscription.currency
                                                        }
                                                    </p>
                                                </div>

                                            </div>
                                        </div>

                                        {/* Record Information */}
                                        <div>
                                            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                                Record Information
                                            </h3>

                                            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Created
                                                    </p>

                                                    <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                                        {formatDateTime(
                                                            selectedSubscription.created_at
                                                        )}
                                                    </p>
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        Last Updated
                                                    </p>

                                                    <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                                        {formatDateTime(
                                                            selectedSubscription.updated_at
                                                        )}
                                                    </p>
                                                </div>

                                            </div>
                                        </div>

                                    </div>
                                )}

                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end border-t border-slate-200 px-6 py-4 dark:border-slate-700">
                            <button
                                onClick={closeDetails}
                                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                            >
                                Close
                            </button>
                        </div>

                    </div>
                </div>
            )}
        </>
    );
};

export default Subscriptions;
