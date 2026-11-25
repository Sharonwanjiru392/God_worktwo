
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react';

import api from '../../../services/api';
import { getPortfolios } from '../../../services/portfolioService';
import { getAgents } from '../../../services/agentService';
import { getTeams } from '../../../services/teamService';

import CampaignForm from './components/CampaignForm';

/* ---------- Helpers ---------- */

const unwrapList = (response, key) => {
    const result = response?.data?.data ?? response?.data ?? response;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.[key])) return result[key];
    if (Array.isArray(result?.accounts)) return result.accounts;
    if (Array.isArray(result?.data)) return result.data;

    return [];
};

const getId = (item, field) =>
    Number(item?.[field] ?? item?.id);

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.';

const getErrorDetails = (error) => {
    const response = error?.response?.data;
    const data = response?.data ?? response;

    if (data?.conflicts?.length) {
        return data.conflicts
            .map(
                (item) =>
                    `Account ${item.account_id} belongs to ${item.campaign_name || `campaign ${item.campaign_id}`}.`
            )
            .join(' ');
    }

    if (data?.accounts?.length) {
        return data.accounts
            .map(
                (item) =>
                    `${item.account_number || item.account_id} (Team ${item.team_id || 'unassigned'})`
            )
            .join(', ');
    }

    return '';
};

const initialForm = {
    campaign_name: '',
    description: '',
    priority: 'MEDIUM',
    start_date: '',
    end_date: '',
    recovery_goal: '',
    contact_goal: '',
    promise_to_pay_goal: '',
    collection_rate_goal: '',
};

/* ---------- Campaign Edit ---------- */

