const {
    Subscription,
    Tenant,
    PlatformSetting
} = require('../modules');

const {
    expireSubscriptions
} = require('../services/subscriptionService');

const {
    createAuditLog
} = require('../helpers/auditLogger');

const { Op } = require('sequelize');


// ======================================================
// PROCESS EXPIRED SUBSCRIPTIONS
// ======================================================

const processExpiredSubscriptions = async (req, res) => {
    try {

        const result = await expireSubscriptions();

        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to process expired subscriptions'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Expired subscriptions processed successfully',
            data: {
                expiredCount: result.expiredCount
            }
        });

    } catch (error) {

        console.error(
            'Process expired subscriptions error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to process expired subscriptions'
        });
    }
};


// ======================================================
// GET ALL SUBSCRIPTIONS
// ======================================================

const getAllSubscriptions = async (req, res) => {
    try {

        const {
            search,
            plan,
            status,
            payment_status
        } = req.query;

        const where = {};

        // Plan filter
        if (plan) {
            where.plan = plan;
        }

        // Status filter
        if (status) {
            where.status = status;
        }

        // Payment status filter
        if (payment_status) {
            where.payment_status = payment_status;
        }

        // Tenant search
        const tenantWhere = {};

        if (search) {
            tenantWhere.tenant_name = {
                [Op.like]: `%${search}%`
            };
        }

        const subscriptions = await Subscription.findAll({

            where,

            include: [
                {
                    model: Tenant,
                    as: 'tenant',
                    attributes: [
                        'tenant_id',
                        'tenant_name',
                        'status'
                    ],
                    where:
                        Object.keys(tenantWhere).length
                            ? tenantWhere
                            : undefined
                }
            ],

            order: [
                ['created_at', 'DESC']
            ]

        });

        return res.status(200).json({

            success: true,

            data: subscriptions

        });

    } catch (error) {

        console.error(
            'Get all subscriptions error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to retrieve subscriptions'

        });
    }
};


// ======================================================
// GET SUBSCRIPTION BY ID
// ======================================================

const getSubscriptionById = async (req, res) => {
    try {

        const {
            id
        } = req.params;

        const subscription =
            await Subscription.findByPk(id, {

                include: [
                    {
                        model: Tenant,
                        as: 'tenant',
                        attributes: [
                            'tenant_id',
                            'tenant_name',
                            'status'
                        ]
                    }
                ]

            });

        if (!subscription) {

            return res.status(404).json({

                success: false,

                message:
                    'Subscription not found'

            });
        }

        return res.status(200).json({

            success: true,

            data: subscription

        });

    } catch (error) {

        console.error(
            'Get subscription error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to retrieve subscription'

        });
    }
};


// ======================================================
// CREATE / RENEW SUBSCRIPTION
// ======================================================

const createSubscription = async (req, res) => {
    try {

        const {
            tenant_id,
            plan,
            amount,
            payment_status = 'PENDING'
        } = req.body;


        // --------------------------------------------------
        // Validate tenant
        // --------------------------------------------------

        if (!tenant_id) {
            return res.status(400).json({
                success: false,
                message: 'tenant_id is required'
            });
        }


        const tenant = await Tenant.findByPk(tenant_id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }


        // --------------------------------------------------
        // Validate plan
        // --------------------------------------------------

        if (!['MONTHLY', 'YEARLY'].includes(plan)) {
            return res.status(400).json({
                success: false,
                message:
                    'Plan must be MONTHLY or YEARLY'
            });
        }


        // --------------------------------------------------
        // Validate amount
        // --------------------------------------------------

        if (
            amount === undefined ||
            amount === null ||
            Number(amount) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid subscription amount is required'
            });
        }


        // --------------------------------------------------
        // Validate payment status
        // --------------------------------------------------

        const validPaymentStatuses = [
            'PENDING',
            'PAID',
            'FAILED',
            'REFUNDED'
        ];

        if (!validPaymentStatuses.includes(payment_status)) {
            return res.status(400).json({
                success: false,
                message:
                    'Invalid payment status'
            });
        }


        // --------------------------------------------------
        // Get default currency
        // --------------------------------------------------

        const currencySetting =
            await PlatformSetting.findOne({
                where: {
                    setting_key: 'default_currency'
                }
            });

        const currency =
            currencySetting?.setting_value || 'KES';


        // --------------------------------------------------
        // Set subscription dates
        // --------------------------------------------------

        const startDate = new Date();

        const endDate = new Date(startDate);


        if (plan === 'MONTHLY') {

            endDate.setMonth(
                endDate.getMonth() + 1
            );

        } else if (plan === 'YEARLY') {

            endDate.setFullYear(
                endDate.getFullYear() + 1
            );

        }


        // --------------------------------------------------
        // Determine subscription status
        // --------------------------------------------------

        let subscriptionStatus = 'SUSPENDED';

        if (payment_status === 'PAID') {
            subscriptionStatus = 'ACTIVE';
        }


        // --------------------------------------------------
        // Create subscription
        // --------------------------------------------------

        const subscription =
            await Subscription.create({

                tenant_id: tenant.tenant_id,

                plan,

                status: subscriptionStatus,

                start_date: startDate,

                end_date: endDate,

                amount: Number(amount),

                currency,

                payment_status

            });


        // --------------------------------------------------
        // Update tenant status
        // --------------------------------------------------

        if (payment_status === 'PAID') {

            tenant.status = 'ACTIVE';

            await tenant.save();

        }


        // --------------------------------------------------
        // Audit log
        // --------------------------------------------------

        await createAuditLog({

            userId: req.user.userId,

            tenantId: tenant.tenant_id,

            action: 'CREATE_SUBSCRIPTION',

            entityType: 'SUBSCRIPTION',

            entityId: subscription.subscription_id,

            description:
                `${plan} subscription created for tenant ${tenant.tenant_name}. Payment status: ${payment_status}.`,

            req

        });


        // --------------------------------------------------
        // Return response
        // --------------------------------------------------

        return res.status(201).json({

            success: true,

            message:
                'Subscription created successfully',

            data: {

                subscription,

                tenant: {

                    tenant_id:
                        tenant.tenant_id,

                    tenant_name:
                        tenant.tenant_name,

                    status:
                        tenant.status

                }

            }

        });

    } catch (error) {

        console.error(
            'Create subscription error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to create subscription'

        });
    }
};


module.exports = {

    processExpiredSubscriptions,

    getAllSubscriptions,

    getSubscriptionById,

    createSubscription

};