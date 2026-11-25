const {
    sequelize,
    Payment,
    PaymentReversal,
    Account,
    User,
    AuditLog,
} = require("../modules");

const {
    UniqueConstraintError,
} = require("sequelize");

// ==========================================
// ROLE PERMISSIONS
// ==========================================

const REQUEST_ROLES = [
    "TENANT_ADMIN",
    "FINANCE_OFFICER",
    "MANAGER",
];

const REVIEW_ROLES = [
    "TENANT_ADMIN",
    "FINANCE_OFFICER",
];

const VIEW_ROLES = REQUEST_ROLES;

const VALID_STATUSES = [
    "PENDING",
    "APPROVED",
    "REJECTED",
];

// ==========================================
// HELPERS
// ==========================================

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        message,
    });
};

const httpError = (status, message) => {
    const error = new Error(message);

    error.statusCode = status;

    return error;
};

const validId = (value) => {
    return (
        /^\d+$/.test(String(value)) &&
        Number.isSafeInteger(Number(value)) &&
        Number(value) > 0
    );
};

const authorize = (req, res, roles) => {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.userId;
    const role = req.user?.role;

    if (!validId(tenantId) || !validId(userId)) {
        sendError(
            res,
            401,
            "Invalid authenticated user or tenant"
        );

        return null;
    }

    if (!roles.includes(role)) {
        sendError(
            res,
            403,
            "You do not have permission to perform this action"
        );

        return null;
    }

    return {
        tenantId,
        userId,
        role,
    };
};

// Audit writes must succeed before the financial transaction commits.
const writeReversalAudit = async (req, auth, reversal, action, transaction, details = {}) => {
    await AuditLog.create({
        user_id: auth.userId,
        tenant_id: auth.tenantId,
        action,
        entity_type: "PAYMENT_REVERSAL",
        entity_id: reversal.reversal_id,
        description: JSON.stringify({
            reversal_id: reversal.reversal_id,
            payment_id: reversal.payment_id,
            amount: String(reversal.amount),
            currency: "KES",
            status: reversal.status,
            reason: reversal.reason,
            requested_by: reversal.requested_by,
            reviewed_by: reversal.reviewed_by ?? null,
            review_notes: reversal.review_notes ?? null,
            reviewed_at: reversal.reviewed_at ?? null,
            ...details,
        }),
        ip_address: req.ip || req.socket?.remoteAddress || null,
        user_agent: req.get("user-agent") || null,
    }, { transaction });
};

const handleError = (res, error, operation) => {
    if (error instanceof UniqueConstraintError) {
        return sendError(
            res,
            409,
            "This payment already has an active reversal request"
        );
    }

    if (error.statusCode) {
        return sendError(
            res,
            error.statusCode,
            error.message
        );
    }

    console.error(`${operation}:`, error);

    return sendError(
        res,
        500,
        "Unable to process payment reversal"
    );
};

// ==========================================
// REVERSAL INCLUDE OPTIONS
// ==========================================

const reversalIncludes = (tenantId) => [
    {
        model: Payment,
        as: "payment",
        required: true,
        where: {
            tenant_id: tenantId,
        },
        attributes: [
            "payment_id",
            "account_id",
            "amount",
            "payment_date",
            "payment_method",
            "transaction_reference",
            "status",
            "reversed_at",
            "campaign_id",
            "team_id",
            "agent_id",
        ],
        include: [
            {
                model: Account,
                as: "account",
                required: false,
                where: {
                    tenant_id: tenantId,
                },
                attributes: [
                    "account_id",
                    "account_number",
                    "customer_name",
                    "current_balance",
                    "total_paid",
                ],
            },
        ],
    },
    {
        model: User,
        as: "requestedBy",
        required: false,
        where: {
            tenant_id: tenantId,
        },
        attributes: [
            "user_id",
            "email",
            "role",
        ],
    },
    {
        model: User,
        as: "reviewedBy",
        required: false,
        where: {
            tenant_id: tenantId,
        },
        attributes: [
            "user_id",
            "email",
            "role",
        ],
    },
];

// ==========================================
// REQUEST PAYMENT REVERSAL
// ==========================================

