import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertCircle,
    CheckCircle2,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    X,
} from 'lucide-react';

import api from '../../../services/api';
import {
    getCampaigns,
    createCampaign,
    updateCampaign,
    deleteCampaign,
} from '../../../services/campaignService';
import { getPortfolios } from '../../../services/portfolioService';
import { getTeams } from '../../../services/teamService';
import { getAgents } from '../../../services/agentService';

import CampaignForm from './components/CampaignForm';
import CampaignStats from './components/CampaignStats';
import CampaignTable from './components/CampaignTable';

/* ---------- helpers ---------- */

const unwrap = (response, key) => {
    const result = response?.data ?? response;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.[key])) return result[key];
    if (Array.isArray(result?.data)) return result.data;

    return [];
};

const getId = (item, field) => Number(item?.[field] ?? item?.id);

const unwrapObject = (response) => {
    const outer = response?.data ?? response;
    return outer?.data ?? outer;
};

const errorMessage = (error, fallback) =>
    error?.response?.data?.message || error?.message || fallback;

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

const STATUS_TABS = [
    { value: 'ALL', label: 'All' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'PAUSED', label: 'Paused' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' },
];

/* ---------- small UI pieces ---------- */

const Toasts = ({ toasts, onDismiss }) => (
    <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
        {toasts.map((toast) => {
            const isError = toast.type === 'error';
            const Icon = isError ? AlertCircle : CheckCircle2;

            return (
                <div
                    key={toast.id}
                    role={isError ? 'alert' : 'status'}
                    className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                    <Icon
                        size={18}
                        className={`mt-0.5 shrink-0 ${
                            isError
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-green-600 dark:text-green-400'
                        }`}
                    />
                    <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">
                        {toast.message}
                    </p>
                    <button
                        type="button"
                        onClick={() => onDismiss(toast.id)}
                        aria-label="Dismiss"
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                        <X size={16} />
                    </button>
                </div>
            );
        })}
    </div>
);

const ConfirmDelete = ({ campaign, busy, onConfirm, onCancel }) => {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [busy, onCancel]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
            onClick={() => !busy && onCancel()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
            >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                    <Trash2 size={20} />
                </div>

                <h2
                    id="delete-title"
                    className="mt-4 text-lg font-semibold text-slate-900 dark:text-white"
                >
                    Delete this campaign?
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-900 dark:text-slate-200">
                        {campaign.campaign_name}
                    </span>{' '}
                    will be removed. Accounts in it stay in their portfolios, but
                    the campaign&apos;s targets and history can&apos;t be recovered.
                </p>

                <div className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        Keep campaign
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                        {busy && <RefreshCw size={14} className="animate-spin" />}
                        {busy ? 'Deleting...' : 'Delete campaign'}
                    </button>
                </div>
            </div>
        </div>
    );
};

/* ---------- page ---------- */

const Campaigns = () => {
    const navigate = useNavigate();

    const [campaigns, setCampaigns] = useState([]);
    const [portfolios, setPortfolios] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [teams, setTeams] = useState([]);
    const [agents, setAgents] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [loadingTargets, setLoadingTargets] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [activeCampaignAccounts, setActiveCampaignAccounts] = useState([]);
    const [accountAvailabilityStatus, setAccountAvailabilityStatus] = useState('loading');

    const [showForm, setShowForm] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState(null);
    // Separate ID prevents a malformed API response from turning Edit into Create.
    const [editingCampaignId, setEditingCampaignId] = useState(null);
    const savingRef = useRef(false);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [targetSearch, setTargetSearch] = useState('');

    const [form, setForm] = useState(initialForm);

    const [selectedPortfolioIds, setSelectedPortfolioIds] = useState([]);
    const [selectedAccountIds, setSelectedAccountIds] = useState([]);
    const [selectedTeamIds, setSelectedTeamIds] = useState([]);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    /* ---- toasts ---- */
    const [toasts, setToasts] = useState([]);
    const toastId = useRef(0);

    const dismissToast = useCallback(
        (id) => setToasts((prev) => prev.filter((t) => t.id !== id)),
        []
    );

    const notify = useCallback(
        (type, message) => {
            const id = ++toastId.current;
            setToasts((prev) => [...prev, { id, type, message }]);
            setTimeout(() => dismissToast(id), type === 'error' ? 6000 : 4000);
        },
        [dismissToast]
    );

    /* ---- data loading ---- */

    const loadCampaigns = useCallback(async () => {
        try {
            const response = await getCampaigns();
            setCampaigns(unwrap(response, 'campaigns'));
            setLoadError('');
        } catch (error) {
            console.error('Failed to load campaigns:', error);
            setLoadError(errorMessage(error, 'Failed to load campaigns.'));
        }
    }, []);

    const loadTargets = useCallback(async () => {
        setLoadingTargets(true);
        setAccountAvailabilityStatus('loading');

        const requests = [
    {
        name: 'PORTFOLIOS',
        request: getPortfolios,
        set: (r) => setPortfolios(unwrap(r, 'portfolios')),
    },
    {
        name: 'ACCOUNTS',
        request: () => api.get('/accounts'),
        set: (r) => setAccounts(unwrap(r, 'accounts')),
    },
    {
        name: 'TEAMS',
        request: getTeams,
        set: (r) => setTeams(unwrap(r, 'teams')),
    },
{
    name: 'ACTIVE_CAMPAIGN_ACCOUNTS',
    request: () => api.get('/campaigns/active-account-ids'),

    set: (response) => {
        const result = response.data?.data?.accounts;

        if (!Array.isArray(result)) {
            setAccountAvailabilityStatus('error');
            setActiveCampaignAccounts([]);
            return;
        }

        setActiveCampaignAccounts(result);
        setAccountAvailabilityStatus('success');
    },
},
    {
    name: 'AGENTS',
    request: getAgents,
    set: (r) => setAgents(unwrap(r, 'agents')),
},
];
        try {
            const results = await Promise.allSettled(
                requests.map((item) => item.request())
            );

            results.forEach((result, index) => {
                const { name, set } = requests[index];

                if (result.status === 'rejected') {
                    console.error(
                        `Failed to load ${name}:`,
                        result.reason?.response?.data ||
                            result.reason?.message ||
                            result.reason
                    );
                    return;
                }
                if (name === 'ACTIVE_CAMPAIGN_ACCOUNTS') {
                    setAccountAvailabilityStatus('error');
                    setActiveCampaignAccounts([]);
                }

                set(result.value);
            });
        } finally {
            setLoadingTargets(false);
        }
    }, []);

    const loadPage = useCallback(async () => {
        setLoading(true);
        await Promise.all([loadCampaigns(), loadTargets()]);
        setLoading(false);
    }, [loadCampaigns, loadTargets]);

    useEffect(() => {
        loadPage();
    }, [loadPage]);

    /* ---- derived form data ---- */

    const selectedPortfolios = useMemo(
        () =>
            portfolios.filter((portfolio) =>
                selectedPortfolioIds.includes(getId(portfolio, 'portfolio_id'))
            ),
        [portfolios, selectedPortfolioIds]
    );

const portfolioAccounts = useMemo(() => {
    const selectedTeams = new Set(selectedTeamIds.map(Number));

    const currentCampaignId = Number(editingCampaign?.campaign_id);

    const occupiedAccountIds = new Set(
        activeCampaignAccounts
            .filter(
                (assignment) =>
                    Number(assignment.campaign_id) !== currentCampaignId
            )
            .map((assignment) => Number(assignment.account_id))
    );

    return accounts.filter((account) => {
        const accountId = Number(account.account_id);
        const portfolioId = Number(account.portfolio_id);
        const teamId = Number(account.team_id);

        const belongsToSelectedPortfolio =
            selectedPortfolioIds.includes(portfolioId);

        const belongsToSelectedTeam =
            !teamId || selectedTeams.has(teamId);

        const isAvailable =
            !occupiedAccountIds.has(accountId);

        return (
            belongsToSelectedPortfolio &&
            belongsToSelectedTeam &&
            isAvailable
        );
    });
}, [
    accounts,
    selectedPortfolioIds,
    selectedTeamIds,
    activeCampaignAccounts,
    editingCampaign
]);
    const selectedAccounts = useMemo(
        () =>
            portfolioAccounts.filter((account) =>
                selectedAccountIds.includes(Number(account.account_id))
            ),
        [portfolioAccounts, selectedAccountIds]
    );

    const filteredTargetAccounts = useMemo(() => {
        const query = targetSearch.trim().toLowerCase();
        if (!query) return portfolioAccounts;

        return portfolioAccounts.filter(
            (account) =>
                String(account.account_name || account.customer_name || '')
                    .toLowerCase()
                    .includes(query) ||
                String(account.account_number || '')
                    .toLowerCase()
                    .includes(query)
        );
    }, [portfolioAccounts, targetSearch]);

const eligibleTeams = useMemo(() => {
  const portfolioTeamIds = new Set();

  selectedPortfolios.forEach((portfolio) => {
    (portfolio.teams || []).forEach((team) => {
      const teamId = Number(team.team_id ?? team.id);

      if (team.status === 'ACTIVE' && teamId) {
        portfolioTeamIds.add(teamId);
      }
    });
  });

  return teams.filter((team) => {
    const teamId = Number(team.team_id ?? team.id);

    return (
      team.status === 'ACTIVE' &&
      portfolioTeamIds.has(teamId)
    );
  });
}, [selectedPortfolios, teams]);


    const campaignSummary = useMemo(
        () => ({
            accountCount: selectedAccounts.length,
            totalBalance: selectedAccounts.reduce(
                (total, account) => total + Number(account.debt_amount || 0),
                0
            ),
        }),
        [selectedAccounts]
    );

    /* ---- form handlers ---- */

    const resetForm = () => {
        setForm(initialForm);
        setSelectedPortfolioIds([]);
        setSelectedAccountIds([]);
        setSelectedTeamIds([]);
        setTargetSearch('');
        setEditingCampaign(null);
        setEditingCampaignId(null);
    };

    const openCreateForm = () => {
        resetForm();
        setShowForm(true);
    };

    // Fixed: the old version called setSelectedAccountIds inside the
    // setSelectedPortfolioIds updater, which is a side effect React may run twice.
    const togglePortfolio = (portfolioId) => {
        const next = selectedPortfolioIds.includes(portfolioId)
            ? selectedPortfolioIds.filter((id) => id !== portfolioId)
            : [...selectedPortfolioIds, portfolioId];

        const allowedAccountIds = new Set(
            accounts
                .filter((account) => next.includes(Number(account.portfolio_id)))
                .map((account) => Number(account.account_id))
        );

        setSelectedPortfolioIds(next);
        setSelectedAccountIds((current) =>
            current.filter((id) => allowedAccountIds.has(id))
        );
    };

    const toggleIn = (setter) => (id) =>
        setter((previous) =>
            previous.includes(id)
                ? previous.filter((item) => item !== id)
                : [...previous, id]
        );

const toggleAccount = (accountId) => {
    if (accountAvailabilityStatus !== 'success') {
        notify(
            'error',
            'Account availability is not verified. Please refresh and try again.'
        );
        return;
    }

    const id = Number(accountId);

    const currentCampaignId = Number(editingCampaign?.campaign_id);

    const unavailable = activeCampaignAccounts.some(
        (assignment) =>
            Number(assignment.account_id) === id &&
            Number(assignment.campaign_id) !== currentCampaignId
    );

    if (unavailable) {
        notify(
            'error',
            'This account already belongs to another ACTIVE campaign.'
        );
        return;
    }

    setSelectedAccountIds((previous) =>
        previous.includes(id)
            ? previous.filter((item) => item !== id)
            : [...previous, id]
    );
};

const assignAccount = async (accountId, teamId, agentId) => {
    try {
        const response = await api.patch(
            `/accounts/${accountId}/assign-agent`,
            {
                team_id: Number(teamId),
                agent_id: Number(agentId),
            }
        );

        const updatedAccount =
            response.data?.data?.account ??
            response.data?.account ??
            response.data?.data;

        if (updatedAccount?.account_id) {
            setAccounts((previous) =>
                previous.map((account) =>
                    Number(account.account_id) === Number(accountId)
                        ? { ...account, ...updatedAccount }
                        : account
                )
            );
        } else {
            const accountsResponse = await api.get('/accounts');
            setAccounts(unwrap(accountsResponse, 'accounts'));
        }

        notify('success', 'Account assigned successfully.');
        return true;
    } catch (error) {
        notify(
            'error',
            errorMessage(error, 'Failed to assign account.')
        );
        return false;
    }
};

const toggleTeam = (teamId) => {
    const id = Number(teamId);

    const nextTeamIds = selectedTeamIds.includes(id)
        ? selectedTeamIds.filter((item) => Number(item) !== id)
        : [...selectedTeamIds.map(Number), id];

    setSelectedTeamIds(nextTeamIds);

    // Remove selected accounts that no longer belong to the selected teams.
    // Keep accounts without a responsible team visible and selected.
    setSelectedAccountIds((current) =>
        current.filter((accountId) => {
            const account = accounts.find(
                (item) => Number(item.account_id) === Number(accountId)
            );

            if (!account) return false;

            const accountTeamId = Number(account.team_id);

            return !accountTeamId || nextTeamIds.includes(accountTeamId);
        })
    );
};

    const openEditForm = async (campaign) => {
        const campaignId = Number(campaign?.campaign_id);

        if (!Number.isInteger(campaignId) || campaignId <= 0) {
            notify('error', 'Cannot edit this campaign: invalid campaign ID.');
            return;
        }

        try {
            setLoadingTargets(true);
            

            const [campaignResponse, accountResponse] = await Promise.all([
                api.get(`/campaigns/${campaignId}`),
                api.get(`/campaigns/${campaignId}/accounts`),
            ]);

            const fullCampaign = unwrapObject(campaignResponse);
            if (!fullCampaign || typeof fullCampaign !== 'object' || Array.isArray(fullCampaign)) {
                throw new Error('Campaign details could not be loaded.');
            }

            const returnedId = Number(fullCampaign.campaign_id ?? campaignId);
            if (returnedId !== campaignId) {
                throw new Error('Campaign ID mismatch. Editing has been cancelled.');
            }

            const accountData = unwrapObject(accountResponse);
            const assignedAccounts = Array.isArray(accountData)
                ? accountData
                : Array.isArray(accountData?.accounts)
                    ? accountData.accounts
                    : [];

            setEditingCampaign({ ...fullCampaign, campaign_id: campaignId });
            setEditingCampaignId(campaignId);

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
                promise_to_pay_goal: fullCampaign.promise_to_pay_goal ?? '',
                collection_rate_goal: fullCampaign.collection_rate_goal ?? '',
            });

            setSelectedPortfolioIds(
                (fullCampaign.portfolios || [])
                    .map((item) => getId(item, 'portfolio_id'))
                    .filter(Number.isFinite)
            );
            setSelectedAccountIds(
                assignedAccounts
                    .map((item) => getId(item, 'account_id'))
                    .filter(Number.isFinite)
            );
            setSelectedTeamIds(
                (fullCampaign.teams || [])
                    .map((item) => getId(item, 'team_id'))
                    .filter(Number.isFinite)
            );

            setTargetSearch('');
            setShowForm(true);
        } catch (error) {
            console.error('Failed to load campaign for editing:', error);
            notify('error', errorMessage(error, 'Failed to load campaign details.'));
        } finally {
            setLoadingTargets(false);
        }
    };

    const handleSubmit = async (values) => {

        if (submitting) return;

if (accountAvailabilityStatus !== 'success') {
    notify(
        'error',
        'Account availability could not be verified. Please refresh and try again.'
    );
    return;
}
        if (savingRef.current) return;

        if (!selectedPortfolioIds.length) {
            notify('error', 'Select at least one portfolio.');
            return;
        }
        if (!selectedTeamIds.length) {
            notify('error', 'Select at least one campaign team.');
            return;
        }
        if (!selectedAccountIds.length) {
            notify('error', 'Select at least one account.');
            return;
        }
        if (!values.campaign_name?.trim()) {
            notify('error', 'Enter a campaign name.');
            return;
        }

        const selectedTeamSet = new Set(selectedTeamIds.map(Number));
        const invalidAccounts = selectedAccounts.filter((account) =>
            account.team_id && !selectedTeamSet.has(Number(account.team_id))
        );

        if (invalidAccounts.length) {
            notify(
                'error',
                `Selected accounts have a responsible team outside this campaign: ${invalidAccounts
                    .map((account) => account.account_number || account.account_id)
                    .join(', ')}`
            );
            return;
        }

        // Edit mode is determined ONLY by the ID captured when Edit was opened.
        // Never fall back to createCampaign if an edit response is incomplete.
        const wasEditing = editingCampaignId !== null;
        const originalId = Number(editingCampaignId);
        if (wasEditing && (!Number.isInteger(originalId) || originalId <= 0)) {
            notify('error', 'Cannot save: original campaign ID is missing.');
            return;
        }

        savingRef.current = true;
        setSubmitting(true);

        try {

            const availabilityResponse = await api.get(
                '/campaigns/active-account-ids');
                const latestAssignments =
                availabilityResponse.data?.data?.accounts;
                
                if (!Array.isArray(latestAssignments)) {
                    throw new Error(
                        'Account availability could not be verified. Please try again.'
                    );
                }
                
                setActiveCampaignAccounts(latestAssignments);
                setAccountAvailabilityStatus('success');
                
                const currentCampaignId = Number(editingCampaign?.campaign_id);
                
                const conflicts = latestAssignments.filter(
                    (assignment) =>
                        selectedAccountIds.includes(Number(assignment.account_id)) &&
                    Number(assignment.campaign_id) !== currentCampaignId
                );
                
                if (conflicts.length > 0) {
                    notify(
                        'error',
                        `${conflicts.length} selected account(s) already belong to another ACTIVE campaign. Please review your selection.`
                    );
                    
                    return;
                }
            const payload = {
                campaign_name: values.campaign_name.trim(),
                description: values.description,
                priority: values.priority,
                start_date: values.start_date || null,
                end_date: values.end_date || null,
                collection_rate_goal: Number(values.collection_rate_goal || 0),
                team_ids: selectedTeamIds,
                portfolio_ids: selectedPortfolioIds,
            };

            let campaignId;
            if (wasEditing) {
                await updateCampaign(originalId, payload);
                campaignId = originalId;
            } else {
                const response = await createCampaign(payload);
                const created = unwrapObject(response);
                campaignId = Number(created?.campaign_id);
                if (!Number.isInteger(campaignId) || campaignId <= 0) {
                    throw new Error(
                        'Campaign may have been created, but the server did not return its ID. Refresh the list before trying again.'
                    );
                }
            }

            await api.patch(`/campaigns/${campaignId}/accounts`, {
                account_ids: selectedAccountIds,
            });

            await loadCampaigns();
            setShowForm(false);
            resetForm();
            notify(
                'success',
                wasEditing
                    ? 'Campaign updated successfully.'
                    : 'Campaign created successfully.'
            );
        } catch (error) {
            console.error('Campaign save failed:', error);
            notify('error', errorMessage(error, 'Failed to save campaign.'));
        } finally {
            savingRef.current = false;
            setSubmitting(false);
        }
    };

    /* ---- table actions ---- */

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        setDeleting(true);
        try {
            await deleteCampaign(deleteTarget.campaign_id);
            await loadCampaigns();
            notify('success', `"${deleteTarget.campaign_name}" was deleted.`);
            setDeleteTarget(null);
        } catch (error) {
            notify('error', errorMessage(error, 'Failed to delete campaign.'));
        } finally {
            setDeleting(false);
        }
    };

    const handleStatusChange = async (campaign, status) => {
        try {
            await updateCampaign(campaign.campaign_id, { status });
            await loadCampaigns();
            notify('success', `Campaign marked as ${status.toLowerCase()}.`);
        } catch (error) {
            notify('error', errorMessage(error, 'Failed to update campaign status.'));
        }
    };

    /* ---- filtering ---- */

    const statusCounts = useMemo(() => {
        const counts = { ALL: campaigns.length };
        campaigns.forEach((campaign) => {
            const status = campaign.status || 'DRAFT';
            counts[status] = (counts[status] || 0) + 1;
        });
        return counts;
    }, [campaigns]);

    const filteredCampaigns = useMemo(() => {
        const query = search.trim().toLowerCase();

        return campaigns.filter((campaign) => {
            const matchesSearch =
                !query ||
                campaign.campaign_name?.toLowerCase().includes(query) ||
                campaign.description?.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === 'ALL' ||
                (campaign.status || 'DRAFT') === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [campaigns, search, statusFilter]);

    const isFiltered = search.trim() !== '' || statusFilter !== 'ALL';

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('ALL');
    };

    /* ---- render ---- */

    if (showForm) {
        return (
            <>
                <CampaignForm
                    initialForm={form}
                    onSubmit={handleSubmit}
                    onCancel={() => {
                        setShowForm(false);
                        resetForm();
                    }}
                    submitting={submitting}
                    editingCampaign={editingCampaign}
                    portfolios={portfolios}
                    selectedPortfolioIds={selectedPortfolioIds}
                    selectedPortfolios={selectedPortfolios}
                    togglePortfolio={togglePortfolio}
                    portfolioAccounts={portfolioAccounts}
                    selectedAccountIds={selectedAccountIds}
                    toggleAccount={toggleAccount}
                    eligibleTeams={eligibleTeams}
                    selectedTeamIds={selectedTeamIds}
                    toggleTeam={toggleTeam}
                    campaignSummary={campaignSummary}
                    loadingTargets={loadingTargets}
                    filteredTargetAccounts={filteredTargetAccounts}
                    setSelectedAccountIds={setSelectedAccountIds}
                    targetSearch={targetSearch}
                    setTargetSearch={setTargetSearch}
                    agents={agents}
                    onAssignAccount={assignAccount}
                />
                <Toasts toasts={toasts} onDismiss={dismissToast} />
            </>
        );
    }

    return (
        <div className="mx-auto max-w-[1600px] space-y-6 p-4 md:p-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                        Campaigns
                    </h1>
                    <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                        Group accounts into targeted collection drives, assign them to
                        teams and track recovery against goal.
                    </p>
                </div>

                <div className="flex shrink-0 gap-2">
                    <button
                        type="button"
                        onClick={loadPage}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={openCreateForm}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
                    >
                        <Plus size={17} />
                        Create campaign
                    </button>
                </div>
            </div>

            <CampaignStats campaigns={campaigns} />

            {/* Load error */}
            {loadError && (
                <div
                    role="alert"
                    className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300"
                >
                    <span className="flex items-center gap-2">
                        <AlertCircle size={16} />
                        {loadError}
                    </span>
                    <button
                        type="button"
                        onClick={loadPage}
                        className="font-semibold underline underline-offset-2"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-sm">
                    <Search
                        size={17}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or description"
                        aria-label="Search campaigns"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                <div
                    role="tablist"
                    aria-label="Filter by status"
                    className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-900"
                >
                    {STATUS_TABS.map((tab) => {
                        const active = statusFilter === tab.value;
                        const count = statusCounts[tab.value] || 0;

                        return (
                            <button
                                key={tab.value}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setStatusFilter(tab.value)}
                                className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                                    active
                                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                                }`}
                            >
                                {tab.label}
                                <span
                                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                                        active
                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Result summary */}
            {!loading && isFiltered && (
                <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                    <span>
                        Showing {filteredCampaigns.length} of {campaigns.length}{' '}
                        {campaigns.length === 1 ? 'campaign' : 'campaigns'}
                    </span>
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                        Clear filters
                    </button>
                </div>
            )}

            <CampaignTable
                campaigns={filteredCampaigns}
                loading={loading}
                onView={(campaign) => navigate(`/campaigns/${campaign.campaign_id}`)}
                onEdit={openEditForm}
                onDelete={setDeleteTarget}
                onStatusChange={handleStatusChange}
                onCreate={isFiltered ? clearFilters : openCreateForm}
            />

            {deleteTarget && (
                <ConfirmDelete
                    campaign={deleteTarget}
                    busy={deleting}
                    onConfirm={confirmDelete}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}

            <Toasts toasts={toasts} onDismiss={dismissToast} />
        </div>
    );
};

export default Campaigns;