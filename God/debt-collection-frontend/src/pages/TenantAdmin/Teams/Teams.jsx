import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Users,
    UserCheck,
    UserX,
    Search,
    Plus,
    RefreshCw,
    Pencil,
    Eye,
    Power,
    X,
    Layers,
    AlertCircle,
    CheckCircle,
} from 'lucide-react';

import {
    getTeams,
    deactivateTeam,
} from '../../../services/teamService';

const Teams = () => {
    const navigate = useNavigate();

    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [notice, setNotice] = useState('');
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [deactivating, setDeactivating] = useState(false);

    const loadTeams = useCallback(async (showRefresh = false) => {
        if (showRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError('');

        try {
            const response = await getTeams();

            if (response.success) {
                setTeams(Array.isArray(response.data) ? response.data : []);
            } else {
                setError(response.message || 'Could not load teams.');
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not load teams. Check your connection and try again.'
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadTeams();
    }, [loadTeams]);

    const filteredTeams = useMemo(() => {
        return teams.filter((team) => {
            const searchText = search.trim().toLowerCase();

            const matchesSearch =
                !searchText ||
                team.team_name?.toLowerCase().includes(searchText) ||
                team.description?.toLowerCase().includes(searchText) ||
                String(team.team_id).includes(searchText);

            const matchesStatus =
                statusFilter === 'ALL' || team.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [teams, search, statusFilter]);

    const activeCount = teams.filter(
        (team) => team.status === 'ACTIVE'
    ).length;

    const inactiveCount = teams.filter(
        (team) => team.status === 'INACTIVE'
    ).length;

    const totalAgents = teams.reduce(
    (total, team) =>
        total + (team.members?.length ?? team.agents?.length ?? 0),
    0
);

    const handleDeactivate = async () => {
        if (!selectedTeam) return;

        setDeactivating(true);
        setError('');
        setNotice('');

        try {
            const response = await deactivateTeam(selectedTeam.team_id);

            if (!response.success) {
                throw new Error(response.message || 'Could not deactivate team.');
            }

            setNotice(`${selectedTeam.team_name} was deactivated successfully.`);
            setSelectedTeam(null);
            await loadTeams(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not deactivate team.'
            );
        } finally {
            setDeactivating(false);
        }
    };

    const statusStyle = (status) => {
        return status === 'ACTIVE'
            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400'
            : 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-700 dark:text-slate-300';
    };

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">

            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <Layers size={16} />
                        <span>Tenant Management</span>
                        <span>/</span>
                        <span>Teams</span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Teams
                    </h1>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Organize collection agents into teams and manage team status.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => loadTeams(true)}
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
                        onClick={() => navigate('/teams/create')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Create Team
                    </button>
                </div>
            </div>

            {/* Notifications */}
            {notice && (
                <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <div className="flex items-center gap-2">
                        <CheckCircle size={18} />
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

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Total Teams
                            </p>
                            <p className="mt-2 text-3xl font-bold">{teams.length}</p>
                        </div>
                        <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            <Layers size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Active Teams
                            </p>
                            <p className="mt-2 text-3xl font-bold">{activeCount}</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                            <UserCheck size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Inactive Teams
                            </p>
                            <p className="mt-2 text-3xl font-bold">{inactiveCount}</p>
                        </div>
                        <div className="rounded-xl bg-slate-100 p-3 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <UserX size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Agents in Teams
                            </p>
                            <p className="mt-2 text-3xl font-bold">{totalAgents}</p>
                        </div>
                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                            <Users size={23} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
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
                            placeholder="Search team name, description or ID..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                    >
                        <option value="ALL">All statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </div>
            </div>

            {/* Teams Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                    <div>
                        <h2 className="font-semibold">All Teams</h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Showing {filteredTeams.length} of {teams.length} teams
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
                        <RefreshCw size={19} className="animate-spin" />
                        Loading teams...
                    </div>
                ) : filteredTeams.length === 0 ? (
                    <div className="px-5 py-14 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800">
                            <Layers size={26} />
                        </div>
                        <h3 className="font-semibold">No teams found</h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {teams.length === 0
                                ? 'Create your first team to get started.'
                                : 'Try changing your search or status filter.'}
                        </p>
                        {teams.length === 0 && (
                            <button
                                type="button"
                                onClick={() => navigate('/teams/create')}
                                className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                Create Team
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
                                        <th className="px-5 py-4">Team</th>
                                        <th className="px-5 py-4">Description</th>
                                        <th className="px-5 py-4">Agents</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4">Created</th>
                                        <th className="px-5 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredTeams.map((team) => (
                                        <tr
                                            key={team.team_id}
                                            className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                        {team.team_name?.charAt(0)?.toUpperCase() || 'T'}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">{team.team_name}</p>
                                                        <p className="text-xs text-slate-500">
                                                            ID: {team.team_id}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="max-w-xs px-5 py-4 text-slate-600 dark:text-slate-300">
                                                <span className="line-clamp-2">
                                                    {team.description || 'No description'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 font-medium dark:bg-slate-800">
                                                    <Users size={15} />
                                                    {team.members?.length ?? team.agents?.length ?? 0}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyle(team.status)}`}>
                                                    {team.status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-slate-500 dark:text-slate-400">
                                                {team.createdAt
                                                    ? new Date(team.createdAt).toLocaleDateString()
                                                    : '—'}
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        title="View team"
                                                        onClick={() => navigate(`/teams/${team.team_id}`)}
                                                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/10"
                                                    >
                                                        <Eye size={17} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Edit team"
                                                        onClick={() => navigate(`/teams/${team.team_id}/edit`)}
                                                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/10"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                    {team.status === 'ACTIVE' && (
                                                        <button
                                                            type="button"
                                                            title="Deactivate team"
                                                            onClick={() => setSelectedTeam(team)}
                                                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                                                        >
                                                            <Power size={17} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile and tablet cards */}
                        <div className="space-y-3 p-4 lg:hidden">
                            {filteredTeams.map((team) => (
                                <div
                                    key={team.team_id}
                                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                                                {team.team_name?.charAt(0)?.toUpperCase() || 'T'}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="truncate font-semibold">{team.team_name}</h3>
                                                <p className="text-xs text-slate-500">Team ID: {team.team_id}</p>
                                            </div>
                                        </div>
                                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(team.status)}`}>
                                            {team.status}
                                        </span>
                                    </div>

                                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                                        {team.description || 'No description'}
                                    </p>

                                    <div className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                                        <Users size={16} />
                                        {team.members?.length ?? team.agents?.length ?? 0} agents
                                    </div>


                                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/teams/${team.team_id}`)}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                        >
                                            <Eye size={15} /> View
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/teams/${team.team_id}/edit`)}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                        >
                                            <Pencil size={15} /> Edit
                                        </button>
                                        {team.status === 'ACTIVE' && (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedTeam(team)}
                                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/30"
                                            >
                                                <Power size={15} /> Deactivate
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Deactivation Confirmation */}
            {selectedTeam && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="deactivate-team-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                    >
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400">
                            <Power size={23} />
                        </div>
                        <h2 id="deactivate-team-title" className="text-lg font-bold">
                            Deactivate team?
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                            Are you sure you want to deactivate{' '}
                            <strong>{selectedTeam.team_name}</strong>? This changes
                            the team status to INACTIVE. The team and its history
                            will remain in the database.
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={deactivating}
                                onClick={() => setSelectedTeam(null)}
                                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deactivating}
                                onClick={handleDeactivate}
                                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {deactivating ? 'Deactivating...' : 'Deactivate Team'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Teams;