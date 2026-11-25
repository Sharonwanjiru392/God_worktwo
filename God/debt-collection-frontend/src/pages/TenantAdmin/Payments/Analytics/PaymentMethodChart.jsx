
import { useMemo, useState } from "react";

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import {
    CreditCard,
    ChartPie,
} from "lucide-react";

import {
    formatMoney,
    formatNumber,
    formatPercent,
    PAYMENT_METHOD_COLORS,
    ANALYTICS_CARD_CLASS,
    CHART_TOOLTIP_STYLE,
} from "./analyticsUtils";

export default function PaymentMethodChart({
    paymentMethods = [],
    loading = false,
}) {
    const [metric, setMetric] = useState("AMOUNT");

    const dataKey =
        metric === "AMOUNT"
            ? "total_collected"
            : "total_transactions";

    const percentageKey =
        metric === "AMOUNT"
            ? "amount_percentage"
            : "transaction_percentage";

    const chartData = useMemo(() => {
        return paymentMethods
            .map((item) => ({
                ...item,
                total_collected: Number(
                    item.total_collected || 0
                ),
                total_transactions: Number(
                    item.total_transactions || 0
                ),
                color:
                    PAYMENT_METHOD_COLORS[
                        item.payment_method
                    ] || "#64748b",
            }))
            .filter((item) => item[dataKey] > 0);
    }, [paymentMethods, dataKey]);

    const total = chartData.reduce(
        (sum, item) => sum + item[dataKey],
        0
    );

    const formatValue = (value) =>
        metric === "AMOUNT"
            ? formatMoney(value)
            : formatNumber(value);

    return (
        <section className={ANALYTICS_CARD_CLASS}>

            {/* HEADER */}

            <div className="flex items-start gap-3">

                <div className="rounded-xl bg-blue-500/10 p-3">
                    <CreditCard
                        size={22}
                        className="text-blue-400"
                    />
                </div>

                <div>
                    <h2 className="text-lg font-bold text-white">
                        Payment Methods
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        Distribution of collected payments
                    </p>
                </div>

            </div>

            {/* METRIC SELECTOR */}

            <div className="mt-5 flex gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">

                {[
                    { value: "AMOUNT", label: "Amount" },
                    {
                        value: "TRANSACTIONS",
                        label: "Transactions",
                    },
                ].map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                            setMetric(option.value)
                        }
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            metric === option.value
                                ? "bg-blue-600 text-white"
                                : "text-slate-400 hover:bg-slate-800"
                        }`}
                    >
                        {option.label}
                    </button>
                ))}

            </div>

            {/* CHART */}

            {loading ? (

                <div className="mt-5 flex h-[280px] animate-pulse items-center justify-center rounded-xl bg-slate-800/40">
                    <p className="text-sm text-slate-400">
                        Loading payment methods...
                    </p>
                </div>

            ) : chartData.length === 0 ? (

                <div className="mt-5 flex h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800">

                    <ChartPie
                        size={42}
                        className="text-slate-600"
                    />

                    <p className="mt-3 font-semibold text-slate-300">
                        No payment data
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                        No payments in the selected period.
                    </p>

                </div>

            ) : (

                <>
                    <div className="relative mt-5 h-[280px] w-full min-w-0">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <PieChart>

                                <Pie
                                    data={chartData}
                                    dataKey={dataKey}
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius="64%"
                                    outerRadius="88%"
                                    paddingAngle={
                                        chartData.length > 1
                                            ? 3
                                            : 0
                                    }
                                    stroke="none"
                                    animationDuration={500}
                                >
                                    {chartData.map((item) => (
                                        <Cell
                                            key={item.payment_method}
                                            fill={item.color}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip
                                    contentStyle={
                                        CHART_TOOLTIP_STYLE
                                    }
                                    itemStyle={{
                                        color: "#f8fafc",
                                    }}
                                    formatter={(value, name) => [
                                        formatValue(value),
                                        name,
                                    ]}
                                />

                            </PieChart>
                        </ResponsiveContainer>

                        {/* CENTER LABEL */}

                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                            <p className="text-xs text-slate-400">
                                {metric === "AMOUNT"
                                    ? "Total Collected"
                                    : "Transactions"}
                            </p>

                            <p className="mt-1 text-lg font-bold text-white">
                                {formatValue(total)}
                            </p>

                        </div>

                    </div>

                    {/* PAYMENT METHOD BREAKDOWN */}

                    <div className="mt-4 space-y-4">

                        {paymentMethods.map((item) => (
                            <div
                                key={item.payment_method}
                                className="flex items-center justify-between gap-3"
                            >

                                <div className="flex min-w-0 items-center gap-3">

                                    <span
                                        className="h-3 w-3 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor:
                                                PAYMENT_METHOD_COLORS[
                                                    item.payment_method
                                                ] || "#64748b",
                                        }}
                                    />

                                    <div className="min-w-0">

                                        <p className="text-sm font-medium text-slate-200">
                                            {item.name}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {formatNumber(
                                                item.total_transactions
                                            )} transactions
                                        </p>

                                    </div>

                                </div>

                                <div className="shrink-0 text-right">

                                    <p className="text-sm font-semibold text-white">
                                        {formatValue(item[dataKey])}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {formatPercent(
                                            item[percentageKey]
                                        )}
                                    </p>

                                </div>

                            </div>
                        ))}

                    </div>
                </>

            )}

        </section>
    );
}