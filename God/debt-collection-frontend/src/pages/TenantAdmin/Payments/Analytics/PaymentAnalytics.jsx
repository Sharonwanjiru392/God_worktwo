
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    AlertCircle,
    BarChart3,
    CalendarDays,
    Info,
} from "lucide-react";

import paymentService from "../../../../services/paymentService";

import AnalyticsFilters from "./AnalyticsFilters";
import AnalyticsStats from "./AnalyticsStats";
import CollectionTrendChart from "./CollectionTrendChart";
import PaymentMethodChart from "./PaymentMethodChart";

import TeamPerformance from "./TeamPerformance";
import AgentPerformance from "./AgentPerformance";
import PortfolioPerformance from "./PortfolioPerformance";
import ClientPerformance from "./ClientPerformance";
import CampaignPerformance from "./CampaignPerformance";

import AnalyticsExport from "./AnalyticsExport";

import {
    getDefaultFilters,
    formatChartDate,
} from "./analyticsUtils";

// ==========================================
// FILTER OPTION HELPERS
// ==========================================

const buildOptions = (rows = [], idField) => {
    return rows
        .filter((item) => item[idField] != null)
        .map((item) => ({
            value: String(item[idField]),
            label: item.name || `#${item[idField]}`,
        }))
        .sort((a, b) =>
            a.label.localeCompare(b.label)
        );
};

const getFilterOptions = (analytics) => ({
    clients: buildOptions(
        analytics.client_performance,
        "client_id"
    ),

    portfolios: buildOptions(
        analytics.portfolio_performance,
        "portfolio_id"
    ),

    teams: buildOptions(
        analytics.team_performance,
        "team_id"
    ),

    agents: buildOptions(
        analytics.agent_performance,
        "agent_id"
    ),

    campaigns: buildOptions(
        analytics.campaign_performance,
        "campaign_id"
    ),
});

const hasAdvancedFilters = (filters) => {
    return [
        "client_id",
        "portfolio_id",
        "team_id",
        "agent_id",
        "campaign_id",
        "payment_method",
    ].some((field) => Boolean(filters[field]));
};

// ==========================================
// MAIN ANALYTICS PAGE
// ==========================================

