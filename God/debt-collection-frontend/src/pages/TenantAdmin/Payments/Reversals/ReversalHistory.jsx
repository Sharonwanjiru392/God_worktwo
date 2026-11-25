import {
    History,
    RefreshCw,
    AlertCircle,
    UserRound,
    CalendarDays,
    Wallet,
    FileText,
    ShieldCheck
} from "lucide-react";

import ReversalStatusBadge from "./ReversalStatusBadge";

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

const InfoItem = ({ icon: Icon, label, value }) => (
    <div className="flex items-start gap-3">

        <div className="rounded-lg bg-slate-800 p-2 text-slate-400">
            <Icon size={16} />
        </div>

        <div className="min-w-0">
            <p className="text-xs text-slate-500">
                {label}
            </p>

            <p className="mt-1 break-words text-sm font-medium text-slate-200">
                {value || "N/A"}
            </p>
        </div>

    </div>
);

const ReversalHistory = ({
    reversals = [],
    loading = false,
    error = "",
    onRefresh
}) => {

    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">

            {/* Header */}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <History size={22} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-white">
                            Reversal History
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Track reversal requests and review decisions.
                        </p>
                    </div>

                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                >
                    <RefreshCw
                        size={15}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh
                </button>

            </div>

            {/* Loading */}

            {loading ? (
                <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">

                    <RefreshCw
                        size={20}
                        className="animate-spin text-blue-400"
                    />

                    Loading reversal history...

                </div>

            ) : error ? (

                /* Error */

                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">

                    <div className="flex items-start gap-3 text-sm text-red-400">

                        <AlertCircle
                            size={20}
                            className="shrink-0"
                        />

                        {error}

                    </div>

                    <button
                        type="button"
                        onClick={onRefresh}
                        className="mt-3 text-sm font-semibold text-red-300 underline"
                    >
                        Try Again
                    </button>

                </div>

            ) : reversals.length === 0 ? (

                /* Empty state */

                <div className="rounded-xl border border-dashed border-slate-700 px-4 py-12 text-center">

                    <History
                        size={38}
                        className="mx-auto mb-4 text-slate-600"
                    />

                    <p className="font-medium text-slate-300">
                        No reversal requests
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                        This payment has no reversal history.
                    </p>

                </div>

            ) : (

                /* Reversal records */

                <div className="space-y-4">

                    {reversals.map((reversal) => (

                        <article
                            key={reversal.reversal_id}
                            className="rounded-xl border border-slate-800 bg-slate-950 p-5"
                        >

                            {/* Request header */}

                            <div className="flex flex-wrap items-start justify-between gap-3">

                                <div>
                                    <p className="font-semibold text-white">
                                        REV-{String(
                                            reversal.reversal_id
                                        ).padStart(6, "0")}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                        Payment #{reversal.payment_id}
                                    </p>
                                </div>

                                <ReversalStatusBadge
                                    status={reversal.status}
                                />

                            </div>

                            {/* Request information */}

                            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                                <InfoItem
                                    icon={Wallet}
                                    label="Reversal Amount"
                                    value={formatMoney(
                                        reversal.amount
                                    )}
                                />

                                <InfoItem
                                    icon={UserRound}
                                    label="Requested By"
                                    value={
                                        reversal.requestedBy?.email ||
                                        `User #${reversal.requested_by}`
                                    }
                                />

                                <InfoItem
                                    icon={CalendarDays}
                                    label="Requested At"
                                    value={formatDate(
                                        reversal.createdAt
                                    )}
                                />

                            </div>

                            {/* Reason */}

                            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-4">

                                <div className="mb-3 flex items-center gap-2 text-slate-400">

                                    <FileText size={16} />

                                    <p className="text-xs font-semibold uppercase tracking-wide">
                                        Reason for Reversal
                                    </p>

                                </div>

                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
                                    {reversal.reason ||
                                        "No reason provided."}
                                </p>

                            </div>

                            {/* Pending information */}

                            {reversal.status === "PENDING" && (
                                <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

                                    <p className="text-xs leading-relaxed text-amber-400">
                                        Awaiting review by another
                                        authorized user. No financial
                                        changes have been made.
                                    </p>

                                </div>
                            )}

                            {/* Review information */}

                            {reversal.status !== "PENDING" && (

                                <div className="mt-5 border-t border-slate-800 pt-5">

                                    <div className="mb-4 flex items-center gap-2">

                                        <ShieldCheck
                                            size={18}
                                            className="text-blue-400"
                                        />

                                        <h3 className="text-sm font-semibold text-slate-200">
                                            Review Information
                                        </h3>

                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                                        <InfoItem
                                            icon={UserRound}
                                            label="Reviewed By"
                                            value={
                                                reversal.reviewedBy?.email ||
                                                (
                                                    reversal.reviewed_by
                                                        ? `User #${reversal.reviewed_by}`
                                                        : "N/A"
                                                )
                                            }
                                        />

                                        <InfoItem
                                            icon={CalendarDays}
                                            label="Reviewed At"
                                            value={formatDate(
                                                reversal.reviewed_at
                                            )}
                                        />

                                    </div>

                                    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-4">

                                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Review Notes
                                        </p>

                                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
                                            {reversal.review_notes ||
                                                "No review notes provided."}
                                        </p>

                                    </div>

                                    {reversal.status === "APPROVED" && (
                                        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">

                                            <p className="text-xs leading-relaxed text-emerald-400">
                                                Reversal approved.
                                                The account balance has
                                                been adjusted and the
                                                original payment excluded
                                                from collection totals.
                                            </p>

                                        </div>
                                    )}

                                    {reversal.status === "REJECTED" && (
                                        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">

                                            <p className="text-xs leading-relaxed text-red-400">
                                                Reversal rejected.
                                                This request did not
                                                change the original payment
                                                or account balance.
                                            </p>

                                        </div>
                                    )}

                                </div>

                            )}

                        </article>

                    ))}

                </div>

            )}

        </section>
    );
};

export default ReversalHistory;