import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import { Link, useParams } from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    Undo2,
    Wallet,
    UserRound,
    CreditCard,
    FileText,
    ShieldCheck,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Clock,
    ExternalLink
} from "lucide-react";

import paymentReversalService from "../../../../services/paymentReversalService";

import ReversalStatusBadge from "./ReversalStatusBadge";
import ReviewReversalModal from "./ReviewReversalModal";

const CARD_CLASS =
    "rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6";

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES"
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

const formatLabel = (value) =>
    value ? String(value).replaceAll("_", " ") : "N/A";

const SectionHeader = ({
    icon: Icon,
    title,
    description
}) => (

    <div className="mb-5 flex items-start gap-3">

        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <Icon size={21} />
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

    <div className="flex items-start justify-between gap-5 border-b border-slate-800 py-3 last:border-b-0">

        <span className="shrink-0 text-sm text-slate-400">
            {label}
        </span>

        <span className="min-w-0 break-words text-right text-sm font-medium text-slate-200">
            {value ?? "N/A"}
        </span>

    </div>

);

const SummaryCard = ({
    icon: Icon,
    title,
    value,
    description,
    color = "text-blue-400"
}) => (

    <div className={CARD_CLASS}>

        <div className="flex items-center justify-between gap-3">

            <p className="text-sm text-slate-400">
                {title}
            </p>

            <Icon size={23} className={color} />

        </div>

        <div className={`mt-4 break-words text-2xl font-bold ${color}`}>
            {value}
        </div>

        <p className="mt-2 text-xs text-slate-500">
            {description}
        </p>

    </div>

);

