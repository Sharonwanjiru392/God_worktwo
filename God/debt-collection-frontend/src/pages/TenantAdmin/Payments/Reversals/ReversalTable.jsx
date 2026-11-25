import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    Search,
    Eye,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Undo2,
    AlertCircle,
    X
} from "lucide-react";

import ReversalStatusBadge from "./ReversalStatusBadge";

const PAGE_SIZE = 10;

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2
    }).format(Number(value || 0));

const formatDate = (value) => {
    if (!value) return "N/A";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "N/A";

    return new Intl.DateTimeFormat("en-KE", {
        timeZone: "Africa/Nairobi",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
};

const formatReference = (id) =>
    `REV-${String(id).padStart(6, "0")}`;

const INPUT_CLASS =
    "rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-200 outline-none transition focus:border-blue-500";

const ReversalTable = ({
    reversals = [],
    loading = false,
    error = "",
    onRefresh
}) => {

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST");
    const [page, setPage] = useState(1);

    /* ========================================
       FILTER AND SORT
    ======================================== */

    const filteredReversals = useMemo(() => {
        const term = search.trim().toLowerCase();

        const results = reversals.filter((reversal) => {

            const payment = reversal.payment || {};
            const account = payment.account || {};

            const matchesStatus =
                statusFilter === "ALL" ||
                reversal.status === statusFilter;

            const searchableValues = [
                reversal.reversal_id,
                formatReference(reversal.reversal_id),
                reversal.payment_id,
                `PAY-${String(reversal.payment_id).padStart(6, "0")}`,
                account.customer_name,
                account.account_number,
                payment.transaction_reference,
                reversal.requestedBy?.email,
                reversal.reviewedBy?.email,
                reversal.reason
            ];

            const matchesSearch =
                !term ||
                searchableValues.some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(term)
                );

            return matchesStatus && matchesSearch;
        });

        return results.sort((a, b) => {
            switch (sortBy) {
                case "OLDEST":
                    return (
                        new Date(a.createdAt).getTime() -
                        new Date(b.createdAt).getTime()
                    ) || a.reversal_id - b.reversal_id;

                case "HIGHEST_AMOUNT":
                    return Number(b.amount) - Number(a.amount);

                case "LOWEST_AMOUNT":
                    return Number(a.amount) - Number(b.amount);

                default:
                    return (
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime()
                    ) || b.reversal_id - a.reversal_id;
            }
        });

    }, [reversals, search, statusFilter, sortBy]);

    /* ========================================
       PAGINATION
    ======================================== */

    const totalPages = Math.max(
        1,
        Math.ceil(filteredReversals.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const paginatedReversals = filteredReversals.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    const showingStart =
        filteredReversals.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1;

    const showingEnd = Math.min(
        currentPage * PAGE_SIZE,
        filteredReversals.length
    );

    const hasFilters =
        search !== "" ||
        statusFilter !== "ALL" ||
        sortBy !== "NEWEST";

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
        setSortBy("NEWEST");
        setPage(1);
    };

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

            {/* ========================================
                HEADER
            ======================================== */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">

                <div>
                    <h2 className="text-lg font-semibold text-white">
                        Reversal Requests
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                        View and manage payment reversal requests.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh
                </button>

            </div>

            {/* ========================================
                FILTERS
            ======================================== */}

            <div className="flex flex-col gap-3 border-b border-slate-800 p-5 lg:flex-row">

                <div className="relative flex-1">

                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                        type="text"
                        aria-label="Search reversal requests"
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Search reference, customer, payment..."
                        className={`${INPUT_CLASS} w-full pl-10 placeholder:text-slate-600`}
                    />

                </div>

                <select
                    aria-label="Filter by reversal status"
                    value={statusFilter}
                    onChange={(event) => {
                        setStatusFilter(event.target.value);
                        setPage(1);
                    }}
                    className={INPUT_CLASS}
                >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                </select>

                <select
                    aria-label="Sort reversal requests"
                    value={sortBy}
                    onChange={(event) => {
                        setSortBy(event.target.value);
                        setPage(1);
                    }}
                    className={INPUT_CLASS}
                >
                    <option value="NEWEST">Newest First</option>
                    <option value="OLDEST">Oldest First</option>
                    <option value="HIGHEST_AMOUNT">Highest Amount</option>
                    <option value="LOWEST_AMOUNT">Lowest Amount</option>
                </select>

                {hasFilters && (
                    <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                    >
                        <X size={16} />
                        Clear
                    </button>
                )}

            </div>

            {/* ========================================
                LOADING
            ======================================== */}

            {loading ? (
                <div className="space-y-4 p-6">

                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                        />
                    ))}

                </div>

            ) : error ? (

                /* Error state */

                <div className="flex flex-col items-center px-5 py-14 text-center">

                    <AlertCircle
                        size={36}
                        className="mb-4 text-red-400"
                    />

                    <p className="font-semibold text-white">
                        Unable to load reversal requests
                    </p>

                    <p className="mt-2 text-sm text-slate-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={onRefresh}
                        className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                    >
                        Try Again
                    </button>

                </div>

            ) : filteredReversals.length === 0 ? (

                /* Empty state */

                <div className="flex flex-col items-center px-5 py-16 text-center">

                    <Undo2
                        size={42}
                        className="mb-4 text-slate-600"
                    />

                    <h3 className="font-semibold text-slate-200">
                        {hasFilters
                            ? "No matching requests"
                            : "No reversal requests"}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                        {hasFilters
                            ? "Try adjusting your search or filters."
                            : "Payment reversal requests will appear here."}
                    </p>

                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-4 text-sm font-semibold text-blue-400 hover:text-blue-300"
                        >
                            Clear Filters
                        </button>
                    )}

                </div>

            ) : (

                /* ========================================
                   REVERSAL TABLE
                ======================================== */

                <>

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[1250px] text-left">

                            <thead className="border-b border-slate-800 bg-slate-950/60">

                                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-400">

                                    {[
                                        "Reversal Reference",
                                        "Customer",
                                        "Amount",
                                        "Requested By",
                                        "Requested At",
                                        "Status",
                                        "Reviewed By",
                                        "Actions"
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            className="whitespace-nowrap px-5 py-4"
                                        >
                                            {heading}
                                        </th>
                                    ))}

                                </tr>

                            </thead>

                            <tbody className="divide-y divide-slate-800">

                                {paginatedReversals.map((reversal) => {

                                    const payment =
                                        reversal.payment || {};

                                    const account =
                                        payment.account || {};

                                    return (
                                        <tr
                                            key={reversal.reversal_id}
                                            className="transition hover:bg-slate-800/40"
                                        >

                                            {/* Reference */}

                                            <td className="whitespace-nowrap px-5 py-4">

                                                <Link
                                                    to={`/payments/reversals/${reversal.reversal_id}`}
                                                    className="text-sm font-semibold text-blue-400 hover:text-blue-300"
                                                >
                                                    {formatReference(
                                                        reversal.reversal_id
                                                    )}
                                                </Link>

                                                <Link
                                                    to={`/payments/${reversal.payment_id}`}
                                                    className="mt-1 block text-xs text-slate-500 hover:text-blue-400"
                                                >
                                                    Payment #{reversal.payment_id}
                                                </Link>

                                            </td>

                                            {/* Customer */}

                                            <td className="px-5 py-4">

                                                <p className="text-sm font-medium text-slate-200">
                                                    {account.customer_name ||
                                                        "N/A"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {account.account_number ||
                                                        "N/A"}
                                                </p>

                                            </td>

                                            {/* Amount */}

                                            <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-200">

                                                {formatMoney(
                                                    reversal.amount
                                                )}

                                            </td>

                                            {/* Requester */}

                                            <td className="px-5 py-4">

                                                <p className="break-all text-sm text-slate-300">
                                                    {reversal.requestedBy?.email ||
                                                        `User #${reversal.requested_by}`}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {reversal.requestedBy?.role
                                                        ?.replaceAll("_", " ") ||
                                                        ""}
                                                </p>

                                            </td>

                                            {/* Request date */}

                                            <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-400">

                                                {formatDate(
                                                    reversal.createdAt
                                                )}

                                            </td>

                                            {/* Status */}

                                            <td className="px-5 py-4">

                                                <ReversalStatusBadge
                                                    status={reversal.status}
                                                />

                                            </td>

                                            {/* Reviewer */}

                                            <td className="px-5 py-4">

                                                <p className="break-all text-sm text-slate-300">

                                                    {reversal.reviewedBy?.email ||
                                                        (reversal.reviewed_by
                                                            ? `User #${reversal.reviewed_by}`
                                                            : "Not reviewed")}

                                                </p>

                                                {reversal.reviewed_at && (
                                                    <p className="mt-1 whitespace-nowrap text-xs text-slate-500">
                                                        {formatDate(
                                                            reversal.reviewed_at
                                                        )}
                                                    </p>
                                                )}

                                            </td>

                                            {/* Actions */}

                                            <td className="px-5 py-4">

                                                <Link
                                                    to={`/payments/reversals/${reversal.reversal_id}`}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-400 transition hover:bg-blue-500/20"
                                                >
                                                    <Eye size={15} />
                                                    View
                                                </Link>

                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                    {/* ========================================
                        PAGINATION
                    ======================================== */}

                    <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-800 p-5 sm:flex-row">

                        <p className="text-sm text-slate-400">
                            Showing {showingStart} to {showingEnd} of{" "}
                            {filteredReversals.length} requests
                        </p>

                        <div className="flex items-center gap-3">

                            <button
                                type="button"
                                aria-label="Previous page"
                                onClick={() =>
                                    setPage(
                                        Math.max(1, currentPage - 1)
                                    )
                                }
                                disabled={currentPage === 1}
                                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <span className="text-sm text-slate-300">
                                Page {currentPage} of {totalPages}
                            </span>

                            <button
                                type="button"
                                aria-label="Next page"
                                onClick={() =>
                                    setPage(
                                        Math.min(
                                            totalPages,
                                            currentPage + 1
                                        )
                                    )
                                }
                                disabled={currentPage >= totalPages}
                                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronRight size={18} />
                            </button>

                        </div>

                    </div>

                </>

            )}

        </section>
    );
};

export default ReversalTable;