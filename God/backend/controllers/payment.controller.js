'use strict';

const {
    sequelize,
    Account,
    Payment,
    Campaign,
    CampaignAccount,
    User,
    Team,
    Agent,
    Portfolio,
    Client,
    TenantConfiguration,
    PlatformSetting
} = require('../modules');

const MAX_MONEY_CENTS = 999999999999999; // DECIMAL(15,2)
const { createTenantNotification } = require('../helpers/tenantNotifications');

/**
 * Parse a monetary value without using floating-point arithmetic.
 * Accepts whole amounts or up to two decimal places.
 */
const toCents = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const raw = String(value).trim();

    if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(raw)) {
        return null;
    }

    const [whole, fraction = ''] = raw.split('.');
    const cents = Number(`${whole}${fraction.padEnd(2, '0')}`);

    if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_MONEY_CENTS) {
        return null;
    }

    return cents;
};

const storedMoneyToCents = (value) => {
    if (value === null || value === undefined || value === '') {
        return 0;
    }

    const raw = String(value).trim();

    if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(raw)) {
        return null;
    }

    const [whole, fraction = ''] = raw.split('.');
    const cents = Number(`${whole}${fraction.padEnd(2, '0')}`);

    return Number.isSafeInteger(cents) && cents >= 0 && cents <= MAX_MONEY_CENTS
        ? cents
        : null;
};

const fromCents = (cents) => (cents / 100).toFixed(2);

