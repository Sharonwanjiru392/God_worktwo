import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    Download,
    Eye,
    ChevronLeft,
    ChevronRight,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Undo2,
    Receipt,
    X,
    HelpCircle
} from "lucide-react";

const PAGE_SIZE = 10;

const METHOD_LABELS = {
    MPESA: "M-Pesa",
    BANK: "Bank Transfer",
    CASH: "Cash",
    CARD: "Card",
    OTHER: "Other"
};

const formatMoney = (amount) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2
    }).format(Number(amount || 0));

const formatDate = (value, includeTime = false) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        day: "2-digit",
        month: "short",
        year: "numeric",
        ...(includeTime && {
            hour: "2-digit",
            minute: "2-digit"
        })
    }).format(date);
};

const getPaymentReference = (paymentId) =>
    `PAY-${String(paymentId).padStart(6, "0")}`;

const toTime = (value) => {
    const time = new Date(value).getTime();

    return Number.isNaN(time) ? 0 : time;
};

/* ========================================
   PAYMENT STATUS BADGE
======================================== */

const PaymentStatusBadge = ({ status }) => {

    const config = {
        RECORDED: {
            label: "Recorded",
            icon: CheckCircle2,
            classes:
                "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
        },

        REVERSED: {
            label: "Reversed",
            icon: Undo2,
            classes:
                "border-red-500/20 bg-red-500/10 text-red-400"
        }
    };

    const current = config[status] || {
        label: status || "Unknown",
        icon: HelpCircle,
        classes:
            "border-slate-700 bg-slate-800 text-slate-400"
    };

    const Icon = current.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${current.classes}`}
        >
            <Icon size={13} />

            {current.label}
        </span>
    );
};

/* ========================================
   PAYMENT METHOD BADGE
======================================== */

const PaymentMethodBadge = ({ method }) => {

    const colors = {
        MPESA: "bg-green-500/10 text-green-400",
        BANK: "bg-blue-500/10 text-blue-400",
        CASH: "bg-amber-500/10 text-amber-400",
        CARD: "bg-violet-500/10 text-violet-400",
        OTHER: "bg-slate-800 text-slate-300"
    };

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium ${
                colors[method] || colors.OTHER
            }`}
        >
            {METHOD_LABELS[method] || method || "Unknown"}
        </span>
    );
};

/* ========================================
   CSV EXPORT
======================================== */

const escapeCSV = (value) => {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.

    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
};

