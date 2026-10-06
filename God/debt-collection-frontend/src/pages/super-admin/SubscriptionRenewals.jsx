import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';

import {
    getSubscriptions
} from '../../services/subscriptionService';

import {
    renewSubscription
} from '../../services/subscriptionRenewalService';

const SubscriptionRenewals = () => {
    const [subscriptions, setSubscriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const [showModal, setShowModal] = useState(false);
    const [selectedSubscription, setSelectedSubscription] = useState(null);

    const [form, setForm] = useState({
        plan: 'MONTHLY',
        amount: '',
        payment_method: 'MPESA',
        transaction_reference: '',
        payment_date: new Date().toISOString().split('T')[0],
        notes: ''
    });

    // ======================================================
    // LOAD SUBSCRIPTIONS
    // ======================================================

    const loadSubscriptions = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getSubscriptions();

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load subscriptions.'
                );
            }

            setSubscriptions(response.data || []);
        } catch (error) {
            console.error(
                'Failed to load subscriptions:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to load subscriptions.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSubscriptions();
    }, []);

    // ======================================================
    // FILTER SUBSCRIPTIONS
    // ======================================================

    const filteredSubscriptions = useMemo(() => {
        return subscriptions.filter((subscription) => {
            const tenantName =
                subscription.tenant?.tenant_name ||
                subscription.tenant_name ||
                '';

            const matchesSearch =
                tenantName
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                String(subscription.subscription_id)
                    .includes(search);

            const matchesStatus =
                statusFilter === 'ALL' ||
                subscription.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [subscriptions, search, statusFilter]);

    // ======================================================
    // OPEN RENEWAL MODAL
    // ======================================================

    const openRenewalModal = (subscription) => {
        setSelectedSubscription(subscription);

        setForm({
            plan:
                subscription.plan === 'YEARLY'
                    ? 'YEARLY'
                    : 'MONTHLY',

            amount:
                subscription.amount
                    ? String(subscription.amount)
                    : '',

            payment_method: 'MPESA',

            transaction_reference: '',

            payment_date:
                new Date()
                    .toISOString()
                    .split('T')[0],

            notes: ''
        });

        setError('');
        setSuccess('');
        setShowModal(true);
    };

    // ======================================================
    // CLOSE MODAL
    // ======================================================

    const closeModal = () => {
        if (submitting) return;

        setShowModal(false);
        setSelectedSubscription(null);
        setError('');
    };

    // ======================================================
    // FORM CHANGE
    // ======================================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // ======================================================
    // SUBMIT RENEWAL
    // ======================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!selectedSubscription) {
            setError('Please select a subscription.');
            return;
        }

        if (!form.amount || Number(form.amount) <= 0) {
            setError(
                'Please enter a valid renewal amount.'
            );
            return;
        }

        try {
            setSubmitting(true);
            setError('');
            setSuccess('');

            const response = await renewSubscription({
                subscription_id:
                    Number(
                        selectedSubscription.subscription_id
                    ),

                plan: form.plan,

                amount: Number(form.amount),

                payment_method:
                    form.payment_method,

                transaction_reference:
                    form.transaction_reference ||
                    null,

                payment_date:
                    form.payment_date,

                notes:
                    form.notes || null
            });

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to renew subscription.'
                );
            }

            setSuccess(
                'Subscription renewed successfully.'
            );

            await loadSubscriptions();

            setTimeout(() => {
                setShowModal(false);
                setSelectedSubscription(null);
                setSuccess('');
            }, 1200);

        } catch (error) {
            console.error(
                'Failed to renew subscription:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to renew subscription.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    // ======================================================
    // FORMAT DATE
    // ======================================================

    const formatDate = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleDateString(
            'en-KE',
            {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            }
        );
    };

    // ======================================================
    // FORMAT MONEY
    // ======================================================

    const formatMoney = (amount, currency = 'KES') => {
        if (amount === null || amount === undefined) {
            return '—';
        }

        return `${currency} ${Number(amount).toLocaleString(
            'en-KE',
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;
    };

    // ======================================================
    // STATUS STYLE
    // ======================================================

    const getStatusClass = (status) => {
        switch (status) {
            case 'ACTIVE':
                return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';

            case 'TRIAL':
                return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';

            case 'EXPIRED':
                return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

            case 'SUSPENDED':
                return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';

            case 'CANCELLED':
                return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300';

            default:
                return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
        }
    };

    return (
        <div className="p-6 space-y-6">

            {/* ==================================================
                HEADER
            ================================================== */}

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Subscription Renewals
                    </h1>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Renew tenant subscriptions and record their payments.
                    </p>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <RefreshCw size={16} />
                    {subscriptions.length} subscription
                    {subscriptions.length !== 1 ? 's' : ''}
                </div>

            </div>

            {/* ==================================================
                ERROR
            ================================================== */}

            {error && !showModal && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ==================================================
                FILTERS
            ================================================== */}

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

                <div className="flex flex-col gap-3 md:flex-row">

                    <div className="relative flex-1">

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
                            placeholder="Search tenant or subscription ID..."
                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                        />

                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(event.target.value)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                        <option value="ALL">
                            All statuses
                        </option>

                        <option value="ACTIVE">
                            Active
                        </option>

                        <option value="TRIAL">
                            Trial
                        </option>

                        <option value="EXPIRED">
                            Expired
                        </option>

                        <option value="SUSPENDED">
                            Suspended
                        </option>

                        <option value="CANCELLED">
                            Cancelled
                        </option>
                    </select>

                </div>

            </div>

            {/* ==================================================
                TABLE
            ================================================== */}

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">

                <div className="overflow-x-auto">

                    <table className="w-full text-left text-sm">

                        <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">

                            <tr>
                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Tenant
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Plan
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Status
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Current End Date
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Amount
                                </th>

                                <th className="px-5 py-4 text-right font-semibold text-slate-700 dark:text-slate-300">
                                    Action
                                </th>
                            </tr>

                        </thead>

                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">

                            {loading ? (

                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                                    >
                                        Loading subscriptions...
                                    </td>
                                </tr>

                            ) : filteredSubscriptions.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                                    >
                                        No subscriptions found.
                                    </td>
                                </tr>

                            ) : (

                                filteredSubscriptions.map(
                                    (subscription) => {

                                        const tenantName =
                                            subscription.tenant?.tenant_name ||
                                            subscription.tenant_name ||
                                            'Unknown tenant';

                                        return (
                                            <tr
                                                key={
                                                    subscription.subscription_id
                                                }
                                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                            >

                                                <td className="px-5 py-4">

                                                    <div className="font-medium text-slate-900 dark:text-white">
                                                        {tenantName}
                                                    </div>

                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                        Subscription #
                                                        {
                                                            subscription.subscription_id
                                                        }
                                                    </div>

                                                </td>

                                                <td className="px-5 py-4 font-medium text-slate-700 dark:text-slate-300">
                                                    {subscription.plan}
                                                </td>

                                                <td className="px-5 py-4">

                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                                                            subscription.status
                                                        )}`}
                                                    >
                                                        {
                                                            subscription.status
                                                        }
                                                    </span>

                                                </td>

                                                <td className="px-5 py-4 text-slate-600 dark:text-slate-400">
                                                    {formatDate(
                                                        subscription.end_date
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 font-medium text-slate-700 dark:text-slate-300">
                                                    {formatMoney(
                                                        subscription.amount,
                                                        subscription.currency
                                                    )}
                                                </td>

                                                <td className="px-5 py-4 text-right">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openRenewalModal(
                                                                subscription
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                                                    >
                                                        <RefreshCw
                                                            size={15}
                                                        />
                                                        Renew
                                                    </button>

                                                </td>

                                            </tr>
                                        );
                                    }
                                )

                            )}

                        </tbody>

                    </table>

                </div>

            </div>

            {/* ==================================================
                RENEWAL MODAL
            ================================================== */}

            {showModal && selectedSubscription && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-slate-900">

                        {/* MODAL HEADER */}

                        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">

                            <div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                    Renew Subscription
                                </h2>

                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {selectedSubscription.tenant?.tenant_name ||
                                        selectedSubscription.tenant_name ||
                                        'Tenant'}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={submitting}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                            >
                                <X size={20} />
                            </button>

                        </div>

                        {/* CURRENT SUBSCRIPTION */}

                        <div className="m-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Current Plan
                                    </p>

                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {selectedSubscription.plan}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Current Status
                                    </p>

                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {selectedSubscription.status}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Current End Date
                                    </p>

                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {formatDate(
                                            selectedSubscription.end_date
                                        )}
                                    </p>
                                </div>

                            </div>

                        </div>

                        {/* FORM */}

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5 px-6 pb-6"
                        >

                            {error && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
                                    {error}
                                </div>
                            )}

                            {success && (
                                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/40 dark:bg-green-900/20 dark:text-green-400">
                                    {success}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                                {/* PLAN */}

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Renewal Plan
                                    </label>

                                    <select
                                        name="plan"
                                        value={form.plan}
                                        onChange={handleChange}
                                        required
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                    >
                                        <option value="MONTHLY">
                                            Monthly
                                        </option>

                                        <option value="YEARLY">
                                            Yearly
                                        </option>
                                    </select>
                                </div>

                                {/* AMOUNT */}

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Amount
                                    </label>

                                    <input
                                        type="number"
                                        name="amount"
                                        value={form.amount}
                                        onChange={handleChange}
                                        min="0.01"
                                        step="0.01"
                                        required
                                        placeholder="Enter amount"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>

                                {/* PAYMENT METHOD */}

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Payment Method
                                    </label>

                                    <select
                                        name="payment_method"
                                        value={form.payment_method}
                                        onChange={handleChange}
                                        required
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                    >
                                        <option value="MPESA">
                                            M-Pesa
                                        </option>

                                        <option value="BANK_TRANSFER">
                                            Bank Transfer
                                        </option>

                                        <option value="CARD">
                                            Card
                                        </option>

                                        <option value="CASH">
                                            Cash
                                        </option>

                                        <option value="CHEQUE">
                                            Cheque
                                        </option>

                                        <option value="OTHER">
                                            Other
                                        </option>
                                    </select>
                                </div>

                                {/* PAYMENT DATE */}

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Payment Date
                                    </label>

                                    <input
                                        type="date"
                                        name="payment_date"
                                        value={form.payment_date}
                                        onChange={handleChange}
                                        required
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>

                            </div>

                            {/* TRANSACTION REFERENCE */}

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Transaction Reference
                                </label>

                                <input
                                    type="text"
                                    name="transaction_reference"
                                    value={
                                        form.transaction_reference
                                    }
                                    onChange={handleChange}
                                    placeholder="e.g. MPESA123456"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                />
                            </div>

                            {/* NOTES */}

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Notes
                                </label>

                                <textarea
                                    name="notes"
                                    value={form.notes}
                                    onChange={handleChange}
                                    rows="3"
                                    placeholder="Optional renewal notes..."
                                    className="w-full resize-none rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                                />
                            </div>

                            {/* ACTIONS */}

                            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-700">

                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={submitting}
                                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <RefreshCw
                                        size={16}
                                        className={
                                            submitting
                                                ? 'animate-spin'
                                                : ''
                                        }
                                    />

                                    {submitting
                                        ? 'Renewing...'
                                        : 'Renew Subscription'}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
};

export default SubscriptionRenewals;