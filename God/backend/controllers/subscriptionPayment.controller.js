const {
    SubscriptionPayment,
    Subscription,
    Tenant,
    User,
    SubscriptionNotification,
} = require('../modules');

const { createAuditLog } = require('../helpers/auditLogger');
const { Op } = require('sequelize');

// ========================================
// CREATE SUBSCRIPTION PAYMENT
// ========================================

const createSubscriptionPayment = async (req, res, next) => {
    try {
        const {
            subscription_id,
            amount,
            currency,
            payment_method,
            transaction_reference,
            payment_date,
            status,
            notes
        } = req.body;

        // ------------------------------
        // Validate required fields
        // ------------------------------

        if (
            !subscription_id ||
            !amount ||
            !payment_method ||
            !payment_date
        ) {
            return res.status(400).json({
                success: false,
                message:
                    'subscription_id, amount, payment_method and payment_date are required'
            });
        }

        // ------------------------------
        // Find subscription
        // ------------------------------

        const subscription = await Subscription.findByPk(
            subscription_id
        );

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }

        // ------------------------------
        // Find tenant
        // ------------------------------

        const tenant = await Tenant.findByPk(
            subscription.tenant_id
        );

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        // ------------------------------
        // Create payment
        // ------------------------------

        const payment = await SubscriptionPayment.create({
            subscription_id: subscription.subscription_id,
            tenant_id: subscription.tenant_id,
            amount,
            currency: currency || subscription.currency || 'KES',
            payment_method,
            transaction_reference:
                transaction_reference || null,
            payment_date,
            status: status || 'COMPLETED',
            notes: notes || null,
            recorded_by: req.user.userId
        });

// ------------------------------
// Create payment notification
// ------------------------------

if (payment.status === 'COMPLETED') {
    await SubscriptionNotification.create({
        tenant_id: subscription.tenant_id,
        subscription_id: subscription.subscription_id,
        type: 'PAYMENT',
        title: 'Subscription Payment Received',
        message:
            `A payment of ${payment.currency} ${payment.amount} ` +
            `has been successfully recorded for your ` +
            `${subscription.plan.toLowerCase()} subscription.`,
        is_read: false
    });
}

if (payment.status === 'FAILED') {
    await SubscriptionNotification.create({
        tenant_id: subscription.tenant_id,
        subscription_id: subscription.subscription_id,
        type: 'PAYMENT_FAILED',
        title: 'Subscription Payment Failed',
        message:
            `Your subscription payment of ${payment.currency} ${payment.amount} ` +
            `has failed. Please check the payment details and try again.`,
        is_read: false
    });
}

        // ------------------------------
        // Update subscription payment status
        // ------------------------------

        if (payment.status === 'COMPLETED') {
            subscription.payment_status = 'PAID';
            await subscription.save();
        }

        // ------------------------------
        // Audit log
        // ------------------------------

        await createAuditLog({
            userId: req.user.userId,
            tenantId: subscription.tenant_id,
            action: 'SUBSCRIPTION_PAYMENT_RECORDED',
            entityType: 'SUBSCRIPTION_PAYMENT',
            entityId: payment.payment_id,
            description:
                `Subscription payment of ${payment.currency} ${payment.amount} recorded for subscription ${subscription.subscription_id}.`,
            req
        });

        return res.status(201).json({
            success: true,
            message: 'Subscription payment recorded successfully',
            payment
        });

    } catch (error) {
        console.error(
            'Create subscription payment error:',
            error
        );

        next(error);
    }
};

// ========================================
// GET ALL SUBSCRIPTION PAYMENTS
// ========================================

