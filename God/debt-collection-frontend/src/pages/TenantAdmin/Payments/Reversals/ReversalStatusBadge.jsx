import {
    Clock,
    CheckCircle2,
    XCircle,
    HelpCircle
} from "lucide-react";

const STATUS_CONFIG = {
    PENDING: {
        label: "Pending Review",
        icon: Clock,
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-400"
    },

    APPROVED: {
        label: "Approved",
        icon: CheckCircle2,
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
    },

    REJECTED: {
        label: "Rejected",
        icon: XCircle,
        className:
            "border-red-500/20 bg-red-500/10 text-red-400"
    }
};

const ReversalStatusBadge = ({ status }) => {
    const config = STATUS_CONFIG[status] || {
        label: status || "Unknown",
        icon: HelpCircle,
        className:
            "border-slate-700 bg-slate-800 text-slate-400"
    };

    const Icon = config.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${config.className}`}
        >
            <Icon size={13} />
            {config.label}
        </span>
    );
};

export default ReversalStatusBadge;