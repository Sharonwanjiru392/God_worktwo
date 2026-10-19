import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Building2,
    Plus,
    Search,
    RefreshCw,
    Eye,
    Pencil,
    CheckCircle2,
    XCircle,
    Users,
    AlertCircle,
    X,
} from 'lucide-react';

import {
    getClients,
    updateClientStatus,
} from '../../../services/clientService';

const Clients = () => {
    const [clients, setClients] = useState([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingId, setUpdatingId] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadClients = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError('');

        try {
            const response = await getClients();

            if (response?.success === false) {
                throw new Error(response.message || 'Failed to load clients.');
            }

            const data = Array.isArray(response)
                ? response
                : response?.data;

            if (!Array.isArray(data)) {
                throw new Error(
                    'The server returned an unexpected clients response.'
                );
            }

            setClients(data);
        } catch (err) {
            console.error('Load clients error:', err);
            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to load clients.'
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadClients();
    }, [loadClients]);

    const filteredClients = useMemo(() => {
        const term = search.trim().toLowerCase();

        return clients.filter((client) => {
            const matchesSearch =
                !term ||
                String(client.client_name || '')
                    .toLowerCase()
                    .includes(term) ||
                String(client.client_id || '').includes(term);

            const matchesStatus =
                statusFilter === 'ALL' ||
                client.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [clients, search, statusFilter]);

    const totalClients = clients.length;

    const activeClients = clients.filter(
        (client) => client.status === 'ACTIVE'
    ).length;

    const inactiveClients = clients.filter(
        (client) => client.status === 'INACTIVE'
    ).length;

    const handleStatusChange = async (client) => {
        const nextStatus =
            client.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

        const confirmed = window.confirm(
            `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} ${client.client_name}?`
        );

        if (!confirmed) return;

        setUpdatingId(client.client_id);
        setError('');
        setNotice('');

        try {
            const response = await updateClientStatus(
                client.client_id,
                nextStatus
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Failed to update client status.'
                );
            }

            setClients((current) =>
                current.map((item) =>
                    item.client_id === client.client_id
                        ? { ...item, status: nextStatus }
                        : item
                )
            );

            setNotice(
                `${client.client_name} has been ${
                    nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'
                } successfully.`
            );
        } catch (err) {
            console.error('Update client status error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to update client status.'
            );
        } finally {
            setUpdatingId(null);
        }
    };

    const cardStyle =
        'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';

    const inputStyle =
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

    const mutedText = 'text-slate-500 dark:text-slate-400';

    const summaryCards = [
        {
            label: 'Total Clients',
            value: totalClients,
            description: 'All registered clients',
            icon: Building2,
            iconStyle:
                'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
        },
        {
            label: 'Active Clients',
            value: activeClients,
            description: 'Currently active',
            icon: CheckCircle2,
            iconStyle:
                'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
        },
        {
            label: 'Inactive Clients',
            value: inactiveClients,
            description: 'Not currently active',
            icon: XCircle,
            iconStyle:
                'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
        },
    ];

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">

            {/* Page heading */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className={`mb-2 flex items-center gap-2 text-sm ${mutedText}`}>
                        <Building2 size={16} />
                        <span>Client Operations</span>
                        <span>/</span>
                        <span>Clients</span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Clients
                    </h1>

                    <p className={`mt-1 text-sm ${mutedText}`}>
                        Manage the companies your organisation serves.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => loadClients(true)}
                        disabled={refreshing}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Refresh
                    </button>

                    <Link
                        to="/clients/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Client
                    </Link>
                </div>
            </div>

            {/* Error notification */}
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

            {/* Success notification */}
            {notice && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <CheckCircle2 size={19} className="mt-0.5 shrink-0" />

                    <div className="flex-1">{notice}</div>

                    <button
                        type="button"
                        onClick={() => setNotice('')}
                        aria-label="Dismiss notification"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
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

            {/* Client directory */}
            <div className={`${cardStyle} overflow-hidden`}>
                <div className="flex flex-col gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold">Client Directory</h2>

                        <p className={`mt-1 text-sm ${mutedText}`}>
                            Showing {filteredClients.length} of {clients.length} clients
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search clients..."
                                className={`${inputStyle} pl-10 sm:w-64`}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            className={`${inputStyle} sm:w-44`}
                        >
                            <option value="ALL">All statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className={`flex items-center justify-center gap-3 p-12 text-sm ${mutedText}`}>
                        <RefreshCw size={20} className="animate-spin text-blue-600" />
                        Loading clients...
                    </div>
                ) : filteredClients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <div className="rounded-2xl bg-slate-100 p-4 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            <Users size={28} />
                        </div>

                        <h3 className="mt-4 font-semibold">
                            No clients found
                        </h3>

                        <p className={`mt-1 max-w-sm text-sm ${mutedText}`}>
                            {search || statusFilter !== 'ALL'
                                ? 'Try changing your search or status filter.'
                                : 'Add your first client to get started.'}
                        </p>

                        {!search && statusFilter === 'ALL' && (
                            <Link
                                to="/clients/create"
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                <Plus size={17} />
                                Add Client
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Desktop table */}
                        <div className="hidden overflow-x-auto lg:block">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">Client</th>
                                        <th className="px-5 py-4 font-semibold">Client ID</th>
                                        <th className="px-5 py-4 font-semibold">Status</th>
                                        <th className="px-5 py-4 text-right font-semibold">Actions</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredClients.map((client) => (
                                        <tr
                                            key={client.client_id}
                                            className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                        <Building2 size={19} />
                                                    </div>

                                                    <span className="font-semibold">
                                                        {client.client_name}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className={`px-5 py-4 ${mutedText}`}>
                                                #{client.client_id}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        client.status === 'ACTIVE'
                                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                                                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                                    }`}
                                                >
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            client.status === 'ACTIVE'
                                                                ? 'bg-emerald-500'
                                                                : 'bg-slate-400'
                                                        }`}
                                                    />
                                                    {client.status}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    <Link
                                                        to={`/clients/${client.client_id}`}
                                                        title="View client"
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-500/10 dark:hover:text-blue-300"
                                                    >
                                                        <Eye size={17} />
                                                    </Link>

                                                    <Link
                                                        to={`/clients/${client.client_id}/edit`}
                                                        title="Edit client"
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                                                    >
                                                        <Pencil size={17} />
                                                    </Link>

                                                    <button
                                                        type="button"
                                                        title={
                                                            client.status === 'ACTIVE'
                                                                ? 'Deactivate client'
                                                                : 'Activate client'
                                                        }
                                                        disabled={updatingId === client.client_id}
                                                        onClick={() => handleStatusChange(client)}
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                                    >
                                                        {client.status === 'ACTIVE' ? (
                                                            <XCircle size={17} />
                                                        ) : (
                                                            <CheckCircle2 size={17} />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile and tablet cards */}
                        <div className="space-y-3 p-4 lg:hidden">
                            {filteredClients.map((client) => (
                                <div
                                    key={client.client_id}
                                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                <Building2 size={21} />
                                            </div>

                                            <div className="min-w-0">
                                                <h3 className="break-words font-semibold">
                                                    {client.client_name}
                                                </h3>

                                                <p className={`mt-1 text-xs ${mutedText}`}>
                                                    Client ID: #{client.client_id}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                client.status === 'ACTIVE'
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                            }`}
                                        >
                                            {client.status}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                        <Link
                                            to={`/clients/${client.client_id}`}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                        >
                                            <Eye size={15} />
                                            View
                                        </Link>

                                        <Link
                                            to={`/clients/${client.client_id}/edit`}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                        >
                                            <Pencil size={15} />
                                            Edit
                                        </Link>

                                        <button
                                            type="button"
                                            disabled={updatingId === client.client_id}
                                            onClick={() => handleStatusChange(client)}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                        >
                                            {client.status === 'ACTIVE' ? (
                                                <XCircle size={15} />
                                            ) : (
                                                <CheckCircle2 size={15} />
                                            )}

                                            {client.status === 'ACTIVE'
                                                ? 'Deactivate'
                                                : 'Activate'}
                                        </button>
                                    </div>

                                    {updatingId === client.client_id && (
                                        <p className={`mt-2 text-xs ${mutedText}`}>
                                            Updating client status...
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Clients;
