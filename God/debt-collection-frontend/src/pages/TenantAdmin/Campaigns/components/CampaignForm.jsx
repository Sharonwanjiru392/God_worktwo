
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

import CampaignBasicInfo from './CampaignBasicInfo';
import PortfolioSelector from './PortfolioSelector';
import AccountSelector from './AccountSelector';
import TeamAssignment from './TeamAssignment';
import CampaignGoals from './CampaignGoals';

const CampaignForm = ({
    initialForm,
    editingCampaign,
    agents = [],
    portfolios,
    selectedPortfolioIds,
    togglePortfolio,
    selectedPortfolios,
    portfolioAccounts,
    filteredTargetAccounts,
    conflictingAccountIds = [],
    selectedAccountIds,
    setSelectedAccountIds,
    toggleAccount,
    targetSearch,
    setTargetSearch,
    loadingTargets,
    eligibleTeams,
    selectedTeamIds,
    toggleTeam,
    campaignSummary,
    onSubmit,
    onCancel,
    submitting,
    onAssignAccount,
    inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white',
    labelClass = 'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300',
}) => {
    const [step, setStep] = useState(0);

    const [form, setForm] = useState({
        campaign_name: '',
        description: '',
        priority: 'MEDIUM',
        start_date: '',
        end_date: '',
        recovery_goal: '',
        contact_goal: '',
        promise_to_pay_goal: '',
        collection_rate_goal: '',
        ...initialForm,
    });

    useEffect(() => {
        setForm({
            campaign_name: '',
            description: '',
            priority: 'MEDIUM',
            start_date: '',
            end_date: '',
            recovery_goal: '',
            contact_goal: '',
            promise_to_pay_goal: '',
            collection_rate_goal: '',
            ...initialForm,
        });

        setStep(0);
    }, [editingCampaign?.campaign_id, initialForm]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const steps = [
        'Basic Information',
        'Select Portfolios',
        'Assign Teams',
        'Select Accounts',
        'Campaign Goals',
    ];

    const nextStep = () => {
        if (step === 0 && !form.campaign_name.trim()) {
            alert('Please enter a campaign name.');
            return;
        }

        if (step === 1 && selectedPortfolioIds.length === 0) {
            alert('Please select at least one portfolio.');
            return;
        }

        if (step === 2 && selectedTeamIds.length === 0) {
            alert('Please select at least one team.');
            return;
        }

        if (step === 3 && selectedAccountIds.length === 0) {
            alert('Please select at least one account.');
            return;
        }

        setStep((previous) => Math.min(previous + 1, steps.length - 1));
    };

    const previousStep = () => {
        setStep((previous) => Math.max(previous - 1, 0));
    };

    const handleSubmit = () => {
        onSubmit({
            ...form,
            selectedPortfolioIds,
            selectedAccountIds,
            team_ids: selectedTeamIds,
        });
    };

    const visibleAccounts = useMemo(() => {
    const conflictingSet = new Set(
        conflictingAccountIds.map(Number)
    );

    return filteredTargetAccounts.filter(
        (account) =>
            !conflictingSet.has(Number(account.account_id))
    );
}, [filteredTargetAccounts, conflictingAccountIds]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {editingCampaign ? 'Edit Campaign' : 'Create Campaign'}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Step {step + 1} of {steps.length}: {steps[step]}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                    <ArrowLeft size={20} />
                </button>
            </div>

            <div className="flex gap-2">
                {steps.map((item, index) => (
                    <div
                        key={item}
                        className={`h-2 flex-1 rounded-full ${
                            index <= step
                                ? 'bg-blue-600'
                                : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                    />
                ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 sm:p-6">
                {step === 0 && (
                    <CampaignBasicInfo
                        form={form}
                        handleChange={handleChange}
                        inputClass={inputClass}
                        labelClass={labelClass}
                    />
                )}

                {step === 1 && (
                    <PortfolioSelector
                        portfolios={portfolios}
                        selectedPortfolioIds={selectedPortfolioIds}
                        togglePortfolio={togglePortfolio}
                        loadingTargets={loadingTargets}
                        selectedPortfolios={selectedPortfolios}
                        portfolioAccounts={portfolioAccounts}
                    />
                )}

                {step === 2 && (
                    <TeamAssignment
                        eligibleTeams={eligibleTeams}
                        selectedTeamIds={selectedTeamIds}
                        toggleTeam={toggleTeam}
                    />
                )}

                {step === 3 && (
                    <AccountSelector
                        portfolioAccounts={visibleAccounts}
                        filteredTargetAccounts={visibleAccounts}
                        selectedAccountIds={selectedAccountIds}
                        setSelectedAccountIds={setSelectedAccountIds}
                        toggleAccount={toggleAccount}
                        targetSearch={targetSearch}
                        setTargetSearch={setTargetSearch}
                        loadingTargets={loadingTargets}
                        inputClass={inputClass}
                        agents={agents}
                        eligibleTeams={eligibleTeams}
                        selectedTeamIds={selectedTeamIds}
                        onAssignAccount={onAssignAccount}
                        conflictingAccountIds={conflictingAccountIds}
                    />
                )}

                {step === 4 && (
                    <CampaignGoals
                        form={form}
                        handleChange={handleChange}
                        inputClass={inputClass}
                        labelClass={labelClass}
                        campaignSummary={campaignSummary}
                    />
                )}
            </div>

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={previousStep}
                    disabled={step === 0}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>

                {step < steps.length - 1 ? (
                    <button
                        type="button"
                        onClick={nextStep}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Continue
                        <ArrowRight size={16} />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Check size={16} />
                        {submitting ? 'Saving...' : 'Save Campaign'}
                    </button>
                )}
            </div>
        </div>
    );
};

export default CampaignForm;