const validPositiveId = (value) => {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const getTenantId = (req) => validPositiveId(req.user?.tenantId);

// =========================
// CREATE PAYMENT
// =========================

const createPayment = async (req, res) => {
    let transaction;

    try {
        const {
            account_id,
            amount,
            payment_date,
            payment_method,
            transaction_reference,
            notes
        } = req.body || {};

        const tenantId = getTenantId(req);

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Valid tenant information is required'
            });
        }

        const accountId = validPositiveId(account_id);

        if (!accountId) {
            return res.status(400).json({
                success: false,
                message: 'A valid account is required'
            });
        }

        const paymentCents = toCents(amount);

        if (paymentCents === null) {
            return res.status(400).json({
                success: false,
                message: 'Payment amount must be a positive amount with no more than two decimal places'
            });
        }

        const configuration = await TenantConfiguration.findOne({ where:{ tenant_id:tenantId } });
        const globalMethodsSetting = await PlatformSetting.findOne({ where:{setting_key:'supported_payment_methods'} });
        const globalMethods = String(globalMethodsSetting?.setting_value || 'MPESA,BANK,CASH,CARD,OTHER').split(',').map(x=>x.trim()).filter(Boolean);
        const tenantMethods = configuration?.settings?.payments?.allowed_methods;
        const validMethods = Array.isArray(tenantMethods) ? tenantMethods.filter(method => globalMethods.includes(method)) : globalMethods;

        if (!validMethods.includes(payment_method)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment method'
            });
        }

        const parsedPaymentDate = payment_date
            ? new Date(payment_date)
            : new Date();

        if (
            Number.isNaN(parsedPaymentDate.getTime()) ||
            !Number.isFinite(parsedPaymentDate.getTime())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment date'
            });
        }

        const reference = transaction_reference === null ||
            transaction_reference === undefined ||
            String(transaction_reference).trim() === ''
            ? null
            : String(transaction_reference).trim();

        const cleanNotes = notes === null ||
            notes === undefined ||
            String(notes).trim() === ''
            ? null
            : String(notes).trim();

        if (reference && reference.length > 255) {
            return res.status(400).json({
                success: false,
                message: 'Transaction reference cannot exceed 255 characters'
            });
        }

        transaction = await sequelize.transaction();

        // Lock the account first. This serializes payment balance updates
        // for the same account and prevents concurrent overpayments.
        const account = await Account.findOne({
            where: {
                account_id: accountId,
                tenant_id: tenantId
            },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!account) {
            await transaction.rollback();
            transaction = null;

            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        const currentBalanceCents = storedMoneyToCents(account.current_balance);
        const currentTotalPaidCents = storedMoneyToCents(account.total_paid);

        if (currentBalanceCents === null || currentTotalPaidCents === null) {
            throw new Error('The account contains an invalid stored balance');
        }

        if (currentBalanceCents <= 0) {
            await transaction.rollback();
            transaction = null;

            return res.status(409).json({
                success: false,
                message: 'This account has no outstanding balance'
            });
        }

        if (paymentCents > currentBalanceCents) {
            await transaction.rollback();
            transaction = null;

            return res.status(400).json({
                success: false,
                message: 'Payment amount cannot exceed the current balance',
                current_balance: fromCents(currentBalanceCents)
            });
        }

        if (currentTotalPaidCents + paymentCents > MAX_MONEY_CENTS) {
            await transaction.rollback();
            transaction = null;

            return res.status(400).json({
                success: false,
                message: 'Payment would exceed the maximum supported account total'
            });
        }

        // Reject a reference already used in this tenant, including one
        // belonging to a reversed payment. Reversals do not erase history.
        if (reference) {
            const existingPayment = await Payment.findOne({
                where: {
                    tenant_id: tenantId,
                    transaction_reference: reference
                },
                attributes: ['payment_id', 'status'],
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (existingPayment) {
                await transaction.rollback();
                transaction = null;

                return res.status(409).json({
                    success: false,
                    message: 'Transaction reference already exists'
                });
            }
        }

        // Find the account's current ACTIVE campaign.
        const activeAssignments = await CampaignAccount.findAll({
            where: {
                tenant_id: tenantId,
                account_id: account.account_id
            },
            include: [
                {
                    model: Campaign,
                    as: 'campaign',
                    where: {
                        tenant_id: tenantId,
                        status: 'ACTIVE'
                    },
                    required: true,
                    attributes: ['campaign_id', 'campaign_name']
                }
            ],
            transaction
        });

        if (activeAssignments.length > 1) {
            await transaction.rollback();
            transaction = null;

            return res.status(409).json({
                success: false,
                message:
                    'This account belongs to multiple ACTIVE campaigns. Resolve the conflict before recording payment.'
            });
        }

        const campaignId = activeAssignments.length === 1
            ? Number(activeAssignments[0].campaign_id)
            : null;

        // Preserve the team and agent responsible when this payment is recorded.
        const teamId = account.team_id || null;
        const agentId = account.assigned_agent_id || null;

        const newTotalPaidCents = currentTotalPaidCents + paymentCents;
        const newBalanceCents = currentBalanceCents - paymentCents;

        const payment = await Payment.create({
            tenant_id: tenantId,
            account_id: account.account_id,
            campaign_id: campaignId,
            team_id: teamId,
            agent_id: agentId,
            amount: fromCents(paymentCents),
            payment_date: parsedPaymentDate,
            payment_method,
            transaction_reference: reference,
            recorded_by: validPositiveId(req.user?.userId),
            notes: cleanNotes
        }, {
            transaction
        });

        await account.update({
            total_paid: fromCents(newTotalPaidCents),
            current_balance: fromCents(newBalanceCents),
            collection_status: newBalanceCents === 0
                ? 'PAID'
                : account.collection_status
        }, {
            transaction
        });

        await transaction.commit();
        transaction = null;

        try {
            await createTenantNotification({tenantId,eventKey:`payment_received:${payment.payment_id}`,type:'PAYMENT_RECEIVED',preference:'payment_received',title:'Payment received',message:`Payment ${payment.amount} ${payment.payment_method} was recorded for account ${account.account_number || account.account_id}.`,entityType:'ACCOUNT',entityId:account.account_id,audienceRoles:['TENANT_ADMIN','MANAGER','FINANCE_OFFICER']});
        } catch (notificationError) { console.error('Payment notification could not be recorded:',notificationError.message); }

        return res.status(201).json({
            success: true,
            message: 'Payment recorded successfully',
            payment: {
                payment_id: payment.payment_id,
                account_id: payment.account_id,
                campaign_id: payment.campaign_id,
                team_id: payment.team_id,
                agent_id: payment.agent_id,
                amount: payment.amount,
                payment_date: payment.payment_date,
                payment_method: payment.payment_method,
                transaction_reference: payment.transaction_reference,
                recorded_by: payment.recorded_by,
                notes: payment.notes,
                status: payment.status,
                reversed_at: payment.reversed_at
            },
            account: {
                account_id: account.account_id,
                account_number: account.account_number,
                customer_name: account.customer_name,
                previous_balance: fromCents(currentBalanceCents),
                payment_amount: fromCents(paymentCents),
                new_balance: fromCents(newBalanceCents),
                total_paid: fromCents(newTotalPaidCents)
            }
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Create payment error:', error);

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                success: false,
                message: 'A payment with this transaction reference already exists'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to record payment',
            error: error.message
        });
    }
};

// =========================
// GET ALL PAYMENTS
// =========================

const getAllPayments = async (req, res) => {
    try {
        const tenantId = getTenantId(req);

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Valid tenant information is required'
            });
        }

        // Return both RECORDED and REVERSED rows. Reversed payments must
        // remain visible in history and must not be silently deleted.
        const payments = await Payment.findAll({
            where: {
                tenant_id: tenantId
            },
            include: [
                {
                    model: Account,
                    as: 'account',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: [
                        'account_id',
                        'account_number',
                        'customer_name'
                    ]
                },
                {
                    model: User,
                    as: 'recordedBy',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: ['user_id', 'email', 'role']
                }
            ],
            order: [
                ['payment_date', 'DESC'],
                ['payment_id', 'DESC']
            ]
        });

        return res.status(200).json({
            success: true,
            count: payments.length,
            data: payments
        });

    } catch (error) {
        console.error('Get all payments error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// GET PAYMENTS BY ACCOUNT
// =========================

const getPaymentsByAccount = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const accountId = validPositiveId(req.params.account_id);

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Valid tenant information is required'
            });
        }

        if (!accountId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid account ID'
            });
        }

        const account = await Account.findOne({
            where: {
                account_id: accountId,
                tenant_id: tenantId
            },
            attributes: [
                'account_id',
                'account_number',
                'customer_name',
                'debt_amount',
                'total_paid',
                'current_balance'
            ]
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        // Include reversed rows so the account's payment history remains auditable.
        const payments = await Payment.findAll({
            where: {
                account_id: accountId,
                tenant_id: tenantId
            },
            order: [
                ['payment_date', 'DESC'],
                ['payment_id', 'DESC']
            ]
        });

        return res.status(200).json({
            success: true,
            account,
            count: payments.length,
            payments
        });

    } catch (error) {
        console.error('Get account payments error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// =========================
// GET PAYMENT BY ID
// =========================

const getPaymentById = async (req, res) => {
    try {
        const tenantId = getTenantId(req);
        const paymentId = validPositiveId(req.params.payment_id);

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: 'Valid tenant information is required'
            });
        }

        if (!paymentId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid payment ID'
            });
        }

        const payment = await Payment.findOne({
            where: {
                payment_id: paymentId,
                tenant_id: tenantId
            },
            include: [
                {
                    model: Account,
                    as: 'account',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: [
                        'account_id',
                        'account_number',
                        'customer_name',
                        'customer_phone',
                        'debt_amount',
                        'current_balance',
                        'total_paid',
                        'portfolio_id',
                        'client_id'
                    ],
                    include: [
                        {
                            model: Portfolio,
                            as: 'portfolio',
                            required: false,
                            where: { tenant_id: tenantId },
                            attributes: ['portfolio_id', 'portfolio_name']
                        },
                        {
                            model: Client,
                            as: 'client',
                            required: false,
                            where: { tenant_id: tenantId },
                            attributes: ['client_id', 'client_name']
                        }
                    ]
                },
                {
                    model: Campaign,
                    as: 'campaign',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: ['campaign_id', 'campaign_name', 'status']
                },
                {
                    model: Team,
                    as: 'team',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: ['team_id', 'team_name']
                },
                {
                    model: Agent,
                    as: 'agent',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: ['agent_id', 'first_name', 'last_name']
                },
                {
                    model: User,
                    as: 'recordedBy',
                    required: false,
                    where: { tenant_id: tenantId },
                    attributes: ['user_id', 'email', 'role']
                }
            ]
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: payment
        });

    } catch (error) {
        console.error('Get payment by ID error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve payment details'
        });
    }
};

module.exports = {
    createPayment,
    getAllPayments,
    getPaymentsByAccount,
    getPaymentById
};
