const {
    Subscription,
    Tenant
} = require('../modules');

const { createAuditLog } = require('../helpers/auditLogger');

const { Op } = require('sequelize');


// Check and expire subscriptions
const expireSubscriptions = async () => {
    try {
        const now = new Date();

        const expiredSubscriptions =
            await Subscription.findAll({
                where: {
                    end_date: {
                        [Op.lt]: now
                    },
                    status: {
                        [Op.in]: ['TRIAL', 'ACTIVE']
                    }
                }
            });

        for (const subscription of expiredSubscriptions) {

            // Mark subscription as expired
            subscription.status = 'EXPIRED';

            await subscription.save();

            // Find tenant
            const tenant = await Tenant.findByPk(
                subscription.tenant_id
            );

            if (!tenant) {
                continue;
            }

            // Suspend tenant
            tenant.status = 'INACTIVE';

            await tenant.save();

            // Create audit log
            await createAuditLog({
                userId: null,
                tenantId: tenant.tenant_id,
                action: 'SUBSCRIPTION_EXPIRED',
                entityType: 'SUBSCRIPTION',
                entityId: subscription.subscription_id,
                description:
                    `Subscription expired for tenant ${tenant.tenant_name}. Tenant access was suspended.`,
                req: null
            });
        }

        return {
            success: true,
            expiredCount: expiredSubscriptions.length
        };

    } catch (error) {
        console.error(
            'Subscription expiry check failed:',
            error
        );

        return {
            success: false,
            expiredCount: 0,
            error
        };
    }
};


module.exports = {
    expireSubscriptions
};