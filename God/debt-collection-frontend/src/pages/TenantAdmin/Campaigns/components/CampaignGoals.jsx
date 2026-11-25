
import { Target, Wallet, Users, TrendingUp } from 'lucide-react';

const CampaignGoals = ({
    form,
    handleChange,
    inputClass,
    labelClass,
    campaignSummary = {},
}) => {
    const formatMoney = (amount) =>
        new Intl.NumberFormat('en-KE', {
            style: 'currency',
            currency: 'KES',
            maximumFractionDigits: 0,
        }).format(Number(amount || 0));

    const accountCount = Number(campaignSummary.accountCount || 0);
    const recoveryGoal = Number(campaignSummary.totalBalance || 0);
    const contactGoal = accountCount;
    const promiseGoal = Math.ceil(accountCount * 0.3);

    return (
        <div className="space-y-6">
            <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                    Campaign goals and targets
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Recovery, contact and promise targets are calculated automatically from your selected accounts.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label className={labelClass}>Recovery goal (KES)</label>
                    <input
                        type="text"
                        readOnly
                        value={formatMoney(recoveryGoal)}
                        className={`${inputClass} cursor-not-allowed opacity-75`}
                    />
                </div>

                <div>
                    <label className={labelClass}>Contact goal</label>
                    <input
                        type="number"
                        readOnly
                        value={contactGoal}
                        className={`${inputClass} cursor-not-allowed opacity-75`}
                    />
                </div>

                <div>
                    <label className={labelClass}>Promise-to-pay goal</label>
                    <input
                        type="number"
                        readOnly
                        value={promiseGoal}
                        className={`${inputClass} cursor-not-allowed opacity-75`}
                    />
                </div>

                <div>
                    <label className={labelClass}>
                        Collection rate goal (%)
                    </label>
                    <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        name="collection_rate_goal"
                        value={form.collection_rate_goal ?? ''}
                        onChange={handleChange}
                        placeholder="e.g. 75"
                        className={inputClass}
                    />
                </div>
            </div>

            <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Selected campaign summary
                </h4>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                            <Wallet size={17} />
                            Total account balance
                        </div>
                        <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                            {formatMoney(campaignSummary.totalBalance)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                            <Users size={17} />
                            Selected accounts
                        </div>
                        <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                            {accountCount}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                            <Target size={17} />
                            Recovery target
                        </div>
                        <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                            {formatMoney(recoveryGoal)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                            <TrendingUp size={17} />
                            Collection rate target
                        </div>
                        <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                            {Number(form.collection_rate_goal || 0)}%
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CampaignGoals;
