const {
    SubscriptionNotification,
    Subscription,
    Tenant,
} = require('../modules');

const { createAuditLog } = require('../helpers/auditLogger');

/**
 * Create a subscription notification
 */
const createSubscriptionNotification = async (req, res) => {
    try {
        const {
            tenant_id,
            subscription_id,
            type,
            title,
            message
        } = req.body;

        if (!tenant_id) {
            return res.status(400).json({
                success: false,
                message: 'tenant_id is required'
            });
        }

        if (!subscription_id) {
            return res.status(400).json({
                success: false,
                message: 'subscription_id is required'
            });
        }

        const validTypes = [
            'EXPIRING',
            'EXPIRED',
            'PAYMENT',
            'RENEWAL',
            'PAYMENT_FAILED'
        ];

        if (!type || !validTypes.includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'A valid notification type is required'
            });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'title is required'
            });
        }

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'message is required'
            });
        }

        const tenant = await Tenant.findByPk(tenant_id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        const subscription = await Subscription.findByPk(subscription_id);

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }

        if (subscription.tenant_id !== Number(tenant_id)) {
            return res.status(400).json({
                success: false,
                message: 'Subscription does not belong to this tenant'
            });
        }

        const notification = await SubscriptionNotification.create({
            tenant_id,
            subscription_id,
            type,
            title: title.trim(),
            message: message.trim(),
            is_read: false
        });

        await createAuditLog({
            userId: req.user.userId,
            tenantId: tenant_id,
            action: 'SUBSCRIPTION_NOTIFICATION_CREATED',
            entityType: 'SUBSCRIPTION_NOTIFICATION',
            entityId: notification.notification_id,
            description: `Subscription notification created: ${title}`,
            req
        });

        return res.status(201).json({
            success: true,
            message: 'Subscription notification created successfully',
            notification
        });

    } catch (error) {
        console.error(
            'Create subscription notification error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to create subscription notification',
            error: error.message
        });
    }
};


/**
 * Get all subscription notifications
 */
const getAllSubscriptionNotifications = async (req, res) => {
    try {
        const where = {};

        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        if (req.query.tenant_id) {
            where.tenant_id = req.query.tenant_id;
        }

        if (req.query.subscription_id) {
            where.subscription_id = req.query.subscription_id;
        }

        if (req.query.type) {
            where.type = req.query.type;
        }

        if (req.query.is_read !== undefined) {
            where.is_read = req.query.is_read === 'true';
        }

        const notifications =
            await SubscriptionNotification.findAll({
                where,
                include: [
                    {
                        model: Subscription,
                        as: 'subscription',
                        attributes: [
                            'subscription_id',
                            'plan',
                            'status',
                            'start_date',
                            'end_date',
                            'amount',
                            'currency',
                            'payment_status'
                        ]
                    },
                    {
                        model: Tenant,
                        as: 'tenant',
                        attributes: [
                            'tenant_id',
                            'tenant_name',
                            'status'
                        ]
                    }
                ],
                order: [['created_at', 'DESC']]
            });

        return res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });

    } catch (error) {
        console.error(
            'Get subscription notifications error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve subscription notifications',
            error: error.message
        });
    }
};


/**
 * Get one subscription notification
 */
const getSubscriptionNotificationById = async (req, res) => {
    try {
        const { id } = req.params;

        const notification =
            await SubscriptionNotification.findByPk(id, {
                include: [
                    {
                        model: Subscription,
                        as: 'subscription'
                    },
                    {
                        model: Tenant,
                        as: 'tenant'
                    }
                ]
            });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Subscription notification not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            notification.tenant_id !== req.user.tenantId
        ) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        return res.status(200).json({
            success: true,
            notification
        });

    } catch (error) {
        console.error(
            'Get subscription notification error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve subscription notification',
            error: error.message
        });
    }
};


/**
 * Mark notification as read/unread
 */
const updateSubscriptionNotificationReadStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_read } = req.body;

        if (typeof is_read !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'is_read must be true or false'
            });
        }

        const notification =
            await SubscriptionNotification.findByPk(id);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Subscription notification not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            notification.tenant_id !== req.user.tenantId
        ) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await notification.update({
            is_read
        });

        await createAuditLog({
            userId: req.user.userId,
            tenantId: notification.tenant_id,
            action: 'SUBSCRIPTION_NOTIFICATION_READ_STATUS_UPDATED',
            entityType: 'SUBSCRIPTION_NOTIFICATION',
            entityId: notification.notification_id,
            description: `Subscription notification marked as ${is_read ? 'read' : 'unread'}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: `Notification marked as ${is_read ? 'read' : 'unread'}`,
            notification
        });

    } catch (error) {
        console.error(
            'Update subscription notification status error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to update notification status',
            error: error.message
        });
    }
};


module.exports = {
    createSubscriptionNotification,
    getAllSubscriptionNotifications,
    getSubscriptionNotificationById,
    updateSubscriptionNotificationReadStatus
};