import { useEffect, useMemo, useState } from 'react';
import {
    Search,
    RefreshCw,
    Eye,
    CreditCard,
    CheckCircle,
    XCircle,
    Clock,
    RotateCcw,
    X,
    Plus
} from 'lucide-react';

import {
    getSubscriptionPayments,
    getSubscriptionPaymentById,
    createSubscriptionPayment,
    updateSubscriptionPaymentStatus
} from '../../services/subscriptionPaymentService';

import {
    getSubscriptions
} from '../../services/subscriptionService';

const SubscriptionPayments = () => {

    const [payments, setPayments] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('ALL');
    const [paymentMethod, setPaymentMethod] = useState('ALL');

    const [selectedPayment, setSelectedPayment] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');

    const [updatingStatus, setUpdatingStatus] = useState(false);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [creatingPayment, setCreatingPayment] = useState(false);
    const [createError, setCreateError] = useState('');

    const [form, setForm] = useState({
        subscription_id: '',
        amount: '',
        payment_method: 'MPESA',
        transaction_reference: '',
        payment_date: new Date().toISOString().split('T')[0],
        notes: ''
    });


    // ======================================================
    // LOAD PAYMENTS
    // ======================================================

    const loadPayments = async () => {

        try {

            setLoading(true);
            setError('');

            const response = await getSubscriptionPayments();

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load subscription payments.'
                );
            }

            setPayments(response.payments || []);

        } catch (error) {

            console.error(
                'Failed to load subscription payments:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to load subscription payments.'
            );

        } finally {

            setLoading(false);

        }
    };


    // ======================================================
    // LOAD SUBSCRIPTIONS
    // ======================================================

    const loadSubscriptions = async () => {

        try {

            const response = await getSubscriptions();

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load subscriptions.'
                );
            }

            setSubscriptions(response.payments || []);

        } catch (error) {

            console.error(
                'Failed to load subscriptions:',
                error
            );

        }
    };


    useEffect(() => {

        loadPayments();
        loadSubscriptions();

    }, []);


    // ======================================================
    // FILTER PAYMENTS
    // ======================================================

    const filteredPayments = useMemo(() => {

        return payments.filter((payment) => {

            const tenantName =
                payment?.tenant?.tenant_name ||
                '';

            const transactionReference =
                payment?.transaction_reference ||
                '';

            const paymentId =
                String(payment?.payment_id || '');

            const subscriptionId =
                String(payment?.subscription_id || '');

            const searchValue =
                search.toLowerCase();

            const matchesSearch =
                tenantName
                    .toLowerCase()
                    .includes(searchValue) ||
                transactionReference
                    .toLowerCase()
                    .includes(searchValue) ||
                paymentId.includes(searchValue) ||
                subscriptionId.includes(searchValue);

            const matchesStatus =
                status === 'ALL' ||
                payment?.status === status;

            const matchesMethod =
                paymentMethod === 'ALL' ||
                payment?.payment_method === paymentMethod;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesMethod
            );

        });

    }, [
        payments,
        search,
        status,
        paymentMethod
    ]);


    // ======================================================
    // STATISTICS
    // ======================================================

    const stats = useMemo(() => {

        const completed =
            payments.filter(
                payment =>
                    payment.status === 'COMPLETED'
            );

        const pending =
            payments.filter(
                payment =>
                    payment.status === 'PENDING'
            );

        const failed =
            payments.filter(
                payment =>
                    payment.status === 'FAILED'
            );

        const refunded =
            payments.filter(
                payment =>
                    payment.status === 'REFUNDED'
            );

        const completedAmount =
            completed.reduce(
                (total, payment) =>
                    total +
                    Number(payment.amount || 0),
                0
            );

        return {
            total: payments.length,
            completed: completed.length,
            pending: pending.length,
            failed: failed.length,
            refunded: refunded.length,
            completedAmount
        };

    }, [payments]);


    // ======================================================
    // VIEW PAYMENT
    // ======================================================

    const handleView = async (paymentId) => {

        try {

            setSelectedPayment(null);
            setDetailsError('');
            setDetailsLoading(true);

            const response =
                await getSubscriptionPaymentById(
                    paymentId
                );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load payment details.'
                );
            }

            setSelectedPayment(response.payments);

        } catch (error) {

            console.error(
                'Failed to load payment details:',
                error
            );

            setDetailsError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to load payment details.'
            );

        } finally {

            setDetailsLoading(false);

        }
    };


    // ======================================================
    // UPDATE PAYMENT STATUS
    // ======================================================

    const handleStatusUpdate = async (
        paymentId,
        newStatus
    ) => {

        try {

            setUpdatingStatus(true);

            const response =
                await updateSubscriptionPaymentStatus(
                    paymentId,
                    newStatus
                );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to update payment status.'
                );
            }

            await loadPayments();

            if (selectedPayment) {

                const refreshed =
                    await getSubscriptionPaymentById(
                        paymentId
                    );

                if (refreshed?.success) {
                    setSelectedPayment(
                        refreshed.data
                    );
                }

            }

        } catch (error) {

            console.error(
                'Failed to update payment status:',
                error
            );

            alert(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to update payment status.'
            );

        } finally {

            setUpdatingStatus(false);

        }
    };


    // ======================================================
    // FORM CHANGE
    // ======================================================

    const handleFormChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setForm((current) => ({
            ...current,
            [name]: value
        }));

    };


    // ======================================================
    // OPEN CREATE MODAL
    // ======================================================

    const openCreateModal = () => {

        setCreateError('');

        setForm({
            subscription_id: '',
            amount: '',
            payment_method: 'MPESA',
            transaction_reference: '',
            payment_date: new Date()
                .toISOString()
                .split('T')[0],
            notes: ''
        });

        setShowCreateModal(true);

    };


    // ======================================================
    // CREATE PAYMENT
    // ======================================================

    const handleCreatePayment = async (e) => {

        e.preventDefault();

        try {

            setCreatingPayment(true);
            setCreateError('');

            if (!form.subscription_id) {
                throw new Error(
                    'Please select a subscription.'
                );
            }

            if (!form.amount) {
                throw new Error(
                    'Please enter the payment amount.'
                );
            }

            if (Number(form.amount) <= 0) {
                throw new Error(
                    'Payment amount must be greater than zero.'
                );
            }

            if (!form.payment_date) {
                throw new Error(
                    'Please select the payment date.'
                );
            }

            const response =
                await createSubscriptionPayment({
                    subscription_id:
                        Number(form.subscription_id),

                    amount:
                        Number(form.amount),

                    payment_method:
                        form.payment_method,

                    transaction_reference:
                        form.transaction_reference ||
                        null,

                    payment_date:
                        form.payment_date,

                    notes:
                        form.notes ||
                        null
                });

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to record payment.'
                );
            }

            setShowCreateModal(false);

            setForm({
                subscription_id: '',
                amount: '',
                payment_method: 'MPESA',
                transaction_reference: '',
                payment_date: new Date()
                    .toISOString()
                    .split('T')[0],
                notes: ''
            });

            await loadPayments();

        } catch (error) {

            console.error(
                'Failed to create subscription payment:',
                error
            );

            setCreateError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to record payment.'
            );

        } finally {

            setCreatingPayment(false);

        }
    };


    // ======================================================
    // FORMAT DATE
    // ======================================================

    const formatDate = (date) => {

        if (!date) {
            return '—';
        }

        return new Date(date).toLocaleDateString(
            'en-KE',
            {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            }
        );

    };


    // ======================================================
    // FORMAT AMOUNT
    // ======================================================

    const formatAmount = (
        amount,
        currency = 'KES'
    ) => {

        return `${currency} ${Number(
            amount || 0
        ).toLocaleString(
            'en-KE',
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )}`;

    };


    // ======================================================
    // STATUS BADGE
    // ======================================================

    const getStatusBadge = (paymentStatus) => {

        const styles = {

            COMPLETED:
                'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',

            PENDING:
                'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',

            FAILED:
                'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',

            REFUNDED:
                'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'

        };

        return (
            <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    styles[paymentStatus] ||
                    'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
            >
                {paymentStatus || 'UNKNOWN'}
            </span>
        );

    };


    // ======================================================
    // PAYMENT METHOD LABEL
    // ======================================================

    const formatPaymentMethod = (method) => {

        if (!method) {
            return '—';
        }

        return method
            .replaceAll('_', ' ')
            .toLowerCase()
            .replace(
                /\b\w/g,
                char => char.toUpperCase()
            );

    };


    return (
        <div className="space-y-6">

            {/* HEADER */}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Subscription Payments
                    </h1>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Manage and monitor tenant subscription payments.
                    </p>
                </div>

                <div className="flex gap-3">

                    <button
                        onClick={loadPayments}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                        <RefreshCw
                            size={16}
                            className={
                                loading
                                    ? 'animate-spin'
                                    : ''
                            }
                        />

                        Refresh
                    </button>

                    <button
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                    >
                        <Plus size={17} />

                        Record Payment
                    </button>

                </div>

            </div>


            {/* STAT CARDS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Total Payments
                            </p>

                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                {stats.total}
                            </p>
                        </div>

                        <CreditCard
                            className="text-gray-400"
                            size={24}
                        />
                    </div>
                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Completed
                            </p>

                            <p className="mt-2 text-2xl font-bold text-green-600">
                                {stats.completed}
                            </p>
                        </div>

                        <CheckCircle
                            className="text-green-500"
                            size={24}
                        />
                    </div>
                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Pending
                            </p>

                            <p className="mt-2 text-2xl font-bold text-yellow-600">
                                {stats.pending}
                            </p>
                        </div>

                        <Clock
                            className="text-yellow-500"
                            size={24}
                        />
                    </div>
                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Failed
                            </p>

                            <p className="mt-2 text-2xl font-bold text-red-600">
                                {stats.failed}
                            </p>
                        </div>

                        <XCircle
                            className="text-red-500"
                            size={24}
                        />
                    </div>
                </div>


                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Completed Value
                        </p>

                        <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
                            KES {stats.completedAmount.toLocaleString(
                                'en-KE',
                                {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2
                                }
                            )}
                        </p>
                    </div>
                </div>

            </div>


            {/* FILTERS */}

            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                    <div className="relative">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                            placeholder="Search tenant, payment or transaction..."
                            className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500"
                        />

                    </div>


                    <select
                        value={status}
                        onChange={(e) =>
                            setStatus(
                                e.target.value
                            )
                        }
                        className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
                    >
                        <option value="ALL">
                            All Statuses
                        </option>

                        <option value="COMPLETED">
                            Completed
                        </option>

                        <option value="PENDING">
                            Pending
                        </option>

                        <option value="FAILED">
                            Failed
                        </option>

                        <option value="REFUNDED">
                            Refunded
                        </option>
                    </select>


                    <select
                        value={paymentMethod}
                        onChange={(e) =>
                            setPaymentMethod(
                                e.target.value
                            )
                        }
                        className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200"
                    >
                        <option value="ALL">
                            All Payment Methods
                        </option>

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

            </div>


            {/* ERROR */}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                </div>
            )}


            {/* TABLE */}

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="overflow-x-auto">

                    <table className="min-w-[1100px] w-full">

                        <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/50">

                            <tr>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Payment
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Tenant
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Subscription
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Amount
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Method
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Payment Date
                                </th>

                                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Status
                                </th>

                                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Action
                                </th>

                            </tr>

                        </thead>


                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">

                            {loading ? (

                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                                    >
                                        Loading subscription payments...
                                    </td>
                                </tr>

                            ) : filteredPayments.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                                    >
                                        No subscription payments found.
                                    </td>
                                </tr>

                            ) : (

                                filteredPayments.map(
                                    (payment) => (

                                        <tr
                                            key={payment.payment_id}
                                            className="transition hover:bg-gray-50 dark:hover:bg-gray-700/30"
                                        >

                                            <td className="px-5 py-4">

                                                <div className="font-semibold text-gray-900 dark:text-white">
                                                    #{payment.payment_id}
                                                </div>

                                                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                    {payment.transaction_reference || 'No reference'}
                                                </div>

                                            </td>


                                            <td className="px-5 py-4">

                                                <div className="font-medium text-gray-900 dark:text-white">
                                                    {payment?.tenant?.tenant_name || '—'}
                                                </div>

                                                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                    Tenant #{payment.tenant_id}
                                                </div>

                                            </td>


                                            <td className="px-5 py-4">

                                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                                    #{payment.subscription_id}
                                                </span>

                                            </td>


                                            <td className="px-5 py-4">

                                                <span className="font-semibold text-gray-900 dark:text-white">
                                                    {formatAmount(
                                                        payment.amount,
                                                        payment.currency
                                                    )}
                                                </span>

                                            </td>


                                            <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {formatPaymentMethod(
                                                    payment.payment_method
                                                )}
                                            </td>


                                            <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {formatDate(
                                                    payment.payment_date
                                                )}
                                            </td>


                                            <td className="px-5 py-4">
                                                {getStatusBadge(
                                                    payment.status
                                                )}
                                            </td>


                                            <td className="px-5 py-4 text-right">

                                                <button
                                                    onClick={() =>
                                                        handleView(
                                                            payment.payment_id
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                                                >
                                                    <Eye
                                                        size={16}
                                                    />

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


            {/* ==================================================
                CREATE PAYMENT MODAL
            ================================================== */}

            {showCreateModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800">

                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">

                            <div>

                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Record Subscription Payment
                                </h2>

                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    Record a payment received from a tenant.
                                </p>

                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowCreateModal(false)
                                }
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <X size={20} />
                            </button>

                        </div>


                        <form
                            onSubmit={handleCreatePayment}
                            noValidate
                            className="space-y-5 p-6"
                        >

                            {createError && (

                                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                                    {createError}
                                </div>

                            )}


                            {/* Subscription */}

                            <div>

                                <label
                                    htmlFor="subscription_id"
                                    className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Subscription
                                </label>

                                <select
                                    id="subscription_id"
                                    name="subscription_id"
                                    value={form.subscription_id}
                                    onChange={handleFormChange}
                                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                                >

                                    <option value="">
                                        Select subscription
                                    </option>

                                    {subscriptions.map(
                                        (subscription) => (

                                            <option
                                                key={subscription.subscription_id}
                                                value={subscription.subscription_id}
                                            >
                                                #{subscription.subscription_id}
                                                {' — '}
                                                {subscription?.tenant?.tenant_name ||
                                                    `Tenant #${subscription.tenant_id}`}
                                                {' — '}
                                                {subscription.plan}
                                            </option>

                                        )
                                    )}

                                </select>

                            </div>


                            {/* Amount + Payment Method */}

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                                <div>

                                    <label
                                        htmlFor="amount"
                                        className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Amount
                                    </label>

                                    <input
                                        id="amount"
                                        type="number"
                                        name="amount"
                                        value={form.amount}
                                        onChange={handleFormChange}
                                        min="0.01"
                                        step="0.01"
                                        placeholder="15000.00"
                                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                                    />

                                </div>


                                <div>

                                    <label
                                        htmlFor="payment_method"
                                        className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Payment Method
                                    </label>

                                    <select
                                        id="payment_method"
                                        name="payment_method"
                                        value={form.payment_method}
                                        onChange={handleFormChange}
                                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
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

                            </div>


                            {/* Transaction Reference + Date */}

                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                                <div>

                                    <label
                                        htmlFor="transaction_reference"
                                        className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Transaction Reference
                                    </label>

                                    <input
                                        id="transaction_reference"
                                        type="text"
                                        name="transaction_reference"
                                        value={form.transaction_reference}
                                        onChange={handleFormChange}
                                        placeholder="e.g. QWE123456"
                                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                                    />

                                </div>


                                <div>

                                    <label
                                        htmlFor="payment_date"
                                        className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                    >
                                        Payment Date
                                    </label>

                                    <input
                                        id="payment_date"
                                        type="date"
                                        name="payment_date"
                                        value={form.payment_date}
                                        onChange={handleFormChange}
                                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                                    />

                                </div>

                            </div>


                            {/* Notes */}

                            <div>

                                <label
                                    htmlFor="notes"
                                    className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
                                >
                                    Notes
                                </label>

                                <textarea
                                    id="notes"
                                    name="notes"
                                    value={form.notes}
                                    onChange={handleFormChange}
                                    rows="3"
                                    placeholder="Optional payment notes..."
                                    className="w-full resize-none rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                                />

                            </div>


                            {/* Actions */}

                            <div className="flex justify-end gap-3 border-t border-gray-200 pt-5 dark:border-gray-700">

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowCreateModal(false)
                                    }
                                    className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={creatingPayment}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >

                                    {creatingPayment && (
                                        <RefreshCw
                                            size={16}
                                            className="animate-spin"
                                        />
                                    )}

                                    {creatingPayment
                                        ? 'Recording...'
                                        : 'Record Payment'}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}


            {/* ==================================================
                PAYMENT DETAILS MODAL
            ================================================== */}

            {(detailsLoading ||
                selectedPayment ||
                detailsError) && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800">

                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">

                            <div>

                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Subscription Payment Details
                                </h2>

                                {selectedPayment && (
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        Payment #{selectedPayment.payment_id}
                                    </p>
                                )}

                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedPayment(null);
                                    setDetailsError('');
                                }}
                                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                                <X size={20} />
                            </button>

                        </div>


                        {detailsLoading && (

                            <div className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                                Loading payment details...
                            </div>

                        )}


                        {detailsError && (

                            <div className="m-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                                {detailsError}
                            </div>

                        )}


                        {selectedPayment &&
                            !detailsLoading && (

                            <div className="space-y-6 p-6">

                                <div>

                                    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Payment Information
                                    </h3>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Payment ID
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                #{selectedPayment.payment_id}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Status
                                            </p>

                                            <div className="mt-1">
                                                {getStatusBadge(
                                                    selectedPayment.status
                                                )}
                                            </div>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Amount
                                            </p>

                                            <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                                                {formatAmount(
                                                    selectedPayment.amount,
                                                    selectedPayment.currency
                                                )}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Payment Method
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                {formatPaymentMethod(
                                                    selectedPayment.payment_method
                                                )}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Transaction Reference
                                            </p>

                                            <p className="mt-1 break-all font-medium text-gray-900 dark:text-white">
                                                {selectedPayment.transaction_reference || '—'}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Payment Date
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                {formatDate(
                                                    selectedPayment.payment_date
                                                )}
                                            </p>
                                        </div>

                                    </div>

                                </div>


                                <div>

                                    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Tenant Information
                                    </h3>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Tenant
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                {selectedPayment?.tenant?.tenant_name || '—'}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Tenant ID
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                #{selectedPayment.tenant_id}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Subscription ID
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                #{selectedPayment.subscription_id}
                                            </p>
                                        </div>

                                    </div>

                                </div>


                                {selectedPayment.notes && (

                                    <div>

                                        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                            Notes
                                        </h3>

                                        <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700 dark:bg-gray-900/50 dark:text-gray-300">
                                            {selectedPayment.notes}
                                        </p>

                                    </div>

                                )}


                                <div>

                                    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Record Information
                                    </h3>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Recorded By
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                {selectedPayment?.paymentRecorder?.email || '—'}
                                            </p>
                                        </div>


                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Created
                                            </p>

                                            <p className="mt-1 font-medium text-gray-900 dark:text-white">
                                                {formatDate(
                                                    selectedPayment.created_at
                                                )}
                                            </p>
                                        </div>

                                    </div>

                                </div>


                                <div>

                                    <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Payment Status
                                    </h3>

                                    <div className="flex flex-wrap gap-3">

                                        {selectedPayment.status !== 'COMPLETED' && (

                                            <button
                                                type="button"
                                                disabled={updatingStatus}
                                                onClick={() =>
                                                    handleStatusUpdate(
                                                        selectedPayment.payment_id,
                                                        'COMPLETED'
                                                    )
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <CheckCircle size={16} />
                                                Mark Completed
                                            </button>

                                        )}


                                        {selectedPayment.status !== 'FAILED' && (

                                            <button
                                                type="button"
                                                disabled={updatingStatus}
                                                onClick={() =>
                                                    handleStatusUpdate(
                                                        selectedPayment.payment_id,
                                                        'FAILED'
                                                    )
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <XCircle size={16} />
                                                Mark Failed
                                            </button>

                                        )}


                                        {selectedPayment.status !== 'REFUNDED' && (

                                            <button
                                                type="button"
                                                disabled={updatingStatus}
                                                onClick={() =>
                                                    handleStatusUpdate(
                                                        selectedPayment.payment_id,
                                                        'REFUNDED'
                                                    )
                                                }
                                                className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <RotateCcw size={16} />
                                                Mark Refunded
                                            </button>

                                        )}

                                    </div>

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            )}

        </div>
    );
};

export default SubscriptionPayments;
