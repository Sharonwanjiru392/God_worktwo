import { forwardRef } from "react";

const METHOD_LABELS = {
    MPESA: "M-Pesa",
    BANK: "Bank Transfer",
    CASH: "Cash",
    CARD: "Card",
    OTHER: "Other"
};

const formatMoney = (amount) => {
    if (amount === null || amount === undefined) {
        return "N/A";
    }

    return new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(amount));
};

const formatDate = (value, includeTime = false) => {
    if (!value) return "N/A";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        day: "2-digit",
        month: "long",
        year: "numeric",
        ...(includeTime && {
            hour: "2-digit",
            minute: "2-digit"
        })
    }).format(date);
};

const ReceiptRow = ({
    label,
    value,
    highlight = false
}) => {
    return (
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "24px",
                padding: "10px 0",
                borderBottom: "1px solid #e2e8f0",
                fontSize: "13px"
            }}
        >
            <span
                style={{
                    color: "#64748b",
                    flexShrink: 0
                }}
            >
                {label}
            </span>

            <span
                style={{
                    fontWeight: highlight ? 700 : 500,
                    color: highlight ? "#047857" : "#0f172a",
                    textAlign: "right",
                    overflowWrap: "anywhere"
                }}
            >
                {value ?? "N/A"}
            </span>
        </div>
    );
};

const SectionTitle = ({ children }) => (
    <h3
        style={{
            fontSize: "14px",
            fontWeight: 700,
            color: "#0f172a",
            marginTop: "26px",
            marginBottom: "8px",
            textTransform: "uppercase",
            letterSpacing: "0.5px"
        }}
    >
        {children}
    </h3>
);

