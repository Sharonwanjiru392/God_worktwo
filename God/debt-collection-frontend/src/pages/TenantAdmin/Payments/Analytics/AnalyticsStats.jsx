
import {
    Wallet,
    Receipt,
    Calculator,
    Users,
} from "lucide-react";

import {
    formatMoney,
    formatNumber,
    ANALYTICS_CARD_CLASS,
} from "./analyticsUtils";

export default function AnalyticsStats({
    summary = {},
    loading = false,
}) {
    const stats = [
        {
            title: "Total Collected",
            value: formatMoney(summary.total_collected),
            description: "Payments within selected period",
            icon: Wallet,
            color: "text-emerald-400",
            background: "bg-emerald-500/10",
        },
        {
            title: "Total Transactions",
            value: formatNumber(summary.total_transactions),
            description: "Recorded payment transactions",
            icon: Receipt,
            color: "text-blue-400",
            background: "bg-blue-500/10",
        },
        {
            title: "Average Payment",
            value: formatMoney(summary.average_payment),
            description: "Average amount per transaction",
            icon: Calculator,
            color: "text-purple-400",
            background: "bg-purple-500/10",
        },
        {
            title: "Paying Accounts",
            value: formatNumber(summary.unique_paying_accounts),
            description: "Unique accounts that made payments",
            icon: Users,
            color: "text-amber-400",
            background: "bg-amber-500/10",
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                    <div
                        key={stat.title}
                        className={ANALYTICS_CARD_CLASS}
                    >
                        <div className="flex items-start justify-between gap-3">

                            <p className="text-sm font-medium text-slate-400">
                                {stat.title}
                            </p>

                            <div
                                className={`shrink-0 rounded-xl p-3 ${stat.background}`}
                            >
                                <Icon
                                    size={21}
                                    className={stat.color}
                                />
                            </div>

                        </div>

                        {loading ? (
                            <div className="mt-4 h-8 w-32 animate-pulse rounded-lg bg-slate-800" />
                        ) : (
                            <h2
                                className={`mt-3 break-words text-2xl font-bold tracking-tight ${stat.color}`}
                            >
                                {stat.value}
                            </h2>
                        )}

                        <p className="mt-2 text-xs leading-relaxed text-slate-500">
                            {stat.description}
                        </p>

                    </div>
                );
            })}

        </div>
    );
}