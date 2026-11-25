import { useMemo } from "react";
import {
    Wallet,
    CalendarDays,
    Receipt,
    CreditCard,
    Undo2,
    ArrowDownLeft
} from "lucide-react";

const formatMoney = (amount) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(amount || 0));

const formatNumber = (value) =>
    new Intl.NumberFormat("en-KE").format(value || 0);

const getNairobiDate = (value = new Date()) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    return `${year}-${month}-${day}`;
};

const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    color,
    loading
}) => {
    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

            <div className="flex items-start justify-between gap-3">

                <div className="min-w-0 flex-1">

                    <p className="text-sm font-medium text-slate-400">
                        {title}
                    </p>

                    {loading ? (
                        <div className="mt-3 h-8 w-32 animate-pulse rounded-lg bg-slate-800" />
                    ) : (
                        <h3 className="mt-2 break-words text-xl font-bold text-white">
                            {value}
                        </h3>
                    )}

                </div>

                <div className={`shrink-0 rounded-xl p-3 ${color}`}>
                    <Icon size={21} />
                </div>

            </div>

            <p className="mt-3 text-xs text-slate-500">
                {description}
            </p>

        </div>
    );
};

const PaymentStats = ({
    payments = [],
    loading = false
}) => {

    const stats = useMemo(() => {

        const today = getNairobiDate();

        // Only valid recorded payments count as collections.

        const recordedPayments = payments.filter(
            (payment) => payment.status === "RECORDED"
        );

        // Reversed payments remain available for auditing.

        const reversedPayments = payments.filter(
            (payment) => payment.status === "REVERSED"
        );

        const todayPayments = recordedPayments.filter(
            (payment) =>
                getNairobiDate(payment.payment_date) === today
        );

        const sumAmounts = (items) =>
            items.reduce(
                (total, payment) =>
                    total + Number(payment.amount || 0),
                0
            );

        return {
            totalCollected: sumAmounts(recordedPayments),

            collectedToday: sumAmounts(todayPayments),

            totalTransactions: recordedPayments.length,

            todayTransactions: todayPayments.length,

            reversedTransactions: reversedPayments.length,

            reversedAmount: sumAmounts(reversedPayments)
        };

    }, [payments]);

    const cards = [
        {
            title: "Total Collected",
            value: formatMoney(stats.totalCollected),
            description: "All valid recorded payments",
            icon: Wallet,
            color: "bg-emerald-500/10 text-emerald-400"
        },
        {
            title: "Collected Today",
            value: formatMoney(stats.collectedToday),
            description: "Today's valid collections",
            icon: CalendarDays,
            color: "bg-blue-500/10 text-blue-400"
        },
        {
            title: "Total Transactions",
            value: formatNumber(stats.totalTransactions),
            description: "Excludes reversed payments",
            icon: Receipt,
            color: "bg-violet-500/10 text-violet-400"
        },
        {
            title: "Today's Transactions",
            value: formatNumber(stats.todayTransactions),
            description: "Valid payments recorded for today",
            icon: CreditCard,
            color: "bg-cyan-500/10 text-cyan-400"
        },
        {
            title: "Reversed Amount",
            value: formatMoney(stats.reversedAmount),
            description: "Total approved reversal value",
            icon: ArrowDownLeft,
            color: "bg-amber-500/10 text-amber-400"
        },
        {
            title: "Reversed Transactions",
            value: formatNumber(stats.reversedTransactions),
            description: "Payments successfully reversed",
            icon: Undo2,
            color: "bg-red-500/10 text-red-400"
        }
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

            {cards.map((card) => (
                <StatCard
                    key={card.title}
                    {...card}
                    loading={loading}
                />
            ))}

        </div>
    );
};

export default PaymentStats;