export default function CampaignEdit() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [campaign, setCampaign] = useState(null);

    const [portfolios, setPortfolios] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [teams, setTeams] = useState([]);

    const [form, setForm] = useState(initialForm);

    const [selectedPortfolioIds, setSelectedPortfolioIds] = useState([]);
    const [selectedAccountIds, setSelectedAccountIds] = useState([]);
    const [selectedTeamIds, setSelectedTeamIds] = useState([]);

    const [originalAccountIds, setOriginalAccountIds] = useState([]);
    const [conflictingAccountIds, setConflictingAccountIds] = useState([]);

    const [targetSearch, setTargetSearch] = useState('');
    const [agents, setAgents] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState('');

    /* ---------- Load Data ---------- */

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const [
                campaignResponse,
                campaignAccountsResponse,
                portfolioResponse,
                teamResponse,
                allAccountsResponse,
                activeAccountsResponse,
            ] = await Promise.all([
                api.get(`/campaigns/${id}`),
                api.get(`/campaigns/${id}/accounts`),
                getPortfolios(),
                getTeams(),
                api.get('/accounts'),
                api.get('/campaigns/active-account-ids'),
                getAgents(),
            ]);

            const fullCampaign =
                campaignResponse.data?.data ?? campaignResponse.data;

            if (!fullCampaign?.campaign_id) {
                throw new Error('Campaign details could not be found.');
            }

            const assignedAccounts = unwrapList(
                campaignAccountsResponse,
                'accounts'
            );

            const portfolioList = unwrapList(
                portfolioResponse,
                'portfolios'
            );

            const teamList = unwrapList(teamResponse, 'teams');

            const allAccounts = unwrapList(
                allAccountsResponse,
                'accounts'
            );

            const activeAccounts = unwrapList(
                activeAccountsResponse,
                'accounts'
            );

            const assignedIds = assignedAccounts.map(
                (account) => Number(account.account_id)
            );

            const conflictingIds = activeAccounts
                .filter(
                    (account) =>
                        Number(account.campaign_id) !== Number(id)
                )
                .map((account) => Number(account.account_id));

            // Keep assigned accounts even if the general account
            // endpoint does not return them.
            const accountMap = new Map();

            [...allAccounts, ...assignedAccounts].forEach((account) => {
                const accountId = Number(account.account_id);

                if (accountId) {
                    accountMap.set(accountId, account);
                }
            });
            const agentList = unwrapList(await getAgents(), 'agents');
            setAgents(agentList);

            setCampaign(fullCampaign);
            setPortfolios(portfolioList);
            setTeams(teamList);
            setAccounts([...accountMap.values()]);

            setOriginalAccountIds(assignedIds);
            setSelectedAccountIds(assignedIds);
            setConflictingAccountIds([...new Set(conflictingIds)]);

            setSelectedPortfolioIds(
                (fullCampaign.portfolios || []).map((item) =>
                    getId(item, 'portfolio_id')
                )
            );

            setSelectedTeamIds(
                (fullCampaign.teams || []).map((item) =>
                    getId(item, 'team_id')
                )
            );

            setForm({
                campaign_name: fullCampaign.campaign_name || '',
                description: fullCampaign.description || '',
                priority: fullCampaign.priority || 'MEDIUM',
                start_date: fullCampaign.start_date
                    ? String(fullCampaign.start_date).slice(0, 10)
                    : '',
                end_date: fullCampaign.end_date
                    ? String(fullCampaign.end_date).slice(0, 10)
                    : '',
                recovery_goal: fullCampaign.recovery_goal ?? '',
                contact_goal: fullCampaign.contact_goal ?? '',
                promise_to_pay_goal:
                    fullCampaign.promise_to_pay_goal ?? '',
                collection_rate_goal:
                    fullCampaign.collection_rate_goal ?? '',
            });
        } catch (err) {
            console.error('Failed to load campaign:', err);
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    /* ---------- Derived Data ---------- */

    const selectedPortfolios = useMemo(
        () =>
            portfolios.filter((portfolio) =>
                selectedPortfolioIds.includes(
                    getId(portfolio, 'portfolio_id')
                )
            ),
        [portfolios, selectedPortfolioIds]
    );

    const eligibleTeams = useMemo(() => {
        const eligibleIds = new Set();

        selectedPortfolios.forEach((portfolio) => {
            (portfolio.teams || []).forEach((team) => {
                const teamId = getId(team, 'team_id');

                if (teamId) {
                    eligibleIds.add(teamId);
                }
            });
        });

        return teams.filter(
            (team) =>
                team.status === 'ACTIVE' &&
                eligibleIds.has(getId(team, 'team_id'))
        );
    }, [selectedPortfolios, teams]);

const portfolioAccounts = useMemo(() => {
    const selectedPortfolioSet = new Set(
        selectedPortfolioIds.map(Number)
    );

    const selectedTeamSet = new Set(
        selectedTeamIds.map(Number)
    );

    const conflictingSet = new Set(
        conflictingAccountIds.map(Number)
    );

    return accounts.filter((account) => {
        const accountId = Number(account.account_id);
        const portfolioId = Number(account.portfolio_id);
        const teamId = Number(account.team_id);

        // Completely hide accounts in other ACTIVE campaigns.
        if (conflictingSet.has(accountId)) {
            return false;
        }

        return (
            selectedPortfolioSet.has(portfolioId) &&
            (!teamId || selectedTeamSet.has(teamId))
        );
    });
}, [
    accounts,
    selectedPortfolioIds,
    selectedTeamIds,
    conflictingAccountIds,
]);

    const selectedAccounts = useMemo(() => {
        const selectedIds = new Set(
            selectedAccountIds.map(Number)
        );

        return accounts.filter((account) =>
            selectedIds.has(Number(account.account_id))
        );
    }, [accounts, selectedAccountIds]);

    const filteredTargetAccounts = useMemo(() => {
        const query = targetSearch.trim().toLowerCase();

        if (!query) return portfolioAccounts;

        return portfolioAccounts.filter((account) => {
            const name = String(
                account.account_name ||
                account.customer_name ||
                ''
            ).toLowerCase();

            const accountNumber = String(
                account.account_number || ''
            ).toLowerCase();

            return (
                name.includes(query) ||
                accountNumber.includes(query)
            );
        });
    }, [portfolioAccounts, targetSearch]);

    const campaignSummary = useMemo(
        () => ({
            accountCount: selectedAccounts.length,
            totalBalance: selectedAccounts.reduce(
                (total, account) =>
                    total + Number(account.debt_amount || 0),
                0
            ),
        }),
        [selectedAccounts]
    );

    const conflictSet = useMemo(
        () => new Set(conflictingAccountIds.map(Number)),
        [conflictingAccountIds]
    );

    const originalAccountSet = useMemo(
        () => new Set(originalAccountIds.map(Number)),
        [originalAccountIds]
    );

    /* ---------- Selection Handlers ---------- */

    const togglePortfolio = (portfolioId) => {
        const portfolioIdNumber = Number(portfolioId);

        const isSelected = selectedPortfolioIds.includes(
            portfolioIdNumber
        );

        if (isSelected) {
            const affectedAccounts = selectedAccounts.filter(
                (account) =>
                    Number(account.portfolio_id) === portfolioIdNumber
            );

            if (affectedAccounts.length) {
                setError(
                    `Remove the ${affectedAccounts.length} selected account(s) from this portfolio before removing the portfolio.`
                );
                return;
            }
        }

        setError('');

        setSelectedPortfolioIds((current) =>
            isSelected
                ? current.filter(
                    (item) => Number(item) !== portfolioIdNumber
                )
                : [...current, portfolioIdNumber]
        );
    };

    const toggleTeam = (teamId) => {
        const teamIdNumber = Number(teamId);

        const isSelected = selectedTeamIds.includes(teamIdNumber);

        if (isSelected) {
            const affectedAccounts = selectedAccounts.filter(
                (account) =>
                    Number(account.team_id) === teamIdNumber
            );

            if (affectedAccounts.length) {
                setError(
                    `Remove the ${affectedAccounts.length} selected account(s) belonging to this team before removing the team.`
                );
                return;
            }
        }

        setError('');

        setSelectedTeamIds((current) =>
            isSelected
                ? current.filter(
                    (item) => Number(item) !== teamIdNumber
                )
                : [...current, teamIdNumber]
        );
    };

    const toggleAccount = (accountId) => {
        const accountIdNumber = Number(accountId);

        const alreadySelected =
            selectedAccountIds.includes(accountIdNumber);

        if (
            !alreadySelected &&
            conflictSet.has(accountIdNumber)
        ) {
            setError(
                'This account belongs to another ACTIVE campaign. Use Transfer Account instead.'
            );
            return;
        }

        setError('');

        setSelectedAccountIds((current) =>
            current.includes(accountIdNumber)
                ? current.filter(
                    (item) => Number(item) !== accountIdNumber
                )
                : [...current, accountIdNumber]
        );
    };

    const updateSelectedAccountIds = useCallback(
        (nextValue) => {
            setSelectedAccountIds((current) => {
                const proposed =
                    typeof nextValue === 'function'
                        ? nextValue(current)
                        : nextValue;

                if (!Array.isArray(proposed)) return current;

                return [
                    ...new Set(
                        proposed
                            .map(Number)
                            .filter(
                                (accountId) =>
                                    Number.isInteger(accountId) &&
                                    accountId > 0 &&
                                    (
                                        !conflictSet.has(accountId) ||
                                        originalAccountSet.has(accountId)
                                    )
                            )
                    ),
                ];
            });
        },
        [conflictSet, originalAccountSet]
    );

    /* ---------- Save Campaign ---------- */

const handleAssignAccount = async (accountId, teamId, agentId) => {
    try {
        setError('');

        const selectedTeamId = Number(teamId);
        const selectedAgentId = Number(agentId);

        if (!selectedTeamIds.includes(selectedTeamId)) {
            setError('Select the responsible team for this campaign first.');
            return false;
        }

        const response = await api.patch(
            `/accounts/${accountId}/assign-agent`,
            {
                team_id: selectedTeamId,
                agent_id: selectedAgentId,
            }
        );

        const updatedAccount = response.data?.data;

        setAccounts((previous) =>
            previous.map((account) =>
                Number(account.account_id) === Number(accountId)
                    ? {
                          ...account,
                          ...(updatedAccount || {}),
                          team_id: selectedTeamId,
                          assigned_agent_id: selectedAgentId,
                      }
                    : account
            )
        );

        return true;
    } catch (err) {
        console.error('Account assignment failed:', err);
        setError(getErrorMessage(err));
        return false;
    }
};


    const handleSubmit = async (values) => {
        setError('');

        if (!values.campaign_name?.trim()) {
            setError('Campaign name is required.');
            return;
        }

        if (!selectedPortfolioIds.length) {
            setError('Select at least one portfolio.');
            return;
        }

        if (!selectedTeamIds.length) {
            setError('Select at least one campaign team.');
            return;
        }

        if (!selectedAccountIds.length) {
            setError('Select at least one account.');
            return;
        }

        if (selectedAccounts.length !== selectedAccountIds.length) {
            setError(
                'Some selected accounts could not be loaded. Refresh and try again.'
            );
            return;
        }

        const selectedPortfolioSet = new Set(
            selectedPortfolioIds.map(Number)
        );

        const selectedTeamSet = new Set(
            selectedTeamIds.map(Number)
        );

        const invalidAccounts = selectedAccounts.filter(
            (account) =>
                !selectedPortfolioSet.has(
                    Number(account.portfolio_id)
                ) ||
                (
                    account.team_id &&
                    !selectedTeamSet.has(Number(account.team_id))
                )
        );

        if (invalidAccounts.length) {
            setError(
                'Some selected accounts do not match the selected portfolios or responsible teams.'
            );
            return;
        }

        const conflictingSelections = selectedAccountIds.filter(
            (accountId) =>
                conflictSet.has(Number(accountId)) &&
                !originalAccountSet.has(Number(accountId))
        );

        if (conflictingSelections.length) {
            setError(
                'Some accounts belong to another ACTIVE campaign. Use Transfer Account instead.'
            );
            return;
        }

        const sortedSelected = [...selectedAccountIds]
            .map(Number)
            .sort((a, b) => a - b);

        const sortedOriginal = [...originalAccountIds]
            .map(Number)
            .sort((a, b) => a - b);

        const accountsChanged =
            JSON.stringify(sortedSelected) !==
            JSON.stringify(sortedOriginal);

        const terminalCampaign = [
            'COMPLETED',
            'CANCELLED',
        ].includes(campaign?.status);

        if (terminalCampaign && accountsChanged) {
            setError(
                'Accounts cannot be changed in a completed or cancelled campaign.'
            );
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                campaign_name: values.campaign_name.trim(),
                description: values.description || '',
                priority: values.priority,
                start_date: values.start_date || null,
                end_date: values.end_date || null,
                collection_rate_goal: Number(
                    values.collection_rate_goal || 0
                ),
                team_ids: selectedTeamIds,
                portfolio_ids: selectedPortfolioIds,
                account_ids: selectedAccountIds,
            };

            // All changes must be validated and saved in one
            // backend transaction.
            await api.patch(
                `/campaigns/${id}/configuration`,
                payload
            );

            navigate(`/campaigns/${id}`);
        } catch (err) {
            console.error('Campaign update failed:', err);

            const message = getErrorMessage(err);
            const details = getErrorDetails(err);

            setError(
                details ? `${message} ${details}` : message
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ---------- Loading ---------- */

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="text-center">
                    <Loader2
                        size={32}
                        className="mx-auto animate-spin text-blue-600"
                    />
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        Loading campaign details...
                    </p>
                </div>
            </div>
        );
    }

    if (!campaign) {
        return (
            <div className="mx-auto max-w-3xl p-6">
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30">
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                        <AlertCircle size={20} />
                        <h2 className="font-semibold">
                            Unable to load campaign
                        </h2>
                    </div>

                    <p className="mt-2 text-sm text-red-700 dark:text-red-300">
                        {error || 'Campaign not found.'}
                    </p>

                    <div className="mt-4 flex gap-2">
                        <button
                            type="button"
                            onClick={loadData}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                        >
                            Try again
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                        >
                            Go back
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /* ---------- Render ---------- */

    return (
        <div className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
            <button
                type="button"
                onClick={() => navigate(`/campaigns/${id}`)}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
            >
                <ArrowLeft size={17} />
                Back to campaign
            </button>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                    <AlertCircle
                        size={18}
                        className="mt-0.5 shrink-0"
                    />
                    <p>{error}</p>
                </div>
            )}

            <CampaignForm
                initialForm={form}
                editingCampaign={campaign}
                portfolios={portfolios}
                selectedPortfolioIds={selectedPortfolioIds}
                togglePortfolio={togglePortfolio}
                selectedPortfolios={selectedPortfolios}
                portfolioAccounts={portfolioAccounts}
                filteredTargetAccounts={filteredTargetAccounts}
                selectedAccountIds={selectedAccountIds}
                setSelectedAccountIds={updateSelectedAccountIds}
                toggleAccount={toggleAccount}
                targetSearch={targetSearch}
                setTargetSearch={setTargetSearch}
                loadingTargets={false}
                eligibleTeams={eligibleTeams}
                selectedTeamIds={selectedTeamIds}
                toggleTeam={toggleTeam}
                campaignSummary={campaignSummary}
                conflictingAccountIds={conflictingAccountIds}
                onSubmit={handleSubmit}
                onCancel={() => navigate(`/campaigns/${id}`)}
                submitting={submitting}
                agents={agents}
                onAssignAccount={handleAssignAccount}
            />
        </div>
    );
}
