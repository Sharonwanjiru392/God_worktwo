
import { CheckCircle, Users } from 'lucide-react';

const TeamAssignment = ({
    eligibleTeams = [],
    selectedTeamIds = [],
    toggleTeam,
}) => {
    const getTeamId = (team) =>
        Number(team.team_id ?? team.id);

    return (
        <div className="space-y-5">
            <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                    Assign collection teams
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Select the teams that will participate in this campaign.
                </p>
            </div>

            {eligibleTeams.length === 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                    No active teams are assigned to the selected portfolios.
                    Assign teams to the portfolios before creating this campaign.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {eligibleTeams.map((team) => {
                        const teamId = getTeamId(team);
                        const isSelected = selectedTeamIds.includes(teamId);

                        return (
                            <label
                                key={teamId}
                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                                    isSelected
                                        ? 'border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30'
                                        : 'border-slate-200 hover:border-slate-400 dark:border-slate-800 dark:hover:border-slate-600'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleTeam(teamId)}
                                    className="mt-1 h-4 w-4 accent-blue-600"
                                />

                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-slate-900 dark:text-white">
                                        {team.team_name ??
                                            team.name ??
                                            `Team ${teamId}`}
                                    </p>

                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        {team.description || 'Collection team'}
                                    </p>

                                    {team.status && (
                                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                            Status: {team.status}
                                        </p>
                                    )}
                                </div>

                                {isSelected && (
                                    <CheckCircle
                                        size={18}
                                        className="text-blue-600"
                                    />
                                )}
                            </label>
                        );
                    })}
                </div>
            )}

            <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    <Users size={17} />
                    {selectedTeamIds.length} team
                    {selectedTeamIds.length === 1 ? '' : 's'} selected
                </div>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Selecting a team does not change account ownership or agent assignments.
                </p>
            </div>
        </div>
    );
};

export default TeamAssignment;
