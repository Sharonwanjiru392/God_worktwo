import { useEffect, useRef, useState } from "react";

import {
    X,
    Undo2,
    AlertTriangle,
    AlertCircle,
    Loader2
} from "lucide-react";

import paymentReversalService from "../../../../services/paymentReversalService";

const formatMoney = (value) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2
    }).format(Number(value || 0));

const METHOD_LABELS = {
    MPESA: "M-Pesa",
    BANK: "Bank Transfer",
    CASH: "Cash",
    CARD: "Card",
    OTHER: "Other"
};

const RequestReversalModal = ({
    isOpen,
    payment,
    onClose,
    onSuccess
}) => {
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const submittingRef = useRef(false);
    const reasonRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setReason("");
            setError("");
            reasonRef.current?.focus();
        }
    }, [isOpen, payment?.payment_id]);

    useEffect(() => {
        if (!isOpen) return;

        const handleEscape = (event) => {
            if (
                event.key === "Escape" &&
                !submittingRef.current
            ) {
                onClose?.();
            }
        };

        document.addEventListener("keydown", handleEscape);

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener(
                "keydown",
                handleEscape
            );

            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen, onClose]);

    if (!isOpen || !payment) return null;

    const receiptNumber = `PAY-${String(
        payment.payment_id
    ).padStart(6, "0")}`;

    const eligible = payment.status === "RECORDED";

    const handleClose = () => {
        if (!submittingRef.current) {
            onClose?.();
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current) return;

        setError("");

        if (!eligible) {
            setError(
                "This payment is not eligible for reversal."
            );
            return;
        }

        const trimmedReason = reason.trim();

        if (trimmedReason.length < 5) {
            setError(
                "Please provide a reason of at least 5 characters."
            );
            return;
        }

        if (trimmedReason.length > 2000) {
            setError(
                "The reason cannot exceed 2000 characters."
            );
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);

        let response;

        try {
            response =
                await paymentReversalService.requestReversal({
                    payment_id: payment.payment_id,
                    reason: trimmedReason
                });

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Unable to submit reversal request."
                );
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to submit reversal request."
            );

            return;

        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }

        onClose?.();
        onSuccess?.(response);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
            onClick={handleClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reversal-modal-title"
                onClick={(event) => event.stopPropagation()}
                className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
            >
                {/* Header */}
                <div className="flex items-start gap-4 border-b border-slate-800 p-6">

                    <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                        <Undo2 size={24} />
                    </div>

                    <div className="flex-1">
                        <h2
                            id="reversal-modal-title"
                            className="text-lg font-semibold text-white"
                        >
                            Request Payment Reversal
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                            Submit a payment for reversal review.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={submitting}
                        aria-label="Close reversal modal"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>

                </div>

                <form onSubmit={handleSubmit}>

                    <div className="space-y-5 p-6">

                        {/* Payment summary */}
                        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">

                            <SummaryRow
                                label="Payment reference"
                                value={receiptNumber}
                            />

                            <SummaryRow
                                label="Customer"
                                value={
                                    payment.account?.customer_name ||
                                    "N/A"
                                }
                            />

                            <SummaryRow
                                label="Account number"
                                value={
                                    payment.account?.account_number ||
                                    "N/A"
                                }
                            />

                            <SummaryRow
                                label="Payment method"
                                value={
                                    METHOD_LABELS[payment.payment_method] ||
                                    payment.payment_method
                                }
                            />

                            <SummaryRow
                                label="Transaction reference"
                                value={
                                    payment.transaction_reference ||
                                    "N/A"
                                }
                            />

                            <div className="border-t border-slate-800 pt-4">

                                <p className="text-sm text-slate-400">
                                    Amount to reverse
                                </p>

                                <p className="mt-1 text-2xl font-bold text-amber-400">
                                    {formatMoney(payment.amount)}
                                </p>

                            </div>

                        </div>

                        {/* Warning */}
                        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">

                            <AlertTriangle
                                size={20}
                                className="mt-0.5 shrink-0 text-amber-400"
                            />

                            <div>
                                <p className="text-sm font-semibold text-amber-400">
                                    Approval required
                                </p>

                                <p className="mt-1 text-xs leading-relaxed text-amber-300/80">
                                    This request must be reviewed by
                                    another authorized user. The
                                    customer's balance will not
                                    change until the reversal is
                                    approved.
                                </p>
                            </div>

                        </div>

                        {/* Error message */}
                        {error && (
                            <div
                                role="alert"
                                className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
                            >
                                <AlertCircle
                                    size={18}
                                    className="shrink-0"
                                />

                                {error}
                            </div>
                        )}

                        {!eligible && (
                            <p className="text-sm text-red-400">
                                This payment is not eligible for reversal.
                            </p>
                        )}

                        {/* Reversal reason */}
                        <div>

                            <label
                                htmlFor="reversal-reason"
                                className="mb-2 block text-sm font-medium text-slate-200"
                            >
                                Reason for reversal
                                <span className="ml-1 text-red-400">
                                    *
                                </span>
                            </label>

                            <textarea
                                ref={reasonRef}
                                id="reversal-reason"
                                value={reason}
                                onChange={(event) =>
                                    setReason(event.target.value)
                                }
                                placeholder="Explain why this payment needs to be reversed..."
                                rows={4}
                                maxLength={2000}
                                disabled={submitting || !eligible}
                                required
                                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
                            />

                            <div className="mt-2 flex justify-between text-xs text-slate-500">
                                <span>Minimum 5 characters</span>
                                <span>
                                    {reason.length} / 2000
                                </span>
                            </div>

                        </div>

                    </div>

                    {/* Footer */}
                    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 p-6">

                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={submitting}
                            className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                !eligible ||
                                reason.trim().length < 5
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting ? (
                                <>
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <Undo2 size={16} />
                                    Submit Request
                                </>
                            )}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
};

const SummaryRow = ({ label, value }) => (
    <div className="flex items-start justify-between gap-4">
        <span className="shrink-0 text-sm text-slate-400">
            {label}
        </span>

        <span className="break-all text-right text-sm font-medium text-slate-200">
            {value}
        </span>
    </div>
);

export default RequestReversalModal;