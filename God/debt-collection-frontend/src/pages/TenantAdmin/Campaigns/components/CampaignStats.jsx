import {
    Target,
    TrendingUp,
    Pause,
    Wallet,
} from 'lucide-react';

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));

const CampaignStats = ({ campaigns = [] }) => {
    const activeCount = campaigns.filter(
        (campaign) => campaign.status === 'ACTIVE'
    ).length;

    const pausedCount = campaigns.filter(
        (campaign) => campaign.status === 'PAUSED'
    ).length;

    const totalRecoveryGoal = campaigns.reduce(
        (total, campaign) =>
            total + Number(campaign.recovery_goal || 0),
        0
    );

    const stats = [
        {
            label: 'Total Campaigns',
            value: campaigns.length,
            icon: Target,
            iconStyle:
                'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
        },
        {
            label: 'Active Campaigns',
            value: activeCount,
            icon: TrendingUp,
            iconStyle:
                'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400',
        },
        {
            label: 'Paused Campaigns',
            value: pausedCount,
            icon: Pause,
            iconStyle:
                'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
        },
        {
            label: 'Total Recovery Goal',
            value: formatMoney(totalRecoveryGoal),
            icon: Wallet,
            iconStyle:
                'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400',
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {stat.label}
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                                    {stat.value}
                                </p>
                            </div>

                            <div className={`rounded-lg p-3 ${stat.iconStyle}`}>
                                <Icon size={22} />
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default CampaignStats;