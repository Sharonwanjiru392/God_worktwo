
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Wallet,
    Save,
    RefreshCw,
    AlertCircle,
    Receipt,
} from "lucide-react";

import paymentService from "../../../services/paymentService";
import PaymentAccountSelector from "./PaymentAccountSelector";

const formatMoney = (amount) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
    }).format(Number(amount) || 0);

const getToday = () =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());

const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 disabled:opacity-50";

export default function CreatePayment() {
    const navigate = useNavigate();
    const submittingRef = useRef(false);

    const [selectedAccount, setSelectedAccount] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        amount: "",
        payment_method: "MPESA",
        transaction_reference: "",
        payment_date: getToday(),
        notes: "",
    });

    const currentBalance = Number(
        selectedAccount?.current_balance ??
        selectedAccount?.outstanding_balance ??
        0
    );

    const paymentAmount = Number(formData.amount) || 0;

    const remainingBalance =
        (Math.round(currentBalance * 100) -
            Math.round(paymentAmount * 100)) / 100;

    const invalidAmount =
        paymentAmount <= 0 ||
        !Number.isFinite(paymentAmount) ||
        paymentAmount > currentBalance ||
        !/^\d+(\.\d{1,2})?$/.test(formData.amount);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };

    const handleAccountSelect = (account) => {
        setSelectedAccount(account);

        setFormData((previous) => ({
            ...previous,
            amount: "",
        }));

        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current) return;

        setError("");

        if (!selectedAccount) {
            setError("Please select a customer account.");
            return;
        }

        if (invalidAmount) {
            setError(
                "Enter a valid payment amount that does not exceed the outstanding balance."
            );
            return;
        }

        if (!formData.payment_date) {
            setError("Please select a payment date.");
            return;
        }

        if (formData.payment_date > getToday()) {
            setError("Payment date cannot be in the future.");
            return;
        }

        const confirmed = window.confirm(
            `Record ${formatMoney(paymentAmount)} for ${selectedAccount.customer_name}?`
        );

        if (!confirmed) return;

        submittingRef.current = true;
        setSubmitting(true);

        try {
            const payload = {
                account_id: Number(
                    selectedAccount.account_id ??
                    selectedAccount.id
                ),
                amount: paymentAmount,
                payment_method: formData.payment_method,
                transaction_reference:
                    formData.transaction_reference.trim() || null,
                payment_date: formData.payment_date,
                notes: formData.notes.trim() || null,
            };

            const response =
                await paymentService.createPayment(payload);

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Unable to record payment."
                );
            }

            navigate("/payments", {
                replace: true,
                state: {
                    successMessage:
                        response.message ||
                        "Payment recorded successfully.",
                },
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to record payment."
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 p-3 text-slate-100 sm:p-5 lg:p-6">
            <div className="mx-auto max-w-6xl space-y-6">

                {/* Page Header */}
                <div>
                    <Link
                        to="/payments"
                        className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
                    >
                        <ArrowLeft size={17} />
                        Back to Payments
                    </Link>

                    <div className="mb-2 flex items-center gap-2 text-sm text-blue-400">
                        <Wallet size={17} />
                        Payment Management
                    </div>

                    <h1 className="text-2xl font-bold text-white sm:text-3xl">
                        Record Payment
                    </h1>

                    <p className="mt-2 text-sm text-slate-400">
                        Record a customer payment and update their outstanding balance.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        <AlertCircle size={19} className="shrink-0" />
                        {error}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3"
                >
                    <div className="space-y-6 lg:col-span-2">

                        {/* Account Selection */}
                        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                            <PaymentAccountSelector
                                selectedAccount={selectedAccount}
                                onSelect={handleAccountSelect}
                                disabled={submitting}
                            />
                        </div>

                        {/* Payment Information */}
                        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                            <h2 className="text-lg font-semibold text-white">
                                Payment Information
                            </h2>

                            <p className="mt-1 text-sm text-slate-400">
                                Enter the details of the received payment.
                            </p>

                            <fieldset
                                disabled={!selectedAccount || submitting}
                                className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2"
                            >

                                <div>
                                    <label htmlFor="amount" className="mb-2 block text-sm font-medium text-slate-300">
                                        Payment Amount (KES) *
                                    </label>

                                    <input
                                        id="amount"
                                        type="number"
                                        name="amount"
                                        min="0.01"
                                        max={currentBalance}
                                        step="0.01"
                                        required
                                        value={formData.amount}
                                        onChange={handleChange}
                                        placeholder="0.00"
                                        className={inputClass}
                                    />

                                    {selectedAccount &&
                                        paymentAmount > currentBalance && (
                                            <p className="mt-2 text-xs text-red-400">
                                                Amount exceeds outstanding balance.
                                            </p>
                                        )}
                                </div>

                                <div>
                                    <label htmlFor="payment_method" className="mb-2 block text-sm font-medium text-slate-300">
                                        Payment Method *
                                    </label>

                                    <select
                                        id="payment_method"
                                        name="payment_method"
                                        value={formData.payment_method}
                                        onChange={handleChange}
                                        required
                                        className={inputClass}
                                    >
                                        <option value="MPESA">M-Pesa</option>
                                        <option value="BANK">Bank Transfer</option>
                                        <option value="CASH">Cash</option>
                                        <option value="CARD">Card</option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="transaction_reference" className="mb-2 block text-sm font-medium text-slate-300">
                                        Transaction Reference
                                    </label>

                                    <input
                                        id="transaction_reference"
                                        type="text"
                                        name="transaction_reference"
                                        maxLength={100}
                                        value={formData.transaction_reference}
                                        onChange={handleChange}
                                        placeholder="Enter transaction reference"
                                        className={inputClass}
                                    />

                                    <p className="mt-2 text-xs text-slate-500">
                                        M-Pesa code, bank reference or receipt number.
                                    </p>
                                </div>

                                <div>
                                    <label htmlFor="payment_date" className="mb-2 block text-sm font-medium text-slate-300">
                                        Payment Date *
                                    </label>

                                    <input
                                        id="payment_date"
                                        type="date"
                                        name="payment_date"
                                        max={getToday()}
                                        required
                                        value={formData.payment_date}
                                        onChange={handleChange}
                                        className={`${inputClass} [color-scheme:dark]`}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label htmlFor="notes" className="mb-2 block text-sm font-medium text-slate-300">
                                        Notes
                                    </label>

                                    <textarea
                                        id="notes"
                                        name="notes"
                                        rows={4}
                                        value={formData.notes}
                                        onChange={handleChange}
                                        placeholder="Additional information about this payment..."
                                        className={`${inputClass} resize-y`}
                                    />
                                </div>

                            </fieldset>
                        </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 lg:sticky lg:top-6">

                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                                <Receipt size={22} />
                            </div>

                            <div>
                                <h2 className="font-semibold text-white">
                                    Payment Summary
                                </h2>

                                <p className="text-xs text-slate-400">
                                    Review before confirming
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-5">

                            <div>
                                <p className="text-sm text-slate-400">
                                    Customer
                                </p>

                                <p className="mt-1 font-medium text-white">
                                    {selectedAccount?.customer_name ||
                                        "No account selected"}
                                </p>
                            </div>

                            <div className="border-t border-slate-800 pt-4">
                                <p className="text-sm text-slate-400">
                                    Current Outstanding Balance
                                </p>

                                <p className="mt-1 text-xl font-bold text-amber-400">
                                    {formatMoney(currentBalance)}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-slate-400">
                                    Payment Amount
                                </p>

                                <p className="mt-1 text-xl font-bold text-emerald-400">
                                    {formatMoney(paymentAmount)}
                                </p>
                            </div>

                            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                                <p className="text-sm text-slate-400">
                                    Estimated Remaining Balance
                                </p>

                                <p className={`mt-2 text-2xl font-bold ${
                                    remainingBalance < 0
                                        ? "text-red-400"
                                        : "text-blue-400"
                                }`}>
                                    {formatMoney(remainingBalance)}
                                </p>

                                {selectedAccount &&
                                    !invalidAmount &&
                                    remainingBalance === 0 && (
                                        <p className="mt-2 text-xs text-emerald-400">
                                            This payment will fully settle the account.
                                        </p>
                                    )}
                            </div>

                            <button
                                type="submit"
                                disabled={
                                    !selectedAccount ||
                                    invalidAmount ||
                                    submitting
                                }
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? (
                                    <>
                                        <RefreshCw
                                            size={17}
                                            className="animate-spin"
                                        />
                                        Recording Payment...
                                    </>
                                ) : (
                                    <>
                                        <Save size={17} />
                                        Record Payment
                                    </>
                                )}
                            </button>

                            {!submitting && (
                                <Link
                                    to="/payments"
                                    className="block w-full rounded-xl border border-slate-700 px-4 py-3 text-center text-sm text-slate-300 hover:bg-slate-800"
                                >
                                    Cancel
                                </Link>
                            )}

                            <p className="text-center text-xs leading-relaxed text-slate-500">
                                Recording a payment will update the customer's outstanding balance.
                            </p>

                        </div>
                    </div>
                </form>

                <p className="text-center text-xs text-slate-500">
                    CollectPro · Payment Management
                </p>

            </div>
        </div>
    );
}
