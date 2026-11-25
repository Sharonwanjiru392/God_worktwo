import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    FolderOpen,
    Building2,
    Users,
    Save,
    AlertCircle,
    LoaderCircle,
    CheckCircle2
} from 'lucide-react';

import { getClients } from '../../../services/clientService';
import { getTeams } from '../../../services/teamService';
import {
    createPortfolio,
    assignTeamsToPortfolio
} from '../../../services/portfolioService';

const CreatePortfolio = () => {
    const navigate = useNavigate();

    const [clients, setClients] = useState([]);
    const [teams, setTeams] = useState([]);

    const [portfolioName, setPortfolioName] = useState('');
    const [clientId, setClientId] = useState('');
    const [selectedTeamIds, setSelectedTeamIds] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadData = async () => {
            try {
                const [clientResponse, teamResponse] = await Promise.all([
                    getClients(),
                    getTeams()
                ]);

                const clientData = Array.isArray(clientResponse)
                    ? clientResponse
                    : clientResponse?.data;

                const teamData = Array.isArray(teamResponse)
                    ? teamResponse
                    : teamResponse?.data;

                if (!Array.isArray(clientData)) {
                    throw new Error('Could not retrieve clients.');
                }

                if (!Array.isArray(teamData)) {
                    throw new Error('Could not retrieve teams.');
                }

                setClients(
                    clientData.filter(client => client.status === 'ACTIVE')
                );

                setTeams(
                    teamData.filter(team => team.status === 'ACTIVE')
                );
            } catch (err) {
                console.error('Portfolio form loading error:', err);

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load portfolio information.'
                );
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const toggleTeam = (teamId) => {
        setSelectedTeamIds(previous =>
            previous.includes(Number(teamId))
                ? previous.filter(id => id !== Number(teamId))
                : [...previous, Number(teamId)]
        );
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        if (!portfolioName.trim()) {
            setError('Please enter a portfolio name.');
            return;
        }

        if (!clientId) {
            setError('Please select a client.');
            return;
        }

        if (selectedTeamIds.length === 0) {
            setError('Please select at least one team.');
            return;
        }

        setSaving(true);

        try {
            // 1. Create portfolio
            const portfolioResponse = await createPortfolio({
                portfolio_name: portfolioName.trim(),
                client_id: Number(clientId)
            });

            if (
                portfolioResponse?.success === false ||
                !portfolioResponse?.data
            ) {
                throw new Error(
                    portfolioResponse?.message ||
                    'Portfolio creation failed.'
                );
            }

            const portfolioId =
                portfolioResponse.data.portfolio_id;

            if (!portfolioId) {
                throw new Error(
                    'Portfolio was created, but its ID was not returned.'
                );
            }

            // 2. Assign selected teams
            try {
                const teamResponse = await assignTeamsToPortfolio(
                    portfolioId,
                    selectedTeamIds
                );

                if (teamResponse?.success === false) {
                    throw new Error(
                        teamResponse.message ||
                        'Team assignment failed.'
                    );
                }
            } catch (assignmentError) {
                console.error(
                    'Portfolio team assignment error:',
                    assignmentError
                );

                throw new Error(
                    `Portfolio was created, but team assignment failed: ${
                        assignmentError.response?.data?.message ||
                        assignmentError.message
                    }. Open the portfolio and assign its teams before uploading accounts.`
                );
            }

            navigate('/portfolios', {
                state: {
                    successMessage:
                        'Portfolio created and teams assigned successfully.'
                }
            });
        } catch (err) {
            console.error('Create portfolio error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Failed to create portfolio.'
            );
        } finally {
            setSaving(false);
        }
    };

    const inputStyle =
        'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

    const mutedText = 'text-slate-500 dark:text-slate-400';

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">

            {/* Header */}
            <div>
                <div className={`mb-2 flex items-center gap-2 text-sm ${mutedText}`}>
                    <FolderOpen size={16} />
                    <span>Client Operations</span>
                    <span>/</span>

                    <Link
                        to="/portfolios"
                        className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                        Portfolios
                    </Link>

                    <span>/</span>
                    <span>Create</span>
                </div>

                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Create Portfolio
                </h1>

                <p className={`mt-1 text-sm ${mutedText}`}>
                    Create a portfolio, select its client and assign collection teams.
                </p>
            </div>

            {/* Back button */}
            <Link
                to="/portfolios"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
                <ArrowLeft size={17} />
                Back to Portfolios
            </Link>

            {/* Error */}
            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    <p className="flex-1">{error}</p>
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <LoaderCircle size={20} className="animate-spin" />
                    Loading clients and teams...
                </div>
            ) : (
                <div className="mx-auto max-w-3xl">
                    <form
                        onSubmit={handleSubmit}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="border-b border-slate-200 px-5 py-5 dark:border-slate-800 sm:px-7">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                                    <FolderOpen size={23} />
                                </div>

                                <div>
                                    <h2 className="font-semibold">
                                        Portfolio Information
                                    </h2>

                                    <p className={`mt-1 text-sm ${mutedText}`}>
                                        Enter portfolio details and select its collection teams.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 p-5 sm:p-7">

                            {/* Portfolio name */}
                            <div>
                                <label
                                    htmlFor="portfolio_name"
                                    className="text-sm font-semibold"
                                >
                                    Portfolio Name <span className="text-red-500">*</span>
                                </label>

                                <input
                                    id="portfolio_name"
                                    type="text"
                                    value={portfolioName}
                                    onChange={event =>
                                        setPortfolioName(event.target.value)
                                    }
                                    placeholder="e.g. KCB Personal Loans Portfolio"
                                    maxLength={150}
                                    required
                                    className={inputStyle}
                                />
                            </div>

                            {/* Client */}
                            <div>
                                <label
                                    htmlFor="client_id"
                                    className="text-sm font-semibold"
                                >
                                    Client <span className="text-red-500">*</span>
                                </label>

                                <div className="relative">
                                    <Building2
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <select
                                        id="client_id"
                                        value={clientId}
                                        onChange={event =>
                                            setClientId(event.target.value)
                                        }
                                        required
                                        disabled={clients.length === 0}
                                        className={`${inputStyle} pl-10`}
                                    >
                                        <option value="">
                                            {clients.length === 0
                                                ? 'No active clients available'
                                                : 'Select a client'}
                                        </option>

                                        {clients.map(client => (
                                            <option
                                                key={client.client_id}
                                                value={client.client_id}
                                            >
                                                {client.client_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <p className={`mt-2 text-xs ${mutedText}`}>
                                    Only active clients can receive new portfolios.
                                </p>
                            </div>

                            {/* Teams */}
                            <div>
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <div>
                                        <label className="text-sm font-semibold">
                                            Collection Teams <span className="text-red-500">*</span>
                                        </label>

                                        <p className={`mt-1 text-xs ${mutedText}`}>
                                            Select the teams allowed to work on this portfolio.
                                        </p>
                                    </div>

                                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                                        {selectedTeamIds.length} selected
                                    </span>
                                </div>

                                {teams.length === 0 ? (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                                        No active teams available. Create or activate a team before creating this portfolio.
                                    </div>
                                ) : (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {teams.map(team => {
                                            const selected =
                                                selectedTeamIds.includes(
                                                    Number(team.team_id)
                                                );

                                            return (
                                                <label
                                                    key={team.team_id}
                                                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                                                        selected
                                                            ? 'border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30'
                                                            : 'border-slate-200 hover:border-blue-300 dark:border-slate-700 dark:hover:border-slate-600'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selected}
                                                        onChange={() =>
                                                            toggleTeam(team.team_id)
                                                        }
                                                        className="mt-1 h-4 w-4 accent-blue-600"
                                                    />

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <Users
                                                                size={17}
                                                                className="shrink-0 text-blue-500"
                                                            />

                                                            <span className="text-sm font-semibold">
                                                                {team.team_name}
                                                            </span>
                                                        </div>

                                                        {team.description && (
                                                            <p className={`mt-1 text-xs ${mutedText}`}>
                                                                {team.description}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {selected && (
                                                        <CheckCircle2
                                                            size={18}
                                                            className="shrink-0 text-blue-600"
                                                        />
                                                    )}
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Initial status */}
                            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                                <div className="flex items-start gap-3">
                                    <div className="rounded-lg bg-white p-2 text-blue-600 dark:bg-slate-900 dark:text-blue-400">
                                        <FolderOpen size={19} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-semibold">
                                            Initial Portfolio Status
                                        </p>

                                        <span className="mt-2 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            DRAFT
                                        </span>

                                        <p className={`mt-2 text-xs ${mutedText}`}>
                                            New portfolios start as drafts. You can update their status from the portfolios list.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/50 sm:flex-row sm:justify-end sm:px-7">
                            <Link
                                to="/portfolios"
                                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                Cancel
                            </Link>

                            <button
                                type="submit"
                                disabled={
                                    saving ||
                                    clients.length === 0 ||
                                    teams.length === 0
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <LoaderCircle size={17} className="animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Save size={17} />
                                        Create Portfolio
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default CreatePortfolio;
