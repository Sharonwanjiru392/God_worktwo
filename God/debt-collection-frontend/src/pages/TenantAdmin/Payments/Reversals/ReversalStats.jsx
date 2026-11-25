import {
    Undo2,
    Clock,
    CheckCircle2,
    XCircle,
    Wallet
} from "lucide-react";

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2
    }).format(Number(value || 0));

const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    color,
    loading
}) => {
    const colors = {
        blue: "bg-blue-500/10 text-blue-400",
        amber: "bg-amber-500/10 text-amber-400",
        green: "bg-emerald-500/10 text-emerald-400",
        red: "bg-red-500/10 text-red-400"
    };

    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

            <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-slate-400">
                    {title}
                </p>

                <div className={`rounded-xl p-3 ${colors[color]}`}>
                    <Icon size={22} />
                </div>

            </div>

            {loading ? (
                <div className="mt-4 h-8 w-24 animate-pulse rounded bg-slate-800" />
            ) : (
                <p className="mt-4 break-words text-2xl font-bold text-white">
                    {value}
                </p>
            )}

            <p className="mt-2 text-xs text-slate-500">
                {description}
            </p>

        </div>
    );
};

const ReversalStats = ({
    reversals = [],
    loading = false
}) => {

    const pending = reversals.filter(
        (item) => item.status === "PENDING"
    );

    const approved = reversals.filter(
        (item) => item.status === "APPROVED"
    );

    const rejected = reversals.filter(
        (item) => item.status === "REJECTED"
    );

    const pendingAmount = pending.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
    );

    const approvedAmount = approved.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
    );

    return (
        <div className="space-y-4">

            {/* Request statistics */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    title="Total Requests"
                    value={reversals.length}
                    description="All payment reversal requests"
                    icon={Undo2}
                    color="blue"
                    loading={loading}
                />

                <StatCard
                    title="Pending Review"
                    value={pending.length}
                    description="Awaiting authorized review"
                    icon={Clock}
                    color="amber"
                    loading={loading}
                />

                <StatCard
                    title="Approved"
                    value={approved.length}
                    description="Successfully reversed payments"
                    icon={CheckCircle2}
                    color="green"
                    loading={loading}
                />

                <StatCard
                    title="Rejected"
                    value={rejected.length}
                    description="Declined reversal requests"
                    icon={XCircle}
                    color="red"
                    loading={loading}
                />

            </div>

            {/* Financial statistics */}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <StatCard
                    title="Amount Awaiting Review"
                    value={formatMoney(pendingAmount)}
                    description="Pending requests have no financial effect"
                    icon={Wallet}
                    color="amber"
                    loading={loading}
                />

                <StatCard
                    title="Total Amount Reversed"
                    value={formatMoney(approvedAmount)}
                    description="Amount excluded from collection totals"
                    icon={Undo2}
                    color="red"
                    loading={loading}
                />

            </div>

        </div>
    );
};

export default ReversalStats;