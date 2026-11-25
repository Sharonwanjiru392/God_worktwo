
export const formatMoney = (value) => {
    const amount = Number(value ?? 0);

    return new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
};

export const formatNumber = (value) => {
    return new Intl.NumberFormat("en-KE").format(
        Number(value ?? 0)
    );
};

export const formatCompactMoney = (value) => {
    return new Intl.NumberFormat("en-KE", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(Number(value ?? 0));
};

export const formatPercent = (value) => {
    return `${Number(value ?? 0).toFixed(2)}%`;
};

export const formatChartDate = (value) => {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("en-KE", {
        timeZone: "Africa/Nairobi",
        day: "numeric",
        month: "short",
    });
};

export const formatChartMonth = (value) => {
    if (!value) return "";

    const date = new Date(`${value}-01T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("en-KE", {
        timeZone: "Africa/Nairobi",
        month: "short",
        year: "numeric",
    });
};

export const getNairobiToday = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const get = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${get("year")}-${get("month")}-${get("day")}`;
};

export const getDefaultFilters = () => {
    const today = getNairobiToday();

    return {
        start_date: `${today.slice(0, 7)}-01`,
        end_date: today,
        client_id: "",
        portfolio_id: "",
        team_id: "",
        agent_id: "",
        campaign_id: "",
        payment_method: "",
    };
};

export const PAYMENT_METHOD_COLORS = {
    MPESA: "#22c55e",
    BANK: "#3b82f6",
    CASH: "#f59e0b",
    CARD: "#a855f7",
    OTHER: "#64748b",
};

export const CHART_COLORS = [
    "#3b82f6",
    "#10b981",
    "#a855f7",
    "#f59e0b",
    "#06b6d4",
    "#ec4899",
    "#6366f1",
    "#94a3b8",
];

export const CHART_TOOLTIP_STYLE = {
    backgroundColor: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "12px",
    color: "#f8fafc",
};

export const ANALYTICS_CARD_CLASS =
    "min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5";
