import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import { Link } from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    Undo2,
    ShieldCheck
} from "lucide-react";

import paymentReversalService from "../../../../services/paymentReversalService";

import ReversalStats from "./ReversalStats";
import ReversalTable from "./ReversalTable";

const PaymentReversals = () => {

    const [reversals, setReversals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const requestRef = useRef(0);

    /* ========================================
       FETCH REVERSAL REQUESTS
    ======================================== */

    const loadReversals = useCallback(async () => {

        const requestId = ++requestRef.current;

        setLoading(true);
        setError("");

        try {

            const response =
                await paymentReversalService.getAllReversals();

            if (requestId !== requestRef.current) {
                return;
            }

            if (
                response?.success === false ||
                !Array.isArray(response?.data)
            ) {
                throw new Error(
                    response?.message ||
                    "Invalid reversal requests response."
                );
            }

            setReversals(response.data);

        } catch (err) {

            if (requestId !== requestRef.current) {
                return;
            }

            setReversals([]);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load payment reversal requests."
            );

        } finally {

            if (requestId === requestRef.current) {
                setLoading(false);
            }

        }

    }, []);

    useEffect(() => {

        loadReversals();

        return () => {
            requestRef.current += 1;
        };

    }, [loadReversals]);

    /* ========================================
       PAGE
    ======================================== */

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">

            {/* ========================================
                PAGE HEADER
            ======================================== */}

            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                <div>

                    <Link
                        to="/payments"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
                    >
                        <ArrowLeft size={16} />
                        Back to Payments
                    </Link>

                    <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
                        CollectPro / Payments / Reversals
                    </p>

                    <div className="mt-3 flex items-center gap-3">

                        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                            <Undo2 size={26} />
                        </div>

                        <h1 className="text-2xl font-bold text-white sm:text-3xl">
                            Payment Reversals
                        </h1>

                    </div>

                    <p className="mt-3 text-sm text-slate-400">
                        Manage payment reversal requests,
                        monitor approvals and maintain
                        financial accountability.
                    </p>

                </div>

                <button
                    type="button"
                    onClick={loadReversals}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh Dashboard
                </button>

            </div>

            {/* ========================================
                REVERSAL POLICY
            ======================================== */}

            <div className="flex items-start gap-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-5">

                <ShieldCheck
                    size={24}
                    className="shrink-0 text-blue-400"
                />

                <div>

                    <h2 className="text-sm font-semibold text-blue-400">
                        Payment Reversal Policy
                    </h2>

                    <p className="mt-1 text-sm leading-relaxed text-slate-400">
                        All reversal requests must be reviewed
                        by another authorized user. Approved
                        reversals adjust the customer account
                        balance and collection totals while
                        preserving the original payment for
                        audit purposes. A reversal does not
                        automatically refund money to the customer.
                    </p>

                </div>

            </div>

            {/* ========================================
                STATISTICS
            ======================================== */}

            {!error && (
                <ReversalStats
                    reversals={reversals}
                    loading={loading}
                />
            )}

            {/* ========================================
                REVERSAL REQUESTS TABLE
            ======================================== */}

            <ReversalTable
                reversals={reversals}
                loading={loading}
                error={error}
                onRefresh={loadReversals}
            />

        </div>
    );
};

export default PaymentReversals;