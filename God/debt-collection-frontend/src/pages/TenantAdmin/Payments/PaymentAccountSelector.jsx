
import { useEffect, useMemo, useState } from "react";
import {
    Search,
    CheckCircle,
    RefreshCw,
    AlertCircle,
    X,
    User,
} from "lucide-react";

import accountService from "../../../services/accountService";

const formatMoney = (amount) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
    }).format(Number(amount) || 0);

const getBalance = (account) =>
    Number(
        account.current_balance ??
        account.outstanding_balance ??
        0
    );

export default function PaymentAccountSelector({
    selectedAccount,
    onSelect,
    disabled = false,
}) {
    const [accounts, setAccounts] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const loadAccounts = async () => {
            try {
                setLoading(true);
                setError("");

                const data =
                    await accountService.getAllAccounts();

                if (active) {
                    setAccounts(data);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load accounts."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadAccounts();

        return () => {
            active = false;
        };
    }, []);

    const filteredAccounts = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return [];

        return accounts
            .filter((account) => {
                if (getBalance(account) <= 0) {
                    return false;
                }

                return [
                    account.account_number,
                    account.customer_name,
                    account.customer_phone,
                    account.identification_number,
                    account.portfolio?.portfolio_name,
                ].some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(query)
                );
            })
            .slice(0, 20);
    }, [accounts, search]);

    const handleSelect = (account) => {
        onSelect(account);
        setSearch("");
    };

    return (
        <div className="space-y-4">

            <div>
                <h2 className="text-lg font-semibold text-white">
                    Customer Account
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Select the account receiving this payment.
                </p>
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {selectedAccount ? (
                <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">

                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                                <User size={22} />
                            </div>

                            <div>
                                <p className="font-semibold text-white">
                                    {selectedAccount.customer_name}
                                </p>

                                <p className="mt-1 text-sm text-blue-300">
                                    {selectedAccount.account_number}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelect(null)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                            aria-label="Remove selected account"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
                        <div>
                            <p className="text-xs text-slate-400">
                                Portfolio
                            </p>

                            <p className="mt-1 text-sm text-white">
                                {selectedAccount.portfolio?.portfolio_name ||
                                    "Not available"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-slate-400">
                                Outstanding Balance
                            </p>

                            <p className="mt-1 text-lg font-bold text-amber-400">
                                {formatMoney(
                                    getBalance(selectedAccount)
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-sm text-emerald-400">
                        <CheckCircle size={16} />
                        Account selected
                    </div>
                </div>
            ) : (
                <>
                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="text"
                            value={search}
                            disabled={loading || disabled || !!error}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search customer, account number or phone..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500 disabled:opacity-50"
                        />
                    </div>

                    {loading ? (
                        <div className="flex items-center gap-2 py-4 text-sm text-slate-400">
                            <RefreshCw
                                size={16}
                                className="animate-spin"
                            />
                            Loading accounts...
                        </div>
                    ) : search.trim() && !error ? (
                        <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950">

                            {filteredAccounts.length === 0 ? (
                                <p className="p-5 text-center text-sm text-slate-400">
                                    No matching accounts with an outstanding balance.
                                </p>
                            ) : (
                                filteredAccounts.map((account) => (
                                    <button
                                        key={account.account_id ?? account.id}
                                        type="button"
                                        disabled={disabled}
                                        onClick={() =>
                                            handleSelect(account)
                                        }
                                        className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4 text-left transition hover:bg-slate-800 disabled:opacity-50"
                                    >
                                        <div>
                                            <p className="font-medium text-white">
                                                {account.customer_name}
                                            </p>

                                            <p className="mt-1 text-sm text-blue-300">
                                                {account.account_number}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {account.portfolio?.portfolio_name ||
                                                    "No portfolio name"}
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-xs text-slate-400">
                                                Outstanding
                                            </p>

                                            <p className="mt-1 font-semibold text-amber-400">
                                                {formatMoney(
                                                    getBalance(account)
                                                )}
                                            </p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    ) : !error && (
                        <p className="text-xs text-slate-500">
                            Start typing to find a customer account.
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
