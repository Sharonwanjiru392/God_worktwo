import { useEffect, useRef, useState } from "react";
import {
    Download,
    ChevronDown,
    FileText,
    FileSpreadsheet,
    AlertCircle
} from "lucide-react";

import { jsPDF } from "jspdf";

const METHOD_LABELS = {
    MPESA: "M-Pesa",
    BANK: "Bank Transfer",
    CASH: "Cash",
    CARD: "Card",
    OTHER: "Other"
};

// ==========================================
// FORMATTING HELPERS
// ==========================================

const formatMoney = (value) => {
    if (
        value == null ||
        !Number.isFinite(Number(value))
    ) {
        return "Not available";
    }

    return `KES ${Number(value).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
};

const formatDate = (value, includeTime = false) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString("en-KE", {
        timeZone: "Africa/Nairobi",
        day: "2-digit",
        month: "long",
        year: "numeric",
        ...(includeTime
            ? {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
            }
            : {})
    });
};

const getReceiptNumber = (paymentId) =>
    `PAY-${String(paymentId).padStart(6, "0")}`;

const getPaymentAmounts = (payment) => {
    const amount = Number(payment.amount);

    if (
        payment.amount == null ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        throw new Error("Invalid payment amount");
    }

    const isRecorded = payment.status === "RECORDED";
    const isReversed = payment.status === "REVERSED";

    if (!isRecorded && !isReversed) {
        throw new Error("Payment status could not be verified");
    }

    return {
        originalAmount: amount,
        validAmount: isRecorded ? amount : 0,
        reversedAmount: isReversed ? amount : 0,
        isRecorded,
        isReversed
    };
};

// ==========================================
// EXPORT PDF
// ==========================================

const exportPDF = (payment, companyName) => {

    const {
        originalAmount,
        validAmount,
        reversedAmount,
        isReversed
    } = getPaymentAmounts(payment);

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const account = payment.account || {};
    const portfolio = account.portfolio || {};
    const client = account.client || portfolio.client || {};

    const campaign = payment.campaign || {};
    const team = payment.team || {};
    const agent = payment.agent || {};
    const recordedBy = payment.recordedBy || {};

    const agentName = [
        agent.first_name,
        agent.last_name
    ].filter(Boolean).join(" ");

    const receiptNumber = getReceiptNumber(
        payment.payment_id
    );

    const documentTitle = isReversed
        ? "VOID PAYMENT RECEIPT"
        : "PAYMENT RECEIPT";

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 18;
    const contentWidth = pageWidth - margin * 2;

    let y = 22;

    doc.setProperties({
        title: `${documentTitle} ${receiptNumber}`,
        subject: isReversed
            ? "Reversed payment audit document"
            : "Customer payment receipt",
        creator: "CollectPro"
    });

    // ======================================
    // PAGE MANAGEMENT
    // ======================================

    const ensureSpace = (height) => {
        if (y + height > pageHeight - 22) {
            doc.addPage();
            y = margin;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);

            if (isReversed) {
                doc.setTextColor(185, 28, 28);
            } else {
                doc.setTextColor(15, 23, 42);
            }

            doc.text(
                `${documentTitle} | ${receiptNumber}`,
                margin,
                y
            );

            y += 12;
        }
    };

    const drawLine = () => {
        ensureSpace(7);

        doc.setDrawColor(210, 218, 228);
        doc.setLineWidth(0.3);

        doc.line(
            margin,
            y,
            pageWidth - margin,
            y
        );

        y += 7;
    };

    const sectionTitle = (title) => {
        ensureSpace(22);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);

        doc.text(
            title.toUpperCase(),
            margin,
            y
        );

        y += 8;
    };

    const drawRow = (label, value) => {

        const labelWidth = 65;
        const valueWidth = contentWidth - labelWidth - 5;

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");

        const labelLines = doc.splitTextToSize(
            String(label),
            labelWidth
        );

        doc.setFont("helvetica", "bold");

        const valueLines = doc.splitTextToSize(
            String(value ?? "Not available"),
            valueWidth
        );

        const rowHeight =
            Math.max(
                labelLines.length,
                valueLines.length
            ) * 5 + 3;

        ensureSpace(rowHeight);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);

        doc.text(
            labelLines,
            margin,
            y
        );

        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);

        doc.text(
            valueLines,
            pageWidth - margin,
            y,
            { align: "right" }
        );

        y += rowHeight;
    };

    const drawNote = (message, warning = false) => {

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        const lines = doc.splitTextToSize(
            message,
            contentWidth
        );

        const height = lines.length * 4.5 + 6;

        ensureSpace(height);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        if (warning) {
            doc.setTextColor(185, 28, 28);
        } else {
            doc.setTextColor(100, 116, 139);
        }

        doc.text(lines, margin, y);

        y += height;
    };

    // ======================================
    // RECEIPT HEADER
    // ======================================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(21);
    doc.setTextColor(30, 58, 138);

    const heading = companyName || "CollectPro";

    const headingLines = doc.splitTextToSize(
        heading.toUpperCase(),
        contentWidth
    );

    doc.text(
        headingLines,
        pageWidth / 2,
        y,
        { align: "center" }
    );

    y += headingLines.length * 8;

    doc.setFontSize(14);

    if (isReversed) {
        doc.setTextColor(185, 28, 28);
    } else {
        doc.setTextColor(15, 23, 42);
    }

    doc.text(
        documentTitle,
        pageWidth / 2,
        y,
        { align: "center" }
    );

    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);

    doc.text(
        `Receipt No. ${receiptNumber}`,
        pageWidth / 2,
        y,
        { align: "center" }
    );

    y += 8;

    doc.setFont("helvetica", "bold");

    if (isReversed) {
        doc.setTextColor(185, 28, 28);
    } else {
        doc.setTextColor(4, 120, 87);
    }

    doc.text(
        `STATUS: ${payment.status}`,
        pageWidth / 2,
        y,
        { align: "center" }
    );

    y += 10;

    drawLine();

    // ======================================
    // REVERSAL WARNING
    // ======================================

    if (isReversed) {

        ensureSpace(43);

        doc.setFillColor(254, 242, 242);
        doc.setDrawColor(220, 38, 38);
        doc.setLineWidth(0.5);

        doc.roundedRect(
            margin,
            y,
            contentWidth,
            34,
            3,
            3,
            "FD"
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(185, 28, 28);

        doc.text(
            "VOID - PAYMENT REVERSED",
            pageWidth / 2,
            y + 10,
            { align: "center" }
        );

        doc.setFontSize(10);

        doc.text(
            "NOT VALID AS PROOF OF PAYMENT",
            pageWidth / 2,
            y + 19,
            { align: "center" }
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        doc.text(
            "Retained for audit purposes only.",
            pageWidth / 2,
            y + 27,
            { align: "center" }
        );

        y += 43;

        drawRow(
            "Reversed At (EAT)",
            formatDate(payment.reversed_at, true)
        );

        drawNote(
            "The original transaction has been reversed and no longer contributes to collections. This document does not confirm that a refund was issued.",
            true
        );

        drawLine();
    }

    // ======================================
    // CUSTOMER INFORMATION
    // ======================================

    sectionTitle("Customer Information");

    drawRow(
        "Customer Name",
        account.customer_name
    );

    drawRow(
        "Account Number",
        account.account_number
    );

    drawRow(
        "Client",
        client.client_name || client.name
    );

    drawRow(
        "Portfolio",
        portfolio.portfolio_name || portfolio.name
    );

    drawLine();

    // ======================================
    // PAYMENT INFORMATION
    // ======================================

    sectionTitle("Payment Information");

    drawRow(
        "Payment ID",
        payment.payment_id
    );

    drawRow(
        "Payment Date",
        formatDate(payment.payment_date)
    );

    drawRow(
        "Payment Method",
        METHOD_LABELS[payment.payment_method] ||
        payment.payment_method
    );

    drawRow(
        "Transaction Reference",
        payment.transaction_reference ||
        "No reference provided"
    );

    drawRow(
        "Payment Status",
        payment.status
    );

    // ======================================
    // PAYMENT AMOUNT
    // ======================================

    ensureSpace(36);

    if (isReversed) {
        doc.setFillColor(254, 242, 242);
    } else {
        doc.setFillColor(240, 253, 244);
    }

    doc.roundedRect(
        margin,
        y,
        contentWidth,
        28,
        3,
        3,
        "F"
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    if (isReversed) {
        doc.setTextColor(185, 28, 28);
    } else {
        doc.setTextColor(4, 120, 87);
    }

    doc.text(
        isReversed
            ? "ORIGINAL TRANSACTION AMOUNT"
            : "AMOUNT RECEIVED",
        pageWidth / 2,
        y + 9,
        { align: "center" }
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);

    doc.text(
        formatMoney(originalAmount),
        pageWidth / 2,
        y + 21,
        { align: "center" }
    );

    y += 36;

    // ======================================
    // FINANCIAL BREAKDOWN
    // ======================================

    sectionTitle("Payment Financial Summary");

    drawRow(
        "Original Payment Amount",
        formatMoney(originalAmount)
    );

    drawRow(
        "Valid Collection Amount",
        formatMoney(validAmount)
    );

    drawRow(
        "Reversed Amount",
        formatMoney(reversedAmount)
    );

    drawLine();

    // ======================================
    // CURRENT ACCOUNT SUMMARY
    // ======================================

    if (payment.account) {

        sectionTitle("Current Account Summary");

        drawRow(
            "Original Debt",
            formatMoney(account.debt_amount)
        );

        drawRow(
            "Total Paid to Date",
            formatMoney(account.total_paid)
        );

        drawRow(
            "Current Outstanding Balance",
            formatMoney(account.current_balance)
        );

        drawNote(
            "Account balances reflect the latest retrieved account information, not necessarily the balance immediately after the original payment."
        );

        drawLine();
    }

    // ======================================
    // INTERNAL AUDIT INFORMATION
    // Only included in reversed payment PDFs
    // ======================================

    if (isReversed) {

        sectionTitle("Historical Collection Attribution");

        drawRow(
            "Campaign",
            campaign.campaign_name ||
            (
                payment.campaign_id
                    ? `Campaign #${payment.campaign_id}`
                    : "No campaign"
            )
        );

        drawRow(
            "Team",
            team.team_name ||
            (
                payment.team_id
                    ? `Team #${payment.team_id}`
                    : "Unassigned"
            )
        );

        drawRow(
            "Agent",
            agentName ||
            (
                payment.agent_id
                    ? `Agent #${payment.agent_id}`
                    : "Unassigned"
            )
        );

        drawNote(
            "Campaign, team and agent references reflect the attribution stored against the original payment."
        );

        drawLine();

        sectionTitle("Recording Information");

        drawRow(
            "Recorded By",
            recordedBy.email ||
            (
                payment.recorded_by
                    ? `User #${payment.recorded_by}`
                    : "Not available"
            )
        );

        drawRow(
            "Recorded At (EAT)",
            formatDate(payment.createdAt, true)
        );

        drawLine();
    }

    // ======================================
    // DOCUMENT INFORMATION
    // ======================================

    drawRow(
        "Document Generated (EAT)",
        formatDate(new Date(), true)
    );

    drawNote(
        isReversed
            ? "This document is an internal historical record and must not be treated as a valid payment receipt."
            : "Payment validity is subject to the current transaction status in the system."
    );

    // ======================================
    // FOOTER ON EVERY PAGE
    // ======================================

    const totalPages = doc.getNumberOfPages();

    for (
        let pageNumber = 1;
        pageNumber <= totalPages;
        pageNumber++
    ) {

        doc.setPage(pageNumber);

        doc.setDrawColor(210, 218, 228);

        doc.line(
            margin,
            pageHeight - 18,
            pageWidth - margin,
            pageHeight - 18
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);

        if (isReversed) {
            doc.setTextColor(185, 28, 28);
        } else {
            doc.setTextColor(100, 116, 139);
        }

        doc.text(
            isReversed
                ? "VOID - NOT VALID AS PROOF OF PAYMENT"
                : "System-generated payment receipt",
            margin,
            pageHeight - 12
        );

        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 116, 139);

        doc.text(
            `Page ${pageNumber} of ${totalPages}`,
            pageWidth - margin,
            pageHeight - 12,
            { align: "right" }
        );

        doc.text(
            "Powered by CollectPro",
            pageWidth / 2,
            pageHeight - 7,
            { align: "center" }
        );
    }

    const filename = isReversed
        ? `${receiptNumber}-VOID.pdf`
        : `${receiptNumber}.pdf`;

    doc.save(filename);
};