const PaymentReceipt = forwardRef(
    ({ payment, companyName = "CollectPro" }, ref) => {

        if (!payment) return null;

        const account = payment.account || {};

        const portfolio = account.portfolio || {};

        const client =
            account.client ||
            portfolio.client ||
            {};

        const recordedBy = payment.recordedBy || {};

        const isRecorded =
            payment.status === "RECORDED";

        const isReversed =
            payment.status === "REVERSED";

        const receiptNumber =
            `PAY-${String(payment.payment_id).padStart(6, "0")}`;

        const documentTitle = isReversed
            ? "VOID PAYMENT RECEIPT"
            : isRecorded
                ? "PAYMENT RECEIPT"
                : "UNVERIFIED PAYMENT RECORD";

        const statusLabel = isReversed
            ? "REVERSED"
            : isRecorded
                ? "RECORDED"
                : "UNVERIFIED";

        return (
            <div
                ref={ref}
                style={{
                    position: "relative",
                    boxSizing: "border-box",
                    width: "100%",
                    maxWidth: "794px",
                    margin: "0 auto",
                    padding: "40px",
                    backgroundColor: "#ffffff",
                    color: "#0f172a",
                    fontFamily: "Arial, sans-serif",
                    fontSize: "13px",
                    lineHeight: 1.5
                }}
            >

                <style>
                    {`
                        @page {
                            size: A4;
                            margin: 12mm;
                        }

                        @media print {
                            * {
                                -webkit-print-color-adjust: exact;
                                print-color-adjust: exact;
                            }
                        }
                    `}
                </style>

                {/* RECEIPT HEADER */}

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "20px",
                        paddingBottom: "24px",
                        borderBottom: "3px solid #1e3a8a"
                    }}
                >

                    <div>

                        <h1
                            style={{
                                fontSize: "30px",
                                fontWeight: 800,
                                color: "#1e3a8a",
                                margin: 0
                            }}
                        >
                            {companyName}
                        </h1>

                        <p
                            style={{
                                color: "#64748b",
                                marginTop: "5px"
                            }}
                        >
                            Debt Collection Management
                        </p>

                    </div>

                    <div style={{ textAlign: "right" }}>

                        <h2
                            style={{
                                fontSize: "19px",
                                fontWeight: 700,
                                color: isRecorded
                                    ? "#0f172a"
                                    : "#b91c1c",
                                margin: 0
                            }}
                        >
                            {documentTitle}
                        </h2>

                        <p
                            style={{
                                marginTop: "6px",
                                color: "#475569"
                            }}
                        >
                            {receiptNumber}
                        </p>

                        <span
                            style={{
                                display: "inline-block",
                                padding: "5px 12px",
                                borderRadius: "5px",
                                backgroundColor: isRecorded
                                    ? "#dcfce7"
                                    : "#fee2e2",
                                color: isRecorded
                                    ? "#166534"
                                    : "#b91c1c",
                                fontWeight: 700,
                                fontSize: "11px"
                            }}
                        >
                            {statusLabel}
                        </span>

                    </div>

                </div>

                {/* REVERSED PAYMENT WARNING */}

                {isReversed && (

                    <div
                        style={{
                            marginTop: "22px",
                            padding: "18px",
                            border: "2px solid #dc2626",
                            borderRadius: "8px",
                            backgroundColor: "#fef2f2",
                            color: "#991b1b",
                            textAlign: "center"
                        }}
                    >

                        <h2
                            style={{
                                fontSize: "25px",
                                fontWeight: 800,
                                margin: "0 0 8px"
                            }}
                        >
                            VOID - PAYMENT REVERSED
                        </h2>

                        <p style={{ margin: "5px 0" }}>
                            This payment has been reversed
                            and is no longer recognized as
                            a valid collection.
                        </p>

                        <p
                            style={{
                                fontWeight: 700,
                                margin: "5px 0"
                            }}
                        >
                            NOT VALID AS PROOF OF PAYMENT
                        </p>

                        <p style={{ margin: "8px 0 0" }}>
                            Reversed on:{" "}
                            {formatDate(
                                payment.reversed_at,
                                true
                            )}
                        </p>

                    </div>

                )}

                {/* UNKNOWN STATUS WARNING */}

                {!isRecorded && !isReversed && (

                    <div
                        style={{
                            marginTop: "20px",
                            padding: "15px",
                            backgroundColor: "#fff7ed",
                            border: "1px solid #fdba74",
                            color: "#9a3412",
                            borderRadius: "6px"
                        }}
                    >
                        Payment status could not be verified.
                        This document must not be used as
                        proof of payment.
                    </div>

                )}

                {/* CUSTOMER INFORMATION */}

                <SectionTitle>
                    Customer Information
                </SectionTitle>

                <ReceiptRow
                    label="Customer Name"
                    value={account.customer_name}
                />

                <ReceiptRow
                    label="Account Number"
                    value={account.account_number}
                />

                <ReceiptRow
                    label="Client"
                    value={client.client_name || client.name}
                />

                <ReceiptRow
                    label="Portfolio"
                    value={
                        portfolio.portfolio_name ||
                        portfolio.name
                    }
                />

                {/* PAYMENT INFORMATION */}

                <SectionTitle>
                    Payment Information
                </SectionTitle>

                <ReceiptRow
                    label="Payment ID"
                    value={payment.payment_id}
                />

                <ReceiptRow
                    label="Payment Date"
                    value={formatDate(payment.payment_date)}
                />

                <ReceiptRow
                    label="Payment Method"
                    value={
                        METHOD_LABELS[payment.payment_method] ||
                        payment.payment_method
                    }
                />

                <ReceiptRow
                    label="Transaction Reference"
                    value={
                        payment.transaction_reference ||
                        "Not provided"
                    }
                />

                <ReceiptRow
                    label="Payment Status"
                    value={statusLabel}
                />

                {isReversed && (

                    <ReceiptRow
                        label="Reversal Date"
                        value={formatDate(
                            payment.reversed_at,
                            true
                        )}
                    />

                )}

                {/* PAYMENT AMOUNT */}

                <div
                    style={{
                        marginTop: "22px",
                        padding: "22px",
                        borderRadius: "8px",
                        backgroundColor: isRecorded
                            ? "#f0fdf4"
                            : "#fef2f2",
                        border: `1px solid ${
                            isRecorded
                                ? "#bbf7d0"
                                : "#fecaca"
                        }`,
                        textAlign: "center"
                    }}
                >

                    <p
                        style={{
                            margin: 0,
                            fontSize: "12px",
                            fontWeight: 600,
                            color: isRecorded
                                ? "#166534"
                                : "#991b1b"
                        }}
                    >
                        {isRecorded
                            ? "AMOUNT RECEIVED"
                            : "ORIGINAL TRANSACTION AMOUNT"}
                    </p>

                    <h2
                        style={{
                            fontSize: "32px",
                            margin: "8px 0",
                            fontWeight: 800,
                            color: isRecorded
                                ? "#047857"
                                : "#b91c1c",
                            textDecoration: isReversed
                                ? "line-through"
                                : "none"
                        }}
                    >
                        {formatMoney(payment.amount)}
                    </h2>

                    {isReversed && (

                        <div
                            style={{
                                borderTop: "1px solid #fecaca",
                                paddingTop: "12px",
                                marginTop: "12px"
                            }}
                        >

                            <p style={{ margin: "4px 0" }}>
                                Reversed Amount:{" "}
                                <strong>
                                    {formatMoney(payment.amount)}
                                </strong>
                            </p>

                            <p
                                style={{
                                    margin: "4px 0",
                                    fontWeight: 700,
                                    color: "#991b1b"
                                }}
                            >
                                Valid Collection Amount: KES 0.00
                            </p>

                        </div>

                    )}

                </div>

                {/* CURRENT ACCOUNT SUMMARY */}

                <SectionTitle>
                    Current Account Summary
                </SectionTitle>

                <ReceiptRow
                    label="Original Debt"
                    value={formatMoney(account.debt_amount)}
                />

                <ReceiptRow
                    label="Total Paid to Date"
                    value={formatMoney(account.total_paid)}
                    highlight
                />

                <ReceiptRow
                    label="Outstanding Balance"
                    value={formatMoney(account.current_balance)}
                />

                <p
                    style={{
                        fontSize: "11px",
                        color: "#64748b",
                        marginTop: "10px"
                    }}
                >
                    Account balances reflect the latest available
                    account information when this document was
                    generated, not necessarily the balance at the
                    time of the original payment.
                </p>

                {/* AUDIT INFORMATION */}

                <SectionTitle>
                    Recording Information
                </SectionTitle>

                <ReceiptRow
                    label="Recorded By"
                    value={recordedBy.email}
                />

                <ReceiptRow
                    label="Recorded At"
                    value={formatDate(
                        payment.createdAt,
                        true
                    )}
                />

                <ReceiptRow
                    label="Document Generated"
                    value={formatDate(
                        new Date(),
                        true
                    )}
                />

                {/* FOOTER */}

                <div
                    style={{
                        marginTop: "30px",
                        paddingTop: "18px",
                        borderTop: "2px solid #e2e8f0",
                        textAlign: "center",
                        fontSize: "11px",
                        color: "#64748b"
                    }}
                >

                    <p
                        style={{
                            fontWeight: 700,
                            color: isRecorded
                                ? "#334155"
                                : "#b91c1c"
                        }}
                    >
                        {isRecorded
                            ? "This is a system-generated payment receipt."
                            : "This document is retained for audit purposes only."}
                    </p>

                    <p>
                        {isRecorded
                            ? "Payment validity is subject to the current transaction status in the system."
                            : "This document does not confirm a valid payment or a refund."}
                    </p>

                    <p>
                        Generated by {companyName}
                    </p>

                </div>

            </div>
        );
    }
);

PaymentReceipt.displayName = "PaymentReceipt";

export default PaymentReceipt;