const exportPaymentsCSV = (payments) => {

    if (!payments.length) return;

    const headers = [
        "Payment ID",
        "Payment Reference",
        "Customer Name",
        "Account Number",
        "Original Amount (KES)",
        "Valid Collection Amount (KES)",
        "Reversed Amount (KES)",
        "Payment Method",
        "Transaction Reference",
        "Payment Date",
        "Payment Status",
        "Reversed At",
        "Recorded By"
    ];

    const rows = payments.map((payment) => {

        const isRecorded = payment.status === "RECORDED";
        const isReversed = payment.status === "REVERSED";

        const amount = Number(payment.amount || 0);

        return [
            payment.payment_id,

            getPaymentReference(payment.payment_id),

            payment.account?.customer_name || "",

            payment.account?.account_number || "",

            amount.toFixed(2),

            isRecorded ? amount.toFixed(2) : "0.00",

            isReversed ? amount.toFixed(2) : "0.00",

            METHOD_LABELS[payment.payment_method] ||
                payment.payment_method,

            payment.transaction_reference || "",

            formatDate(payment.payment_date),

            payment.status || "UNKNOWN",

            payment.reversed_at
                ? formatDate(payment.reversed_at, true)
                : "",

            payment.recordedBy?.email || ""
        ];
    });

    const csv = [
        headers.map(escapeCSV).join(","),

        ...rows.map((row) =>
            row.map(escapeCSV).join(",")
        )
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csv],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date()).replace(/\//g, "-");

    link.download = `payments-${date}.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/* ========================================
   SORT ICON
======================================== */

const SortIcon = ({ sort, column }) => {

    if (sort.key !== column) {
        return <ArrowUpDown size={14} />;
    }

    return sort.dir === "asc"
        ? <ArrowUp size={14} />
        : <ArrowDown size={14} />;
};

/* ========================================
   MAIN PAYMENT TABLE
======================================== */

const PaymentTable = ({
    payments = [],
    loading = false,
    error = "",
    onRetry
}) => {

    const [search, setSearch] = useState("");

    const [method, setMethod] = useState("ALL");

    const [status, setStatus] = useState("ALL");

    const [sort, setSort] = useState({
        key: "payment_date",
        dir: "desc"
    });

    const [page, setPage] = useState(1);

    /* ========================================
       FILTER AND SORT PAYMENTS
    ======================================== */

    const filteredPayments = useMemo(() => {

        const term = search.trim().toLowerCase();

        const filtered = payments.filter((payment) => {

            const paymentMethod = String(
                payment.payment_method || ""
            ).toUpperCase();

            const paymentStatus = String(
                payment.status || "UNKNOWN"
            ).toUpperCase();

            if (
                method !== "ALL" &&
                paymentMethod !== method
            ) {
                return false;
            }

            if (
                status !== "ALL" &&
                paymentStatus !== status
            ) {
                return false;
            }

            if (!term) return true;

            const searchableValues = [
                payment.payment_id,

                getPaymentReference(payment.payment_id),

                payment.transaction_reference,

                payment.account?.customer_name,

                payment.account?.account_number,

                payment.payment_method,

                METHOD_LABELS[payment.payment_method],

                payment.recordedBy?.email,

                payment.status
            ];

            return searchableValues
                .filter((value) => value != null)
                .join(" ")
                .toLowerCase()
                .includes(term);
        });

        const direction = sort.dir === "asc" ? 1 : -1;

        return [...filtered].sort((a, b) => {

            let difference = 0;

            if (sort.key === "amount") {

                difference =
                    Number(a.amount || 0) -
                    Number(b.amount || 0);

            } else {

                difference =
                    toTime(a.payment_date) -
                    toTime(b.payment_date);
            }

            if (difference === 0) {
                return Number(b.payment_id) -
                    Number(a.payment_id);
            }

            return difference * direction;
        });

    }, [payments, search, method, status, sort]);

    /* ========================================
       FILTERED TOTALS
    ======================================== */

    const filteredTotals = useMemo(() => {

        return filteredPayments.reduce(
            (totals, payment) => {

                const amount = Number(payment.amount || 0);

                if (payment.status === "RECORDED") {

                    totals.recordedAmount += amount;

                    totals.recordedCount += 1;
                }

                if (payment.status === "REVERSED") {

                    totals.reversedAmount += amount;

                    totals.reversedCount += 1;
                }

                return totals;
            },
            {
                recordedAmount: 0,
                recordedCount: 0,
                reversedAmount: 0,
                reversedCount: 0
            }
        );

    }, [filteredPayments]);

    /* ========================================
       PAGINATION
    ======================================== */

    const totalPages = Math.max(
        1,
        Math.ceil(filteredPayments.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const startIndex = (currentPage - 1) * PAGE_SIZE;

    const visiblePayments = filteredPayments.slice(
        startIndex,
        startIndex + PAGE_SIZE
    );

    const hasFilters =
        search.trim() !== "" ||
        method !== "ALL" ||
        status !== "ALL";

    const showInitialError =
        Boolean(error) && payments.length === 0;

    const toggleSort = (key) => {

        setSort((previous) => {

            if (previous.key === key) {

                return {
                    key,
                    dir: previous.dir === "asc"
                        ? "desc"
                        : "asc"
                };
            }

            return {
                key,
                dir: "desc"
            };
        });

        setPage(1);
    };

    const clearFilters = () => {

        setSearch("");

        setMethod("ALL");

        setStatus("ALL");

        setPage(1);
    };

    const inputClasses =
        "rounded-xl border border-slate-700 " +
        "bg-slate-950 px-3 py-2.5 text-sm " +
        "text-slate-200 outline-none " +
        "focus:border-blue-500 focus:ring-1 " +
        "focus:ring-blue-500";

    const headerClasses =
        "whitespace-nowrap px-5 py-4 text-left " +
        "text-xs font-semibold uppercase " +
        "tracking-wider text-slate-400";

    const cellClasses =
        "whitespace-nowrap px-5 py-4 text-sm";

    return (

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

            {/* TABLE HEADER */}

            <div className="border-b border-slate-800 p-5">

                <div className="flex flex-wrap items-center justify-between gap-4">

                    <div>

                        <h2 className="text-lg font-semibold text-white">
                            Payment Transactions
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            View recorded and reversed payment transactions.
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            exportPaymentsCSV(filteredPayments)
                        }
                        disabled={
                            loading ||
                            Boolean(error) ||
                            filteredPayments.length === 0
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Download size={17} />

                        Export CSV
                    </button>

                </div>

                {/* SEARCH AND FILTERS */}

                <div className="mt-5 flex flex-col gap-3 lg:flex-row">

                    {/* SEARCH */}

                    <div className="relative flex-1">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="text"
                            aria-label="Search payments"
                            placeholder="Search customer, account or reference..."
                            value={search}
                            onChange={(event) => {

                                setSearch(event.target.value);

                                setPage(1);
                            }}
                            className={`${inputClasses} w-full pl-10`}
                        />

                    </div>

                    {/* METHOD FILTER */}

                    <select
                        aria-label="Filter by payment method"
                        value={method}
                        onChange={(event) => {

                            setMethod(event.target.value);

                            setPage(1);
                        }}
                        className={inputClasses}
                    >

                        <option value="ALL">
                            All Methods
                        </option>

                        <option value="MPESA">
                            M-Pesa
                        </option>

                        <option value="BANK">
                            Bank Transfer
                        </option>

                        <option value="CASH">
                            Cash
                        </option>

                        <option value="CARD">
                            Card
                        </option>

                        <option value="OTHER">
                            Other
                        </option>

                    </select>

                    {/* STATUS FILTER */}

                    <select
                        aria-label="Filter by payment status"
                        value={status}
                        onChange={(event) => {

                            setStatus(event.target.value);

                            setPage(1);
                        }}
                        className={inputClasses}
                    >

                        <option value="ALL">
                            All Statuses
                        </option>

                        <option value="RECORDED">
                            Recorded
                        </option>

                        <option value="REVERSED">
                            Reversed
                        </option>

                    </select>

                    {hasFilters && (

                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
                        >

                            <X size={16} />

                            Clear Filters

                        </button>

                    )}

                </div>

                {/* FILTERED SUMMARY */}

                {!loading && !showInitialError && (

                    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">

                        <span className="text-slate-400">

                            Matching records:{" "}

                            <span className="font-semibold text-white">
                                {filteredPayments.length}
                            </span>

                        </span>

                        <span className="text-slate-400">

                            Valid collections:{" "}

                            <span className="font-semibold text-emerald-400">
                                {formatMoney(
                                    filteredTotals.recordedAmount
                                )}
                            </span>

                        </span>

                        <span className="text-slate-400">

                            Reversed amount:{" "}

                            <span className="font-semibold text-red-400">
                                {formatMoney(
                                    filteredTotals.reversedAmount
                                )}
                            </span>

                        </span>

                    </div>

                )}

            </div>

            {/* ERROR STATE */}

            {showInitialError && !loading ? (

                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">

                    <AlertCircle
                        size={40}
                        className="mb-4 text-red-400"
                    />

                    <h3 className="font-semibold text-white">
                        Unable to load payments
                    </h3>

                    <p className="mt-2 text-sm text-slate-400">
                        {error}
                    </p>

                    {onRetry && (

                        <button
                            type="button"
                            onClick={onRetry}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                        >

                            <RefreshCw size={16} />

                            Try Again

                        </button>

                    )}

                </div>

            ) : (

                <>

                    {/* RESPONSIVE TABLE */}

                    <div
                        className="w-full overflow-x-auto"
                        tabIndex={0}
                        aria-label="Payment transactions table"
                    >

                        <table className="w-full min-w-[1400px]">

                            <thead className="border-b border-slate-800 bg-slate-950/60">

                                <tr>

                                    <th className={headerClasses}>
                                        Payment Reference
                                    </th>

                                    <th className={headerClasses}>
                                        Customer
                                    </th>

                                    <th className={headerClasses}>
                                        Account Number
                                    </th>

                                    <th className={headerClasses}>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleSort("amount")
                                            }
                                            className="flex items-center gap-2 hover:text-white"
                                        >

                                            Original Amount

                                            <SortIcon
                                                sort={sort}
                                                column="amount"
                                            />

                                        </button>

                                    </th>

                                    <th className={headerClasses}>
                                        Method
                                    </th>

                                    <th className={headerClasses}>
                                        Transaction Reference
                                    </th>

                                    <th className={headerClasses}>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleSort("payment_date")
                                            }
                                            className="flex items-center gap-2 hover:text-white"
                                        >

                                            Payment Date

                                            <SortIcon
                                                sort={sort}
                                                column="payment_date"
                                            />

                                        </button>

                                    </th>

                                    <th className={headerClasses}>
                                        Status
                                    </th>

                                    <th className={headerClasses}>
                                        Reversed At
                                    </th>

                                    <th className={headerClasses}>
                                        Recorded By
                                    </th>

                                    <th className={headerClasses}>
                                        Actions
                                    </th>

                                </tr>

                            </thead>

                            <tbody className="divide-y divide-slate-800">

                                {/* LOADING STATE */}

                                {loading ? (

                                    Array.from({ length: 5 }).map(
                                        (_, rowIndex) => (

                                            <tr key={rowIndex}>

                                                {Array.from({
                                                    length: 11
                                                }).map(
                                                    (_, columnIndex) => (

                                                        <td
                                                            key={columnIndex}
                                                            className={cellClasses}
                                                        >

                                                            <div className="h-4 w-24 animate-pulse rounded bg-slate-800" />

                                                        </td>

                                                    )
                                                )}

                                            </tr>

                                        )
                                    )

                                ) : visiblePayments.length === 0 ? (

                                    /* EMPTY STATE */

                                    <tr>

                                        <td
                                            colSpan={11}
                                            className="px-6 py-16 text-center"
                                        >

                                            <Receipt
                                                size={42}
                                                className="mx-auto mb-4 text-slate-600"
                                            />

                                            <h3 className="font-semibold text-white">

                                                {hasFilters
                                                    ? "No matching payments"
                                                    : "No payments recorded"}

                                            </h3>

                                            <p className="mt-2 text-sm text-slate-400">

                                                {hasFilters
                                                    ? "Try changing your search or filters."
                                                    : "Recorded payments will appear here."}

                                            </p>

                                            {hasFilters && (

                                                <button
                                                    type="button"
                                                    onClick={clearFilters}
                                                    className="mt-4 text-sm font-medium text-blue-400 hover:text-blue-300"
                                                >
                                                    Clear Filters
                                                </button>

                                            )}

                                        </td>

                                    </tr>

                                ) : (

                                    /* PAYMENT ROWS */

                                    visiblePayments.map((payment) => {

                                        const isReversed =
                                            payment.status === "REVERSED";

                                        return (

                                            <tr
                                                key={payment.payment_id}
                                                className={`transition hover:bg-slate-800/50 ${
                                                    isReversed
                                                        ? "bg-red-500/[0.025]"
                                                        : ""
                                                }`}
                                            >

                                                {/* PAYMENT REFERENCE */}

                                                <td className={cellClasses}>

                                                    <Link
                                                        to={`/payments/${payment.payment_id}`}
                                                        className="font-semibold text-blue-400 hover:text-blue-300"
                                                    >

                                                        {getPaymentReference(
                                                            payment.payment_id
                                                        )}

                                                    </Link>

                                                </td>

                                                {/* CUSTOMER */}

                                                <td className={cellClasses}>

                                                    <span className="font-medium text-slate-200">

                                                        {payment.account?.customer_name ||
                                                            "Unknown Customer"}

                                                    </span>

                                                </td>

                                                {/* ACCOUNT NUMBER */}

                                                <td className={`${cellClasses} text-slate-400`}>

                                                    {payment.account?.account_number ||
                                                        "—"}

                                                </td>

                                                {/* ORIGINAL AMOUNT */}

                                                <td className={cellClasses}>

                                                    <span
                                                        className={`font-semibold ${
                                                            isReversed
                                                                ? "text-red-400 line-through"
                                                                : payment.status === "RECORDED"
                                                                    ? "text-emerald-400"
                                                                    : "text-slate-400"
                                                        }`}
                                                    >

                                                        {formatMoney(
                                                            payment.amount
                                                        )}

                                                    </span>

                                                    {isReversed && (

                                                        <p className="mt-1 text-xs text-red-400/80">
                                                            Excluded from collections
                                                        </p>

                                                    )}

                                                </td>

                                                {/* METHOD */}

                                                <td className={cellClasses}>

                                                    <PaymentMethodBadge
                                                        method={
                                                            payment.payment_method
                                                        }
                                                    />

                                                </td>

                                                {/* TRANSACTION REFERENCE */}

                                                <td className={`${cellClasses} text-slate-400`}>

                                                    {payment.transaction_reference ||
                                                        "—"}

                                                </td>

                                                {/* PAYMENT DATE */}

                                                <td className={`${cellClasses} text-slate-300`}>

                                                    {formatDate(
                                                        payment.payment_date
                                                    )}

                                                </td>

                                                {/* PAYMENT STATUS */}

                                                <td className={cellClasses}>

                                                    <PaymentStatusBadge
                                                        status={payment.status}
                                                    />

                                                </td>

                                                {/* REVERSAL DATE */}

                                                <td className={cellClasses}>

                                                    <span
                                                        className={
                                                            isReversed
                                                                ? "text-red-400"
                                                                : "text-slate-500"
                                                        }
                                                    >

                                                        {formatDate(
                                                            payment.reversed_at,
                                                            true
                                                        )}

                                                    </span>

                                                </td>

                                                {/* RECORDED BY */}

                                                <td className={`${cellClasses} text-slate-400`}>

                                                    {payment.recordedBy?.email ||
                                                        "—"}

                                                </td>

                                                {/* ACTIONS */}

                                                <td className={cellClasses}>

                                                    <Link
                                                        to={`/payments/${payment.payment_id}`}
                                                        className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 transition hover:bg-blue-500/20"
                                                    >

                                                        <Eye size={15} />

                                                        View

                                                    </Link>

                                                </td>

                                            </tr>

                                        );
                                    })

                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* PAGINATION */}

                    {!loading && filteredPayments.length > 0 && (

                        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-800 px-5 py-4 sm:flex-row">

                            <p className="text-sm text-slate-400">

                                Showing{" "}

                                <span className="font-medium text-white">
                                    {startIndex + 1}
                                </span>

                                {" "}to{" "}

                                <span className="font-medium text-white">

                                    {Math.min(
                                        startIndex + PAGE_SIZE,
                                        filteredPayments.length
                                    )}

                                </span>

                                {" "}of{" "}

                                <span className="font-medium text-white">
                                    {filteredPayments.length}
                                </span>

                                {" "}payments

                            </p>

                            <div className="flex items-center gap-3">

                                <button
                                    type="button"
                                    aria-label="Previous page"
                                    disabled={currentPage === 1}
                                    onClick={() =>
                                        setPage(
                                            Math.max(1, currentPage - 1)
                                        )
                                    }
                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                    <ChevronLeft size={18} />

                                </button>

                                <span className="text-sm text-slate-400">

                                    Page {currentPage} of {totalPages}

                                </span>

                                <button
                                    type="button"
                                    aria-label="Next page"
                                    disabled={
                                        currentPage === totalPages
                                    }
                                    onClick={() =>
                                        setPage(
                                            Math.min(
                                                totalPages,
                                                currentPage + 1
                                            )
                                        )
                                    }
                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                    <ChevronRight size={18} />

                                </button>

                            </div>

                        </div>

                    )}

                </>

            )}

        </div>
    );
};

export default PaymentTable;