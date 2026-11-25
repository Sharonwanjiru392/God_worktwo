
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    RefreshCw,
    AlertCircle,
    UserRound,
    MapPin,
    CalendarDays,
    Wallet,
    Phone,
    FileText,
    Building2,
    History,
    CheckCircle,
    Clock,
} from 'lucide-react';

import api from '../../../services/api';

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const formatDate = (value) => {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-KE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const formatDateTime = (value) => {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-KE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const readableValue = (value) =>
    String(value || '—').replaceAll('_', ' ');

function DetailField({ label, value }) {
    const displayValue =
        value === null || value === undefined || value === ''
            ? '—'
            : String(value);

    return (
        <div className="min-w-0 rounded-xl border border-slate-700/70 bg-slate-800/70 p-4 transition-colors hover:border-blue-500/60">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {label}
            </p>
            <p className="mt-2 break-words text-sm font-semibold text-slate-100">
                {displayValue}
            </p>
        </div>
    );
}

function Section({ title, icon: Icon, children }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-lg shadow-slate-950/10">
            <div className="flex items-center gap-3 border-b border-slate-700 px-5 py-4">
                <div className="rounded-xl border border-blue-400/20 bg-blue-500/15 p-2 text-blue-400">
                    <Icon size={19} />
                </div>
                <h2 className="font-bold text-white">{title}</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                {children}
            </div>
        </section>
    );
}

function SummaryCard({ title, amount, icon: Icon }) {
    return (
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-lg shadow-slate-950/10">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-400">{title}</p>
                <div className="rounded-xl bg-blue-500/15 p-2 text-blue-400">
                    <Icon size={20} />
                </div>
            </div>

            <p className="mt-4 break-words text-xl font-bold text-white sm:text-2xl">
                {formatMoney(amount)}
            </p>
        </div>
    );
}

export default function AccountDetails() {
    const { id } = useParams();

    const [account, setAccount] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [interactions, setInteractions] = useState([]);
    const [loadingInteractions, setLoadingInteractions] = useState(true);
    const [interactionError, setInteractionError] = useState('');

    const loadAccount = useCallback(async () => {
        if (!id) {
            setAccount(null);
            setError('No account ID was provided.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get(`/accounts/${id}`);
            const data = response.data?.data ?? response.data;

            if (!data || !data.account_id) {
                throw new Error('The account was not found in the response.');
            }

            setAccount(data);
        } catch (err) {
            console.error('Failed to load account:', err);
            setAccount(null);
            setError(
                err.response?.data?.message ||
                    err.message ||
                    'Unable to load this account. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    const loadInteractions = useCallback(async () => {
        if (!id) {
            setInteractions([]);
            setLoadingInteractions(false);
            return;
        }

        setLoadingInteractions(true);
        setInteractionError('');

        try {
            const response = await api.get(`/interactions/account/${id}`);
            const data = response.data?.data ?? [];

            setInteractions(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Failed to load interaction history:', err);
            setInteractions([]);
            setInteractionError(
                err.response?.data?.message ||
                    'Unable to load interaction history.'
            );
        } finally {
            setLoadingInteractions(false);
        }
    }, [id]);

    useEffect(() => {
        loadAccount();
        loadInteractions();
    }, [loadAccount, loadInteractions]);

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center gap-3 bg-slate-950 text-slate-300">
                <RefreshCw size={20} className="animate-spin text-blue-400" />
                Loading account details...
            </div>
        );
    }

    if (error || !account) {
        return (
            <div className="min-h-screen space-y-4 bg-slate-950 p-6 text-slate-100">
                <Link
                    to="/portfolios"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-400 hover:text-blue-300"
                >
                    <ArrowLeft size={16} />
                    Back to Portfolios
                </Link>

                <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-950/30 p-5 text-red-200">
                    <AlertCircle size={20} className="mt-0.5 shrink-0" />
                    <div>
                        <p className="font-semibold">
                            Account could not be loaded
                        </p>
                        <p className="mt-1 text-sm text-red-200/80">
                            {error || 'Account not found.'}
                        </p>

                        <button
                            type="button"
                            onClick={loadAccount}
                            className="mt-3 rounded-lg border border-red-400/30 px-3 py-2 text-sm font-semibold hover:bg-red-900/40"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const portfolioId =
        account.portfolio_id ?? account.portfolio?.portfolio_id;

    const portfolioName =
        account.portfolio?.portfolio_name ??
        (account.portfolio_id
            ? `Portfolio #${account.portfolio_id}`
            : '—');

    const clientName =
        account.client?.client_name ??
        (account.client_id ? `Client #${account.client_id}` : '—');

    const collectionStatus = readableValue(
        account.collection_status || 'NO_STATUS'
    );

    return (
        <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-slate-100 sm:p-6 lg:p-8">
            <div>
                <Link
                    to={
                        portfolioId
                            ? `/portfolios/${portfolioId}/accounts`
                            : '/portfolios'
                    }
                    className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 transition-colors hover:text-blue-300"
                >
                    <ArrowLeft size={16} />
                    Back to Portfolio Accounts
                </Link>

                <div className="flex flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
                            CollectPro / Accounts
                        </p>
                        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                            Account Details
                        </h1>
                        <p className="mt-2 text-sm text-slate-400">
                            Account #{account.account_number || account.account_id}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                            {account.customer_name || 'Customer'}
                        </p>
                    </div>

                    <span className="inline-flex w-fit items-center rounded-full border border-blue-400/30 bg-blue-500/15 px-4 py-2 text-sm font-semibold text-blue-300">
                        {collectionStatus}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                    title="Balance to Collect"
                    amount={account.debt_amount}
                    icon={Wallet}
                />
                <SummaryCard
                    title="Outstanding Balance"
                    amount={account.current_balance}
                    icon={Building2}
                />
                <SummaryCard
                    title="Total Paid"
                    amount={account.total_paid}
                    icon={FileText}
                />
            </div>

            <Section title="Account Information" icon={FileText}>
                <DetailField label="Account Number" value={account.account_number} />
                <DetailField label="Accounts Region" value={account.region} />
                <DetailField label="Accounts Area" value={account.area} />
                <DetailField
                    label="Registration Date"
                    value={formatDate(account.registration_date)}
                />
                <DetailField label="Product Name" value={account.product_name} />
                <DetailField
                    label="Balance to Collect"
                    value={formatMoney(account.debt_amount)}
                />
                <DetailField label="Customer Name" value={account.customer_name} />
                <DetailField label="Phone Number" value={account.customer_phone} />
                <DetailField
                    label="Secondary Phone Number"
                    value={account.secondary_phone}
                />
                <DetailField
                    label="Best Alternate Contact"
                    value={account.alternate_contact_1}
                />
            </Section>

            <Section title="Additional Customer Information" icon={UserRound}>
                <DetailField
                    label="Identification Number"
                    value={account.identification_number}
                />
                <DetailField label="Email Address" value={account.email} />
                <DetailField label="Customer Address" value={account.address} />
            </Section>

            <Section title="Other Account Information" icon={Phone}>
                <DetailField label="CFID" value={account.cfid} />
                <DetailField label="Angaza ID" value={account.angaza_id} />
                <DetailField label="Randomised ID" value={account.randomised_id} />
                <DetailField
                    label="Percent Paid Off"
                    value={`${Number(account.percent_paid_off) || 0}%`}
                />
                <DetailField label="Days Disabled" value={account.days_disabled} />
                <DetailField
                    label="Alternate Contact 2"
                    value={account.alternate_contact_2}
                />
                <DetailField
                    label="Alternate Contact 3"
                    value={account.alternate_contact_3}
                />
                <DetailField
                    label="Alternate Contact 4"
                    value={account.alternate_contact_4}
                />
                <DetailField
                    label="Alternate Contact 5"
                    value={account.alternate_contact_5}
                />
            </Section>

            <Section title="Portfolio and Collection" icon={Building2}>
                <DetailField label="Portfolio" value={portfolioName} />
                <DetailField label="Client" value={clientName} />
                <DetailField label="Campaign ID" value={account.campaign_id} />
                <DetailField
                    label="Assigned Agent"
                    value={
                        account.agent
                            ? `${account.agent.first_name} ${account.agent.last_name}`
                            : account.assigned_agent_id
                                ? `Agent #${account.assigned_agent_id}`
                                : 'Not individually assigned'
                    }
                />
                <DetailField
                    label="Team"
                    value={account.team?.team_name || '—'}
                />
                <DetailField
                    label="Collection Status"
                    value={collectionStatus}
                />
                <DetailField
                    label="Next Action Date"
                    value={formatDate(account.next_action_date)}
                />
            </Section>

            {/* Read-only interaction history for Tenant Admin */}
            <section className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-lg">
                <div className="flex flex-col gap-3 border-b border-slate-700 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl border border-blue-400/20 bg-blue-500/15 p-2 text-blue-400">
                            <History size={19} />
                        </div>
                        <div>
                            <h2 className="font-bold text-white">
                                Interaction History
                            </h2>
                            <p className="mt-1 text-sm text-slate-400">
                                {interactions.length} recorded interaction
                                {interactions.length === 1 ? '' : 's'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={loadInteractions}
                        disabled={loadingInteractions}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={loadingInteractions ? 'animate-spin' : ''}
                        />
                        Refresh History
                    </button>
                </div>

                <div className="p-5">
                    {loadingInteractions ? (
                        <div className="flex items-center justify-center gap-3 py-8 text-slate-400">
                            <RefreshCw
                                size={18}
                                className="animate-spin text-blue-400"
                            />
                            Loading interaction history...
                        </div>
                    ) : interactionError ? (
                        <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-300">
                            <p>{interactionError}</p>
                            <button
                                type="button"
                                onClick={loadInteractions}
                                className="mt-3 font-semibold text-red-200 underline"
                            >
                                Try again
                            </button>
                        </div>
                    ) : interactions.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
                            <History
                                size={30}
                                className="mx-auto text-slate-500"
                            />
                            <p className="mt-3 font-semibold text-slate-300">
                                No interactions recorded yet
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                                Agent collection activity will appear here after it is recorded.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {interactions.map((interaction) => {
                                const agentName = interaction.agent
                                    ? `${interaction.agent.first_name || ''} ${interaction.agent.last_name || ''}`.trim()
                                    : `Agent #${interaction.agent_id}`;

                                return (
                                    <article
                                        key={interaction.interaction_id}
                                        className="rounded-xl border border-slate-700 bg-slate-800/60 p-4"
                                    >
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="rounded-lg border border-blue-400/20 bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-300">
                                                        {readableValue(interaction.interaction_type)}
                                                    </span>
                                                    <span className="rounded-lg border border-slate-600 bg-slate-700/70 px-3 py-1 text-xs font-semibold text-slate-200">
                                                        {readableValue(interaction.outcome)}
                                                    </span>
                                                </div>

                                                <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-white">
                                                    <UserRound
                                                        size={16}
                                                        className="shrink-0 text-blue-400"
                                                    />
                                                    {agentName}
                                                </p>

                                                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                    <Clock size={14} />
                                                    {formatDateTime(interaction.createdAt)}
                                                </p>
                                            </div>

                                            <span className="text-xs text-slate-500">
                                                Interaction #{interaction.interaction_id}
                                            </span>
                                        </div>

                                        {interaction.notes && (
                                            <div className="mt-4 rounded-lg border border-slate-700/70 bg-slate-900/70 p-3">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                    Notes
                                                </p>
                                                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">
                                                    {interaction.notes}
                                                </p>
                                            </div>
                                        )}

                                        {(interaction.promise_amount ||
                                            interaction.promise_date ||
                                            interaction.next_action_date) && (
                                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                {interaction.promise_amount && (
                                                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-3">
                                                        <p className="text-xs text-slate-400">
                                                            Promised Amount
                                                        </p>
                                                        <p className="mt-1 font-semibold text-emerald-300">
                                                            {formatMoney(interaction.promise_amount)}
                                                        </p>
                                                    </div>
                                                )}

                                                {interaction.promise_date && (
                                                    <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                                                        <p className="text-xs text-slate-400">
                                                            Promise Date
                                                        </p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-200">
                                                            {formatDate(interaction.promise_date)}
                                                        </p>
                                                    </div>
                                                )}

                                                {interaction.next_action_date && (
                                                    <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-3">
                                                        <p className="text-xs text-slate-400">
                                                            Next Follow-up
                                                        </p>
                                                        <p className="mt-1 text-sm font-semibold text-slate-200">
                                                            {formatDate(interaction.next_action_date)}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4 text-xs text-slate-500">
                <MapPin size={15} />
                Account ID: {account.account_id}
                <span className="mx-1">•</span>
                <CalendarDays size={15} />
                Details loaded from CollectPro
                <span className="mx-1">•</span>
                <CheckCircle size={15} />
                Collection history enabled
            </div>
        </div>
    );
}
