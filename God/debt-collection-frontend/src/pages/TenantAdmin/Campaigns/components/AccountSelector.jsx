
import { useState } from 'react';
import { RefreshCw, Search, UserPlus } from 'lucide-react';

const getAccountId = (account) =>
    Number(account.account_id ?? account.id);

const getAccountName = (account) =>
    account.customer_name ??
    account.customer?.customer_name ??
    account.account_name ??
    'Unnamed customer';

const getAccountNumber = (account) =>
    account.account_number ?? '—';

const getAccountTeamName = (account) =>
    account.team?.team_name ??
    account.team_name ??
    (account.team_id ? `Team #${account.team_id}` : 'No team');

const getAccountAgentName = (account) => {
    const agent = account.agent ?? account.assignedAgent;

    if (agent) {
        return (
            `${agent.first_name || ''} ${agent.last_name || ''}`.trim() ||
            'Assigned agent'
        );
    }

    return account.assigned_agent_id
        ? `Agent #${account.assigned_agent_id}`
        : 'No agent';
};

const getAccountBalance = (account) =>
    Number(
        account.debt_amount ??
        account.current_balance ??
        account.original_balance ??
        account.balance ??
        0
    );

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));

const needsAssignment = (account) =>
    !Number(account.team_id) ||
    !Number(account.assigned_agent_id);