const ReversalDetails = ({ currentUser = null }) => {

    const params = useParams();

    const reversalId =
        params.reversal_id ??
        params.reversalId ??
        params.id;

    const [reversal, setReversal] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [reviewAction, setReviewAction] = useState(null);

    const requestRef = useRef(0);

    /* ========================================
       FETCH REVERSAL DETAILS
    ======================================== */

    const loadReversal = useCallback(async () => {

        const requestId = ++requestRef.current;

        setLoading(true);
        setError("");

        try {

            const response =
                await paymentReversalService.getReversalById(
                    reversalId
                );

            if (requestId !== requestRef.current) return;

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message ||
                    "Reversal request not found."
                );
            }

            setReversal(response.data);

        } catch (err) {

            if (requestId !== requestRef.current) return;

            setReversal(null);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load reversal details."
            );

        } finally {

            if (requestId === requestRef.current) {
                setLoading(false);
            }

        }

    }, [reversalId]);

    useEffect(() => {

        setReversal(null);
        setSuccess("");
        setReviewAction(null);

        loadReversal();

        return () => {
            requestRef.current += 1;
        };

    }, [loadReversal]);

    /* ========================================
       REVIEW PERMISSIONS
    ======================================== */

    const currentUserId =
        currentUser?.user_id ??
        currentUser?.userId ??
        currentUser?.id;

    const hasReviewRole = [
        "TENANT_ADMIN",
        "FINANCE_OFFICER"
    ].includes(currentUser?.role);

    const hasUserIdentity =
        Number.isSafeInteger(Number(currentUserId)) &&
        Number(currentUserId) > 0;

    const isOwnRequest =
        hasUserIdentity &&
        Number(currentUserId) ===
        Number(reversal?.requested_by);

    const canReview =
        hasUserIdentity &&
        hasReviewRole &&
        !isOwnRequest &&
        reversal?.status === "PENDING" &&
        !loading &&
        !error;

    const closeReviewModal = useCallback(() => {
        setReviewAction(null);
    }, []);

    const handleReviewSuccess = async (response) => {

        setReviewAction(null);

        setSuccess(
            response?.message ||
            "Reversal request reviewed successfully."
        );

        await loadReversal();

    };

    /* ========================================
       LOADING
    ======================================== */

    if (loading && !reversal) {

        return (
            <div className="flex min-h-[60vh] items-center justify-center gap-3 text-slate-400">

                <RefreshCw
                    size={24}
                    className="animate-spin text-blue-400"
                />

                Loading reversal details...

            </div>
        );

    }

    /* ========================================
       ERROR
    ======================================== */

    if (error || !reversal) {

        return (
            <div className="space-y-5 p-6">

                <Link
                    to="/payments/reversals"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400"
                >
                    <ArrowLeft size={17} />
                    Back to Reversals
                </Link>

                <div className={CARD_CLASS}>

                    <AlertCircle
                        size={35}
                        className="mb-4 text-red-400"
                    />

                    <h2 className="font-semibold text-white">
                        Unable to load reversal details
                    </h2>

                    <p className="mt-2 text-sm text-slate-400">
                        {error || "Reversal request not found."}
                    </p>

                    <button
                        type="button"
                        onClick={loadReversal}
                        className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                        Try Again
                    </button>

                </div>

            </div>
        );

    }

    /* ========================================
       DATA
    ======================================== */

    const payment = reversal.payment || {};
    const account = payment.account || {};

    const isPending = reversal.status === "PENDING";
    const isApproved = reversal.status === "APPROVED";
    const isRejected = reversal.status === "REJECTED";

    const reference =
        `REV-${String(reversal.reversal_id).padStart(6, "0")}`;

    const paymentReference =
        `PAY-${String(reversal.payment_id).padStart(6, "0")}`;

    /* ========================================
       PAGE
    ======================================== */

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">

            {/* Page header */}

            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">

                <div>

                    <Link
                        to="/payments/reversals"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                    >
                        <ArrowLeft size={17} />
                        Back to Reversals
                    </Link>

                    <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                        CollectPro / Payments / Reversals
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">

                        <Undo2
                            size={28}
                            className="text-blue-400"
                        />

                        <h1 className="text-2xl font-bold text-white sm:text-3xl">
                            {reference}
                        </h1>

                        <ReversalStatusBadge
                            status={reversal.status}
                        />

                    </div>

                    <p className="mt-2 text-sm text-slate-400">
                        Payment reversal request details and review information.
                    </p>

                </div>

                <div className="flex flex-wrap gap-3">

                    <button
                        type="button"
                        onClick={loadReversal}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                    >

                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />

                        Refresh

                    </button>

                    {canReview && (

                        <>

                            <button
                                type="button"
                                onClick={() => setReviewAction("REJECT")}
                                className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/20"
                            >
                                <XCircle size={17} />
                                Reject
                            </button>

                            <button
                                type="button"
                                onClick={() => setReviewAction("APPROVE")}
                                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                            >
                                <CheckCircle2 size={17} />
                                Approve
                            </button>

                        </>

                    )}

                </div>

            </div>

            {/* Success notification */}

            {success && (

                <div
                    role="status"
                    className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400"
                >

                    <CheckCircle2 size={20} />

                    {success}

                </div>

            )}

            {/* Pending status */}

            {isPending && (

                <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

                    <Clock
                        size={23}
                        className="shrink-0 text-amber-400"
                    />

                    <div>

                        <h3 className="font-semibold text-amber-400">
                            Awaiting Review
                        </h3>

                        <p className="mt-1 text-sm text-slate-400">
                            This request has not affected the original
                            payment or account balance.
                        </p>

                        {isOwnRequest && (

                            <p className="mt-2 text-sm font-medium text-amber-300">
                                You cannot approve or reject your own
                                reversal request. Another authorized
                                user must review it.
                            </p>

                        )}

                        {!hasUserIdentity && (

                            <p className="mt-2 text-sm text-slate-400">
                                Reviewer identity is unavailable.
                                Review actions are disabled.
                            </p>

                        )}

                        {hasUserIdentity && !hasReviewRole && (

                            <p className="mt-2 text-sm text-slate-400">
                                Your role does not have permission
                                to approve or reject requests.
                            </p>

                        )}

                    </div>

                </div>

            )}

            {/* Approved status */}

            {isApproved && (

                <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">

                    <CheckCircle2
                        size={23}
                        className="shrink-0 text-emerald-400"
                    />

                    <div>

                        <h3 className="font-semibold text-emerald-400">
                            Reversal Approved
                        </h3>

                        <p className="mt-1 text-sm text-slate-400">
                            The original payment has been reversed
                            and the customer's outstanding balance
                            adjusted.
                        </p>

                    </div>

                </div>

            )}

            {/* Rejected status */}

            {isRejected && (

                <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-5">

                    <XCircle
                        size={23}
                        className="shrink-0 text-red-400"
                    />

                    <div>

                        <h3 className="font-semibold text-red-400">
                            Reversal Rejected
                        </h3>

                        <p className="mt-1 text-sm text-slate-400">
                            This request did not change the original
                            payment or customer account balance.
                        </p>

                    </div>

                </div>

            )}

            {/* Summary cards */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <SummaryCard
                    icon={Undo2}
                    title="Reversal Amount"
                    value={formatMoney(reversal.amount)}
                    description="Requested reversal value"
                    color="text-amber-400"
                />

                <SummaryCard
                    icon={CreditCard}
                    title="Original Payment"
                    value={formatMoney(payment.amount)}
                    description={paymentReference}
                />

                <SummaryCard
                    icon={Wallet}
                    title="Current Balance"
                    value={
                        account.current_balance != null
                            ? formatMoney(account.current_balance)
                            : "N/A"
                    }
                    description="Current outstanding account balance"
                    color="text-red-400"
                />

                <SummaryCard
                    icon={ShieldCheck}
                    title="Review Status"
                    value={formatLabel(reversal.status)}
                    description="Current reversal request status"
                    color={
                        isApproved
                            ? "text-emerald-400"
                            : isRejected
                                ? "text-red-400"
                                : "text-amber-400"
                    }
                />

            </div>

            {/* Payment and customer details */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={CreditCard}
                        title="Original Payment"
                        description="Payment associated with this reversal"
                    />

                    <DetailRow
                        label="Payment Reference"
                        value={paymentReference}
                    />

                    <DetailRow
                        label="Amount"
                        value={formatMoney(payment.amount)}
                    />

                    <DetailRow
                        label="Payment Method"
                        value={formatLabel(payment.payment_method)}
                    />

                    <DetailRow
                        label="Transaction Reference"
                        value={payment.transaction_reference || "N/A"}
                    />

                    <DetailRow
                        label="Payment Date"
                        value={formatDate(payment.payment_date)}
                    />

                    <DetailRow
                        label="Payment Status"
                        value={formatLabel(payment.status)}
                    />

                    {payment.reversed_at && (

                        <DetailRow
                            label="Reversed At"
                            value={formatDate(payment.reversed_at)}
                        />

                    )}

                    <Link
                        to={`/payments/${reversal.payment_id}`}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                    >
                        View Original Payment
                        <ExternalLink size={15} />
                    </Link>

                </section>

                <section className={CARD_CLASS}>

                    <SectionHeader
                        icon={UserRound}
                        title="Customer Information"
                        description="Account affected by the reversal"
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
                        label="Current Balance"
                        value={
                            account.current_balance != null
                                ? formatMoney(account.current_balance)
                                : "N/A"
                        }
                    />

                    <DetailRow
                        label="Total Paid"
                        value={
                            account.total_paid != null
                                ? formatMoney(account.total_paid)
                                : "N/A"
                        }
                    />

                    <p className="mt-4 text-xs text-slate-500">
                        These balances reflect the current account
                        position, not a historical snapshot.
                    </p>

                </section>

            </div>

            {/* Reversal request information */}

            <section className={CARD_CLASS}>

                <SectionHeader
                    icon={FileText}
                    title="Reversal Request"
                    description="Reason and requester information"
                />

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

                    <div>

                        <DetailRow
                            label="Reversal Reference"
                            value={reference}
                        />

                        <DetailRow
                            label="Requested By"
                            value={
                                reversal.requestedBy?.email ||
                                `User #${reversal.requested_by}`
                            }
                        />

                        <DetailRow
                            label="Requester Role"
                            value={formatLabel(
                                reversal.requestedBy?.role
                            )}
                        />

                        <DetailRow
                            label="Requested At"
                            value={formatDate(reversal.createdAt)}
                        />

                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">

                        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Reason for Reversal
                        </h3>

                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
                            {reversal.reason || "No reason provided."}
                        </p>

                    </div>

                </div>

            </section>

            {/* Review information */}

            <section className={CARD_CLASS}>

                <SectionHeader
                    icon={ShieldCheck}
                    title="Review Information"
                    description="Approval or rejection decision and audit information"
                />

                {isPending ? (

                    <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">

                        <Clock
                            size={35}
                            className="mx-auto mb-3 text-slate-600"
                        />

                        <p className="font-medium text-slate-300">
                            Review Pending
                        </p>

                        <p className="mt-2 text-sm text-slate-500">
                            Review information will appear here
                            after a decision is made.
                        </p>

                    </div>

                ) : (

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

                        <div>

                            <DetailRow
                                label="Decision"
                                value={
                                    <ReversalStatusBadge
                                        status={reversal.status}
                                    />
                                }
                            />

                            <DetailRow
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

                            <DetailRow
                                label="Reviewer Role"
                                value={formatLabel(
                                    reversal.reviewedBy?.role
                                )}
                            />

                            <DetailRow
                                label="Reviewed At"
                                value={formatDate(
                                    reversal.reviewed_at
                                )}
                            />

                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">

                            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Review Notes
                            </h3>

                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
                                {reversal.review_notes ||
                                    "No review notes provided."}
                            </p>

                        </div>

                    </div>

                )}

            </section>

            {/* Review modal */}

            <ReviewReversalModal
                isOpen={Boolean(reviewAction) && canReview}
                reversal={reversal}
                action={reviewAction}
                onClose={closeReviewModal}
                onSuccess={handleReviewSuccess}
            />

        </div>
    );
};

export default ReversalDetails;