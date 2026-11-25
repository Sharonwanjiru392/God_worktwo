
import { useMemo, useState } from "react";

import {
    Search,
    BarChart3,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import {
    formatMoney,
    formatNumber,
    formatPercent,
    ANALYTICS_CARD_CLASS,
} from "./analyticsUtils";

const PAGE_SIZE = 5;

export default function PerformanceBreakdown({
    title,
    description,
    data = [],
    totalCollected = 0,
    icon: Icon = BarChart3,
    color = "#3b82f6",
    loading = false,
    entityLabel = "Name",
}) {
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("AMOUNT_DESC");
    const [page, setPage] = useState(1);

    const filteredData = useMemo(() => {
        const query = search.trim().toLowerCase();

        const rows = data
            .filter((item) =>
                String(item.name || "")
                    .toLowerCase()
                    .includes(query)
            )
            .map((item) => ({
                ...item,

                total_collected: Number(
                    item.total_collected || 0
                ),

                total_transactions: Number(
                    item.total_transactions || 0
                ),

                contribution:
                    Number(totalCollected) > 0
                        ? (
                            Number(item.total_collected || 0) /
                            Number(totalCollected)
                        ) * 100
                        : 0,
            }));

        return rows.sort((a, b) => {
            switch (sortBy) {
                case "AMOUNT_ASC":
                    return a.total_collected -
                        b.total_collected;

                case "TRANSACTIONS_DESC":
                    return b.total_transactions -
                        a.total_transactions;

                case "NAME_ASC":
                    return String(a.name).localeCompare(
                        String(b.name)
                    );

                default:
                    return b.total_collected -
                        a.total_collected;
            }
        });

    }, [data, search, sortBy, totalCollected]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredData.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const startIndex =
        (currentPage - 1) * PAGE_SIZE;

    const visibleData = filteredData.slice(
        startIndex,
        startIndex + PAGE_SIZE
    );

    const breakdownTotal = data.reduce(
        (sum, item) =>
            sum + Number(item.total_collected || 0),
        0
    );

    return (
        <section className={ANALYTICS_CARD_CLASS}>

            {/* HEADER */}

            <div className="flex items-start gap-3">

                <div
                    className="rounded-xl p-3"
                    style={{
                        backgroundColor: `${color}18`,
                    }}
                >
                    <Icon
                        size={22}
                        style={{ color }}
                    />
                </div>

                <div className="min-w-0">

                    <h2 className="text-lg font-bold text-white">
                        {title}
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        {description}
                    </p>

                </div>

            </div>

            {/* SUMMARY */}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">

                <div>
                    <p className="text-xs text-slate-500">
                        Total Collected
                    </p>

                    <p className="mt-1 text-xl font-bold text-white">
                        {loading
                            ? "Loading..."
                            : formatMoney(breakdownTotal)}
                    </p>
                </div>

                <div className="text-right">
                    <p className="text-xs text-slate-500">
                        Groups with Payments
                    </p>

                    <p className="mt-1 text-lg font-bold text-slate-200">
                        {loading
                            ? "..."
                            : formatNumber(data.length)}
                    </p>
                </div>

            </div>

            {/* SEARCH AND SORT */}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">

                <div className="relative min-w-0 flex-1">

                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder={`Search ${entityLabel.toLowerCase()}...`}
                        aria-label={`Search ${entityLabel}`}
                        className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500"
                    />

                </div>

                <select
                    value={sortBy}
                    aria-label="Sort performance"
                    onChange={(event) => {
                        setSortBy(event.target.value);
                        setPage(1);
                    }}
                    className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-blue-500"
                >
                    <option value="AMOUNT_DESC">
                        Highest Amount
                    </option>

                    <option value="AMOUNT_ASC">
                        Lowest Amount
                    </option>

                    <option value="TRANSACTIONS_DESC">
                        Most Transactions
                    </option>

                    <option value="NAME_ASC">
                        Name A-Z
                    </option>
                </select>

            </div>

            {/* PERFORMANCE TABLE */}

            <div className="mt-5 overflow-x-auto">

                <table className="w-full min-w-[540px] text-left">

                    <thead>

                        <tr className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500">

                            <th className="px-2 py-3">
                                #
                            </th>

                            <th className="px-2 py-3">
                                {entityLabel}
                            </th>

                            <th className="px-2 py-3 text-right">
                                Transactions
                            </th>

                            <th className="px-2 py-3 text-right">
                                Collected
                            </th>

                            <th className="px-2 py-3 text-right">
                                Contribution
                            </th>

                        </tr>

                    </thead>

                    <tbody className="divide-y divide-slate-800">

                        {loading ? (

                            Array.from({ length: 4 }).map(
                                (_, index) => (
                                    <tr key={index}>
                                        <td
                                            colSpan={5}
                                            className="px-2 py-4"
                                        >
                                            <div className="h-8 animate-pulse rounded-lg bg-slate-800" />
                                        </td>
                                    </tr>
                                )
                            )

                        ) : visibleData.length === 0 ? (

                            <tr>
                                <td
                                    colSpan={5}
                                    className="py-12 text-center"
                                >
                                    <BarChart3
                                        size={32}
                                        className="mx-auto text-slate-600"
                                    />

                                    <p className="mt-3 text-sm font-medium text-slate-400">
                                        {search
                                            ? "No matching results"
                                            : "No collection data available"}
                                    </p>
                                </td>
                            </tr>

                        ) : (

                            visibleData.map((item, index) => (
                                <tr
                                    key={`${item.name}-${startIndex + index}`}
                                    className="transition hover:bg-slate-800/40"
                                >

                                    <td className="px-2 py-4 text-sm text-slate-500">
                                        {startIndex + index + 1}
                                    </td>

                                    <td className="max-w-[200px] px-2 py-4">

                                        <p className="break-words text-sm font-medium text-slate-200">
                                            {item.name}
                                        </p>

                                    </td>

                                    <td className="px-2 py-4 text-right text-sm text-slate-300">
                                        {formatNumber(
                                            item.total_transactions
                                        )}
                                    </td>

                                    <td className="whitespace-nowrap px-2 py-4 text-right text-sm font-semibold text-emerald-400">
                                        {formatMoney(
                                            item.total_collected
                                        )}
                                    </td>

                                    <td className="px-2 py-4">

                                        <div className="ml-auto min-w-[80px] max-w-[120px]">

                                            <p className="mb-2 text-right text-xs font-medium text-slate-300">
                                                {formatPercent(
                                                    item.contribution
                                                )}
                                            </p>

                                            <div className="h-2 overflow-hidden rounded-full bg-slate-800">

                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        backgroundColor: color,

                                                        width: `${Math.min(
                                                            100,
                                                            Math.max(
                                                                0,
                                                                item.contribution
                                                            )
                                                        )}%`,
                                                    }}
                                                />

                                            </div>

                                        </div>

                                    </td>

                                </tr>
                            ))

                        )}

                    </tbody>

                </table>

            </div>

            {/* PAGINATION */}

            {!loading && filteredData.length > 0 && (

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">

                    <p className="text-xs text-slate-500">
                        Showing {startIndex + 1}-
                        {Math.min(
                            startIndex + PAGE_SIZE,
                            filteredData.length
                        )} of {filteredData.length}
                    </p>

                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={currentPage === 1}
                            onClick={() =>
                                setPage(currentPage - 1)
                            }
                            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            <ChevronLeft size={16} />
                        </button>

                        <span className="px-2 text-xs text-slate-400">
                            {currentPage} / {totalPages}
                        </span>

                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={currentPage >= totalPages}
                            onClick={() =>
                                setPage(currentPage + 1)
                            }
                            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            <ChevronRight size={16} />
                        </button>

                    </div>

                </div>

            )}

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Contribution represents the percentage of
                total collections within the selected filters.
            </p>

        </section>
    );
}