export default function PaymentAnalytics() {
    const [filters, setFilters] = useState(
        getDefaultFilters
    );

    const [analytics, setAnalytics] = useState(null);

    const [filterOptions, setFilterOptions] =
        useState({});

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const requestRef = useRef(0);

    // ======================================
    // FETCH ANALYTICS
    // ======================================

    const loadAnalytics = useCallback(
        async (selectedFilters) => {
            const requestId = ++requestRef.current;

            setLoading(true);
            setError("");

            try {
                const dateFilters = {
                    start_date:
                        selectedFilters.start_date,

                    end_date:
                        selectedFilters.end_date,
                };

                const filteredRequest =
                    paymentService.getPaymentAnalytics(
                        selectedFilters
                    );

                const unfilteredRequest =
                    hasAdvancedFilters(selectedFilters)
                        ? paymentService.getPaymentAnalytics(
                            dateFilters
                        )
                        : filteredRequest;

                const [
                    filteredResponse,
                    unfilteredResponse,
                ] = await Promise.all([
                    filteredRequest,
                    unfilteredRequest,
                ]);

                if (requestId !== requestRef.current) {
                    return;
                }

                if (
                    !filteredResponse?.success ||
                    !filteredResponse?.data ||
                    !unfilteredResponse?.success ||
                    !unfilteredResponse?.data
                ) {
                    throw new Error(
                        "Invalid analytics response"
                    );
                }

                setAnalytics(filteredResponse.data);

                setFilterOptions((previous) => {
                    const next = getFilterOptions(
                        unfilteredResponse.data
                    );

                    // Preserve selected options if they
                    // have no payments in the new period.
                    const fields = {
                        clients: "client_id",
                        portfolios: "portfolio_id",
                        teams: "team_id",
                        agents: "agent_id",
                        campaigns: "campaign_id",
                    };

                    Object.entries(fields).forEach(
                        ([key, field]) => {
                            const selected = String(
                                selectedFilters[field] || ""
                            );

                            if (
                                selected &&
                                !next[key].some(
                                    item =>
                                        item.value === selected
                                )
                            ) {
                                const existing =
                                    previous[key]?.find(
                                        item =>
                                            item.value === selected
                                    );

                                next[key].push(
                                    existing || {
                                        value: selected,
                                        label: `#${selected}`,
                                    }
                                );
                            }
                        }
                    );

                    return next;
                });

            } catch (error) {
                if (requestId !== requestRef.current) {
                    return;
                }

                console.error(
                    "Failed to load payment analytics:",
                    error
                );

                setAnalytics(null);

                setError(
                    error.response?.data?.message ||
                    "Unable to load payment analytics."
                );

            } finally {
                if (requestId === requestRef.current) {
                    setLoading(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        loadAnalytics(filters);

        return () => {
            requestRef.current += 1;
        };
    }, [filters, loadAnalytics]);

    const handleApplyFilters = (nextFilters) => {
        setFilters({ ...nextFilters });
    };

    const summary = analytics?.summary || {};

    const totalCollected =
        Number(summary.total_collected || 0);

    const performanceProps = {
        totalCollected,
        loading,
    };

    const appliedFilters =
        analytics?.filters || filters;

    return (
        <div className="mx-auto w-full max-w-[1600px] space-y-6">

            {/* BACK BUTTON */}

            <Link
                to="/payments"
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-blue-400"
            >
                <ArrowLeft size={17} />
                Back to Payments
            </Link>

            {/* PAGE HEADER */}

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                <div className="flex items-start gap-4">

                    <div className="rounded-2xl bg-blue-500/10 p-4">
                        <BarChart3
                            size={28}
                            className="text-blue-400"
                        />
                    </div>

                    <div>

                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                            Payment Management
                        </p>

                        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
                            Payment Analytics
                        </h1>

                        <p className="mt-2 text-sm text-slate-400">
                            Monitor collections, payment trends
                            and financial performance.
                        </p>

                    </div>

                </div>

                <div className="flex flex-wrap items-center gap-3">

                    <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                            loadAnalytics(filters)
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={
                                loading ? "animate-spin" : ""
                            }
                        />

                        Refresh
                    </button>

                    <AnalyticsExport
                        analytics={analytics}
                        disabled={loading || Boolean(error)}
                    />

                </div>

            </div>

            {/* FILTERS */}

            <AnalyticsFilters
                filters={filters}
                options={filterOptions}
                loading={loading}
                onApply={handleApplyFilters}
            />

            {/* ERROR STATE */}

            {error && (

                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
                >

                    <div className="flex items-center gap-3">

                        <AlertCircle
                            size={22}
                            className="shrink-0 text-red-400"
                        />

                        <div>
                            <p className="font-semibold text-red-400">
                                Failed to load analytics
                            </p>

                            <p className="mt-1 text-sm text-red-300">
                                {error}
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            loadAnalytics(filters)
                        }
                        className="rounded-lg border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10"
                    >
                        Try Again
                    </button>

                </div>

            )}

            {!error && (

                <>

                    {/* REPORT PERIOD */}

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div className="inline-flex items-center gap-2 text-sm text-slate-400">

                            <CalendarDays
                                size={16}
                                className="text-blue-400"
                            />

                            <span>
                                {loading
                                    ? "Loading report..."
                                    : `${formatChartDate(
                                        appliedFilters.start_date
                                    )} ${appliedFilters.start_date?.slice(0, 4)} to ${formatChartDate(
                                        appliedFilters.end_date
                                    )} ${appliedFilters.end_date?.slice(0, 4)}`}
                            </span>

                        </div>

                        <span className="text-xs text-slate-500">
                            Currency: KES | Timezone: EAT
                        </span>

                    </div>

                    {/* SUMMARY CARDS */}

                    <AnalyticsStats
                        summary={summary}
                        loading={loading}
                    />

                    {/* CHARTS */}

                    <div className="grid min-w-0 gap-6 xl:grid-cols-3">

                        <div className="min-w-0 xl:col-span-2">

                            <CollectionTrendChart
                                dailyCollections={
                                    analytics?.daily_collections || []
                                }

                                monthlyCollections={
                                    analytics?.monthly_collections || []
                                }

                                loading={loading}
                            />

                        </div>

                        <div className="min-w-0">

                            <PaymentMethodChart
                                paymentMethods={
                                    analytics?.payment_methods || []
                                }

                                loading={loading}
                            />

                        </div>

                    </div>

                    {/* TEAM AND AGENT PERFORMANCE */}

                    <div className="grid min-w-0 gap-6 2xl:grid-cols-2">

                        <TeamPerformance
                            data={
                                analytics?.team_performance || []
                            }

                            {...performanceProps}
                        />

                        <AgentPerformance
                            data={
                                analytics?.agent_performance || []
                            }

                            {...performanceProps}
                        />

                    </div>

                    {/* PORTFOLIO AND CLIENT PERFORMANCE */}

                    <div className="grid min-w-0 gap-6 2xl:grid-cols-2">

                        <PortfolioPerformance
                            data={
                                analytics?.portfolio_performance || []
                            }

                            {...performanceProps}
                        />

                        <ClientPerformance
                            data={
                                analytics?.client_performance || []
                            }

                            {...performanceProps}
                        />

                    </div>

                    {/* CAMPAIGN PERFORMANCE */}

                    <CampaignPerformance
                        data={
                            analytics?.campaign_performance || []
                        }

                        {...performanceProps}
                    />

                    {/* ATTRIBUTION INFORMATION */}

                    <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

                        <Info
                            size={19}
                            className="mt-0.5 shrink-0 text-blue-400"
                        />

                        <div>

                            <p className="text-sm font-semibold text-blue-300">
                                About this report
                            </p>

                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                Team, agent and campaign collections
                                are attributed using the assignments
                                recorded when payments were created.
                                Portfolio and client collections use
                                current account assignments.
                                Unassigned payments remain included
                                in collection totals.
                            </p>

                        </div>

                    </div>

                </>

            )}

        </div>
    );
}