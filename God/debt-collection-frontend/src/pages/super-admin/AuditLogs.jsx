import { useEffect, useState } from 'react';
import { Eye, Search, RefreshCw } from 'lucide-react';

import { getAuditLogs, getAuditLogById } from '../../services/auditLogService';

function AuditLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedLog, setSelectedLog] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [actionFilter, setActionFilter] = useState('ALL');
    const [entityFilter, setEntityFilter] = useState('ALL');

    useEffect(() => {
        loadAuditLogs();
    }, []);

    const loadAuditLogs = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getAuditLogs();

            setLogs(response.data || []);
        } catch (error) {
            console.error('Failed to load audit logs:', error);

            setError(
                error.response?.data?.message ||
                'Failed to load audit logs.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleViewLog = async (id) => {
        try {
            setDetailsLoading(true);
            setDetailsError('');
            
            const response = await getAuditLogById(id);
            
            setSelectedLog(response.data);
        } catch (error) {
            console.error('Failed to load audit log details:', error);
            
            setDetailsError(
                error.response?.data?.message ||
                'Failed to load audit log details.'
            );
        } finally {
            setDetailsLoading(false);
        }};

    const filteredLogs = logs.filter((log) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            !search ||
            log.action?.toLowerCase().includes(search) ||
            log.description?.toLowerCase().includes(search) ||
            log.user?.email?.toLowerCase().includes(search) ||
            log.tenant?.tenant_name?.toLowerCase().includes(search);

        const matchesAction =
            actionFilter === 'ALL' ||
            log.action === actionFilter;

        const matchesEntity =
            entityFilter === 'ALL' ||
            log.entity_type === entityFilter;

        return matchesSearch && matchesAction && matchesEntity;
    });

    const formatDate = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleString();
    };

    const getActionClasses = (action) => {
        if (action?.includes('DELETE')) {
            return 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
        }

        if (action?.includes('DEACTIVATE')) {
            return 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
        }

        if (action?.includes('ACTIVATE')) {
            return 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
        }

        if (action?.includes('CREATE')) {
            return 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
        }

        if (action?.includes('UPDATE')) {
            return 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800';
        }

        if (action?.includes('LOGIN')) {
            return 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
        }

        if (action?.includes('RESET')) {
            return 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
        }

        return 'bg-gray-100 text-gray-700 border border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
    };

    const actionOptions = [
        'ALL',
        ...new Set(
            logs
                .map((log) => log.action)
                .filter(Boolean)
        )
    ];

    const entityOptions = [
        'ALL',
        ...new Set(
            logs
                .map((log) => log.entity_type)
                .filter(Boolean)
        )
    ];

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Audit Logs
                    </h1>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Monitor important actions performed across the
                        CollectPro platform.
                    </p>
                </div>

                <div className="flex items-center gap-3">

                    <span className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {filteredLogs.length} records
                    </span>

                    <button
                        type="button"
                        onClick={loadAuditLogs}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'animate-spin' : ''}
                        />

                        Refresh
                    </button>

                </div>
            </div>

            {/* FILTERS */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="flex flex-col gap-4 lg:flex-row">

                    {/* SEARCH */}
                    <div className="relative flex-1">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="text"
                            placeholder="Search by action, description, user or tenant..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500"
                        />

                    </div>

                    {/* ACTION FILTER */}
                    <select
                        value={actionFilter}
                        onChange={(event) =>
                            setActionFilter(event.target.value)
                        }
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300"
                    >
                        {actionOptions.map((action) => (
                            <option key={action} value={action}>
                                {action === 'ALL'
                                    ? 'All Actions'
                                    : action}
                            </option>
                        ))}
                    </select>

                    {/* ENTITY FILTER */}
                    <select
                        value={entityFilter}
                        onChange={(event) =>
                            setEntityFilter(event.target.value)
                        }
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300"
                    >
                        {entityOptions.map((entity) => (
                            <option key={entity} value={entity}>
                                {entity === 'ALL'
                                    ? 'All Entities'
                                    : entity}
                            </option>
                        ))}
                    </select>

                </div>
            </div>

            {/* AUDIT LOG DETAILS */}
{(selectedLog || detailsLoading || detailsError) && (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">

        <div className="mb-5 flex items-center justify-between">

            <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Audit Log Details
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Detailed information about the selected activity.
                </p>
            </div>

            <button
                type="button"
                onClick={() => {
                    setSelectedLog(null);
                    setDetailsError('');
                }}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
            >
                Close
            </button>

        </div>

        {detailsLoading ? (

            <div className="flex min-h-[150px] items-center justify-center">

                <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">

                    <RefreshCw
                        size={18}
                        className="animate-spin"
                    />

                    Loading audit log details...

                </div>

            </div>

        ) : detailsError ? (

            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                {detailsError}
            </div>

        ) : selectedLog ? (

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Audit ID
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                        #{selectedLog.audit_id}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Date & Time
                    </p>

                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {formatDate(selectedLog.created_at)}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Action
                    </p>

                    <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClasses(
                            selectedLog.action
                        )}`}
                    >
                        {selectedLog.action}
                    </span>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Entity
                    </p>

                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {selectedLog.entity_type || '—'}
                        {selectedLog.entity_id
                            ? ` #${selectedLog.entity_id}`
                            : ''}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        User
                    </p>

                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {selectedLog.user?.email || 'System'}
                    </p>

                    {selectedLog.user?.role && (
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {selectedLog.user.role}
                        </p>
                    )}
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Tenant
                    </p>

                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {selectedLog.tenant?.tenant_name || 'System'}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        IP Address
                    </p>

                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {selectedLog.ip_address || '—'}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        User Agent
                    </p>

                    <p className="mt-1 break-words text-sm text-gray-700 dark:text-gray-300">
                        {selectedLog.user_agent || '—'}
                    </p>
                </div>

                <div className="md:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        Description
                    </p>

                    <div className="mt-2 rounded-lg bg-gray-50 p-4 text-sm text-gray-700 dark:bg-gray-900 dark:text-gray-300">
                        {selectedLog.description || 'No description available.'}
                    </div>
                </div>

            </div>

        ) : null}

    </div>
)}

            {/* AUDIT TABLE */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">

                {loading ? (

                    <div className="flex min-h-[250px] items-center justify-center">

                        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">

                            <RefreshCw
                                size={18}
                                className="animate-spin"
                            />

                            Loading audit logs...

                        </div>

                    </div>

                ) : error ? (

                    <div className="flex min-h-[250px] items-center justify-center p-6">

                        <div className="rounded-lg border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                            {error}
                        </div>

                    </div>

                ) : filteredLogs.length === 0 ? (

                    <div className="flex min-h-[250px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                        No audit logs found.
                    </div>

                ) : (

                    <div className="w-full overflow-x-auto">

                        <table className="w-full min-w-[1000px] text-left">

                            <thead>

                                <tr className="border-b border-gray-200 dark:border-gray-700">

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Date & Time
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        User
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Action
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Entity
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Tenant
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        Description
                                    </th>

                                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        View
                                    </th>

                                </tr>

                            </thead>

                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">

                                {filteredLogs.map((log) => (

                                    <tr
                                        key={log.audit_id}
                                        className="transition hover:bg-gray-50 dark:hover:bg-gray-800/50"
                                    >

                                        {/* DATE */}
                                        <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600 dark:text-gray-400">
                                            {formatDate(log.created_at)}
                                        </td>

                                        {/* USER */}
                                        <td className="px-4 py-4">

                                            <div className="flex flex-col">

                                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                    {log.user?.email || 'System'}
                                                </span>

                                                {log.user?.role && (
                                                    <span className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                        {log.user.role}
                                                    </span>
                                                )}

                                            </div>

                                        </td>

                                        {/* ACTION */}
                                        <td className="px-4 py-4">

                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClasses(
                                                    log.action
                                                )}`}
                                            >
                                                {log.action}
                                            </span>

                                        </td>

                                        {/* ENTITY */}
                                        <td className="px-4 py-4">

                                            <div className="flex flex-col">

                                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                    {log.entity_type || '—'}
                                                </span>

                                                {log.entity_id && (
                                                    <span className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                        #{log.entity_id}
                                                    </span>
                                                )}

                                            </div>

                                        </td>

                                        {/* TENANT */}
                                        <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-400">
                                            {log.tenant?.tenant_name || 'System'}
                                        </td>

                                        {/* DESCRIPTION */}
                                        <td className="max-w-xs px-4 py-4 text-sm text-gray-600 dark:text-gray-400">

                                            <div className="line-clamp-2">
                                                {log.description || '—'}
                                            </div>

                                        </td>

                                        {/* VIEW */}
                                        <td className="px-4 py-4">

                                            <button
                                                type="button"
                                                title="View audit log"
                                                onClick={() => handleViewLog(log.audit_id)}
                                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-gray-700 dark:text-gray-400 dark:hover:border-blue-800 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                                            >
                                                <Eye size={17} />
                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default AuditLogs;