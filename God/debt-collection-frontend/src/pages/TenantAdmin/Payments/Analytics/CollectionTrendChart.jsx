
import { useMemo, useState } from "react";

import {
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import {
    TrendingUp,
    BarChart3,
} from "lucide-react";

import {
    formatMoney,
    formatNumber,
    formatCompactMoney,
    formatChartDate,
    formatChartMonth,
    ANALYTICS_CARD_CLASS,
} from "./analyticsUtils";

// ==========================================
// GROUP DAILY COLLECTIONS INTO WEEKS
// ==========================================

const groupByWeek = (dailyCollections) => {
    const weeks = new Map();

    dailyCollections.forEach((item) => {
        const date = new Date(
            `${item.date}T00:00:00Z`
        );

        if (Number.isNaN(date.getTime())) return;

        // Monday is the first day of the week.
        const day = date.getUTCDay();

        const difference = day === 0 ? 6 : day - 1;

        date.setUTCDate(
            date.getUTCDate() - difference
        );

        const weekStart = date
            .toISOString()
            .slice(0, 10);

        if (!weeks.has(weekStart)) {
            weeks.set(weekStart, {
                date: weekStart,
                total_collected: 0,
                total_transactions: 0,
            });
        }

        const week = weeks.get(weekStart);

        week.total_collected += Number(
            item.total_collected || 0
        );

        week.total_transactions += Number(
            item.total_transactions || 0
        );
    });

    return Array.from(weeks.values())
        .map((week) => ({
            ...week,
            total_collected: Number(
                week.total_collected.toFixed(2)
            ),
        }))
        .sort((a, b) =>
            a.date.localeCompare(b.date)
        );
};

// ==========================================
// CUSTOM CHART TOOLTIP
// ==========================================

function CollectionTooltip({
    active,
    payload,
    label,
    period,
}) {
    if (!active || !payload?.length) {
        return null;
    }

    const data = payload[0].payload;

    return (
        <div className="min-w-[190px] rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl">

            <p className="mb-3 text-sm font-semibold text-white">
                {period === "MONTHLY"
                    ? formatChartMonth(label)
                    : period === "WEEKLY"
                    ? `Week of ${formatChartDate(label)}`
                    : formatChartDate(label)}
            </p>

            <div className="space-y-2">

                <div className="flex items-center justify-between gap-5">
                    <span className="text-xs text-slate-400">
                        Collected
                    </span>

                    <span className="text-sm font-bold text-emerald-400">
                        {formatMoney(data.total_collected)}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-5">
                    <span className="text-xs text-slate-400">
                        Transactions
                    </span>

                    <span className="text-sm font-semibold text-blue-400">
                        {formatNumber(data.total_transactions)}
                    </span>
                </div>

            </div>

        </div>
    );
}

// ==========================================
// COLLECTION TREND COMPONENT
// ==========================================

export default function CollectionTrendChart({
    dailyCollections = [],
    monthlyCollections = [],
    loading = false,
}) {
    const [period, setPeriod] = useState("DAILY");

    const [metric, setMetric] = useState("AMOUNT");

    const chartData = useMemo(() => {
        if (period === "MONTHLY") {
            return monthlyCollections.map((item) => ({
                date: item.month,

                total_collected: Number(
                    item.total_collected || 0
                ),

                total_transactions: Number(
                    item.total_transactions || 0
                ),
            }));
        }

        if (period === "WEEKLY") {
            return groupByWeek(dailyCollections);
        }

        return dailyCollections.map((item) => ({
            ...item,

            total_collected: Number(
                item.total_collected || 0
            ),

            total_transactions: Number(
                item.total_transactions || 0
            ),
        }));

    }, [
        period,
        dailyCollections,
        monthlyCollections,
    ]);

    const dataKey =
        metric === "AMOUNT"
            ? "total_collected"
            : "total_transactions";

    const chartColor =
        metric === "AMOUNT"
            ? "#10b981"
            : "#3b82f6";

    const hasPayments = chartData.some(
        (item) => item.total_transactions > 0
    );

    const total = chartData.reduce(
        (sum, item) =>
            sum + Number(item[dataKey] || 0),
        0
    );

    const periodOptions = [
        { value: "DAILY", label: "Daily" },
        { value: "WEEKLY", label: "Weekly" },
        { value: "MONTHLY", label: "Monthly" },
    ];

    return (
        <section className={ANALYTICS_CARD_CLASS}>

            {/* HEADER */}

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-emerald-500/10 p-3">
                        <TrendingUp
                            size={22}
                            className="text-emerald-400"
                        />
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-white">
                            Collection Trends
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            Monitor collections over time
                        </p>
                    </div>

                </div>

                {/* PERIOD SELECTOR */}

                <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">

                    {periodOptions.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() =>
                                setPeriod(option.value)
                            }
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                                period === option.value
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}

                </div>

            </div>

            {/* METRIC SELECTOR */}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

                <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {metric === "AMOUNT"
                            ? "Total Collected"
                            : "Total Transactions"}
                    </p>

                    <h3 className="mt-1 text-2xl font-bold text-white">
                        {loading
                            ? "Loading..."
                            : metric === "AMOUNT"
                            ? formatMoney(total)
                            : formatNumber(total)}
                    </h3>
                </div>

                <div className="flex flex-wrap gap-2">

                    <button
                        type="button"
                        onClick={() => setMetric("AMOUNT")}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                            metric === "AMOUNT"
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                : "border-slate-700 text-slate-400 hover:bg-slate-800"
                        }`}
                    >
                        Amount Collected
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            setMetric("TRANSACTIONS")
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                            metric === "TRANSACTIONS"
                                ? "border-blue-500/30 bg-blue-500/10 text-blue-400"
                                : "border-slate-700 text-slate-400 hover:bg-slate-800"
                        }`}
                    >
                        Transactions
                    </button>

                </div>

            </div>

            {/* CHART */}

            <div className="mt-6 h-[320px] min-w-0 w-full">

                {loading ? (

                    <div className="flex h-full animate-pulse items-center justify-center rounded-xl bg-slate-800/40">
                        <p className="text-sm text-slate-400">
                            Loading collection trends...
                        </p>
                    </div>

                ) : !hasPayments ? (

                    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800">

                        <BarChart3
                            size={42}
                            className="text-slate-600"
                        />

                        <p className="mt-4 font-semibold text-slate-300">
                            No collection data
                        </p>

                        <p className="mt-1 text-center text-sm text-slate-500">
                            No payments were recorded within
                            the selected period.
                        </p>

                    </div>

                ) : (

                    <ResponsiveContainer
                        width="100%"
                        height="100%"
                    >
                        <AreaChart
                            data={chartData}
                            margin={{
                                top: 15,
                                right: 15,
                                left: 0,
                                bottom: 10,
                            }}
                        >

                            <defs>
                                <linearGradient
                                    id="collectionTrendGradient"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor={chartColor}
                                        stopOpacity={0.3}
                                    />

                                    <stop
                                        offset="95%"
                                        stopColor={chartColor}
                                        stopOpacity={0.02}
                                    />
                                </linearGradient>
                            </defs>

                            <CartesianGrid
                                stroke="#1e293b"
                                strokeDasharray="4 4"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="date"
                                stroke="#64748b"
                                tick={{
                                    fill: "#94a3b8",
                                    fontSize: 11,
                                }}
                                tickLine={false}
                                axisLine={false}
                                minTickGap={20}
                                tickFormatter={(value) =>
                                    period === "MONTHLY"
                                        ? formatChartMonth(value)
                                        : formatChartDate(value)
                                }
                            />

                            <YAxis
                                stroke="#64748b"
                                tick={{
                                    fill: "#94a3b8",
                                    fontSize: 11,
                                }}
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={
                                    metric === "AMOUNT"
                                }
                                domain={[0, "auto"]}
                                tickFormatter={(value) =>
                                    metric === "AMOUNT"
                                        ? formatCompactMoney(value)
                                        : formatNumber(value)
                                }
                            />

                            <Tooltip
                                content={
                                    <CollectionTooltip
                                        period={period}
                                    />
                                }
                                cursor={{
                                    stroke: "#475569",
                                    strokeDasharray: "4 4",
                                }}
                            />

                            <Area
                                type="linear"
                                dataKey={dataKey}
                                stroke={chartColor}
                                strokeWidth={2.5}
                                fill="url(#collectionTrendGradient)"
                                dot={{
                                    r: chartData.length > 60
                                        ? 0
                                        : 3,
                                    fill: chartColor,
                                    strokeWidth: 0,
                                }}
                                activeDot={{
                                    r: 6,
                                    fill: chartColor,
                                    stroke: "#0f172a",
                                    strokeWidth: 3,
                                }}
                                animationDuration={500}
                            />

                        </AreaChart>
                    </ResponsiveContainer>

                )}

            </div>

            {/* FOOTER */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">

                <div className="flex items-center gap-2">

                    <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                            backgroundColor: chartColor,
                        }}
                    />

                    <span className="text-xs text-slate-400">
                        {metric === "AMOUNT"
                            ? "Amount Collected (KES)"
                            : "Payment Transactions"}
                    </span>

                </div>

                <span className="text-xs text-slate-500">
                    Based on recorded payment dates
                </span>

            </div>

        </section>
    );
}