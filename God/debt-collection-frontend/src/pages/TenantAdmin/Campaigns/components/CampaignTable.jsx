import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Eye,
    Megaphone,
    Pencil,
    Trash2,
    Users,
} from 'lucide-react';

/* ---------- helpers ---------- */

const formatMoney = (amount) =>
    new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));

// 1,250,000 -> "1.25M" so the progress cell stays compact
const formatCompact = (amount) =>
    new Intl.NumberFormat('en-KE', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(Number(amount || 0));

const formatDate = (value) =>
    value
        ? new Date(value).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : '—';

const daysBetween = (from, to) =>
    Math.ceil((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24));

const getRecovered = (c) =>
    Number(c.amount_recovered ?? c.collected_amount ?? c.total_collected ?? 0);

const getProgress = (c) => {
    const goal = Number(c.recovery_goal || 0);
    if (!goal) return 0;
    return Math.min(100, Math.round((getRecovered(c) / goal) * 100));
};

const getAccountCount = (c) => c.account_count ?? c.accounts?.length ?? 0;

const getAgentCount = (c) => c.agent_count ?? c.agents?.length ?? 0;

const getTeamName = (c) => c.team_name ?? c.teams?.[0]?.team_name ?? null;

/* ---------- styles ---------- */

const statusStyles = {
    DRAFT: {
        badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        dot: 'bg-slate-400',
    },
    SCHEDULED: {
        badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
        dot: 'bg-indigo-500',
    },
    ACTIVE: {
        badge: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        dot: 'bg-green-500',
    },
    PAUSED: {
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        dot: 'bg-amber-500',
    },
    COMPLETED: {
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        dot: 'bg-blue-500',
    },
    CANCELLED: {
        badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        dot: 'bg-red-500',
    },
};

const priorityStyles = {
    LOW: 'text-slate-500 dark:text-slate-400',
    MEDIUM: 'text-blue-600 dark:text-blue-400',
    HIGH: 'text-amber-600 dark:text-amber-400',
    URGENT: 'text-red-600 dark:text-red-400',
};

const priorityOrder = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 };

const progressColor = (pct, status) => {
    if (status === 'CANCELLED') return 'bg-slate-400';
    if (pct >= 100) return 'bg-green-500';
    if (pct >= 50) return 'bg-blue-500';
    if (pct >= 25) return 'bg-amber-500';
    return 'bg-red-500';
};

const columns = [
    { key: 'campaign_name', label: 'Campaign', sortable: true },
    { key: 'priority', label: 'Priority', sortable: true },
    { key: 'accounts', label: 'Accounts', sortable: true },
    { key: 'team', label: 'Team', sortable: false },
    { key: 'progress', label: 'Recovery', sortable: true },
    { key: 'end_date', label: 'Timeline', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'actions', label: '', sortable: false },
];

const sortValue = (c, key) => {
    switch (key) {
        case 'campaign_name':
            return (c.campaign_name || '').toLowerCase();
        case 'priority':
            return priorityOrder[c.priority || 'MEDIUM'];
        case 'accounts':
            return getAccountCount(c);
        case 'progress':
            return getProgress(c);
        case 'end_date':
            return c.end_date ? new Date(c.end_date).getTime() : Infinity;
        case 'status':
            return c.status || 'DRAFT';
        default:
            return 0;
    }
};

/* ---------- small pieces ---------- */

const SkeletonRows = () =>
    Array.from({ length: 6 }).map((_, i) => (
        <tr key={i}>
            {columns.map((col) => (
                <td key={col.key} className="px-5 py-5">
                    <div className="h-4 w-full max-w-[140px] animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                </td>
            ))}
        </tr>
    ));

const Timeline = ({ campaign }) => {
    const { start_date, end_date, status } = campaign;
    const isOpen = status === 'ACTIVE' || status === 'PAUSED';
    const daysLeft = end_date ? daysBetween(new Date(), end_date) : null;

    let hint = null;
    if (isOpen && daysLeft !== null) {
        if (daysLeft < 0) {
            hint = (
                <span className="text-red-600 dark:text-red-400">
                    {Math.abs(daysLeft)}d overdue
                </span>
            );
        } else if (daysLeft <= 7) {
            hint = (
                <span className="text-amber-600 dark:text-amber-400">
                    {daysLeft === 0 ? 'Ends today' : `${daysLeft}d left`}
                </span>
            );
        } else {
            hint = (
                <span className="text-slate-500 dark:text-slate-400">
                    {daysLeft}d left
                </span>
            );
        }
    }

    return (
        <div className="whitespace-nowrap text-sm">
            <p className="text-slate-700 dark:text-slate-200">
                {formatDate(start_date)} – {formatDate(end_date)}
            </p>
            {hint && <p className="mt-0.5 text-xs font-medium">{hint}</p>}
        </div>
    );
};

