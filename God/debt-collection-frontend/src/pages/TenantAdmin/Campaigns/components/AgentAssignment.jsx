import { UserRound, Users } from 'lucide-react';

const AgentAssignment = ({
    eligibleAgents = [],
    selectedAgentIds = [],
    toggleAgent,
}) => {
    const getAgentId = (agent) =>
        Number(agent.agent_id ?? agent.id);

    const getAgentName = (agent) =>
        `${agent.first_name || ''} ${agent.last_name || ''}`.trim() ||
        'Unnamed agent';

    return (
        <div className="space-y-5">
            <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                    Assign collection agents
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Select the agents who will participate in this campaign.
                    Only eligible agents are listed.
                </p>
            </div>

            {eligibleAgents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    No eligible agents found for the selected teams.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {eligibleAgents.map((agent) => {
                        const agentId = getAgentId(agent);

                        const isSelected = selectedAgentIds.some(
                            (id) => Number(id) === agentId
                        );

                        return (
                            <label
                                key={agentId}
                                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                                    isSelected
                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                        : 'border-slate-200 dark:border-slate-800'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleAgent(agentId)}
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />

                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    <UserRound size={19} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="font-medium text-slate-900 dark:text-white">
                                        {getAgentName(agent)}
                                    </p>

                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Extension: {agent.extension_number || '—'}
                                    </p>

                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Team: {agent.team?.team_name || agent.team_name || '—'}
                                    </p>
                                </div>
                            </label>
                        );
                    })}
                </div>
            )}

            <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    <Users size={17} />
                    {selectedAgentIds.length} agent
                    {selectedAgentIds.length === 1 ? '' : 's'} selected
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    An agent must belong to the responsible team of the accounts
                    they work on.
                </p>
            </div>
        </div>
    );
};

export default AgentAssignment;