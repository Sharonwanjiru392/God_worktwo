
import { useState } from "react";

import {
    Filter,
    CalendarDays,
    RotateCcw,
    Search,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

import {
    getNairobiToday,
    getDefaultFilters,
    ANALYTICS_CARD_CLASS,
} from "./analyticsUtils";

const INPUT_CLASS =
    "w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500 disabled:opacity-50";

const DATE_PRESETS = [
    { value: "TODAY", label: "Today" },
    { value: "YESTERDAY", label: "Yesterday" },
    { value: "LAST_7_DAYS", label: "Last 7 Days" },
    { value: "LAST_30_DAYS", label: "Last 30 Days" },
    { value: "THIS_MONTH", label: "This Month" },
    { value: "LAST_MONTH", label: "Last Month" },
    { value: "CUSTOM", label: "Custom Range" },
];

const PAYMENT_METHODS = [
    { value: "MPESA", label: "M-Pesa" },
    { value: "BANK", label: "Bank Transfer" },
    { value: "CASH", label: "Cash" },
    { value: "CARD", label: "Card" },
    { value: "OTHER", label: "Other" },
];

const shiftDate = (value, days) => {
    const date = new Date(`${value}T00:00:00Z`);

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
};

const getPresetDates = (preset) => {
    const today = getNairobiToday();

    const monthStart = `${today.slice(0, 7)}-01`;

    switch (preset) {
        case "TODAY":
            return {
                start_date: today,
                end_date: today,
            };

        case "YESTERDAY":
            return {
                start_date: shiftDate(today, -1),
                end_date: shiftDate(today, -1),
            };

        case "LAST_7_DAYS":
            return {
                start_date: shiftDate(today, -6),
                end_date: today,
            };

        case "LAST_30_DAYS":
            return {
                start_date: shiftDate(today, -29),
                end_date: today,
            };

        case "LAST_MONTH": {
            const previousMonthEnd =
                shiftDate(monthStart, -1);

            return {
                start_date:
                    `${previousMonthEnd.slice(0, 7)}-01`,

                end_date: previousMonthEnd,
            };
        }

        default:
            return {
                start_date: monthStart,
                end_date: today,
            };
    }
};

function FilterSelect({
    label,
    value,
    options = [],
    onChange,
    placeholder,
    disabled = false,
}) {
    return (
        <label className="block min-w-0">

            <span className="mb-2 block text-xs font-medium text-slate-400">
                {label}
            </span>

            <select
                value={value}
                disabled={disabled}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                className={INPUT_CLASS}
            >
                <option value="">
                    {placeholder}
                </option>

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

        </label>
    );
}

export default function AnalyticsFilters({
    filters,
    onApply,
    options = {},
    loading = false,
}) {
    const [draft, setDraft] = useState(filters);

    const [preset, setPreset] =
        useState("THIS_MONTH");

    const [expanded, setExpanded] =
        useState(true);

    const [error, setError] = useState("");

    const updateField = (field, value) => {
        setDraft((previous) => ({
            ...previous,
            [field]: value,
        }));

        setError("");
    };

    const handlePreset = (value) => {
        setPreset(value);
        setError("");

        if (value === "CUSTOM") return;

        setDraft((previous) => ({
            ...previous,
            ...getPresetDates(value),
        }));
    };

    const handleDateChange = (field, value) => {
        setPreset("CUSTOM");
        updateField(field, value);
    };

    const handleApply = (event) => {
        event.preventDefault();

        if (!draft.start_date || !draft.end_date) {
            setError("Please select both dates.");
            return;
        }

        if (draft.start_date > draft.end_date) {
            setError(
                "Start date cannot be after end date."
            );
            return;
        }

        if (draft.end_date > getNairobiToday()) {
            setError(
                "End date cannot be in the future."
            );
            return;
        }

        const days =
            (
                new Date(`${draft.end_date}T00:00:00Z`) -
                new Date(`${draft.start_date}T00:00:00Z`)
            ) / 86400000 + 1;

        if (days > 366) {
            setError(
                "Date range cannot exceed 366 days."
            );
            return;
        }

        setError("");
        onApply({ ...draft });
    };

    const handleReset = () => {
        const defaults = getDefaultFilters();

        setDraft(defaults);
        setPreset("THIS_MONTH");
        setError("");

        onApply(defaults);
    };

    const activeFilterCount = [
        "client_id",
        "portfolio_id",
        "team_id",
        "agent_id",
        "campaign_id",
        "payment_method",
    ].filter((field) => Boolean(draft[field])).length;

    return (
        <section className={ANALYTICS_CARD_CLASS}>

            {/* HEADER */}

            <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-blue-500/10 p-3">
                        <Filter
                            size={21}
                            className="text-blue-400"
                        />
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-white">
                            Analytics Filters
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Customize your collection reports
                        </p>
                    </div>

                </div>

                <button
                    type="button"
                    aria-label="Toggle filters"
                    aria-expanded={expanded}
                    onClick={() =>
                        setExpanded(!expanded)
                    }
                    className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-400 hover:bg-slate-800"
                >
                    {activeFilterCount > 0 && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">
                            {activeFilterCount}
                        </span>
                    )}

                    {expanded
                        ? <ChevronUp size={18} />
                        : <ChevronDown size={18} />}
                </button>

            </div>

            {expanded && (
                <form
                    onSubmit={handleApply}
                    className="mt-6 space-y-5"
                >

                    {/* DATE FILTERS */}

                    <div className="grid gap-4 md:grid-cols-3">

                        <FilterSelect
                            label="Date Range"
                            value={preset}
                            options={DATE_PRESETS}
                            onChange={handlePreset}
                            placeholder="Select date range"
                            disabled={loading}
                        />

                        <label className="block">

                            <span className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                                <CalendarDays size={14} />
                                Start Date
                            </span>

                            <input
                                type="date"
                                required
                                value={draft.start_date}
                                max={getNairobiToday()}
                                disabled={loading}
                                onChange={(event) =>
                                    handleDateChange(
                                        "start_date",
                                        event.target.value
                                    )
                                }
                                className={`${INPUT_CLASS} [color-scheme:dark]`}
                            />

                        </label>

                        <label className="block">

                            <span className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                                <CalendarDays size={14} />
                                End Date
                            </span>

                            <input
                                type="date"
                                required
                                value={draft.end_date}
                                min={draft.start_date}
                                max={getNairobiToday()}
                                disabled={loading}
                                onChange={(event) =>
                                    handleDateChange(
                                        "end_date",
                                        event.target.value
                                    )
                                }
                                className={`${INPUT_CLASS} [color-scheme:dark]`}
                            />

                        </label>

                    </div>

                    {/* ADVANCED FILTERS */}

                    <div className="border-t border-slate-800 pt-5">

                        <p className="mb-4 text-sm font-semibold text-slate-300">
                            Advanced Filters
                        </p>

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                            {[
                                {
                                    label: "Client",
                                    field: "client_id",
                                    options: options.clients,
                                    placeholder: "All Clients",
                                },
                                {
                                    label: "Portfolio",
                                    field: "portfolio_id",
                                    options: options.portfolios,
                                    placeholder: "All Portfolios",
                                },
                                {
                                    label: "Team",
                                    field: "team_id",
                                    options: options.teams,
                                    placeholder: "All Teams",
                                },
                                {
                                    label: "Agent",
                                    field: "agent_id",
                                    options: options.agents,
                                    placeholder: "All Agents",
                                },
                                {
                                    label: "Campaign",
                                    field: "campaign_id",
                                    options: options.campaigns,
                                    placeholder: "All Campaigns",
                                },
                                {
                                    label: "Payment Method",
                                    field: "payment_method",
                                    options: PAYMENT_METHODS,
                                    placeholder: "All Methods",
                                },
                            ].map((field) => (
                                <FilterSelect
                                    key={field.field}
                                    label={field.label}
                                    value={draft[field.field]}
                                    options={field.options || []}
                                    placeholder={field.placeholder}
                                    disabled={loading}
                                    onChange={(value) =>
                                        updateField(
                                            field.field,
                                            value
                                        )
                                    }
                                />
                            ))}

                        </div>

                    </div>

                    {error && (
                        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    {/* ACTION BUTTONS */}

                    <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-5">

                        <button
                            type="button"
                            disabled={loading}
                            onClick={handleReset}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                        >
                            <RotateCcw size={16} />
                            Reset Filters
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                        >
                            <Search size={16} />

                            {loading
                                ? "Loading..."
                                : "Apply Filters"}
                        </button>

                    </div>

                </form>
            )}

        </section>
    );
}