const AccountSelector = ({
    filteredTargetAccounts = [],
    conflictingAccountIds = [],
    selectedAccountIds = [],
    setSelectedAccountIds,
    toggleAccount,
    targetSearch = '',
    setTargetSearch,
    loadingTargets = false,
    inputClass = '',
    agents = [],
    eligibleTeams = [],
    selectedTeamIds = [],
    onAssignAccount,
}) => {
    const [assignments, setAssignments] = useState({});
    const [savingAccountId, setSavingAccountId] = useState(null);

    const selectedTeamSet = new Set(selectedTeamIds.map(Number));

    const conflictingAccountSet = new Set(
        conflictingAccountIds.map(Number)
    );
    
    const isConflicting = (accountId) =>
        conflictingAccountSet.has(Number(accountId));

const visibleAccountIds = filteredTargetAccounts
    .map(getAccountId)
    .filter(
        (id) =>
            Number.isFinite(id) &&
            !isConflicting(id)
    );

    const allVisibleSelected =
        visibleAccountIds.length > 0 &&
        visibleAccountIds.every((id) =>
            selectedAccountIds.some(
                (selectedId) => Number(selectedId) === id
            )
        );

    const selectAll = () => {
        const nextIds = allVisibleSelected
            ? selectedAccountIds.filter(
                  (id) => !visibleAccountIds.includes(Number(id))
              )
            : [
                  ...new Set([
                      ...selectedAccountIds.map(Number),
                      ...visibleAccountIds,
                  ]),
              ];

        setSelectedAccountIds(nextIds);
    };

    const updateAssignment = (accountId, field, value) => {
        setAssignments((previous) => ({
            ...previous,
            [accountId]: {
                ...previous[accountId],
                [field]: value,
                ...(field === 'team_id' ? { agent_id: '' } : {}),
            },
        }));
    };

    const saveAssignment = async (account) => {
        const accountId = getAccountId(account);
        const draft = assignments[accountId] || {};

        const teamId = Number(
            account.team_id || draft.team_id
        );

        const agentId = Number(
            draft.agent_id || account.assigned_agent_id
        );

        if (!teamId || !agentId) {
            alert('Please select a team and an agent.');
            return;
        }

        if (!selectedTeamSet.has(teamId)) {
            alert('The responsible team must be selected for this campaign.');
            return;
        }

        if (typeof onAssignAccount !== 'function') {
            alert('Account assignment is not connected.');
            return;
        }

        setSavingAccountId(accountId);

        try {
            const success = await onAssignAccount(
                accountId,
                teamId,
                agentId
            );

            if (success) {
                setAssignments((previous) => {
                    const next = { ...previous };
                    delete next[accountId];
                    return next;
                });
            }
        } finally {
            setSavingAccountId(null);
        }
    };

    const unassignedCount = filteredTargetAccounts.filter(
        needsAssignment
    ).length;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Select Campaign Accounts
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Assign accounts to teams and agents before activation.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={selectAll}
                        disabled={loadingTargets || !visibleAccountIds.length}
                        className="text-xs font-semibold text-blue-600 disabled:opacity-50 dark:text-blue-400"
                    >
                        {allVisibleSelected
                            ? 'Deselect visible'
                            : 'Select all visible'}
                    </button>

                    <button
                        type="button"
                        onClick={() => setSelectedAccountIds([])}
                        className="text-xs font-semibold text-slate-500 dark:text-slate-400"
                    >
                        Clear
                    </button>
                </div>
            </div>

            <div className="relative">
                <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                    value={targetSearch}
                    onChange={(event) =>
                        setTargetSearch(event.target.value)
                    }
                    placeholder="Search account number or customer..."
                    className={`${inputClass} pl-10`}
                />
            </div>

            {!loadingTargets && unassignedCount > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-900/20 dark:text-amber-300">
                    {unassignedCount} account(s) need assignment.
                    You can select them for a draft campaign, but they
                    must have a responsible team and agent before activation.
                </div>
            )}

            {loadingTargets ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                    <RefreshCw size={17} className="animate-spin" />
                    Loading accounts...
                </div>
            ) : filteredTargetAccounts.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                    No accounts found for the selected portfolios and teams.
                </div>
            ) : (
                <div className="max-h-[500px] space-y-3 overflow-y-auto">
                    {filteredTargetAccounts.map((account) => {
                        const accountId = getAccountId(account);

                        if (!Number.isFinite(accountId)) return null;

                        const selected = selectedAccountIds.some(
                            (id) => Number(id) === accountId
                        );

                        const missing = needsAssignment(account);
                        const draft = assignments[accountId] || {};
                        const fixedTeamId = Number(account.team_id);

                        const teamId = fixedTeamId || Number(draft.team_id);

                        const saving = savingAccountId === accountId;

                        const availableTeams = eligibleTeams.filter(
                            (team) => {
                                const id = Number(
                                    team.team_id ?? team.id
                                );

                                return selectedTeamSet.has(id);
                            }
                        );

                        return (
                            <div
                                key={accountId}
                                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex items-start gap-3">
                                    <input
                                    type="checkbox"
                                    checked={selected}
                                    disabled={isConflicting(accountId)}
                                    onChange={() => toggleAccount(accountId)}
                                    title={
                                        isConflicting(accountId)
                                        ? 'This account belongs to another active campaign. Use Transfer Account instead.'
                                        : undefined
                                    }
                                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                                    />

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {getAccountName(account)}
                                            </span>

                                            {missing ? (
                                                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                                    Needs assignment
                                                </span>
                                            ) : (
                                                <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800 dark:bg-green-900/40 dark:text-green-300">
                                                    Assigned
                                                </span>
                                            )}
                                        </div>

                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                            Account: {getAccountNumber(account)}
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                            <span className="rounded bg-blue-50 px-2 py-1 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                Team: {getAccountTeamName(account)}
                                            </span>

                                            <span className="rounded bg-indigo-50 px-2 py-1 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                                                Agent: {getAccountAgentName(account)}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="shrink-0 text-sm font-semibold text-slate-900 dark:text-white">
                                        {formatMoney(getAccountBalance(account))}
                                    </span>
                                </div>

                                {missing && (
                                    <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                                        <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                            <UserPlus size={16} />
                                            Assign Account
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div>
                                                <label
                                                    htmlFor={`team-${accountId}`}
                                                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                                                >
                                                    Responsible Team
                                                </label>

                                                <select
                                                    id={`team-${accountId}`}
                                                    value={teamId || ''}
                                                    disabled={Boolean(fixedTeamId) || saving}
                                                    onChange={(event) =>
                                                        updateAssignment(
                                                            accountId,
                                                            'team_id',
                                                            event.target.value
                                                        )
                                                    }
                                                    className={inputClass}
                                                >
                                                    <option value="">
                                                        Select team
                                                    </option>

                                                    {availableTeams.map((team) => (
                                                        <option
                                                            key={team.team_id}
                                                            value={team.team_id}
                                                        >
                                                            {team.team_name}
                                                        </option>
                                                    ))}
                                                </select>

                                                {Boolean(fixedTeamId) && (
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Existing responsible team cannot be changed here.
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`agent-${accountId}`}
                                                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                                                >
                                                    Assigned Agent
                                                </label>

                                                <select
                                                    id={`agent-${accountId}`}
                                                    value={
                                                        draft.agent_id ??
                                                        account.assigned_agent_id ??
                                                        ''
                                                    }
                                                    disabled={!teamId || saving}
                                                    onChange={(event) =>
                                                        updateAssignment(
                                                            accountId,
                                                            'agent_id',
                                                            event.target.value
                                                        )
                                                    }
                                                    className={inputClass}
                                                >
                                                    <option value="">
                                                        Select agent
                                                    </option>

                                                    {agents.map((agent) => {
                                                        const id = Number(
                                                            agent.agent_id ?? agent.id
                                                        );

                                                        const name =
                                                            `${agent.first_name || ''} ${agent.last_name || ''}`.trim() ||
                                                            `Agent #${id}`;

                                                        return (
                                                            <option
                                                                key={id}
                                                                value={id}
                                                            >
                                                                {name}
                                                            </option>
                                                        );
                                                    })}
                                                </select>
                                            </div>
                                        </div>

                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            The selected agent must belong to the responsible team.
                                            The server will validate this before saving.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                saveAssignment(account)
                                            }
                                            disabled={
                                                saving ||
                                                !teamId ||
                                                !Number(
                                                    draft.agent_id ??
                                                    account.assigned_agent_id
                                                )
                                            }
                                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {saving && (
                                                <RefreshCw
                                                    size={14}
                                                    className="animate-spin"
                                                />
                                            )}

                                            {saving
                                                ? 'Saving assignment...'
                                                : 'Save Assignment'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                    {selectedAccountIds.length} account(s) selected
                </span>

                <span className="text-slate-500 dark:text-slate-400">
                    {unassignedCount} need assignment
                </span>
            </div>
        </div>
    );
};

export default AccountSelector;
