const {
    Subscription,
    Tenant,
    SubscriptionPayment,
    SubscriptionNotification
} = require('../modules');

const { createAuditLog } = require('../helpers/auditLogger');

/**
 * Renew a tenant subscription
 */
const renewSubscription = async (req, res) => {
    try {
        const {
            subscription_id,
            plan,
            amount,
            payment_method,
            transaction_reference,
            payment_date,
            notes
        } = req.body;

        // -----------------------------------------
        // 1. Validate required fields
        // -----------------------------------------
        if (!subscription_id) {
            return res.status(400).json({
                success: false,
                message: 'subscription_id is required'
            });
        }

        if (!plan || !['MONTHLY', 'YEARLY'].includes(plan)) {
            return res.status(400).json({
                success: false,
                message: 'plan must be MONTHLY or YEARLY'
            });
        }

        if (amount === undefined || amount === null || Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid amount greater than 0 is required'
            });
        }

        if (
            !payment_method ||
            ![
                'MPESA',
                'BANK_TRANSFER',
                'CARD',
                'CASH',
                'CHEQUE',
                'OTHER'
            ].includes(payment_method)
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid payment_method is required'
            });
        }

        // -----------------------------------------
        // 2. Find subscription
        // -----------------------------------------
        const subscription = await Subscription.findByPk(subscription_id);

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }

        // -----------------------------------------
        // 3. Find tenant
        // -----------------------------------------
        const tenant = await Tenant.findByPk(subscription.tenant_id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        // -----------------------------------------
        // 4. Determine renewal start date
        // -----------------------------------------
        const now = new Date();
        const currentEndDate = new Date(subscription.end_date);

        let renewalStartDate;

        if (
            ['TRIAL', 'ACTIVE'].includes(subscription.status) &&
            currentEndDate >= now
        ) {
            // Active subscription:
            // renewal starts after the current subscription ends
            renewalStartDate = new Date(currentEndDate);
        } else {
            // Expired/suspended/cancelled subscription:
            // renewal starts now
            renewalStartDate = now;
        }

        // -----------------------------------------
        // 5. Calculate new end date
        // -----------------------------------------
        const renewalEndDate = new Date(renewalStartDate);

        if (plan === 'MONTHLY') {
            renewalEndDate.setMonth(
                renewalEndDate.getMonth() + 1
            );
        }

        if (plan === 'YEARLY') {
            renewalEndDate.setFullYear(
                renewalEndDate.getFullYear() + 1
            );
        }

        // -----------------------------------------
        // 6. Update subscription
        // -----------------------------------------
        await subscription.update({
            plan,
            status: 'ACTIVE',
            start_date: renewalStartDate,
            end_date: renewalEndDate,
            amount,
            payment_status: 'PAID'
        });

        // -----------------------------------------
        // 7. Record renewal payment
        // -----------------------------------------
        const payment = await SubscriptionPayment.create({
            subscription_id: subscription.subscription_id,
            tenant_id: subscription.tenant_id,
            amount,
            currency: subscription.currency,
            payment_method,
            transaction_reference:
                transaction_reference || null,
            payment_date: payment_date
                ? new Date(payment_date)
                : now,
            status: 'COMPLETED',
            notes: notes || `Subscription ${plan} renewal`,
            recorded_by: req.user.userId
        });

        await SubscriptionNotification.create({
    tenant_id: subscription.tenant_id,
    subscription_id: subscription.subscription_id,
    type: 'RENEWAL',
    title: 'Subscription Renewed',
    message:
        `Your ${plan.toLowerCase()} subscription has been ` +
        `successfully renewed until ${renewalEndDate.toISOString().split('T')[0]}.`,
    is_read: false
});

        // -----------------------------------------
        // 8. Activate tenant
        // -----------------------------------------
        await tenant.update({
            status: 'ACTIVE'
        });

        // -----------------------------------------
        // 9. Audit log
        // -----------------------------------------
        await createAuditLog({
    userId: req.user.userId,
    tenantId: subscription.tenant_id,
    action: 'SUBSCRIPTION_RENEWED',
    entityType: 'SUBSCRIPTION',
    entityId: subscription.subscription_id,
    description:
        `${plan} subscription renewed for tenant ${tenant.tenant_name}. ` +
        `Amount: ${subscription.currency} ${amount}. ` +
        `Payment method: ${payment_method}.`,
    req
});

        // -----------------------------------------
        // 10. Return result
        // -----------------------------------------
        return res.status(200).json({
            success: true,
            message: 'Subscription renewed successfully',
            subscription: {
                subscription_id: subscription.subscription_id,
                tenant_id: subscription.tenant_id,
                plan: subscription.plan,
                status: subscription.status,
                start_date: subscription.start_date,
                end_date: subscription.end_date,
                amount: subscription.amount,
                currency: subscription.currency,
                payment_status: subscription.payment_status
            },
            payment
        });

    } catch (error) {
        console.error('Renew subscription error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to renew subscription',
            error: error.message
        });
    }
};

module.exports = {
    renewSubscription
};