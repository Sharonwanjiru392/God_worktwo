import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Users,
    UserRound,
    Crown,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    CalendarDays,
    ShieldCheck,
} from 'lucide-react';
import { getTeamById } from '../../../services/teamService';

export default function ViewTeam() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [team, setTeam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadTeam = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getTeamById(id);

            if (response?.success === false) {
                throw new Error(response.message || 'Could not load team details.');
            }

            setTeam(response?.data || null);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Could not load team details.'
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadTeam();
    }, [loadTeam]);

    const formatDate = (date) => {
        if (!date) return 'Not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available';
        }

        return parsedDate.toLocaleDateString('en-KE', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center bg-slate-50">
                <div className="text-center">
                    <RefreshCw className="mx-auto mb-3 animate-spin text-blue-700" size={30} />
                    <p className="text-sm text-slate-500">Loading team details...</p>
                </div>
            </div>
        );
    }

    if (error || !team) {
        return (
            <div className="min-h-screen bg-slate-50 p-5 sm:p-8">
                <div className="mx-auto max-w-4xl">
                    <Link
                        to="/teams"
                        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
                    >
                        <ArrowLeft size={18} />
                        Back to Teams
                    </Link>

                    <div className="rounded-2xl border border-red-200 bg-white p-6">
                        <AlertCircle className="mb-3 text-red-600" size={28} />
                        <h1 className="text-lg font-bold text-slate-900">
                            Unable to load team
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            {error || 'The requested team could not be found.'}
                        </p>

                        <button
                            onClick={loadTeam}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const members = Array.isArray(team.members) ? team.members : [];
    const legacyAgents = Array.isArray(team.agents) ? team.agents : [];
    const memberCount = members.length || legacyAgents.length;
    const leader = team.teamLeader;

    return (
        <div className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <Link
                        to="/teams"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
                    >
                        <ArrowLeft size={18} />
                        Back to Teams
                    </Link>

                    <div className="flex flex-wrap gap-3">
    <button
        type="button"
        onClick={() => navigate(`/teams/${team.team_id}/members`)}
        className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
    >
        <Users size={17} />
        Manage Members
    </button>

    <Link
        to={`/teams/${team.team_id}/edit`}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
    >
        Edit Team
    </Link>
</div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="bg-gradient-to-r from-slate-900 to-blue-900 px-5 py-7 text-white sm:px-8 sm:py-9">
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-4">
                                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                                    <Users size={29} />
                                </div>

                                <div>
                                    <p className="mb-1 text-sm text-blue-200">
                                        Team Details
                                    </p>
                                    <h1 className="text-2xl font-bold sm:text-3xl">
                                        {team.team_name}
                                    </h1>
                                    <p className="mt-2 max-w-2xl text-sm text-slate-300">
                                        {team.description || 'No description provided.'}
                                    </p>
                                </div>
                            </div>

                            <span
                                className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                    team.status === 'ACTIVE'
                                        ? 'bg-green-400/15 text-green-200 ring-1 ring-green-300/30'
                                        : 'bg-slate-400/15 text-slate-200 ring-1 ring-slate-300/30'
                                }`}
                            >
                                <span
                                    className={`h-2 w-2 rounded-full ${
                                        team.status === 'ACTIVE'
                                            ? 'bg-green-300'
                                            : 'bg-slate-300'
                                    }`}
                                />
                                {team.status}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-b border-slate-200 p-5 sm:grid-cols-3 sm:p-7">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                                <Users size={21} />
                            </div>
                            <p className="text-sm text-slate-500">Team Members</p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {memberCount}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                                <Crown size={21} />
                            </div>
                            <p className="text-sm text-slate-500">Team Leader</p>
                            <p className="mt-1 truncate text-lg font-bold text-slate-900">
                                {leader?.email || 'Not assigned'}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                                <CalendarDays size={21} />
                            </div>
                            <p className="text-sm text-slate-500">Date Created</p>
                            <p className="mt-1 text-lg font-bold text-slate-900">
                                {formatDate(team.createdAt)}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-3">
                        <section className="lg:col-span-2">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Assigned Agents
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Agents currently assigned to this team.
                                    </p>
                                </div>

                                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
                                    {memberCount} {memberCount === 1 ? 'member' : 'members'}
                                </span>
                            </div>

                            {members.length > 0 ? (
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full min-w-[460px] text-left text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold">Agent</th>
                                                <th className="px-4 py-3 font-semibold">Extension</th>
                                                <th className="px-4 py-3 font-semibold">Status</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">
                                            {members.map((agent) => (
                                                <tr key={agent.agent_id} className="hover:bg-slate-50">
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                                                                {(agent.first_name?.[0] || '')}
                                                                {(agent.last_name?.[0] || '')}
                                                            </div>
                                                            <div>
                                                                <p className="font-semibold text-slate-900">
                                                                    {agent.first_name} {agent.last_name}
                                                                </p>
                                                                <p className="mt-1 text-xs text-slate-500">
                                                                    Agent #{agent.agent_id}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-4 text-slate-600">
                                                        {agent.extension_number || '—'}
                                                    </td>

                                                    <td className="px-4 py-4">
                                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                            agent.is_active
                                                                ? 'bg-green-50 text-green-700'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}>
                                                            {agent.is_active ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                                    <UserRound className="mx-auto mb-3 text-slate-400" size={32} />
                                    <h3 className="font-semibold text-slate-800">
                                        No agents assigned
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-500">
                                        This team doesn't have any members yet.
                                    </p>
                                </div>
                            )}
                        </section>

                        <aside className="space-y-5">
                            <section className="rounded-xl border border-slate-200 p-5">
                                <div className="mb-4 flex items-center gap-2">
                                    <Crown className="text-amber-600" size={20} />
                                    <h2 className="font-bold text-slate-900">
                                        Team Leader
                                    </h2>
                                </div>

                                {leader ? (
                                    <div>
                                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                                            <UserRound size={23} />
                                        </div>
                                        <p className="break-words font-semibold text-slate-900">
                                            {leader.email}
                                        </p>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {leader.role?.replaceAll('_', ' ')}
                                        </p>

                                        <div className="mt-4 flex flex-wrap gap-2">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                                <CheckCircle size={13} />
                                                {leader.status}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                                                <ShieldCheck size={13} />
                                                Team Leader
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-500">
                                        No team leader has been assigned.
                                    </p>
                                )}
                            </section>

                            <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                                <h2 className="font-bold text-slate-900">
                                    Team Information
                                </h2>

                                <dl className="mt-4 space-y-4 text-sm">
                                    <div>
                                        <dt className="text-slate-500">Team ID</dt>
                                        <dd className="mt-1 font-semibold text-slate-800">
                                            #{team.team_id}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-slate-500">Status</dt>
                                        <dd className="mt-1 font-semibold text-slate-800">
                                            {team.status}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-slate-500">Last Updated</dt>
                                        <dd className="mt-1 font-semibold text-slate-800">
                                            {formatDate(team.updatedAt)}
                                        </dd>
                                    </div>
                                </dl>
                            </section>
                        </aside>
                    </div>
                </div>
            </div>
        </div>
    );
}