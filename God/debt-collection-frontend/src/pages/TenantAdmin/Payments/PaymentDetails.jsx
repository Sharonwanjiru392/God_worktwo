import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import { Link, useParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print";

import {
    ArrowLeft,
    RefreshCw,
    Printer,
    Wallet,
    UserRound,
    CreditCard,
    CalendarDays,
    CheckCircle2,
    AlertCircle,
    Clock,
    Undo2,
    Users,
    Target,
    ShieldCheck,
    FileText
} from "lucide-react";

import { useAuth } from "../../../contexts/AuthContext";

import paymentService from "../../../services/paymentService";
import paymentReversalService from "../../../services/paymentReversalService";

import PaymentReceipt from "./PaymentReceipt";
import PaymentExport from "./PaymentExport";

import RequestReversalModal from "./Reversals/RequestReversalModal";
import ReversalStatusBadge from "./Reversals/ReversalStatusBadge";
import ReversalHistory from "./Reversals/ReversalHistory";
/* ========================================
   HELPERS
======================================== */

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const formatDate = (value, includeTime = false) => {
    if (!value) return "N/A";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "N/A";

    return new Intl.DateTimeFormat("en-KE", {
        timeZone: "Africa/Nairobi",
        day: "2-digit",
        month: "short",
        year: "numeric",
        ...(includeTime
            ? {
                hour: "2-digit",
                minute: "2-digit"
            }
            : {})
    }).format(date);
};

const formatStatus = (value) =>
    String(value || "N/A").replaceAll("_", " ");

const METHOD_LABELS = {
    MPESA: "M-Pesa",
    BANK: "Bank Transfer",
    CASH: "Cash",
    CARD: "Card",
    OTHER: "Other"
};

const CARD_CLASS =
    "rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6";

const BUTTON_CLASS =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

/* ========================================
   REUSABLE COMPONENTS
======================================== */

const SectionHeader = ({ icon: Icon, title, description }) => (
    <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
            <Icon size={20} />
        </div>

        <div>
            <h2 className="font-semibold text-white">
                {title}
            </h2>

            {description && (
                <p className="mt-1 text-xs text-slate-400">
                    {description}
                </p>
            )}
        </div>
    </div>
);

const DetailRow = ({ label, value }) => (
    <div className="flex flex-col gap-1 border-b border-slate-800/80 py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <span className="shrink-0 text-sm text-slate-400">
            {label}
        </span>

        <span className="min-w-0 break-words text-sm font-medium text-slate-200 sm:text-right">
            {value === null ||
            value === undefined ||
            value === ""
                ? "N/A"
                : value}
        </span>
    </div>
);

const SummaryCard = ({
    icon: Icon,
    label,
    value,
    description,
    color = "blue"
}) => {
    const colors = {
        blue: "bg-blue-500/10 text-blue-400",
        green: "bg-emerald-500/10 text-emerald-400",
        amber: "bg-amber-500/10 text-amber-400",
        red: "bg-red-500/10 text-red-400"
    };

    return (
        <div className={CARD_CLASS}>
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-400">
                    {label}
                </p>

                <div
                    className={`rounded-xl p-2.5 ${
                        colors[color] || colors.blue
                    }`}
                >
                    <Icon size={20} />
                </div>
            </div>

            <p className="mt-4 break-words text-2xl font-bold text-white">
                {value}
            </p>

            {description && (
                <p className="mt-2 text-xs text-slate-500">
                    {description}
                </p>
            )}
        </div>
    );
};

const PaymentStatusBadge = ({ status }) => {
    const config = {
        RECORDED: {
            label: "Recorded",
            icon: CheckCircle2,
            className:
                "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
        },
        REVERSED: {
            label: "Reversed",
            icon: Undo2,
            className:
                "border-red-500/20 bg-red-500/10 text-red-400"
        }
    };

    const current = config[status] || {
        label: status || "Unknown",
        icon: AlertCircle,
        className:
            "border-slate-700 bg-slate-800 text-slate-400"
    };

    const Icon = current.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${current.className}`}
        >
            <Icon size={14} />
            {current.label}
        </span>
    );
};

/* ========================================
   PAYMENT DETAILS PAGE
======================================== */

const PaymentDetails = () => {
    const params = useParams();
    const { user } = useAuth();
    const hasPaymentPermission = [
        "TENANT_ADMIN", "FINANCE_OFFICER", "MANAGER"
    ].includes(user?.role);

    const paymentId =
        params.payment_id ??
        params.paymentId ??
        params.id;

    const receiptRef = useRef(null);
    const requestRef = useRef(0);
    const reversalRequestRef = useRef(0);

    /* ========================================
       STATE
    ======================================== */

    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showReversalModal, setShowReversalModal] =
        useState(false);

    const [reversals, setReversals] = useState([]);

    const [reversalsLoading, setReversalsLoading] =
        useState(true);

    const [reversalError, setReversalError] =
        useState("");

    const [reversalSuccess, setReversalSuccess] =
        useState("");

    /* ========================================
       LOAD PAYMENT
    ======================================== */

    const loadPayment = useCallback(async () => {
        const requestId = ++requestRef.current;

        if (!paymentId) {
            setError("Payment ID is missing.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response =
                await paymentService.getPaymentById(
                    paymentId
                );

            if (requestId !== requestRef.current) {
                return;
            }

            if (
                response?.success === false ||
                !response?.data
            ) {
                throw new Error(
                    response?.message ||
                    "Payment details could not be found."
                );
            }

            setPayment(response.data);

        } catch (err) {
            if (requestId !== requestRef.current) {
                return;
            }

            setPayment(null);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load payment details."
            );

        } finally {
            if (requestId === requestRef.current) {
                setLoading(false);
            }
        }
    }, [paymentId]);

    /* ========================================
       LOAD REVERSALS
    ======================================== */

    const loadReversals = useCallback(async () => {
        const requestId = ++reversalRequestRef.current;

        if (!paymentId) {
            setReversals([]);
            setReversalsLoading(false);
            return;
        }

        setReversalsLoading(true);
        setReversalError("");

        try {
            const response =
                await paymentReversalService.getPaymentReversals(
                    paymentId
                );

            if (
                requestId !== reversalRequestRef.current
            ) {
                return;
            }

            if (
                response?.success === false ||
                !Array.isArray(response?.data)
            ) {
                throw new Error(
                    response?.message ||
                    "Invalid reversal history response."
                );
            }

            setReversals(response.data);

        } catch (err) {
            if (
                requestId !== reversalRequestRef.current
            ) {
                return;
            }

            setReversals([]);

            setReversalError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load reversal history."
            );

        } finally {
            if (
                requestId === reversalRequestRef.current
            ) {
                setReversalsLoading(false);
            }
        }
    }, [paymentId]);

    /* ========================================
       INITIAL LOADING
    ======================================== */

    useEffect(() => {
        setPayment(null);
        setReversals([]);
        setReversalSuccess("");
        setShowReversalModal(false);

        loadPayment();
        loadReversals();

        return () => {
            requestRef.current += 1;
            reversalRequestRef.current += 1;
        };
    }, [loadPayment, loadReversals]);

    /* ========================================
       REFRESH
    ======================================== */

    const handleRefresh = useCallback(async () => {
        setReversalSuccess("");

        await Promise.all([
            loadPayment(),
            loadReversals()
        ]);
    }, [loadPayment, loadReversals]);

    /* ========================================
       PRINT RECEIPT
    ======================================== */

    const handlePrint = useReactToPrint({
        contentRef: receiptRef,
        documentTitle: `PAY-${String(
            paymentId || ""
        ).padStart(6, "0")}`
    });

    /* ========================================
       REVERSAL STATE
    ======================================== */

    const pendingReversal = reversals.find(
        (reversal) => reversal.status === "PENDING"
    );

    const approvedReversal = reversals.find(
        (reversal) => reversal.status === "APPROVED"
    );

    const isReversed =
        payment?.status === "REVERSED";

    const isRecorded = payment?.status === "RECORDED";

    const actionsReady =
        hasPaymentPermission &&
        Boolean(payment) &&
        String(payment?.payment_id) === String(paymentId) &&
        !loading &&
        !error &&
        !reversalsLoading &&
        !reversalError;

    const canRequestReversal =
        actionsReady && isRecorded &&
        !pendingReversal && !approvedReversal;

    const canIssueReceipt =
        actionsReady && isRecorded && !approvedReversal;

    const canExportPayment =
        actionsReady && (canIssueReceipt || isReversed);

    const handleReversalSuccess = async (response) => {
        setShowReversalModal(false);

        setReversalSuccess(
            response?.message ||
            "Reversal request submitted successfully."
        );

        await Promise.all([
            loadPayment(),
            loadReversals()
        ]);
    };

    const closeReversalModal = useCallback(() => {
        setShowReversalModal(false);
    }, []);

    /* ========================================
       LOADING STATE
    ======================================== */

    if (loading) {
        return (
            <div className="flex min-h-[65vh] items-center justify-center bg-slate-950">
                <div className="flex flex-col items-center gap-4">
                    <RefreshCw
                        size={30}
                        className="animate-spin text-blue-400"
                    />

                    <p className="text-sm text-slate-400">
                        Loading payment details...
                    </p>
                </div>
            </div>
        );
    }

    /* ========================================
       ERROR STATE
    ======================================== */

    if (error || !payment) {
        return (
            <div className="min-h-screen space-y-6 bg-slate-950 p-4 sm:p-6 lg:p-8">

                <Link
                    to="/payments"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                >
                    <ArrowLeft size={16} />
                    Back to Payments
                </Link>

                <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6">

                    <AlertCircle
                        size={28}
                        className="mb-3 text-red-400"
                    />

                    <h2 className="font-semibold text-red-400">
                        Unable to load payment
                    </h2>

                    <p className="mt-2 text-sm text-slate-300">
                        {error || "Payment not found."}
                    </p>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        className={`${BUTTON_CLASS} mt-4 bg-blue-600 text-white hover:bg-blue-500`}
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>

                </div>
            </div>
        );
    }

    /* ========================================
       PAYMENT INFORMATION
    ======================================== */

    const account = payment.account || {};
    const portfolio = account.portfolio || {};
    const client = account.client || portfolio.client || {};
    const campaign = payment.campaign || {};
    const team = payment.team || {};
    const agent = payment.agent || {};
    const recordedBy = payment.recordedBy || {};

    const paymentAmount = Number(payment.amount || 0);
    const totalDebt = Number(account.debt_amount || 0);
    const totalPaid = Number(account.total_paid || 0);
    const currentBalance = Number(
        account.current_balance || 0
    );

    const recoveryProgress =
        totalDebt > 0
            ? Math.max(
                0,
                Math.min(
                    100,
                    (totalPaid / totalDebt) * 100
                )
            )
            : 0;

    const receiptNumber = `PAY-${String(
        payment.payment_id
    ).padStart(6, "0")}`;

    const agentName = [
        agent.first_name,
        agent.last_name
    ].filter(Boolean).join(" ");

    /* ========================================
       PAGE
    ======================================== */

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">

            {/* ========================================
                HEADER
            ======================================== */}

            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">

                <div className="min-w-0">

                    <Link
                        to="/payments"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                    >
                        <ArrowLeft size={16} />
                        Back to Payments
                    </Link>

                    <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                        CollectPro / Payments
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">

                        <h1 className="text-2xl font-bold text-white sm:text-3xl">
                            Payment Details
                        </h1>

                        <PaymentStatusBadge
                            status={payment.status}
                        />

                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                        {receiptNumber} · View transaction
                        information and reversal history.
                    </p>

                </div>

                {/* Header actions */}

                <div className="flex flex-wrap items-center gap-3">

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={loading || reversalsLoading}
                        className={`${BUTTON_CLASS} border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800`}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                loading || reversalsLoading
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Refresh
                    </button>

                    {/* Normal exports and historical audit exports */}
                    {hasPaymentPermission && (
                        <PaymentExport
                            payment={payment}
                            disabled={!canExportPayment}
                        />
                    )}

                    {/* Request reversal */}

                    {hasPaymentPermission && isRecorded && (
                        <button
                            type="button"
                            onClick={() => {
                                if (canRequestReversal) setShowReversalModal(true);
                            }}
                            disabled={!canRequestReversal}
                            className={`${BUTTON_CLASS} border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20`}
                        >
                            {pendingReversal ? (
                                <>
                                    <Clock size={16} />
                                    Reversal Pending
                                </>
                            ) : (
                                <>
                                    <Undo2 size={16} />
                                    Request Reversal
                                </>
                            )}
                        </button>
                    )}

                    {/* Print receipt */}

                    <button
                        type="button"
                        onClick={() => {
                            if (canIssueReceipt) {
                                handlePrint();
                            }
                        }}
                        disabled={!canIssueReceipt}
                        title={
                            isReversed
                                ? "Reversed payments cannot issue valid receipts"
                                : "Print payment receipt"
                        }
                        className={`${BUTTON_CLASS} bg-blue-600 text-white hover:bg-blue-500`}
                    >
                        <Printer size={16} />
                        Print Receipt
                    </button>

                </div>

            </div>

            {/* ========================================
                SUCCESS MESSAGE
            ======================================== */}

            {reversalSuccess && (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400"
                >
                    <CheckCircle2
                        size={20}
                        className="shrink-0"
                    />

                    {reversalSuccess}
                </div>
            )}

            {/* ========================================
                REVERSAL ERROR
            ======================================== */}

            {reversalError && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
                >
                    <div className="flex items-center gap-3 text-sm text-red-400">
                        <AlertCircle size={20} />
                        {reversalError}
                    </div>

                    <button
                        type="button"
                        onClick={loadReversals}
                        className="text-sm font-semibold text-red-300 underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* ========================================
                PENDING REVERSAL BANNER
            ======================================== */}

            {pendingReversal && !isReversed && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-5">

                    <div className="flex items-start gap-3">

                        <Clock
                            size={24}
                            className="shrink-0 text-amber-400"
                        />

                        <div>
                            <p className="font-semibold text-amber-400">
                                Reversal Request Pending
                            </p>

                            <p className="mt-1 text-sm leading-relaxed text-slate-400">
                                This payment has a reversal
                                request awaiting approval.
                                No financial changes have
                                been made.
                            </p>

                            <p className="mt-2 text-xs text-slate-500">
                                Request #{pendingReversal.reversal_id}
                                {" · "}
                                {formatDate(
                                    pendingReversal.createdAt,
                                    true
                                )}
                            </p>
                        </div>

                    </div>

                    <ReversalStatusBadge status="PENDING" />

                </div>
            )}

            {/* ========================================
                REVERSED PAYMENT BANNER
            ======================================== */}

            {isReversed && (
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-red-500/20 bg-red-500/10 p-5">

                    <div className="flex items-start gap-3">

                        <Undo2
                            size={24}
                            className="shrink-0 text-red-400"
                        />

                        <div>
                            <p className="font-semibold text-red-400">
                                Payment Reversed
                            </p>

                            <p className="mt-1 text-sm text-slate-400">
                                This payment has been reversed
                                and is no longer included in
                                collection totals. The original
                                transaction remains available
                                for audit purposes.
                            </p>

                            <p className="mt-2 text-xs text-slate-500">
                                Reversed on:{" "}
                                {formatDate(
                                    payment.reversed_at,
                                    true
                                )}
                            </p>
                        </div>

                    </div>

                    {approvedReversal && (
                        <ReversalStatusBadge status="APPROVED" />
                    )}

                </div>
            )}

            {/* ========================================
                SUMMARY CARDS
            ======================================== */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <SummaryCard
                    icon={Wallet}
                    label="Original Payment Amount"
                    value={formatMoney(paymentAmount)}
                    description={
                        isReversed
                            ? "Reversed transaction"
                            : "Recorded transaction amount"
                    }
                    color={isReversed ? "red" : "green"}
                />

                <SummaryCard
                    icon={CreditCard}
                    label="Payment Method"
                    value={
                        METHOD_LABELS[payment.payment_method] ||
                        payment.payment_method ||
                        "N/A"
                    }
                    description="Transaction payment channel"
                    color="blue"
                />

                <SummaryCard
                    icon={CalendarDays}
                    label="Payment Date"
                    value={formatDate(payment.payment_date)}
                    description="Original payment date"
                    color="blue"
                />

                <SummaryCard
                    icon={Wallet}
                    label="Current Outstanding Balance"
                    value={
                        payment.account
                            ? formatMoney(currentBalance)
                            : "N/A"
                    }
                    description="Current customer account balance"
                    color="amber"
                />

            </div>

            {/* ========================================
                TRANSACTION & CUSTOMER DETAILS
            ======================================== */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                {/* Transaction information */}

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={CreditCard}
                        title="Transaction Information"
                        description="Original payment transaction details"
                    />

                    <DetailRow
                        label="Payment ID"
                        value={`#${payment.payment_id}`}
                    />

                    <DetailRow
                        label="Receipt Number"
                        value={receiptNumber}
                    />

                    <DetailRow
                        label="Original Amount"
                        value={formatMoney(paymentAmount)}
                    />

                    <DetailRow
                        label="Valid Collection Amount"
                        value={isReversed ? formatMoney(0) : isRecorded ? formatMoney(paymentAmount) : "N/A"}
                    />

                    <DetailRow
                        label="Reversed Amount"
                        value={isReversed ? formatMoney(paymentAmount) : isRecorded ? formatMoney(0) : "N/A"}
                    />

                    <DetailRow
                        label="Payment Method"
                        value={
                            METHOD_LABELS[payment.payment_method] ||
                            payment.payment_method
                        }
                    />

                    <DetailRow
                        label="Transaction Reference"
                        value={payment.transaction_reference}
                    />

                    <DetailRow
                        label="Payment Date"
                        value={formatDate(payment.payment_date)}
                    />

                    <DetailRow
                        label="Payment Status"
                        value={
                            <PaymentStatusBadge
                                status={payment.status}
                            />
                        }
                    />

                    {isReversed && (
                        <DetailRow
                            label="Reversed At"
                            value={formatDate(
                                payment.reversed_at,
                                true
                            )}
                        />
                    )}

                </section>

                {/* Customer information */}

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={UserRound}
                        title="Customer Information"
                        description="Customer and account associated with this payment"
                    />

                    <DetailRow
                        label="Customer Name"
                        value={account.customer_name}
                    />

                    <DetailRow
                        label="Account Number"
                        value={account.account_number}
                    />

                    <DetailRow
                        label="Account ID"
                        value={account.account_id}
                    />

                    <DetailRow
                        label="Phone Number"
                        value={
                            account.customer_phone ||
                            account.phone_number ||
                            account.phone
                        }
                    />

                    <DetailRow
                        label="Client"
                        value={client.client_name}
                    />

                    <DetailRow
                        label="Portfolio"
                        value={portfolio.portfolio_name}
                    />

                    <DetailRow
                        label="Collection Status"
                        value={formatStatus(
                            account.collection_status
                        )}
                    />

                </section>

            </div>

            {/* ========================================
                FINANCIAL SUMMARY
            ======================================== */}

            <section className={CARD_CLASS}>

                <SectionHeader
                    icon={Wallet}
                    title="Account Financial Summary"
                    description="Current account balances and overall recovery progress"
                />

                {payment.account ? (
                    <>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

                            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

                                <p className="text-sm text-slate-400">
                                    Original Debt
                                </p>

                                <p className="mt-2 text-xl font-bold text-white">
                                    {formatMoney(totalDebt)}
                                </p>

                            </div>

                            <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4">

                                <p className="text-sm text-slate-400">
                                    Total Paid
                                </p>

                                <p className="mt-2 text-xl font-bold text-emerald-400">
                                    {formatMoney(totalPaid)}
                                </p>

                            </div>

                            <div className="rounded-xl border border-amber-500/10 bg-amber-500/5 p-4">

                                <p className="text-sm text-slate-400">
                                    Outstanding Balance
                                </p>

                                <p className="mt-2 text-xl font-bold text-amber-400">
                                    {formatMoney(currentBalance)}
                                </p>

                            </div>

                        </div>

                        <div className="mt-6">

                            <div className="mb-3 flex items-center justify-between">

                                <span className="text-sm font-medium text-slate-300">
                                    Account Recovery Progress
                                </span>

                                <span className="text-sm font-semibold text-emerald-400">
                                    {recoveryProgress.toFixed(2)}%
                                </span>

                            </div>

                            <div
                                role="progressbar"
                                aria-label="Account recovery progress"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={recoveryProgress}
                                className="h-3 overflow-hidden rounded-full bg-slate-800"
                            >
                                <div
                                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                                    style={{
                                        width: `${recoveryProgress}%`
                                    }}
                                />
                            </div>

                            <p className="mt-3 text-xs text-slate-500">
                                These figures represent the
                                current account position,
                                including subsequent payments
                                and approved reversals.
                            </p>

                        </div>
                    </>
                ) : (
                    <p className="text-sm text-slate-400">
                        Account financial information is unavailable.
                    </p>
                )}

            </section>

            {/* ========================================
                COLLECTION ATTRIBUTION
            ======================================== */}

            <section className={CARD_CLASS}>

                <SectionHeader
                    icon={Target}
                    title="Collection Attribution"
                    description="Campaign, team and agent associated with the original payment"
                />

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

                        <div className="flex items-center gap-2 text-blue-400">
                            <Target size={18} />

                            <span className="text-sm font-medium">
                                Campaign
                            </span>
                        </div>

                        <p className="mt-3 font-semibold text-white">
                            {campaign.campaign_name ||
                                (payment.campaign_id
                                    ? `Campaign #${payment.campaign_id}`
                                    : "No Campaign")}
                        </p>

                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

                        <div className="flex items-center gap-2 text-blue-400">
                            <Users size={18} />

                            <span className="text-sm font-medium">
                                Responsible Team
                            </span>
                        </div>

                        <p className="mt-3 font-semibold text-white">
                            {team.team_name ||
                                (payment.team_id
                                    ? `Team #${payment.team_id}`
                                    : "Unassigned")}
                        </p>

                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

                        <div className="flex items-center gap-2 text-blue-400">
                            <UserRound size={18} />

                            <span className="text-sm font-medium">
                                Collection Agent
                            </span>
                        </div>

                        <p className="mt-3 font-semibold text-white">
                            {agentName ||
                                agent.full_name ||
                                (payment.agent_id
                                    ? `Agent #${payment.agent_id}`
                                    : "Unassigned")}
                        </p>

                    </div>

                </div>

            </section>

            {/* ========================================
                AUDIT & PAYMENT NOTES
            ======================================== */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={ShieldCheck}
                        title="Audit Information"
                        description="Original transaction recording information"
                    />

                    <DetailRow
                        label="Recorded By"
                        value={recordedBy.email}
                    />

                    <DetailRow
                        label="User ID"
                        value={payment.recorded_by}
                    />

                    <DetailRow
                        label="User Role"
                        value={formatStatus(recordedBy.role)}
                    />

                    <DetailRow
                        label="Recorded At"
                        value={formatDate(
                            payment.createdAt,
                            true
                        )}
                    />

                    <DetailRow
                        label="Last Updated"
                        value={formatDate(
                            payment.updatedAt,
                            true
                        )}
                    />

                </section>

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={FileText}
                        title="Payment Notes"
                        description="Additional information about the transaction"
                    />

                    <div className="min-h-[150px] rounded-xl border border-slate-800 bg-slate-950 p-4">

                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
                            {payment.notes ||
                                "No notes were provided for this payment."}
                        </p>

                    </div>

                </section>

            </div>

            {/* ========================================
                REVERSAL HISTORY
            ======================================== */}

<ReversalHistory
    reversals={reversals}
    loading={reversalsLoading}
    error={reversalError}
    onRefresh={handleRefresh}
/>

            {/* ========================================
                REQUEST REVERSAL MODAL
            ======================================== */}

            <RequestReversalModal
                isOpen={
                    showReversalModal &&
                    canRequestReversal
                }
                payment={payment}
                onClose={closeReversalModal}
                onSuccess={handleReversalSuccess}
            />

            {/* ========================================
                PRINTABLE RECEIPT
            ======================================== */}

            {canIssueReceipt && (
                <div className="hidden">
                    <PaymentReceipt
                        ref={receiptRef}
                        payment={payment}
                    />
                </div>
            )}

        </div>
    );
};

export default PaymentDetails;