// ==========================================
// CSV HELPERS
// ==========================================

const csvCell = (value) => {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.

    if (
        /^[\s\u0000-\u001f\uFEFF]*[=+\-@]/.test(text) ||
        /^[\t\r\n]/.test(text)
    ) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
};

// ==========================================
// EXPORT INTERNAL CSV
// ==========================================

const exportCSV = (payment) => {

    const {
        originalAmount,
        validAmount,
        reversedAmount,
        isReversed
    } = getPaymentAmounts(payment);

    const account = payment.account || {};
    const portfolio = account.portfolio || {};
    const client = account.client || portfolio.client || {};

    const campaign = payment.campaign || {};
    const team = payment.team || {};
    const agent = payment.agent || {};
    const recordedBy = payment.recordedBy || {};

    const agentName = [
        agent.first_name,
        agent.last_name
    ].filter(Boolean).join(" ");

    const headers = [
        "Payment ID",
        "Receipt Number",
        "Account ID",
        "Account Number",
        "Customer Name",
        "Customer Phone",
        "Client",
        "Portfolio",
        "Original Payment Amount (KES)",
        "Valid Collection Amount (KES)",
        "Reversed Amount (KES)",
        "Payment Status",
        "Receipt Status",
        "Reversed At (EAT)",
        "Payment Method",
        "Transaction Reference",
        "Payment Date",
        "Original Debt (KES)",
        "Current Total Paid (KES)",
        "Current Outstanding Balance (KES)",
        "Campaign ID",
        "Campaign",
        "Team ID",
        "Team",
        "Agent ID",
        "Agent",
        "Recorded By User ID",
        "Recorded By",
        "Recorded By Role",
        "Recorded At (EAT)",
        "Exported At (EAT)",
        "Notes"
    ];

    const values = [
        payment.payment_id,

        getReceiptNumber(payment.payment_id),

        payment.account_id,

        account.account_number,

        account.customer_name,

        account.customer_phone,

        client.client_name || client.name,

        portfolio.portfolio_name || portfolio.name,

        originalAmount.toFixed(2),

        validAmount.toFixed(2),

        reversedAmount.toFixed(2),

        payment.status,

        isReversed ? "VOID" : "VALID",

        payment.reversed_at
            ? formatDate(payment.reversed_at, true)
            : "",

        METHOD_LABELS[payment.payment_method] ||
        payment.payment_method,

        payment.transaction_reference,

        formatDate(payment.payment_date),

        account.debt_amount,

        account.total_paid,

        account.current_balance,

        payment.campaign_id,

        campaign.campaign_name,

        payment.team_id,

        team.team_name,

        payment.agent_id,

        agentName,

        payment.recorded_by,

        recordedBy.email,

        recordedBy.role,

        formatDate(payment.createdAt, true),

        formatDate(new Date(), true),

        payment.notes
    ];

    const csv =
        "\uFEFF" +
        [
            headers.map(csvCell).join(","),
            values.map(csvCell).join(",")
        ].join("\r\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = isReversed
        ? `payment-${payment.payment_id}-reversed-details.csv`
        : `payment-${payment.payment_id}-details.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(
        () => URL.revokeObjectURL(url),
        1000
    );
};

// ==========================================
// EXPORT DROPDOWN COMPONENT
// ==========================================

export default function PaymentExport({
    payment,
    companyName,
    disabled = false
}) {

    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");

    const dropdownRef = useRef(null);

    const isReversed =
        payment?.status === "REVERSED";

    const isRecorded =
        payment?.status === "RECORDED";

    const canExport =
        Boolean(payment) &&
        (isRecorded || isReversed) &&
        !disabled;

    // ======================================
    // RESET WHEN PAYMENT CHANGES
    // ======================================

    useEffect(() => {

        setOpen(false);
        setError("");

    }, [
        payment?.payment_id,
        payment?.status,
        disabled
    ]);

    // ======================================
    // DROPDOWN EVENTS
    // ======================================

    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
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

    // ======================================
    // HANDLE EXPORT
    // ======================================

    const handleExport = (type) => {

        if (!canExport) return;

        setError("");

        try {

            if (type === "PDF") {

                exportPDF(
                    payment,
                    companyName
                );

            } else if (type === "CSV") {

                exportCSV(payment);
            }

            setOpen(false);

        } catch (err) {

            console.error(
                "Payment export failed:",
                err
            );

            setError(
                "Unable to export payment. Please verify the payment information and try again."
            );

            setOpen(false);
        }
    };

    return (

        <div
            ref={dropdownRef}
            className="relative"
        >

            {/* EXPORT BUTTON */}

            <button
                type="button"
                disabled={!canExport}
                onClick={() =>
                    setOpen((previous) => !previous)
                }
                aria-expanded={open}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isReversed
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                        : "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                }`}
            >

                <Download size={17} />

                {isReversed
                    ? "Export Audit Record"
                    : "Export"}

                <ChevronDown
                    size={15}
                    className={`transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />

            </button>

            {/* EXPORT DROPDOWN */}

            {open && canExport && (

                <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">

                    {/* HEADER */}

                    <div className="border-b border-slate-800 px-4 py-3">

                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">

                            {isReversed
                                ? "Export Historical Record"
                                : "Export Payment"}

                        </p>

                    </div>

                    {/* REVERSED PAYMENT WARNING */}

                    {isReversed && (

                        <div className="flex items-start gap-2 border-b border-red-500/20 bg-red-500/10 px-4 py-3">

                            <AlertCircle
                                size={17}
                                className="mt-0.5 shrink-0 text-red-400"
                            />

                            <p className="text-xs leading-relaxed text-red-300">

                                This payment has been reversed.
                                Exported documents are for
                                audit purposes only.

                            </p>

                        </div>

                    )}

                    {/* PDF EXPORT */}

                    <button
                        type="button"
                        onClick={() =>
                            handleExport("PDF")
                        }
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-800"
                    >

                        <div className="rounded-lg bg-red-500/10 p-2 text-red-400">

                            <FileText size={19} />

                        </div>

                        <div>

                            <p className="text-sm font-semibold text-white">

                                {isReversed
                                    ? "Download VOID PDF"
                                    : "Download PDF Receipt"}

                            </p>

                            <p className="mt-1 text-xs text-slate-400">

                                {isReversed
                                    ? "Historical payment audit document"
                                    : "Customer payment receipt"}

                            </p>

                        </div>

                    </button>

                    {/* CSV EXPORT */}

                    <button
                        type="button"
                        onClick={() =>
                            handleExport("CSV")
                        }
                        className="flex w-full items-start gap-3 border-t border-slate-800 px-4 py-3 text-left transition hover:bg-slate-800"
                    >

                        <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">

                            <FileSpreadsheet size={19} />

                        </div>

                        <div>

                            <p className="text-sm font-semibold text-white">

                                Export CSV

                            </p>

                            <p className="mt-1 text-xs text-slate-400">

                                {isReversed
                                    ? "Reversed transaction audit report"
                                    : "Internal transaction report"}

                            </p>

                        </div>

                    </button>

                </div>

            )}

            {/* ERROR MESSAGE */}

            {error && (

                <p
                    role="alert"
                    className="absolute right-0 z-50 mt-2 w-72 rounded-lg border border-red-500/30 bg-slate-900 p-3 text-xs text-red-400"
                >

                    {error}

                </p>

            )}

        </div>
    );
}