const requestReversal = async (req, res) => {
    const auth = authorize(
        req,
        res,
        REQUEST_ROLES
    );

    if (!auth) return;

    const { tenantId, userId } = auth;

    const { payment_id, reason } = req.body || {};

    if (!validId(payment_id)) {
        return sendError(
            res,
            400,
            "A valid payment ID is required"
        );
    }

    const cleanReason =
        typeof reason === "string"
            ? reason.trim()
            : "";

    if (
        cleanReason.length < 5 ||
        cleanReason.length > 2000
    ) {
        return sendError(
            res,
            400,
            "Reversal reason must contain 5 to 2000 characters"
        );
    }

    try {
        const reversal = await sequelize.transaction(
            async (transaction) => {

                // Lock the original payment.

                const payment = await Payment.findOne({
                    where: {
                        payment_id,
                        tenant_id: tenantId,
                    },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (!payment) {
                    throw httpError(
                        404,
                        "Payment not found"
                    );
                }

                if (payment.status !== "RECORDED") {
                    throw httpError(
                        409,
                        "This payment cannot be reversed"
                    );
                }

                // Check for an existing pending request.

                const existing =
                    await PaymentReversal.findOne({
                        where: {
                            tenant_id: tenantId,
                            payment_id,
                            status: VALID_STATUSES.filter(
                                status => status !== "REJECTED"
                            ),
                        },
                        transaction,
                        lock: transaction.LOCK.UPDATE,
                    });

                if (existing) {
                    throw httpError(
                        409,
                        "This payment already has an active reversal request"
                    );
                }

                // Amount comes from the original payment,
                // never from the request body.

                const request = await PaymentReversal.create(
                    {
                        tenant_id: tenantId,
                        payment_id: payment.payment_id,
                        amount: payment.amount,
                        reason: cleanReason,
                        status: "PENDING",
                        requested_by: userId,
                    },
                    {
                        transaction,
                    }
                );

                await writeReversalAudit(req, auth, request,
                    "PAYMENT_REVERSAL_REQUESTED", transaction, {
                        account_id: payment.account_id,
                        financial_change: false,
                    });
                return request;
            }
        );

        return res.status(201).json({
            success: true,
            message:
                "Payment reversal request submitted successfully",
            data: reversal,
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Request payment reversal error"
        );
    }
};

// ==========================================
// GET ALL REVERSAL REQUESTS
// ==========================================

const getAllReversals = async (req, res) => {
    const auth = authorize(
        req,
        res,
        VIEW_ROLES
    );

    if (!auth) return;

    const { tenantId } = auth;

    const { status, payment_id } = req.query;

    const where = {
        tenant_id: tenantId,
    };

    if (status) {
        if (!VALID_STATUSES.includes(status)) {
            return sendError(
                res,
                400,
                "Invalid reversal status"
            );
        }

        where.status = status;
    }

    if (payment_id) {
        if (!validId(payment_id)) {
            return sendError(
                res,
                400,
                "Invalid payment ID"
            );
        }

        where.payment_id = payment_id;
    }

    try {
        const reversals =
            await PaymentReversal.findAll({
                where,
                include: reversalIncludes(tenantId),
                order: [
                    ["createdAt", "DESC"],
                    ["reversal_id", "DESC"],
                ],
            });

        return res.status(200).json({
            success: true,
            count: reversals.length,
            data: reversals,
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Get payment reversals error"
        );
    }
};

// ==========================================
// GET REVERSAL DETAILS
// ==========================================

const getReversalById = async (req, res) => {
    const auth = authorize(
        req,
        res,
        VIEW_ROLES
    );

    if (!auth) return;

    const { tenantId } = auth;
    const { reversal_id } = req.params;

    if (!validId(reversal_id)) {
        return sendError(
            res,
            400,
            "Invalid reversal ID"
        );
    }

    try {
        const reversal =
            await PaymentReversal.findOne({
                where: {
                    reversal_id,
                    tenant_id: tenantId,
                },
                include: reversalIncludes(tenantId),
            });

        if (!reversal) {
            return sendError(
                res,
                404,
                "Reversal request not found"
            );
        }

        return res.status(200).json({
            success: true,
            data: reversal,
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Get reversal details error"
        );
    }
};

// ==========================================
// GET PAYMENT REVERSAL HISTORY
// ==========================================

const getPaymentReversals = async (req, res) => {
    const auth = authorize(
        req,
        res,
        VIEW_ROLES
    );

    if (!auth) return;

    const { tenantId } = auth;
    const { payment_id } = req.params;

    if (!validId(payment_id)) {
        return sendError(
            res,
            400,
            "Invalid payment ID"
        );
    }

    try {
        const payment = await Payment.findOne({
            where: {
                payment_id,
                tenant_id: tenantId,
            },
            attributes: [
                "payment_id",
                "amount",
                "status",
                "reversed_at",
            ],
        });

        if (!payment) {
            return sendError(
                res,
                404,
                "Payment not found"
            );
        }

        const reversals =
            await PaymentReversal.findAll({
                where: {
                    payment_id,
                    tenant_id: tenantId,
                },
                include: reversalIncludes(tenantId),
                order: [
                    ["createdAt", "DESC"],
                    ["reversal_id", "DESC"],
                ],
            });

        return res.status(200).json({
            success: true,
            payment,
            count: reversals.length,
            data: reversals,
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Get payment reversal history error"
        );
    }
};

// ==========================================
// REJECT REVERSAL REQUEST
// ==========================================

const rejectReversal = async (req, res) => {
    const auth = authorize(
        req,
        res,
        REVIEW_ROLES
    );

    if (!auth) return;

    const { tenantId, userId } = auth;
    const { reversal_id } = req.params;

    const { review_notes } = req.body || {};

    if (!validId(reversal_id)) {
        return sendError(
            res,
            400,
            "Invalid reversal ID"
        );
    }

    const cleanNotes =
        typeof review_notes === "string"
            ? review_notes.trim()
            : "";

    if (
        cleanNotes.length < 5 ||
        cleanNotes.length > 2000
    ) {
        return sendError(
            res,
            400,
            "Rejection reason must contain 5 to 2000 characters"
        );
    }

    try {
        const reversal = await sequelize.transaction(
            async (transaction) => {

                const request =
                    await PaymentReversal.findOne({
                        where: {
                            reversal_id,
                            tenant_id: tenantId,
                        },
                        transaction,
                        lock: transaction.LOCK.UPDATE,
                    });

                if (!request) {
                    throw httpError(
                        404,
                        "Reversal request not found"
                    );
                }

                if (request.status !== "PENDING") {
                    throw httpError(
                        409,
                        "Only pending reversals can be rejected"
                    );
                }

                if (
                    Number(request.requested_by) ===
                    Number(userId)
                ) {
                    throw httpError(
                        403,
                        "You cannot review your own reversal request"
                    );
                }

                await request.update(
                    {
                        status: "REJECTED",
                        reviewed_by: userId,
                        review_notes: cleanNotes,
                        reviewed_at: new Date(),
                    },
                    {
                        transaction,
                    }
                );

                await writeReversalAudit(req, auth, request,
                    "PAYMENT_REVERSAL_REJECTED", transaction, {
                        financial_change: false,
                    });
                return request;
            }
        );

        return res.status(200).json({
            success: true,
            message:
                "Payment reversal request rejected successfully",
            data: reversal,
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Reject payment reversal error"
        );
    }
};

const approveReversal = async (req, res) => {
    const auth = authorize(req, res, REVIEW_ROLES);

    if (!auth) return;

    const { tenantId, userId } = auth;
    const { reversal_id } = req.params;

    const reviewNotes =
        typeof req.body?.review_notes === "string"
            ? req.body.review_notes.trim()
            : "";

    if (!validId(reversal_id)) {
        return sendError(res, 400, "Invalid reversal ID");
    }

    if (reviewNotes.length < 5 || reviewNotes.length > 2000) {
        return sendError(
            res,
            400,
            "Review notes must contain between 5 and 2000 characters"
        );
    }

    // Convert decimal amounts to integer cents
    const toCents = (value) => {
        const text = String(value);

        if (!/^\d+(\.\d{1,2})?$/.test(text)) {
            throw httpError(409, "Invalid financial amount");
        }

        const [whole, fraction = ""] = text.split(".");

        return (
            BigInt(whole) * 100n +
            BigInt(fraction.padEnd(2, "0"))
        );
    };

    // Convert integer cents back to decimal
    const fromCents = (value) => {
        return `${value / 100n}.${String(
            value % 100n
        ).padStart(2, "0")}`;
    };

    try {
        const result = await sequelize.transaction(
            async (transaction) => {

                // 1. Find the reversal request
                const initialReversal =
                    await PaymentReversal.findOne({
                        where: {
                            reversal_id,
                            tenant_id: tenantId
                        },
                        transaction
                    });

                if (!initialReversal) {
                    throw httpError(
                        404,
                        "Reversal request not found"
                    );
                }

                // 2. Identify the original payment
                const initialPayment = await Payment.findOne({
                    where: {
                        payment_id: initialReversal.payment_id,
                        tenant_id: tenantId
                    },
                    transaction
                });

                if (!initialPayment) {
                    throw httpError(
                        404,
                        "Original payment not found"
                    );
                }

                // 3. Lock the customer account first
                const account = await Account.findOne({
                    where: {
                        account_id: initialPayment.account_id,
                        tenant_id: tenantId
                    },
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!account) {
                    throw httpError(
                        404,
                        "Customer account not found"
                    );
                }

                // 4. Lock the original payment
                const payment = await Payment.findOne({
                    where: {
                        payment_id: initialPayment.payment_id,
                        tenant_id: tenantId
                    },
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!payment) {
                    throw httpError(
                        404,
                        "Original payment not found"
                    );
                }

                // 5. Lock the reversal request
                const reversal = await PaymentReversal.findOne({
                    where: {
                        reversal_id,
                        tenant_id: tenantId
                    },
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

                if (!reversal) {
                    throw httpError(
                        404,
                        "Reversal request not found"
                    );
                }

                // Confirm relationships have not changed
                if (
                    Number(reversal.payment_id) !==
                        Number(payment.payment_id) ||
                    Number(payment.account_id) !==
                        Number(account.account_id)
                ) {
                    throw httpError(
                        409,
                        "Payment relationships have changed"
                    );
                }

                // 6. Validate reversal status
                if (reversal.status !== "PENDING") {
                    throw httpError(
                        409,
                        "Only pending reversal requests can be approved"
                    );
                }

                // 7. Prevent self-approval
                if (
                    Number(reversal.requested_by) ===
                    Number(userId)
                ) {
                    throw httpError(
                        403,
                        "You cannot review your own reversal request"
                    );
                }

                // 8. Prevent duplicate payment reversals
                if (payment.status !== "RECORDED") {
                    throw httpError(
                        409,
                        "This payment is no longer eligible for reversal"
                    );
                }

                // 9. Validate financial amounts
                const reversalAmount = toCents(reversal.amount);
                const paymentAmount = toCents(payment.amount);

                const previousBalance = toCents(
                    account.current_balance
                );

                const previousTotalPaid = toCents(
                    account.total_paid
                );

                if (
                    reversalAmount <= 0n ||
                    reversalAmount !== paymentAmount
                ) {
                    throw httpError(
                        409,
                        "Reversal amount does not match the original payment"
                    );
                }

                if (previousTotalPaid < reversalAmount) {
                    throw httpError(
                        409,
                        "Reversal would result in a negative total paid"
                    );
                }

                // 10. Calculate restored account balances
                const newBalance =
                    previousBalance + reversalAmount;

                const newTotalPaid =
                    previousTotalPaid - reversalAmount;

                // 11. Determine account collection status
                let collectionStatus =
                    account.collection_status;

                if (
                    collectionStatus === "PAID" &&
                    newBalance > 0n
                ) {
                    collectionStatus = "NO_STATUS";
                }

                const reviewedAt = new Date();

                // 12. Restore the account balance
                await account.update(
                    {
                        current_balance: fromCents(newBalance),
                        total_paid: fromCents(newTotalPaid),
                        collection_status: collectionStatus
                    },
                    { transaction }
                );

                // 13. Mark the original payment as reversed
                await payment.update(
                    {
                        status: "REVERSED",
                        reversed_at: reviewedAt
                    },
                    { transaction }
                );

                // 14. Approve the reversal request
                await reversal.update(
                    {
                        status: "APPROVED",
                        reviewed_by: userId,
                        review_notes: reviewNotes,
                        reviewed_at: reviewedAt
                    },
                    { transaction }
                );

                // Record the approval in the same transaction.
                await writeReversalAudit(req, auth, reversal,
                    "PAYMENT_REVERSAL_APPROVED", transaction, {
                        account_id: account.account_id,
                        financial_change: true,
                        previous_balance: fromCents(previousBalance),
                        new_balance: fromCents(newBalance),
                        previous_total_paid: fromCents(previousTotalPaid),
                        total_paid: fromCents(newTotalPaid),
                        payment_status: payment.status,
                        collection_status: collectionStatus,
                    });

                // 15. Return the updated financial records
                return {
                    reversal: reversal.toJSON(),

                    payment: {
                        payment_id: payment.payment_id,
                        amount: payment.amount,
                        status: payment.status,
                        reversed_at: payment.reversed_at
                    },

                    account: {
                        account_id: account.account_id,
                        account_number: account.account_number,
                        customer_name: account.customer_name,

                        previous_balance:
                            fromCents(previousBalance),

                        reversed_amount:
                            fromCents(reversalAmount),

                        new_balance:
                            fromCents(newBalance),

                        previous_total_paid:
                            fromCents(previousTotalPaid),

                        total_paid:
                            fromCents(newTotalPaid),

                        collection_status:
                            account.collection_status
                    }
                };
            }
        );

        return res.status(200).json({
            success: true,
            message: "Payment reversal approved successfully",
            data: result
        });

    } catch (error) {
        return handleError(
            res,
            error,
            "Approve payment reversal error"
        );
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    requestReversal,
    getAllReversals,
    getReversalById,
    getPaymentReversals,
    rejectReversal,
    approveReversal
};