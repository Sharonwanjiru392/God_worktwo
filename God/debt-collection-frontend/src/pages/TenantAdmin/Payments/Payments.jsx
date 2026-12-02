import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    Plus,
    RefreshCw,
    BarChart3,
    Undo2,
    CheckCircle2,
    AlertCircle,
    Wallet
} from "lucide-react";

import { useAuth } from "../../../contexts/AuthContext";
import paymentService from "../../../services/paymentService";

import PaymentStats from "./PaymentStats";
import PaymentTable from "./PaymentTable";

const Payments = () => {
    const { user, tenantModules, isSuperAdmin } = useAuth();
    const location = useLocation();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const canRecordPayment = user?.role === "TENANT_ADMIN";

    const canViewReversals = [
        "TENANT_ADMIN",
        "FINANCE_OFFICER",
        "MANAGER"
    ].includes(user?.role);

    const canViewAnalytics = canViewReversals && (isSuperAdmin || tenantModules.advanced_analytics);

    const loadPayments = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await paymentService.getAllPayments();

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to load payments"
                );
            }

            setPayments(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to load payments"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPayments();
    }, [loadPayments]);

    useEffect(() => {
        const message =
            location.state?.message ||
            location.state?.successMessage ||
            location.state?.success;

        if (typeof message === "string") {
            setSuccess(message);
        } else if (message === true) {
            setSuccess("Payment recorded successfully.");
        }
    }, [location.state]);

    useEffect(() => {
        if (!success) return;

        const timeout = setTimeout(() => {
            setSuccess("");
        }, 5000);

        return () => clearTimeout(timeout);
    }, [success]);

    const pendingButtonClass =
        "inline-flex items-center justify-center gap-2 rounded-xl " +
        "border border-slate-700 bg-slate-900 px-4 py-2.5 " +
        "text-sm font-semibold text-slate-300 transition " +
        "hover:border-slate-600 hover:bg-slate-800 " +
        "disabled:cursor-not-allowed disabled:opacity-50";

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6">

            {/* PAGE HEADER */}

            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-blue-500/10 p-3">
                        <Wallet className="h-6 w-6 text-blue-400" />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-white">
                            Payments
                        </h1>

                        <p className="mt-1 text-sm text-slate-400">
                            Manage and track customer payments,
                            collections and reversals.
                        </p>
                    </div>

                </div>

                <div className="flex flex-wrap items-center gap-3">

                    {/* REFRESH */}

                    <button
                        type="button"
                        onClick={loadPayments}
                        disabled={loading}
                        className={pendingButtonClass}
                    >
                        <RefreshCw
                            size={17}
                            className={loading ? "animate-spin" : ""}
                        />

                        Refresh
                    </button>

                    {/* PAYMENT ANALYTICS */}

                    {canViewAnalytics && (
                        <Link
                            to="/payments/analytics"
                            className={pendingButtonClass}
                        >
                            <BarChart3 size={18} />

                            Analytics
                        </Link>
                    )}

                    {/* PAYMENT REVERSALS */}

                    {canViewReversals && (
                        <Link
                            to="/payments/reversals"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-400 transition hover:bg-amber-500/20"
                        >
                            <Undo2 size={18} />

                            Payment Reversals
                        </Link>
                    )}

                    {/* RECORD PAYMENT */}

                    {canRecordPayment && (
                        <Link
                            to="/payments/create"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                            <Plus size={18} />

                            Record Payment
                        </Link>
                    )}

                </div>

            </div>

            {/* SUCCESS MESSAGE */}

            {success && (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">

                    <CheckCircle2 size={20} />

                    {success}

                </div>
            )}

            {/* REFRESH ERROR */}

            {error && payments.length > 0 && (
                <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">

                    <AlertCircle size={20} />

                    {error}. Previously loaded payments are displayed.

                </div>
            )}

            {/* PAYMENT STATISTICS */}

            {(!error || payments.length > 0) && (
                <PaymentStats
                    payments={payments}
                    loading={loading}
                />
            )}

            {/* PAYMENT TABLE */}

            <PaymentTable
                payments={payments}
                loading={loading}
                error={error}
                onRetry={loadPayments}
            />

        </div>
    );
};

export default Payments;
