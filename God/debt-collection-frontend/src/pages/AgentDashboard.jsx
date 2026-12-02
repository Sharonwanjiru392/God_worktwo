import { Link } from 'react-router-dom';
import { useAgentLanguage } from '../contexts/AgentLanguageContext';
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Inbox,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Target,
  TrendingUp,
  UserRound,
  Wallet,
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const getCurrency = () => {
  try {
    return localStorage.getItem('activeTenantCurrency') || 'KES';
  } catch {
    return 'KES';
  }
};

const money = (value) => {
  const currency = getCurrency();
  const amount = Number(value || 0);

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
};

const toDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const day = (value) => {
  const date = toDate(value);
  return date
    ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : 'No date';
};

const time = (value) => {
  const date = toDate(value);
  return date
    ? date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—';
};

const isOverdue = (account) => {
  const date = toDate(account.next_action_date);
  return Boolean(date) && date < new Date();
};

const isPromised = (account) => account.collection_status === 'PROMISED_TO_PAY';

const sentence = (value) => {
  const text = String(value || '').replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const percent = (value, total) =>
  Number(total) > 0
    ? Math.min(100, Math.max(0, (Number(value || 0) / Number(total)) * 100))
    : 0;

const taskReason = (account) => {
  if (isPromised(account)) return 'Promise to pay';
  if (isOverdue(account)) return 'Overdue follow-up';
  if (account.never_contacted) return 'Never contacted';
  if (account.next_action_date) return 'Scheduled follow-up';
  return 'Account needs attention';
};

const REASON_TONES = {
  'Promise to pay':
    'bg-amber-100 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200',
  'Overdue follow-up':
    'bg-red-100 text-red-800 dark:bg-red-400/10 dark:text-red-200',
  'Never contacted':
    'bg-sky-100 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200',
  'Scheduled follow-up':
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-400/10 dark:text-indigo-200',
  'Account needs attention':
    'bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-300',
};

const INTERACTIONS = {
  CALL: { label: 'Phone call', icon: Phone },
  SMS: { label: 'SMS', icon: MessageSquare },
  WHATSAPP: { label: 'WhatsApp', icon: MessageCircle },
  EMAIL: { label: 'Email', icon: Mail },
  VISIT: { label: 'Visit', icon: MapPin },
};

const OUTCOME_LABELS = {
  PROMISED_TO_PAY: 'Promised to pay',
  PAID: 'Paid',
  NO_ANSWER: 'No answer',
  REFUSED_TO_PAY: 'Refused to pay',
  WRONG_NUMBER: 'Wrong number',
  CALL_BACK_LATER: 'Asked for a call back',
  DISPUTE: 'Disputed the debt',
  UNREACHABLE: 'Unreachable',
  OTHER: 'Other',
};

const outcomeLabel = (value) =>
  OUTCOME_LABELS[value] || (value ? sentence(value) : 'Activity logged');

/* -------------------------------------------------------------------------- */
/* Shared classes (classic look, light + dark)                                */
/* -------------------------------------------------------------------------- */

const panel =
  'rounded-lg border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#111b31] dark:text-slate-100 dark:shadow-none';

const eyebrow =
  'text-[11px] font-semibold uppercase tracking-[.18em] text-indigo-700 dark:text-indigo-300';

const muted = 'text-slate-500 dark:text-slate-400';

const linkClass =
  'inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300';

const rule = 'border-slate-200 dark:border-white/10';

/* -------------------------------------------------------------------------- */
/* Small components                                                           */
/* -------------------------------------------------------------------------- */

function PanelHeader({ label, title, action }) {
  const { t } = useAgentLanguage();
  return (
    <div className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${rule}`}>
      <div>
        {label && <p className={eyebrow}>{t(label)}</p>}
        <h2 className="mt-1 font-serif text-lg font-semibold tracking-tight">{t(title)}</h2>
      </div>
      {action}
    </div>
  );
}

function Empty({ icon: Icon = Inbox, title, text }) {
  return (
    <div className="px-4 py-10 text-center">
      <Icon size={26} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
      {title && <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{title}</p>}
      <p className={`text-sm ${muted} ${title ? 'mt-1' : ''}`}>{text}</p>
    </div>
  );
}

function Metric({ icon, label, value, hint, tone = 'blue' }) {
  const { t } = useAgentLanguage();
  const tones = {
    blue: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
  };

  return (
    <article className={`${panel} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-[11px] font-semibold uppercase tracking-[.14em] ${muted}`}>{t(label)}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${tones[tone]}`}>
          {icon}
        </span>
      </div>

      <p className="mt-3 font-serif text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className={`mt-1.5 text-xs ${muted}`}>{t(hint)}</p>}
    </article>
  );
}

