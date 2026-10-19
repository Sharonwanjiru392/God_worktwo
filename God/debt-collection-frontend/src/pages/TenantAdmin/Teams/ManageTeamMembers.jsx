
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Users,
    UserPlus,
    UserMinus,
    Search,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    Crown,
    Save,
    ShieldCheck,
    UserCog,
    X,
} from 'lucide-react';

import {
    getTeamById,
    assignTeamMembers,
    removeTeamMember,
    updateTeamLeader,
    assignTeamManagers,
    removeTeamManager,
} from '../../../services/teamService';

import { getAgents } from '../../../services/agentService';
import { getUsers } from '../../../services/userService';

export default function ManageTeamMembers() {
    const { id } = useParams();

    const [team, setTeam] = useState(null);
    const [agents, setAgents] = useState([]);
    const [users, setUsers] = useState([]);

    const [selectedAgentIds, setSelectedAgentIds] = useState([]);
    const [selectedLeaderId, setSelectedLeaderId] = useState('');
    const [selectedManagerIds, setSelectedManagerIds] = useState([]);

    const [search, setSearch] = useState('');
    const [managerSearch, setManagerSearch] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savingLeader, setSavingLeader] = useState(false);
    const [savingManagers, setSavingManagers] = useState(false);

    const [removingId, setRemovingId] = useState(null);
    const [removingManagerId, setRemovingManagerId] = useState(null);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const [teamResponse, agentsResponse, usersResponse] =
                await Promise.all([
                    getTeamById(id),
                    getAgents(),
                    getUsers(),
                ]);

            if (teamResponse?.success === false) {
                throw new Error(
                    teamResponse.message || 'Could not load team.'
                );
            }

            if (agentsResponse?.success === false) {
                throw new Error(
                    agentsResponse.message || 'Could not load agents.'
                );
            }

            if (usersResponse?.success === false) {
                throw new Error(
                    usersResponse.message || 'Could not load users.'
                );
            }

            const loadedTeam = teamResponse?.data || null;

            const agentList = Array.isArray(agentsResponse)
                ? agentsResponse
                : Array.isArray(agentsResponse?.data)
                    ? agentsResponse.data
                    : [];

            const userList = Array.isArray(usersResponse)
                ? usersResponse
                : Array.isArray(usersResponse?.data)
                    ? usersResponse.data
                    : [];

            setTeam(loadedTeam);
            setAgents(agentList);
            setUsers(userList);

            setSelectedLeaderId(
                loadedTeam?.team_leader_user_id != null
                    ? String(loadedTeam.team_leader_user_id)
                    : ''
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not load team members.'
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const members = Array.isArray(team?.members)
        ? team.members
        : [];

    const teamManagers = Array.isArray(team?.teamManagers)
        ? team.teamManagers
        : [];

    // Only active MANAGER users in this tenant can lead a team.
    const eligibleLeaders = useMemo(() => {
        return users.filter((user) => (
            user.role === 'MANAGER' &&
            user.status === 'ACTIVE' &&
            Number(user.tenant_id) === Number(team?.tenant_id)
        ));
    }, [users, team?.tenant_id]);

    // Only active MANAGER users in this tenant can manage a team.
    const eligibleManagers = useMemo(() => {
        return users.filter((user) => (
            Number(user.tenant_id) === Number(team?.tenant_id) &&
            user.status === 'ACTIVE' &&
            user.role === 'MANAGER'
        ));
    }, [users, team?.tenant_id]);

    const assignedManagerIds = useMemo(
        () => new Set(
            teamManagers.map((manager) => Number(manager.user_id))
        ),
        [teamManagers]
    );

    const availableManagers = useMemo(() => {
        const term = managerSearch.trim().toLowerCase();

        return eligibleManagers.filter((manager) => {
            if (assignedManagerIds.has(Number(manager.user_id))) {
                return false;
            }

            if (!term) return true;

            const fullName = [
                manager.first_name || manager.name || '',
                manager.last_name || '',
            ].filter(Boolean).join(' ').toLowerCase();

            return (
                fullName.includes(term) ||
                String(manager.email || '').toLowerCase().includes(term) ||
                String(manager.user_id).includes(term)
            );
        });
    }, [eligibleManagers, assignedManagerIds, managerSearch]);

    const memberIds = useMemo(
        () => new Set(
            members.map((member) => Number(member.agent_id))
        ),
        [members]
    );

    const availableAgents = useMemo(() => {
        const term = search.trim().toLowerCase();

        return agents.filter((agent) => {
            if (memberIds.has(Number(agent.agent_id))) {
                return false;
            }

            if (
                Number(agent.tenant_id) !== Number(team?.tenant_id)
            ) {
                return false;
            }

            if (!term) return true;

            const fullName = (
                `${agent.first_name || ''} ${agent.last_name || ''}`
            ).toLowerCase();

            return (
                fullName.includes(term) ||
                String(agent.agent_id).includes(term) ||
                String(agent.extension_number || '')
                    .toLowerCase()
                    .includes(term)
            );
        });
    }, [agents, memberIds, search, team?.tenant_id]);

    const toggleAgent = (agentId) => {
        setSelectedAgentIds((current) =>
            current.includes(agentId)
                ? current.filter((value) => value !== agentId)
                : [...current, agentId]
        );
    };

    const toggleManager = (managerId) => {
        setSelectedManagerIds((current) =>
            current.includes(managerId)
                ? current.filter((value) => value !== managerId)
                : [...current, managerId]
        );
    };

    const toggleAllVisible = () => {
        const visibleIds = availableAgents.map(
            (agent) => Number(agent.agent_id)
        );

        const allSelected =
            visibleIds.length > 0 &&
            visibleIds.every((agentId) =>
                selectedAgentIds.includes(agentId)
            );

        if (allSelected) {
            setSelectedAgentIds((current) =>
                current.filter(
                    (agentId) => !visibleIds.includes(agentId)
                )
            );
        } else {
            setSelectedAgentIds((current) =>
                [...new Set([...current, ...visibleIds])]
            );
        }
    };

    const handleAssign = async () => {
        if (selectedAgentIds.length === 0) {
            setError('Select at least one agent to assign.');
            setSuccess('');
            return;
        }

        try {
            setSaving(true);
            setError('');
            setSuccess('');

            const response = await assignTeamMembers(
                id,
                selectedAgentIds
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Could not assign agents.'
                );
            }

            setSelectedAgentIds([]);
            setSuccess(
                'Selected agents have been assigned successfully.'
            );

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not assign agents.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleSaveLeader = async () => {
        try {
            setSavingLeader(true);
            setError('');
            setSuccess('');

            const response = await updateTeamLeader(
                id,
                selectedLeaderId === ''
                    ? null
                    : Number(selectedLeaderId)
            );

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    'Could not update team leader.'
                );
            }

            setSuccess(
                selectedLeaderId === ''
                    ? 'Team leader cleared successfully.'
                    : 'Team leader updated successfully.'
            );

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not update team leader.'
            );
        } finally {
            setSavingLeader(false);
        }
    };

    const handleAssignManagers = async () => {
        if (selectedManagerIds.length === 0) {
            setError('Select at least one manager to assign.');
            setSuccess('');
            return;
        }

        try {
            setSavingManagers(true);
            setError('');
            setSuccess('');

            const response = await assignTeamManagers(
                id,
                selectedManagerIds
            );

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    'Could not assign team managers.'
                );
            }

            setSelectedManagerIds([]);
            setSuccess(
                'Selected managers have been assigned successfully.'
            );

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not assign team managers.'
            );
        } finally {
            setSavingManagers(false);
        }
    };

    const handleRemoveManager = async (manager) => {
        const managerName = [
            manager.first_name || manager.name || '',
            manager.last_name || '',
        ].filter(Boolean).join(' ').trim() ||
            manager.email ||
            `Manager #${manager.user_id}`;

        if (!window.confirm(
            `Remove ${managerName} from this team? Their user account will not be deleted.`
        )) {
            return;
        }

        try {
            setRemovingManagerId(manager.user_id);
            setError('');
            setSuccess('');

            const response = await removeTeamManager(
                id,
                manager.user_id
            );

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    'Could not remove team manager.'
                );
            }

            setSuccess(`${managerName} was removed from the team.`);
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not remove team manager.'
            );
        } finally {
            setRemovingManagerId(null);
        }
    };

    const handleRemove = async (agent) => {
        const fullName = (
            `${agent.first_name || ''} ${agent.last_name || ''}`
        ).trim();

        if (!window.confirm(
            `Remove ${fullName || `Agent #${agent.agent_id}`} from this team? Their agent account will not be deleted.`
        )) {
            return;
        }

        try {
            setRemovingId(agent.agent_id);
            setError('');
            setSuccess('');

            const response = await removeTeamMember(
                id,
                agent.agent_id
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || 'Could not remove agent.'
                );
            }

            setSuccess(`${fullName || 'Agent'} was removed from the team.`);
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not remove this agent.'
            );
        } finally {
            setRemovingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
                <div className="text-center">
                    <RefreshCw
                        className="mx-auto mb-3 animate-spin text-blue-700"
                        size={30}
                    />
                    <p className="text-sm text-slate-500">
                        Loading team members...
                    </p>
                </div>
            </div>
        );
    }

    if (!team) {
        return (
            <div className="m-6 rounded-xl border border-red-200 bg-white p-6">
                <AlertCircle className="mb-3 text-red-600" size={28} />
                <h1 className="font-bold text-slate-900">
                    Unable to load team
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                    {error || 'The requested team could not be found.'}
                </p>
                <Link
                    to="/teams"
                    className="mt-4 inline-block text-sm font-semibold text-blue-700"
                >
                    Back to Teams
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl">
                <Link
                    to={`/teams/${team.team_id}`}
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
                >
                    <ArrowLeft size={18} />
                    Back to Team Details
                </Link>

                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-medium text-blue-700">
                            Team Management
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                            Manage Members
                        </h1>
                        <p className="mt-2 text-sm text-slate-500">
                            Manage agents, managers and leadership for{' '}
                            <strong>{team.team_name}</strong>.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                        <Users className="text-blue-700" size={22} />
                        <div>
                            <p className="text-xs text-slate-500">
                                Current members
                            </p>
                            <p className="text-xl font-bold text-slate-900">
                                {members.length}
                            </p>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={() => setError('')}
                            className="ml-auto"
                            aria-label="Dismiss error"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <CheckCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{success}</p>
                        <button
                            type="button"
                            onClick={() => setSuccess('')}
                            className="ml-auto"
                            aria-label="Dismiss success message"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                {/* Team Leader */}
                <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                            <Crown size={21} />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">
                                Team Leader
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Assign, change, or clear the leader for{' '}
                                {team.team_name}.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <select
                            value={selectedLeaderId}
                            onChange={(event) =>
                                setSelectedLeaderId(event.target.value)
                            }
                            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        >
                            <option value="">No team leader</option>

                            {eligibleLeaders.map((user) => (
                                <option
                                    key={user.user_id}
                                    value={String(user.user_id)}
                                >
                                    {[
                                        user.first_name || user.name,
                                        user.last_name,
                                    ].filter(Boolean).join(' ') ||
                                        user.email ||
                                        `User #${user.user_id}`}
                                    {' — '}
                                    {user.role}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={handleSaveLeader}
                            disabled={savingLeader}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Save size={17} />
                            {savingLeader ? 'Saving...' : 'Save Leader'}
                        </button>
                    </div>

                    {team.teamLeader && (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                            <div className="flex items-center gap-3">
                                <Crown className="text-amber-700" size={22} />
                                <div>
                                    <p className="text-sm font-semibold text-amber-900">
                                        Current Team Leader
                                    </p>
                                    <p className="text-sm text-amber-800">
                                        {team.teamLeader.email}
                                        {' — '}
                                        {team.teamLeader.role}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {eligibleLeaders.length === 0 && (
                        <p className="mt-3 text-sm text-amber-700">
                            No active Managers are available for team leadership in this tenant.
                        </p>
                    )}
                </section>

                {/* Multiple Team Managers */}
                <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                                <ShieldCheck size={21} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    Team Managers
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Assign multiple active managers to oversee this team.
                                </p>
                            </div>
                            <span className="ml-auto rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                                {teamManagers.length} assigned
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-2">
                        {/* Available managers */}
                        <div>
                            <h3 className="mb-3 text-sm font-semibold text-slate-900">
                                Assign Managers
                            </h3>

                            <div className="relative mb-4">
                                <Search
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    size={18}
                                />
                                <input
                                    type="text"
                                    value={managerSearch}
                                    onChange={(event) =>
                                        setManagerSearch(event.target.value)
                                    }
                                    placeholder="Search managers by name, email or ID..."
                                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>

                            <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                                <span>{availableManagers.length} available</span>
                                <span>{selectedManagerIds.length} selected</span>
                            </div>

                            <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                                {availableManagers.length > 0 ? (
                                    availableManagers.map((manager) => {
                                        const managerName = [
                                            manager.first_name || manager.name || '',
                                            manager.last_name || '',
                                        ].filter(Boolean).join(' ').trim();

                                        const managerId = Number(manager.user_id);

                                        return (
                                            <label
                                                key={manager.user_id}
                                                className="flex cursor-pointer items-center gap-3 p-3 transition hover:bg-slate-50"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedManagerIds.includes(managerId)}
                                                    onChange={() => toggleManager(managerId)}
                                                    className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
                                                />

                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                                                    <UserCog size={19} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-900">
                                                        {managerName || manager.email || `Manager #${manager.user_id}`}
                                                    </p>
                                                    <p className="truncate text-xs text-slate-500">
                                                        {manager.email || `User #${manager.user_id}`}
                                                    </p>
                                                </div>
                                            </label>
                                        );
                                    })
                                ) : (
                                    <div className="p-6 text-center">
                                        <Users className="mx-auto mb-2 text-slate-300" size={28} />
                                        <p className="text-sm font-semibold text-slate-800">
                                            No available managers
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Only active MANAGER users in this tenant who are not already assigned will appear here.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleAssignManagers}
                                disabled={
                                    savingManagers ||
                                    selectedManagerIds.length === 0
                                }
                                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save size={17} />
                                {savingManagers
                                    ? 'Assigning Managers...'
                                    : `Assign ${selectedManagerIds.length || ''} ${
                                        selectedManagerIds.length === 1
                                            ? 'Manager'
                                            : 'Managers'
                                    }`}
                            </button>
                        </div>

                        {/* Assigned managers */}
                        <div>
                            <h3 className="mb-3 text-sm font-semibold text-slate-900">
                                Assigned Managers
                            </h3>

                            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                                {teamManagers.length > 0 ? (
                                    teamManagers.map((manager) => {
                                        const managerName = [
                                            manager.first_name || manager.name || '',
                                            manager.last_name || '',
                                        ].filter(Boolean).join(' ').trim();

                                        return (
                                            <div
                                                key={manager.user_id}
                                                className="flex items-center gap-3 p-3"
                                            >
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                                                    <ShieldCheck size={19} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-900">
                                                        {managerName || manager.email || `Manager #${manager.user_id}`}
                                                    </p>
                                                    <p className="truncate text-xs text-slate-500">
                                                        {manager.email || `User #${manager.user_id}`}
                                                    </p>
                                                    <span className="mt-1 inline-flex rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                                                        {manager.role || 'MANAGER'}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveManager(manager)}
                                                    disabled={removingManagerId === manager.user_id}
                                                    title="Remove manager from this team"
                                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <UserMinus size={14} />
                                                    {removingManagerId === manager.user_id
                                                        ? 'Removing...'
                                                        : 'Remove'}
                                                </button>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-8 text-center">
                                        <ShieldCheck className="mx-auto mb-3 text-slate-300" size={32} />
                                        <p className="text-sm font-semibold text-slate-800">
                                            No managers assigned
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Select managers from the left to assign them to this team.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Agents and current team members */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                    {/* Add Agents */}
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                    <UserPlus size={21} />
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-900">
                                        Add Agents
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Select one or more agents to add.
                                    </p>
                                </div>
                            </div>

                            <div className="relative mt-5">
                                <Search
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    size={18}
                                />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search by name, ID or extension..."
                                    className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                                />
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-3">
                                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={
                                            availableAgents.length > 0 &&
                                            availableAgents.every((agent) =>
                                                selectedAgentIds.includes(Number(agent.agent_id))
                                            )
                                        }
                                        onChange={toggleAllVisible}
                                        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                                    />
                                    Select all visible
                                </label>
                                <span className="text-xs text-slate-500">
                                    {selectedAgentIds.length} selected
                                </span>
                            </div>
                        </div>

                        <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
                            {availableAgents.length > 0 ? (
                                availableAgents.map((agent) => (
                                    <label
                                        key={agent.agent_id}
                                        className="flex cursor-pointer items-center gap-3 px-5 py-4 transition hover:bg-slate-50 sm:px-6"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedAgentIds.includes(Number(agent.agent_id))}
                                            onChange={() => toggleAgent(Number(agent.agent_id))}
                                            className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                                        />

                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                                            {agent.first_name?.[0] || ''}
                                            {agent.last_name?.[0] || ''}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                {agent.first_name} {agent.last_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Agent #{agent.agent_id}
                                                {agent.extension_number
                                                    ? ` · Extension ${agent.extension_number}`
                                                    : ''}
                                            </p>
                                        </div>

                                        <span
                                            className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                                agent.is_active
                                                    ? 'bg-green-50 text-green-700'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {agent.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </label>
                                ))
                            ) : (
                                <div className="px-5 py-12 text-center">
                                    <Users className="mx-auto mb-3 text-slate-300" size={32} />
                                    <p className="font-semibold text-slate-800">
                                        No available agents found
                                    </p>
                                    <p className="mt-2 text-sm text-slate-500">
                                        All agents may already belong to this team, or no agents match your search.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="border-t border-slate-200 bg-slate-50 p-5 sm:px-6">
                            <button
                                type="button"
                                onClick={handleAssign}
                                disabled={saving || selectedAgentIds.length === 0}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save size={17} />
                                {saving
                                    ? 'Assigning Agents...'
                                    : `Assign ${selectedAgentIds.length || ''} ${
                                        selectedAgentIds.length === 1
                                            ? 'Agent'
                                            : 'Agents'
                                    }`}
                            </button>
                        </div>
                    </section>

                    {/* Current Members */}
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                                    <Users size={21} />
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-900">
                                        Current Members
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Agents already assigned to this team.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {members.length > 0 ? (
                                members.map((agent) => (
                                    <div
                                        key={agent.agent_id}
                                        className="flex items-center gap-3 px-5 py-4 sm:px-6"
                                    >
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                                            {agent.first_name?.[0] || ''}
                                            {agent.last_name?.[0] || ''}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                {agent.first_name} {agent.last_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Agent #{agent.agent_id}
                                                {agent.extension_number
                                                    ? ` · Extension ${agent.extension_number}`
                                                    : ''}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleRemove(agent)}
                                            disabled={removingId === agent.agent_id}
                                            title="Remove agent from team"
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <UserMinus size={15} />
                                            {removingId === agent.agent_id
                                                ? 'Removing...'
                                                : 'Remove'}
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="px-5 py-12 text-center">
                                    <Users className="mx-auto mb-3 text-slate-300" size={32} />
                                    <p className="font-semibold text-slate-800">
                                        No team members yet
                                    </p>
                                    <p className="mt-2 text-sm text-slate-500">
                                        Select agents on the left and assign them to this team.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="border-t border-slate-200 bg-slate-50 p-5 sm:px-6">
                            <button
                                type="button"
                                onClick={loadData}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                                <RefreshCw size={16} />
                                Refresh Members
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
