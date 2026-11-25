import { useEffect, useRef, useState } from "react";

import {
    X,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Loader2
} from "lucide-react";

import paymentReversalService from "../../../../services/paymentReversalService";

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES"
    }).format(Number(value || 0));

const ReviewReversalModal = ({
    isOpen,
    reversal,
    action,
    onClose,
    onSuccess
}) => {

    const [reviewNotes, setReviewNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const submittingRef = useRef(false);
    const notesRef = useRef(null);

    const isApproval = action === "APPROVE";

    useEffect(() => {

        if (!isOpen) return;

        setReviewNotes("");
        setError("");

        notesRef.current?.focus();

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };

    }, [isOpen, action, reversal?.reversal_id]);

    useEffect(() => {

        if (!isOpen) return;

        const handleEscape = (event) => {
            if (
                event.key === "Escape" &&
                !submittingRef.current
            ) {
                onClose();
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("keydown", handleEscape);
        };

    }, [isOpen, onClose]);

    if (!isOpen || !reversal) return null;

    const account = reversal.payment?.account || {};

    const amount = Number(reversal.amount || 0);

    const currentBalance = Number(account.current_balance || 0);

    const estimatedBalance = currentBalance + amount;

    const handleClose = () => {
        if (!submittingRef.current) {
            onClose();
        }
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submittingRef.current) return;

        setError("");

        if (!["APPROVE", "REJECT"].includes(action)) {
            setError("Invalid review action.");
            return;
        }

        if (reversal.status !== "PENDING") {
            setError("Only pending requests can be reviewed.");
            return;
        }

        const notes = reviewNotes.trim();

        if (notes.length < 5 || notes.length > 2000) {
            setError(
                "Review notes must contain between 5 and 2000 characters."
            );
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);

        let response;

        try {

            const data = {
                review_notes: notes
            };

            response = isApproval
                ? await paymentReversalService.approveReversal(
                    reversal.reversal_id,
                    data
                )
                : await paymentReversalService.rejectReversal(
                    reversal.reversal_id,
                    data
                );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Unable to review reversal request."
                );
            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong."
            );

            return;

        } finally {

            submittingRef.current = false;
            setSubmitting(false);

        }

        onSuccess(response);

    };

    const ActionIcon = isApproval ? CheckCircle2 : XCircle;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={handleClose}
        >

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="review-reversal-title"
                onClick={(event) => event.stopPropagation()}
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
            >

                {/* Header */}

                <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-6">

                    <div className="flex items-start gap-3">

                        <div className={`rounded-xl p-3 ${
                            isApproval
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-red-500/10 text-red-400"
                        }`}>
                            <ActionIcon size={25} />
                        </div>

                        <div>

                            <h2
                                id="review-reversal-title"
                                className="text-xl font-bold text-white"
                            >
                                {isApproval
                                    ? "Approve Reversal"
                                    : "Reject Reversal"}
                            </h2>

                            <p className="mt-1 text-sm text-slate-400">
                                REV-{String(
                                    reversal.reversal_id
                                ).padStart(6, "0")}
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"
                        aria-label="Close modal"
                        onClick={handleClose}
                        disabled={submitting}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>

                </div>

                <form onSubmit={handleSubmit}>

                    <div className="space-y-5 p-6">

                        {/* Payment information */}

                        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4">

                            <div className="flex justify-between gap-4">
                                <span className="text-sm text-slate-400">
                                    Customer
                                </span>

                                <span className="text-right text-sm font-semibold text-white">
                                    {account.customer_name || "N/A"}
                                </span>
                            </div>

                            <div className="flex justify-between gap-4">
                                <span className="text-sm text-slate-400">
                                    Original Payment
                                </span>

                                <span className="text-sm font-semibold text-white">
                                    #{reversal.payment_id}
                                </span>
                            </div>

                            <div className="flex justify-between gap-4 border-t border-slate-800 pt-4">
                                <span className="text-sm text-slate-400">
                                    Reversal Amount
                                </span>

                                <span className="text-lg font-bold text-amber-400">
                                    {formatMoney(amount)}
                                </span>
                            </div>

                        </div>

                        {/* Financial impact */}

                        {isApproval && account.current_balance != null && (

                            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">

                                <h3 className="text-sm font-semibold text-white">
                                    Estimated Financial Impact
                                </h3>

                                <div className="flex justify-between gap-4 text-sm">

                                    <span className="text-slate-400">
                                        Current Balance
                                    </span>

                                    <span className="text-slate-200">
                                        {formatMoney(currentBalance)}
                                    </span>

                                </div>

                                <div className="flex justify-between gap-4 text-sm">

                                    <span className="text-slate-400">
                                        Amount Restored
                                    </span>

                                    <span className="text-amber-400">
                                        +{formatMoney(amount)}
                                    </span>

                                </div>

                                <div className="flex justify-between gap-4 border-t border-slate-800 pt-3">

                                    <span className="text-sm font-medium text-slate-300">
                                        Estimated New Balance
                                    </span>

                                    <span className="font-bold text-white">
                                        {formatMoney(estimatedBalance)}
                                    </span>

                                </div>

                                <p className="text-xs text-slate-500">
                                    The server calculates the final balance
                                    using the latest account information.
                                </p>

                            </div>

                        )}

                        {/* Warning */}

                        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

                            <AlertTriangle
                                size={20}
                                className="shrink-0 text-amber-400"
                            />

                            <div className="text-sm leading-relaxed text-amber-300">

                                {isApproval
                                    ? "Approving this request reverses the recorded payment, restores the outstanding balance and adjusts collection totals. This does not automatically refund money."
                                    : "Rejecting this request leaves the original payment and account balance unchanged."}

                                <p className="mt-2 font-semibold">
                                    This review decision cannot be edited.
                                </p>

                            </div>

                        </div>

                        {/* Review notes */}

                        <div>

                            <label
                                htmlFor="review-notes"
                                className="mb-2 block text-sm font-semibold text-slate-200"
                            >
                                Review Notes
                                <span className="ml-1 text-red-400">*</span>
                            </label>

                            <textarea
                                id="review-notes"
                                ref={notesRef}
                                value={reviewNotes}
                                onChange={(event) =>
                                    setReviewNotes(event.target.value)
                                }
                                disabled={submitting}
                                required
                                minLength={5}
                                maxLength={2000}
                                rows={5}
                                placeholder={
                                    isApproval
                                        ? "Explain why this reversal is being approved..."
                                        : "Explain why this reversal is being rejected..."
                                }
                                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-blue-500 disabled:opacity-50"
                            />

                            <p className="mt-1 text-right text-xs text-slate-500">
                                {reviewNotes.length}/2000
                            </p>

                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
                            >
                                {error}
                            </div>
                        )}

                    </div>

                    {/* Footer */}

                    <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 p-6">

                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={submitting}
                            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                reviewNotes.trim().length < 5 ||
                                reversal.status !== "PENDING"
                            }
                            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                isApproval
                                    ? "bg-emerald-600 hover:bg-emerald-500"
                                    : "bg-red-600 hover:bg-red-500"
                            }`}
                        >

                            {submitting ? (
                                <Loader2
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <ActionIcon size={17} />
                            )}

                            {submitting
                                ? "Processing..."
                                : isApproval
                                    ? "Confirm Approval"
                                    : "Confirm Rejection"}

                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
};

export default ReviewReversalModal;