function ProgressBar({ value, tone = 'bg-indigo-600 dark:bg-indigo-400' }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${tone}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatCell({ label, value, valueClass = '' }) {
  const { t } = useAgentLanguage();
  return (
    <div className="px-5 py-4">
      <p className={`text-[11px] font-semibold uppercase tracking-[.14em] ${muted}`}>{t(label)}</p>
      <p className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                   */
/* -------------------------------------------------------------------------- */

function CampaignList({ campaigns }) {
  return (
    <section className={panel}>
      <PanelHeader label="Assigned to you" title="Campaign progress" />

      <div className="space-y-5 p-5">
        {campaigns.map((campaign) => {
          const progress = percent(campaign.collected, campaign.recovery_goal);
          const end = toDate(campaign.end_date);
          const daysLeft = end ? Math.ceil((end - new Date()) / 86400000) : null;

          return (
            <div key={campaign.campaign_id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{campaign.campaign_name}</p>
                  <p className={`mt-1 text-xs ${muted}`}>
                    {sentence(campaign.priority)} priority · {campaign.account_count} assigned
                    accounts ·{' '}
                    {daysLeft === null
                      ? 'no end date'
                      : daysLeft < 0
                        ? `ended ${day(campaign.end_date)}`
                        : daysLeft === 0
                          ? 'ends today'
                          : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
                  </p>
                </div>

                <span className="text-xs font-medium tabular-nums text-indigo-700 dark:text-indigo-200">
                  {money(campaign.collected)} / {money(campaign.recovery_goal)}
                </span>
              </div>

              <div className="mt-2">
                <ProgressBar value={progress} />
              </div>

              <p className={`mt-1 text-xs ${muted}`}>
                {progress.toFixed(0)}% of goal · {campaign.contacts} contacts ·{' '}
                {campaign.ptp_count} promises to pay
              </p>
            </div>
          );
        })}

        {campaigns.length === 0 && (
          <Empty
            icon={Target}
            title="No active campaigns"
            text="When you’re assigned to a campaign, its progress will appear here."
          />
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Main component                                                             */
/* -------------------------------------------------------------------------- */

export default function AgentDashboard({
  data,
  summary: s = {},
  queue = [],
  campaigns = [],
  recent = [],
  onSelect,
}) {
  const select = (account) => onSelect?.(account);

  const overdue = queue.filter(isOverdue).length;
  const promised = queue.filter(isPromised).length;
  const never = queue.filter((a) => a.never_contacted).length;
  const outstanding = queue.reduce((sum, a) => sum + Number(a.current_balance || 0), 0);

  const assigned = Number(s.assigned_accounts || 0);
  const contacted = Number(s.contacted_today || 0);
  const workedToday = percent(contacted, assigned);

  const target = Number(data?.targets?.monthly_amount || 0);
  const monthly = Number(s.amount_month || 0);

  const contactRate = Number(s.contact_rate || 0);
  const collectionRate = Number(s.collection_rate || 0);

  const next = queue[0];

  const briefingParts = [];
  if (overdue) briefingParts.push(`${overdue} overdue follow-up${overdue === 1 ? '' : 's'}`);
  if (promised) briefingParts.push(`${promised} promise${promised === 1 ? '' : 's'} to pay`);
  if (never) briefingParts.push(`${never} account${never === 1 ? '' : 's'} not yet contacted`);

  const quickLinks = [
    { to: '/my-accounts', label: 'All accounts', text: 'Browse and search your portfolio', icon: UserRound },
    { to: '/my-tasks', label: 'My tasks', text: 'Follow-ups sorted by priority', icon: CalendarClock },
    { to: '/my-payments', label: 'Payments', text: 'Record and review collections', icon: Wallet },
    { to: '/my-notifications', label: 'Notifications', text: 'Updates from your team', icon: Bell },
  ];

  return (
    <div className="space-y-5">
      {/* Briefing + next action */}
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <section className={`${panel} border-l-4 border-l-indigo-600 p-5 dark:border-l-indigo-400`}>
          <p className={eyebrow}>Today’s briefing</p>

          <p className="mt-2 font-serif text-xl font-semibold leading-snug">
            {queue.length === 0
              ? 'You’re all caught up. Well done.'
              : briefingParts.length > 0
                ? `You have ${briefingParts.join(', ')}.`
                : `You have ${queue.length} account${queue.length === 1 ? '' : 's'} to work on.`}
          </p>

          <p className={`mt-1.5 text-sm ${muted}`}>
            {queue.length === 0
              ? 'Take a breather, or check your campaigns for new accounts.'
              : 'Start at the top of the worklist and work your way down.'}
          </p>
        </section>

        <section className={`${panel} p-5`}>
          <p className={eyebrow}>Next best action</p>

          {next ? (
            <>
              <p className="mt-2 truncate font-serif text-lg font-semibold">{next.customer_name}</p>
              <p className={`mt-0.5 text-sm ${muted}`}>
                {taskReason(next)} · {money(next.current_balance)}
              </p>

              <button
                type="button"
                onClick={() => select(next)}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Open account <ArrowRight size={15} />
              </button>
            </>
          ) : (
            <p className={`mt-2 text-sm ${muted}`}>Nothing is waiting for you right now.</p>
          )}
        </section>
      </div>

      {/* Key metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={<UserRound size={18} />}
          label="Assigned accounts"
          value={assigned}
          hint="In your portfolio"
        />

        <Metric
          icon={<Phone size={18} />}
          label="Contacted today"
          value={contacted}
          hint={`${s.attempts_today || 0} total attempts`}
        />

        <Metric
          icon={<Wallet size={18} />}
          label="Collected today"
          value={money(s.amount_today)}
          hint={`${money(s.amount_month)} this month`}
          tone="emerald"
        />

        <Metric
          icon={<Clock3 size={18} />}
          label="Pending follow-ups"
          value={s.pending_followups || 0}
          hint={`${s.ptp_today || 0} promises due today`}
          tone="amber"
        />
      </div>

      {/* Portfolio strip */}
      <section className={panel}>
        <div className={`grid grid-cols-2 divide-x divide-y lg:grid-cols-5 lg:divide-y-0 ${rule} [&>*]:border-slate-200 dark:[&>*]:border-white/10`}>
          <StatCell label="Total outstanding" value={money(outstanding)} />
          <StatCell
            label="Overdue follow-ups"
            value={overdue}
            valueClass={overdue > 0 ? 'text-red-700 dark:text-red-300' : ''}
          />
          <StatCell
            label="Promises to pay"
            value={promised}
            valueClass={promised > 0 ? 'text-amber-700 dark:text-amber-300' : ''}
          />
          <StatCell label="Not yet contacted" value={never} />
          <StatCell label="Worked today" value={`${workedToday.toFixed(0)}%`} />
        </div>
      </section>

      {/* Worklist + performance */}
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <section className={panel}>
          <PanelHeader
            label="Today’s priorities"
            title="Collection worklist"
            action={
              <Link to="/my-tasks" className={linkClass}>
                View all <ArrowRight size={14} />
              </Link>
            }
          />

          {queue.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className={`border-b text-[11px] uppercase tracking-wider ${muted} ${rule}`}>
                  <tr>
                    <th className="w-10 px-5 py-3 font-semibold">#</th>
                    <th className="px-2 py-3 font-semibold">Customer</th>
                    <th className="hidden px-2 py-3 font-semibold sm:table-cell">Reason</th>
                    <th className="hidden px-2 py-3 font-semibold md:table-cell">Follow-up</th>
                    <th className="px-5 py-3 text-right font-semibold">Balance</th>
                  </tr>
                </thead>

                <tbody className={`divide-y ${rule}`}>
                  {queue.slice(0, 6).map((account, index) => {
                    const reason = taskReason(account);

                    return (
                      <tr
                        key={account.account_id}
                        onClick={() => select(account)}
                        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[.03]"
                      >
                        <td className={`px-5 py-3.5 tabular-nums ${muted}`}>{index + 1}</td>

                        <td className="px-2 py-3.5">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              select(account);
                            }}
                            className="max-w-[220px] truncate text-left font-medium hover:text-indigo-700 dark:hover:text-indigo-300"
                          >
                            {account.customer_name}
                          </button>
                          <p className={`mt-0.5 truncate text-xs ${muted}`}>
                            {account.account_number || `#${account.account_id}`}
                            {account.collection_status ? ` · ${sentence(account.collection_status)}` : ''}
                          </p>
                        </td>

                        <td className="hidden px-2 py-3.5 sm:table-cell">
                          <span
                            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${REASON_TONES[reason]}`}
                          >
                            {reason}
                          </span>
                        </td>

                        <td
                          className={`hidden px-2 py-3.5 md:table-cell ${
                            isOverdue(account) ? 'font-medium text-red-700 dark:text-red-300' : muted
                          }`}
                        >
                          {day(account.next_action_date)}
                        </td>

                        <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                          {money(account.current_balance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {queue.length > 6 && (
                <p className={`border-t px-5 py-3 text-xs ${muted} ${rule}`}>
                  Showing the top 6 of {queue.length} accounts.{' '}
                  <Link to="/my-tasks" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                    See the full list
                  </Link>
                </p>
              )}
            </div>
          ) : (
            <Empty
              icon={CheckCircle2}
              title="Nothing urgent"
              text="No assigned accounts need attention right now."
            />
          )}
        </section>

        <section className={panel}>
          <PanelHeader label="Performance snapshot" title="Your progress" />

          <div className="space-y-5 p-5">
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className={muted}>Contact rate</span>
                <span className="font-semibold tabular-nums">{contactRate}%</span>
              </div>
              <ProgressBar value={percent(contactRate, 100)} tone="bg-sky-600 dark:bg-sky-400" />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className={muted}>Collection rate</span>
                <span className="font-semibold tabular-nums">{collectionRate}%</span>
              </div>
              <ProgressBar value={percent(collectionRate, 100)} tone="bg-emerald-600 dark:bg-emerald-400" />
            </div>

            <div className={`grid grid-cols-2 gap-3 border-t pt-5 ${rule}`}>
              <div className="rounded-md border border-slate-200 p-3 dark:border-white/10">
                <p className={`text-xs ${muted}`}>Promises today</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums">{s.ptp_today || 0}</p>
              </div>

              <div className="rounded-md border border-slate-200 p-3 dark:border-white/10">
                <p className={`text-xs ${muted}`}>Broken promises</p>
                <p
                  className={`mt-1 font-serif text-xl font-semibold tabular-nums ${
                    Number(s.broken_ptp) > 0 ? 'text-red-700 dark:text-red-300' : ''
                  }`}
                >
                  {s.broken_ptp || 0}
                </p>
              </div>
            </div>

            <div className={`border-t pt-5 ${rule}`}>
              <div className="flex justify-between text-sm">
                <span className={muted}>Monthly collections</span>
                <span className="font-semibold tabular-nums">{money(monthly)}</span>
              </div>

              {target > 0 ? (
                <>
                  <div className="mt-2">
                    <ProgressBar
                      value={percent(monthly, target)}
                      tone="bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-500 dark:to-indigo-400"
                    />
                  </div>
                  <p className={`mt-1.5 text-xs ${muted}`}>
                    {percent(monthly, target).toFixed(0)}% of your {money(target)} monthly target
                  </p>
                </>
              ) : (
                <p className={`mt-2 text-xs ${muted}`}>
                  No individual monthly target has been set for you yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Campaigns + recent activity */}
      <div className="grid gap-5 xl:grid-cols-2">
        <CampaignList campaigns={campaigns} />

        <section className={panel}>
          <PanelHeader
            label="Your latest work"
            title="Recent activities"
            action={
              <Link to="/my-performance" className={linkClass}>
                Performance <TrendingUp size={14} />
              </Link>
            }
          />

          <div className="p-5">
            {recent.length > 0 ? (
              <ul className={`divide-y ${rule}`}>
                {recent.slice(0, 6).map((item) => {
                  const type = INTERACTIONS[item.interaction_type];
                  const Icon = type?.icon || Activity;

                  return (
                    <li key={item.interaction_id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">
                        <Icon size={15} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{outcomeLabel(item.outcome)}</p>
                        <p className={`text-xs ${muted}`}>
                          Account #{item.account_id} · {type?.label || sentence(item.interaction_type)} ·{' '}
                          {time(item.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty
                icon={Activity}
                title="No activity yet"
                text="Calls and notes you log will appear here."
              />
            )}
          </div>
        </section>
      </div>

      {/* Quick links */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {quickLinks.map(({ to, label, text, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`${panel} group flex items-center gap-3 p-4 transition hover:border-indigo-400 dark:hover:border-indigo-400/50`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-700 dark:bg-white/5 dark:text-slate-300 dark:group-hover:bg-indigo-400/10 dark:group-hover:text-indigo-300">
              <Icon size={18} />
            </span>

            <span className="min-w-0">
              <span className="block text-sm font-semibold">{label}</span>
              <span className={`block truncate text-xs ${muted}`}>{text}</span>
            </span>

            <ArrowRight size={15} className={`ml-auto shrink-0 ${muted}`} />
          </Link>
        ))}
      </div>
    </div>
  );
}