const RecoveryCell = ({ campaign }) => {
    const pct = getProgress(campaign);
    const recovered = getRecovered(campaign);

    return (
        <div className="w-48">
            <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                    KES {formatCompact(recovered)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                    of {formatCompact(campaign.recovery_goal)}
                </span>
            </div>

            <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${pct}% of recovery goal collected`}
            >
                <div
                    className={`h-full rounded-full ${progressColor(pct, campaign.status)}`}
                    style={{ width: `${pct}%` }}
                />
            </div>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {pct}% of goal ({formatMoney(campaign.recovery_goal)})
            </p>
        </div>
    );
};

/* ---------- main component ---------- */

const CampaignTable = ({
    campaigns = [],
    loading,
    onView,
    onEdit,
    onDelete,
    onCreate,
}) => {
    const [sort, setSort] = useState({ key: null, dir: 'asc' });

    /* ---- edge-hover horizontal scrolling ---- */
    const scrollRef = useRef(null);
    const velocity = useRef(0);
    const frame = useRef(null);
    const [edges, setEdges] = useState({ left: false, right: false });

    const EDGE_ZONE = 120; // px from each side that triggers scrolling
    const MAX_SPEED = 18; // px per frame at the very edge

    const updateEdges = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        setEdges({
            left: el.scrollLeft > 0,
            right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
        });
    }, []);

    const tick = useCallback(() => {
        const el = scrollRef.current;
        if (!el || velocity.current === 0) {
            frame.current = null;
            return;
        }
        el.scrollLeft += velocity.current;
        frame.current = requestAnimationFrame(tick);
    }, []);

    const handleMouseMove = (e) => {
        const el = scrollRef.current;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        let v = 0;

        if (x < EDGE_ZONE) {
            v = -Math.ceil(((EDGE_ZONE - x) / EDGE_ZONE) * MAX_SPEED);
        } else if (x > rect.width - EDGE_ZONE) {
            v = Math.ceil(((x - (rect.width - EDGE_ZONE)) / EDGE_ZONE) * MAX_SPEED);
        }

        velocity.current = v;
        if (v !== 0 && !frame.current) {
            frame.current = requestAnimationFrame(tick);
        }
    };

    const stopScrolling = () => {
        velocity.current = 0;
    };

    useEffect(() => {
        updateEdges();
        window.addEventListener('resize', updateEdges);
        return () => {
            window.removeEventListener('resize', updateEdges);
            if (frame.current) cancelAnimationFrame(frame.current);
        };
    }, [updateEdges, campaigns, loading]);

    const toggleSort = (key) =>
        setSort((prev) =>
            prev.key === key
                ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                : { key, dir: 'asc' }
        );

    const rows = useMemo(() => {
        if (!sort.key) return campaigns;
        const factor = sort.dir === 'asc' ? 1 : -1;
        return [...campaigns].sort((a, b) => {
            const av = sortValue(a, sort.key);
            const bv = sortValue(b, sort.key);
            if (av < bv) return -1 * factor;
            if (av > bv) return 1 * factor;
            return 0;
        });
    }, [campaigns, sort]);

    const totals = useMemo(
        () => ({
            goal: campaigns.reduce((s, c) => s + Number(c.recovery_goal || 0), 0),
            recovered: campaigns.reduce((s, c) => s + getRecovered(c), 0),
            accounts: campaigns.reduce((s, c) => s + getAccountCount(c), 0),
        }),
        [campaigns]
    );

    if (!loading && campaigns.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-slate-300 py-14 text-center dark:border-slate-700">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <Megaphone size={22} />
                </div>
                <p className="mt-4 font-medium text-slate-800 dark:text-slate-200">
                    No campaigns match your filters
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Clear the filters, or create a campaign to group accounts and
                    assign them to a team.
                </p>
                {onCreate && (
                    <button
                        type="button"
                        onClick={onCreate}
                        className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        Create campaign
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative">
                {edges.left && (
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-14 items-center bg-gradient-to-r from-slate-900/10 to-transparent pl-2 text-slate-500 dark:from-black/50 dark:text-slate-300">
                        <ChevronLeft size={18} />
                    </div>
                )}
                {edges.right && (
                    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-14 items-center justify-end bg-gradient-to-l from-slate-900/10 to-transparent pr-2 text-slate-500 dark:from-black/50 dark:text-slate-300">
                        <ChevronRight size={18} />
                    </div>
                )}

            <div
                ref={scrollRef}
                onScroll={updateEdges}
                onMouseMove={handleMouseMove}
                onMouseLeave={stopScrolling}
                className="overflow-x-auto"
            >
                <table className="w-full min-w-[1100px] divide-y divide-slate-200 dark:divide-slate-800">
                    <thead className="bg-slate-50 dark:bg-slate-900">
                        <tr>
                            {columns.map((col) => {
                                const active = sort.key === col.key;
                                const Icon = !active
                                    ? ArrowUpDown
                                    : sort.dir === 'asc'
                                      ? ArrowUp
                                      : ArrowDown;

                                return (
                                    <th
                                        key={col.key}
                                        scope="col"
                                        aria-sort={
                                            active
                                                ? sort.dir === 'asc'
                                                    ? 'ascending'
                                                    : 'descending'
                                                : undefined
                                        }
                                        className="whitespace-nowrap px-5 py-3.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400"
                                    >
                                        {col.sortable ? (
                                            <button
                                                type="button"
                                                onClick={() => toggleSort(col.key)}
                                                className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                                            >
                                                {col.label}
                                                <Icon
                                                    size={13}
                                                    className={active ? '' : 'opacity-40'}
                                                />
                                            </button>
                                        ) : (
                                            <span className={col.label ? '' : 'sr-only'}>
                                                {col.label || 'Actions'}
                                            </span>
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-950">
                        {loading ? (
                            <SkeletonRows />
                        ) : (
                            rows.map((campaign) => {
                                const status = campaign.status || 'DRAFT';
                                const priority = campaign.priority || 'MEDIUM';
                                const style = statusStyles[status] || statusStyles.DRAFT;
                                const teamName = getTeamName(campaign);
                                const agents = getAgentCount(campaign);

                                // Business rules: running campaigns can't be deleted,
                                // finished ones can't be edited.
                                const canEdit = !['COMPLETED', 'CANCELLED'].includes(status);
                                const canDelete = ['DRAFT', 'CANCELLED'].includes(status);

                                return (
                                    <tr
                                        key={campaign.campaign_id}
                                        onClick={() => onView?.(campaign)}
                                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-slate-900 dark:text-white">
                                                {campaign.campaign_name}
                                            </p>
                                            <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                                                {campaign.description ||
                                                    campaign.portfolio_name ||
                                                    'No description'}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span
                                                className={`text-sm font-medium capitalize ${priorityStyles[priority]}`}
                                            >
                                                {priority.toLowerCase()}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-slate-700 dark:text-slate-200">
                                            {getAccountCount(campaign).toLocaleString('en-KE')}
                                        </td>

                                        <td className="px-5 py-4">
                                            {teamName ? (
                                                <div className="text-sm">
                                                    <p className="whitespace-nowrap text-slate-800 dark:text-slate-200">
                                                        {teamName}
                                                    </p>
                                                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                                        <Users size={12} />
                                                        {agents} {agents === 1 ? 'agent' : 'agents'}
                                                    </p>
                                                </div>
                                            ) : (
                                                <span className="text-sm text-slate-400 dark:text-slate-500">
                                                    Unassigned
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4">
                                            <RecoveryCell campaign={campaign} />
                                        </td>

                                        <td className="px-5 py-4">
                                            <Timeline campaign={campaign} />
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${style.badge}`}
                                            >
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                                                />
                                                {status.charAt(0) + status.slice(1).toLowerCase()}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <div
                                                className="flex items-center justify-end gap-1"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => onView?.(campaign)}
                                                    aria-label={`View ${campaign.campaign_name}`}
                                                    title="View campaign"
                                                    className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={!canEdit}
                                                    onClick={() => onEdit?.(campaign)}
                                                    aria-label={`Edit ${campaign.campaign_name}`}
                                                    title={
                                                        canEdit
                                                            ? 'Edit campaign'
                                                            : `${status.toLowerCase()} campaigns can't be edited`
                                                    }
                                                    className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 dark:hover:bg-amber-900/30 dark:hover:text-amber-400"
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={!canDelete}
                                                    onClick={() => onDelete?.(campaign)}
                                                    aria-label={`Delete ${campaign.campaign_name}`}
                                                    title={
                                                        canDelete
                                                            ? 'Delete campaign'
                                                            : 'Only draft or cancelled campaigns can be deleted'
                                                    }
                                                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
            </div>

            {!loading && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <span>
                        {campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'} ·{' '}
                        {totals.accounts.toLocaleString('en-KE')} accounts
                    </span>
                    <span>
                        Recovered{' '}
                        <strong className="text-slate-800 dark:text-slate-200">
                            {formatMoney(totals.recovered)}
                        </strong>{' '}
                        of {formatMoney(totals.goal)}
                    </span>
                </div>
            )}
        </div>
    );
};

export default CampaignTable;