
import { useEffect, useRef, useState } from "react";

import {
    Download,
    ChevronDown,
    FileText,
    FileSpreadsheet,
} from "lucide-react";

import { jsPDF } from "jspdf";

const REPORT_SECTIONS = [
    ["Daily Collections", "daily_collections", "date"],
    ["Monthly Collections", "monthly_collections", "month"],
    ["Payment Methods", "payment_methods", "name"],
    ["Team Performance", "team_performance", "name"],
    ["Agent Performance", "agent_performance", "name"],
    ["Portfolio Performance", "portfolio_performance", "name"],
    ["Client Performance", "client_performance", "name"],
    ["Campaign Collections", "campaign_performance", "name"],
];

const money = (value) =>
    Number(value || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const escapeCSV = (value) => {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.
    if (
        typeof value === "string" &&
        /^[\s]*[=+\-@]/.test(text)
    ) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
};

const getFilename = (analytics) => {
    const start = analytics.filters?.start_date || "start";
    const end = analytics.filters?.end_date || "end";

    return `payment-analytics-${start}-to-${end}`;
};

const getFilterDescription = (analytics) => {
    const filters = analytics.filters || {};

    return Object.entries(filters)
        .filter(([key, value]) =>
            !["start_date", "end_date"].includes(key) &&
            value !== "" &&
            value != null
        )
        .map(([key, value]) =>
            `${key.replace(/_/g, " ")}: ${value}`
        )
        .join(", ") || "All collections";
};

// ==========================================
// CSV EXPORT
// ==========================================

const exportCSV = (analytics) => {
    const summary = analytics.summary || {};

    const rows = [
        ["CollectPro Payment Analytics Report"],

        ["Start Date", analytics.filters?.start_date],
        ["End Date", analytics.filters?.end_date],
        ["Currency", analytics.currency || "KES"],
        ["Filters", getFilterDescription(analytics)],

        [],

        ["SUMMARY", "Value"],

        ["Total Collected", summary.total_collected],
        ["Total Transactions", summary.total_transactions],
        ["Average Payment", summary.average_payment],
        ["Unique Paying Accounts", summary.unique_paying_accounts],

        [],
    ];

    REPORT_SECTIONS.forEach(([title, key, nameField]) => {
        rows.push([title]);

        rows.push([
            "Name / Period",
            "Total Collected (KES)",
            "Transactions",
            "Contribution (%)",
        ]);

        (analytics[key] || []).forEach((item) => {
            const percentage =
                Number(summary.total_collected) > 0
                    ? (
                        Number(item.total_collected || 0) /
                        Number(summary.total_collected) *
                        100
                    ).toFixed(2)
                    : "0.00";

            rows.push([
                item[nameField],
                Number(item.total_collected || 0),
                Number(item.total_transactions || 0),
                Number(percentage),
            ]);
        });

        rows.push([]);
    });

    rows.push([
        "Attribution",
        "Team, agent and campaign use recorded payment assignments. Portfolio and client use current account assignments.",
    ]);

    const csv = rows
        .map((row) =>
            row.map(escapeCSV).join(",")
        )
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `${getFilename(analytics)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ==========================================
// PDF EXPORT
// ==========================================

const exportPDF = (analytics) => {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const margin = 15;

    const pageWidth =
        doc.internal.pageSize.getWidth();

    const pageHeight =
        doc.internal.pageSize.getHeight();

    const contentWidth = pageWidth - margin * 2;

    let y = 20;

    const ensureSpace = (height = 12) => {
        if (y + height > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }
    };

    const writeText = (
        value,
        size = 10,
        color = [51, 65, 85]
    ) => {
        doc.setFontSize(size);
        doc.setTextColor(...color);

        const lines = doc.splitTextToSize(
            String(value),
            contentWidth
        );

        ensureSpace(lines.length * 5 + 3);

        doc.text(lines, margin, y);

        y += lines.length * 5 + 3;
    };

    const sectionTitle = (title) => {
        ensureSpace(25);

        y += 4;

        doc.setFillColor(15, 23, 42);

        doc.roundedRect(
            margin,
            y,
            contentWidth,
            9,
            2,
            2,
            "F"
        );

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);

        doc.text(title, margin + 3, y + 6);

        y += 15;

        doc.setFont("helvetica", "normal");
    };

    const drawRow = (label, amount, transactions = "") => {
        doc.setFontSize(9);

        const labelLines = doc.splitTextToSize(
            String(label ?? ""),
            88
        );

        const height = Math.max(
            9,
            labelLines.length * 4.5 + 4
        );

        ensureSpace(height);

        doc.setTextColor(51, 65, 85);

        doc.text(
            labelLines,
            margin + 2,
            y + 4
        );

        doc.text(
            String(amount),
            pageWidth - margin - 30,
            y + 4,
            { align: "right" }
        );

        doc.text(
            String(transactions),
            pageWidth - margin - 2,
            y + 4,
            { align: "right" }
        );

        doc.setDrawColor(226, 232, 240);

        doc.line(
            margin,
            y + height,
            pageWidth - margin,
            y + height
        );

        y += height;
    };

    // REPORT HEADER

    doc.setFont("helvetica", "bold");

    writeText(
        "CollectPro",
        23,
        [15, 23, 42]
    );

    writeText(
        "Payment Analytics Report",
        16,
        [37, 99, 235]
    );

    doc.setFont("helvetica", "normal");

    writeText(
        `Period: ${analytics.filters?.start_date} to ${analytics.filters?.end_date}`
    );

    writeText(
        `Filters: ${getFilterDescription(analytics)}`
    );

    writeText(
        `Generated: ${new Date().toLocaleString("en-KE", {
            timeZone: "Africa/Nairobi",
        })} EAT`
    );

    // SUMMARY

    const summary = analytics.summary || {};

    sectionTitle("Collection Summary");

    drawRow(
        "Total Collected",
        `KES ${money(summary.total_collected)}`
    );

    drawRow(
        "Total Transactions",
        summary.total_transactions || 0
    );

    drawRow(
        "Average Payment",
        `KES ${money(summary.average_payment)}`
    );

    drawRow(
        "Unique Paying Accounts",
        summary.unique_paying_accounts || 0
    );

    // PERFORMANCE SECTIONS

    REPORT_SECTIONS.forEach(([title, key, nameField]) => {
        sectionTitle(title);

        const items = analytics[key] || [];

        if (!items.length) {
            writeText("No collection data available.");
            return;
        }

        doc.setFont("helvetica", "bold");

        drawRow(
            "Name / Period",
            "Amount (KES)",
            "Transactions"
        );

        doc.setFont("helvetica", "normal");

        items.forEach((item) => {
            drawRow(
                item[nameField],
                money(item.total_collected),
                item.total_transactions || 0
            );
        });
    });

    y += 6;

    writeText(
        "Team, agent and campaign attribution is based on recorded payment assignments. Portfolio and client attribution is based on current account assignments.",
        9
    );

    // PAGE FOOTERS

    const pageCount = doc.getNumberOfPages();

    for (let page = 1; page <= pageCount; page++) {
        doc.setPage(page);

        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);

        doc.text(
            "CollectPro | Confidential Financial Report",
            margin,
            pageHeight - 10
        );

        doc.text(
            `${page} / ${pageCount}`,
            pageWidth - margin,
            pageHeight - 10,
            { align: "right" }
        );
    }

    doc.save(`${getFilename(analytics)}.pdf`);
};

// ==========================================
// EXPORT BUTTON
// ==========================================

export default function AnalyticsExport({
    analytics,
    disabled = false,
}) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");

    const menuRef = useRef(null);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (!menuRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, []);

    const handleExport = (type) => {
        if (!analytics || disabled) return;

        setOpen(false);
        setError("");

        try {
            if (type === "PDF") {
                exportPDF(analytics);
            } else {
                exportCSV(analytics);
            }
        } catch (error) {
            console.error("Analytics export failed:", error);

            setError("Unable to export report.");
        }
    };

    return (
        <div ref={menuRef} className="relative">

            <button
                type="button"
                disabled={disabled || !analytics}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <Download size={17} />
                Export Report
                <ChevronDown size={15} />
            </button>

            {open && !disabled && (

                <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-xl">

                    <button
                        type="button"
                        onClick={() => handleExport("PDF")}
                        className="flex w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-slate-800"
                    >
                        <FileText
                            size={20}
                            className="text-red-400"
                        />

                        <div>
                            <p className="text-sm font-medium text-white">
                                Download PDF
                            </p>

                            <p className="text-xs text-slate-500">
                                Complete analytics report
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleExport("CSV")}
                        className="flex w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-slate-800"
                    >
                        <FileSpreadsheet
                            size={20}
                            className="text-emerald-400"
                        />

                        <div>
                            <p className="text-sm font-medium text-white">
                                Download CSV
                            </p>

                            <p className="text-xs text-slate-500">
                                Spreadsheet-compatible data
                            </p>
                        </div>
                    </button>

                </div>

            )}

            {error && (
                <p className="mt-2 text-xs text-red-400">
                    {error}
                </p>
            )}

        </div>
    );
}