const getAllSubscriptionPayments = async (req, res, next) => {
    try {
        const {
            tenant_id,
            subscription_id,
            status,
            payment_method
        } = req.query;

        const where = {};

        if (tenant_id) {
            where.tenant_id = tenant_id;
        }

        if (subscription_id) {
            where.subscription_id = subscription_id;
        }

        if (status) {
            where.status = status;
        }

        if (payment_method) {
            where.payment_method = payment_method;
        }

        // Tenant users can only see their own tenant payments

        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const payments = await SubscriptionPayment.findAll({
            where,
            include: [
                {
                    model: Subscription,
                    as: 'subscription'
                },
                {
                    model: Tenant,
                    as: 'tenant',
                    attributes: [
                        'tenant_id',
                        'tenant_name',
                        'status'
                    ]
                },
                {
                    model: User,
                    as: 'paymentRecorder',
                    attributes: [
                        'user_id',
                        'email',
                        'role'
                    ]
                }
            ],
            order: [
                ['payment_date', 'DESC'],
                ['created_at', 'DESC']
            ]
        });

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });

    } catch (error) {
        console.error(
            'Get subscription payments error:',
            error
        );

        next(error);
    }
};

// ========================================
// GET SUBSCRIPTION PAYMENT BY ID
// ========================================

const getSubscriptionPaymentById = async (req, res, next) => {
    try {
        const { id } = req.params;

        const payment = await SubscriptionPayment.findByPk(id, {
            include: [
                {
                    model: Subscription,
                    as: 'subscription'
                },
                {
                    model: Tenant,
                    as: 'tenant',
                    attributes: [
                        'tenant_id',
                        'tenant_name',
                        'status'
                    ]
                },
                {
                    model: User,
                    as: 'paymentRecorder',
                    attributes: [
                        'user_id',
                        'email',
                        'role'
                    ]
                }
            ]
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Subscription payment not found'
            });
        }

        // Tenant isolation

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            payment.tenant_id !== req.user.tenantId
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to view this payment'
            });
        }

        return res.status(200).json({
            success: true,
            payment
        });

    } catch (error) {
        console.error(
            'Get subscription payment error:',
            error
        );

        next(error);
    }
};

// ========================================
// UPDATE SUBSCRIPTION PAYMENT STATUS
// ========================================

const updateSubscriptionPaymentStatus = async (
    req,
    res,
    next
) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'PENDING',
            'COMPLETED',
            'FAILED',
            'REFUNDED'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message:
                    'Invalid payment status'
            });
        }

        const payment = await SubscriptionPayment.findByPk(id);

        if (!payment) {
            return res.status(404).json({
                success: false,
                message:
                    'Subscription payment not found'
            });
        }

        // Tenant isolation

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            payment.tenant_id !== req.user.tenantId
        ) {
            return res.status(403).json({
                success: false,
                message:
                    'You do not have permission to update this payment'
            });
        }

        payment.status = status;

        await payment.save();

        // ------------------------------
// Create status notification
// ------------------------------

if (status === 'FAILED') {
    await SubscriptionNotification.create({
        tenant_id: payment.tenant_id,
        subscription_id: payment.subscription_id,
        type: 'PAYMENT_FAILED',
        title: 'Subscription Payment Failed',
        message:
            `Your subscription payment of ${payment.currency} ${payment.amount} ` +
            `has failed. Please check the payment details and try again.`,
        is_read: false
    });
}

        // Update subscription payment status

        const subscription = await Subscription.findByPk(
            payment.subscription_id
        );

        if (subscription) {
            if (status === 'COMPLETED') {
                subscription.payment_status = 'PAID';
            }

            if (status === 'FAILED') {
                subscription.payment_status = 'FAILED';
            }

            if (status === 'REFUNDED') {
                subscription.payment_status = 'REFUNDED';
            }

            if (status === 'PENDING') {
                subscription.payment_status = 'PENDING';
            }

            await subscription.save();
        }

        // Audit log

        await createAuditLog({
            userId: req.user.userId,
            tenantId: payment.tenant_id,
            action: 'SUBSCRIPTION_PAYMENT_STATUS_UPDATED',
            entityType: 'SUBSCRIPTION_PAYMENT',
            entityId: payment.payment_id,
            description:
                `Subscription payment ${payment.payment_id} status changed to ${status}.`,
            req
        });

        return res.status(200).json({
            success: true,
            message:
                'Subscription payment status updated successfully',
            payment
        });

    } catch (error) {
        console.error(
            'Update subscription payment status error:',
            error
        );

        next(error);
    }
};

// ========================================
// EXPORT
// ========================================

module.exports = {
    createSubscriptionPayment,
    getAllSubscriptionPayments,
    getSubscriptionPaymentById,
    updateSubscriptionPaymentStatus
};