import { useEffect, useMemo, useState } from 'react';
import {
    Bell,
    Check,
    Eye,
    Search,
    X
} from 'lucide-react';

import {
    getSubscriptionNotifications,
    getSubscriptionNotificationById,
    updateSubscriptionNotificationReadStatus
} from '../../services/subscriptionNotificationService';

const SubscriptionNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [readFilter, setReadFilter] = useState('ALL');

    const [selectedNotification, setSelectedNotification] =
        useState(null);

    const [showModal, setShowModal] = useState(false);

    // ======================================================
    // LOAD NOTIFICATIONS
    // ======================================================

    const loadNotifications = async () => {
        try {
            setLoading(true);
            setError('');

            const response =
                await getSubscriptionNotifications();

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load subscription notifications.'
                );
            }

            setNotifications(
                response.notifications || []
            );
        } catch (error) {
            console.error(
                'Failed to load subscription notifications:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to load subscription notifications.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadNotifications();
    }, []);

    // ======================================================
    // FILTER NOTIFICATIONS
    // ======================================================

    const filteredNotifications = useMemo(() => {
        return notifications.filter(
            (notification) => {
                const searchText = search.toLowerCase();

                const matchesSearch =
                    notification.title
                        ?.toLowerCase()
                        .includes(searchText) ||
                    notification.message
                        ?.toLowerCase()
                        .includes(searchText) ||
                    String(
                        notification.notification_id
                    ).includes(search);

                const matchesType =
                    typeFilter === 'ALL' ||
                    notification.type === typeFilter;

                const matchesRead =
                    readFilter === 'ALL' ||
                    (readFilter === 'READ'
                        ? notification.is_read === true
                        : notification.is_read === false);

                return (
                    matchesSearch &&
                    matchesType &&
                    matchesRead
                );
            }
        );
    }, [
        notifications,
        search,
        typeFilter,
        readFilter
    ]);

    // ======================================================
    // OPEN NOTIFICATION
    // ======================================================

    const handleView = async (id) => {
        try {
            setError('');

            const response =
                await getSubscriptionNotificationById(
                    id
                );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    'Failed to load notification.'
                );
            }

            setSelectedNotification(
                response.notification
            );

            setShowModal(true);

            // Mark as read when opened
            if (!response.notification?.is_read) {
                await updateSubscriptionNotificationReadStatus(
                    id,
                    true
                );

                setNotifications(
                    (previous) =>
                        previous.map(
                            (notification) =>
                                notification.notification_id ===
                                id
                                    ? {
                                          ...notification,
                                          is_read: true
                                      }
                                    : notification
                        )
                );

                setSelectedNotification(
                    (previous) =>
                        previous
                            ? {
                                  ...previous,
                                  is_read: true
                              }
                            : previous
                );
            }
        } catch (error) {
            console.error(
                'Failed to view notification:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to load notification.'
            );
        }
    };

    // ======================================================
    // MARK AS READ
    // ======================================================

    const handleMarkAsRead = async (id) => {
        try {
            setError('');

            await updateSubscriptionNotificationReadStatus(
                id,
                true
            );

            setNotifications(
                (previous) =>
                    previous.map(
                        (notification) =>
                            notification.notification_id ===
                            id
                                ? {
                                      ...notification,
                                      is_read: true
                                  }
                                : notification
                    )
            );
        } catch (error) {
            console.error(
                'Failed to mark notification as read:',
                error
            );

            setError(
                error?.response?.data?.message ||
                error?.message ||
                'Failed to update notification.'
            );
        }
    };

    // ======================================================
    // CLOSE MODAL
    // ======================================================

    const closeModal = () => {
        setShowModal(false);
        setSelectedNotification(null);
    };

    // ======================================================
    // FORMAT DATE
    // ======================================================

    const formatDate = (date) => {
        if (!date) {
            return '—';
        }

        return new Date(date).toLocaleString(
            'en-KE',
            {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }
        );
    };

    // ======================================================
    // NOTIFICATION TYPE
    // ======================================================

    const getTypeLabel = (type) => {
        switch (type) {
            case 'EXPIRING':
                return 'Expiring';

            case 'EXPIRED':
                return 'Expired';

            case 'PAYMENT':
                return 'Payment';

            case 'PAYMENT_FAILED':
                return 'Payment Failed';

            case 'RENEWAL':
                return 'Renewal';

            default:
                return type || 'Unknown';
        }
    };

    // ======================================================
    // NOTIFICATION TYPE STYLE
    // ======================================================

    const getTypeClass = (type) => {
        switch (type) {
            case 'EXPIRING':
                return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';

            case 'EXPIRED':
                return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

            case 'PAYMENT':
                return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';

            case 'PAYMENT_FAILED':
                return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';

            case 'RENEWAL':
                return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';

            default:
                return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
        }
    };

    // ======================================================
    // STATS
    // ======================================================

    const totalNotifications =
        notifications.length;

    const unreadNotifications =
        notifications.filter(
            (notification) =>
                !notification.is_read
        ).length;

    const readNotifications =
        notifications.filter(
            (notification) =>
                notification.is_read
        ).length;

    return (
        <div className="space-y-6 p-6">

            {/* ==================================================
                HEADER
            ================================================== */}

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                <div>
                    <div className="flex items-center gap-3">

                        <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                            <Bell size={22} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                                Subscription Notifications
                            </h1>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Monitor subscription events and tenant notifications.
                            </p>
                        </div>

                    </div>
                </div>

            </div>

            {/* ==================================================
                STATS
            ================================================== */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">

                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Total Notifications
                    </p>

                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                        {totalNotifications}
                    </p>

                </div>

                <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-5 shadow-sm dark:border-yellow-900/40 dark:bg-yellow-900/20">

                    <p className="text-sm text-yellow-700 dark:text-yellow-400">
                        Unread
                    </p>

                    <p className="mt-2 text-2xl font-bold text-yellow-800 dark:text-yellow-300">
                        {unreadNotifications}
                    </p>

                </div>

                <div className="rounded-xl border border-green-200 bg-green-50 p-5 shadow-sm dark:border-green-900/40 dark:bg-green-900/20">

                    <p className="text-sm text-green-700 dark:text-green-400">
                        Read
                    </p>

                    <p className="mt-2 text-2xl font-bold text-green-800 dark:text-green-300">
                        {readNotifications}
                    </p>

                </div>

            </div>

            {/* ==================================================
                ERROR
            ================================================== */}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ==================================================
                FILTERS
            ================================================== */}

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

                    <div className="relative">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                            placeholder="Search notifications..."
                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                        />

                    </div>

                    <select
                        value={typeFilter}
                        onChange={(event) =>
                            setTypeFilter(
                                event.target.value
                            )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                        <option value="ALL">
                            All types
                        </option>

                        <option value="EXPIRING">
                            Expiring
                        </option>

                        <option value="EXPIRED">
                            Expired
                        </option>

                        <option value="PAYMENT">
                            Payment
                        </option>

                        <option value="PAYMENT_FAILED">
                            Payment Failed
                        </option>

                        <option value="RENEWAL">
                            Renewal
                        </option>
                    </select>

                    <select
                        value={readFilter}
                        onChange={(event) =>
                            setReadFilter(
                                event.target.value
                            )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    >
                        <option value="ALL">
                            All notifications
                        </option>

                        <option value="UNREAD">
                            Unread
                        </option>

                        <option value="READ">
                            Read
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
                                    Notification
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Type
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Status
                                </th>

                                <th className="px-5 py-4 font-semibold text-slate-700 dark:text-slate-300">
                                    Created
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
                                        colSpan="5"
                                        className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                                    >
                                        Loading notifications...
                                    </td>
                                </tr>

                            ) : filteredNotifications.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan="5"
                                        className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                                    >
                                        No notifications found.
                                    </td>
                                </tr>

                            ) : (

                                filteredNotifications.map(
                                    (notification) => (
                                        <tr
                                            key={
                                                notification.notification_id
                                            }
                                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                                                !notification.is_read
                                                    ? 'bg-blue-50/40 dark:bg-blue-900/10'
                                                    : ''
                                            }`}
                                        >

                                            <td className="px-5 py-4">

                                                <div className="flex items-start gap-3">

                                                    <div className="mt-1 rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        <Bell
                                                            size={16}
                                                        />
                                                    </div>

                                                    <div className="max-w-xl">

                                                        <p className="font-medium text-slate-900 dark:text-white">
                                                            {
                                                                notification.title
                                                            }
                                                        </p>

                                                        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                                                            {
                                                                notification.message
                                                            }
                                                        </p>

                                                    </div>

                                                </div>

                                            </td>

                                            <td className="px-5 py-4">

                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getTypeClass(
                                                        notification.type
                                                    )}`}
                                                >
                                                    {getTypeLabel(
                                                        notification.type
                                                    )}
                                                </span>

                                            </td>

                                            <td className="px-5 py-4">

                                                {notification.is_read ? (

                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400">
                                                        <Check
                                                            size={14}
                                                        />
                                                        Read
                                                    </span>

                                                ) : (

                                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                                                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                                                        Unread
                                                    </span>

                                                )}

                                            </td>

                                            <td className="px-5 py-4 text-slate-600 dark:text-slate-400">
                                                {formatDate(
                                                    notification.created_at
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-right">

                                                <div className="flex justify-end gap-2">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleView(
                                                                notification.notification_id
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                                                    >
                                                        <Eye
                                                            size={15}
                                                        />
                                                        View
                                                    </button>

                                                    {!notification.is_read && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleMarkAsRead(
                                                                    notification.notification_id
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                                        >
                                                            <Check
                                                                size={15}
                                                            />
                                                            Mark Read
                                                        </button>
                                                    )}

                                                </div>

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
                VIEW MODAL
            ================================================== */}

            {showModal &&
                selectedNotification && (

                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

                        <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl dark:bg-slate-900">

                            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">

                                <div>

                                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                        Notification Details
                                    </h2>

                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        Notification #
                                        {
                                            selectedNotification.notification_id
                                        }
                                    </p>

                                </div>

                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <X size={20} />
                                </button>

                            </div>

                            <div className="space-y-5 p-6">

                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Title
                                    </p>

                                    <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                                        {
                                            selectedNotification.title
                                        }
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Type
                                    </p>

                                    <span
                                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getTypeClass(
                                            selectedNotification.type
                                        )}`}
                                    >
                                        {getTypeLabel(
                                            selectedNotification.type
                                        )}
                                    </span>
                                </div>

                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                        Message
                                    </p>

                                    <p className="mt-2 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        {
                                            selectedNotification.message
                                        }
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            Tenant ID
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                            {
                                                selectedNotification.tenant_id
                                            }
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            Subscription ID
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                            {
                                                selectedNotification.subscription_id
                                            }
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            Status
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                            {selectedNotification.is_read
                                                ? 'Read'
                                                : 'Unread'}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                            Created
                                        </p>

                                        <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                                            {formatDate(
                                                selectedNotification.created_at
                                            )}
                                        </p>
                                    </div>

                                </div>

                            </div>

                            <div className="flex justify-end border-t border-slate-200 px-6 py-4 dark:border-slate-700">

                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                                >
                                    Close
                                </button>

                            </div>

                        </div>

                    </div>

                )}

        </div>
    );
};

export default SubscriptionNotifications;