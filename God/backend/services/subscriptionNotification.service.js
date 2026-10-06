const { Op } = require('sequelize');

const {
    Subscription,
    SubscriptionNotification,
    User
} = require('../modules');

const { sendEmail } = require('./email.service');

/**
 * Create a notification and send it by email
 */
const createNotificationAndSendEmail = async ({
    subscription,
    type,
    title,
    message
}) => {
    // Create the database notification first.
    const notification = await SubscriptionNotification.create({
        tenant_id: subscription.tenant_id,
        subscription_id: subscription.subscription_id,
        type,
        title,
        message,
        is_read: false
    });

    // Find the active Tenant Admin for this tenant.
    const tenantAdmin = await User.findOne({
        where: {
            tenant_id: subscription.tenant_id,
            role: 'TENANT_ADMIN',
            status: 'ACTIVE'
        }
    });

    // If there is no active Tenant Admin, keep the
    // database notification but skip the email.
    if (!tenantAdmin) {
        console.log(
            `No active TENANT_ADMIN found for tenant ` +
            `${subscription.tenant_id}. Email skipped.`
        );

        return notification;
    }

    // Send email separately so an email failure does not
    // prevent the database notification from being created.
    try {
        await sendEmail({
            to: tenantAdmin.email,
            subject: title,
            text: message,
            html: `
                <div style="font-family: Arial, sans-serif;">
                    <h2>${title}</h2>
                    <p>${message}</p>
                    <p>
                        <strong>CollectPro</strong>
                    </p>
                </div>
            `
        });

        console.log(
            `Subscription email sent to ${tenantAdmin.email}`
        );
    } catch (emailError) {
        console.error(
            `Failed to send subscription email to ` +
            `${tenantAdmin.email}:`,
            emailError.message
        );
    }

    return notification;
};

/**
 * Create an EXPIRING notification when a subscription
 * is approaching its expiry date.
 *
 * Currently checks subscriptions expiring within 7 days.
 */
const checkExpiringSubscriptions = async () => {
    try {
        const now = new Date();

        const sevenDaysFromNow = new Date(now);
        sevenDaysFromNow.setDate(
            sevenDaysFromNow.getDate() + 7
        );

        const subscriptions = await Subscription.findAll({
            where: {
                status: {
                    [Op.in]: ['TRIAL', 'ACTIVE']
                }
            }
        });

        let notificationsCreated = 0;

        for (const subscription of subscriptions) {
            const endDate = new Date(subscription.end_date);

            // Only process subscriptions expiring
            // between now and the next 7 days.
            if (
                endDate <= now ||
                endDate > sevenDaysFromNow
            ) {
                continue;
            }

            // Prevent duplicate EXPIRING notifications
            // for the same subscription.
            const existingNotification =
                await SubscriptionNotification.findOne({
                    where: {
                        subscription_id:
                            subscription.subscription_id,
                        type: 'EXPIRING'
                    }
                });

            if (existingNotification) {
                continue;
            }

            const daysRemaining = Math.ceil(
                (endDate - now) /
                (1000 * 60 * 60 * 24)
            );

            const title = 'Subscription Expiring Soon';

            const message =
                `Your ${subscription.plan.toLowerCase()} ` +
                `subscription will expire in approximately ` +
                `${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`;

            await createNotificationAndSendEmail({
                subscription,
                type: 'EXPIRING',
                title,
                message
            });

            notificationsCreated++;
        }

        console.log(
            `Subscription expiry check completed. ` +
            `${notificationsCreated} notification(s) created.`
        );

        return {
            success: true,
            notificationsCreated
        };

    } catch (error) {
        console.error(
            'Subscription expiry notification check error:',
            error
        );

        return {
            success: false,
            notificationsCreated: 0,
            error: error.message
        };
    }
};

const checkExpiredSubscriptions = async () => {
    try {
        const now = new Date();

        const subscriptions = await Subscription.findAll({
            where: {
                status: {
                    [Op.in]: ['TRIAL', 'ACTIVE']
                }
            }
        });

        let notificationsCreated = 0;

        for (const subscription of subscriptions) {
            const endDate = new Date(subscription.end_date);

            // Subscription has not expired yet.
            if (endDate > now) {
                continue;
            }

            // Prevent duplicate EXPIRED notifications.
            const existingNotification =
                await SubscriptionNotification.findOne({
                    where: {
                        subscription_id:
                            subscription.subscription_id,
                        type: 'EXPIRED'
                    }
                });

            if (existingNotification) {
                continue;
            }

            const title = 'Subscription Expired';

            const message =
                `Your ${subscription.plan.toLowerCase()} ` +
                `subscription has expired.`;

            await createNotificationAndSendEmail({
                subscription,
                type: 'EXPIRED',
                title,
                message
            });

            notificationsCreated++;
        }

        console.log(
            `Expired subscription check completed. ` +
            `${notificationsCreated} notification(s) created.`
        );

        return {
            success: true,
            notificationsCreated
        };

    } catch (error) {
        console.error(
            'Expired subscription notification check error:',
            error
        );

        return {
            success: false,
            notificationsCreated: 0,
            error: error.message
        };
    }
};

module.exports = {
    checkExpiringSubscriptions,
    checkExpiredSubscriptions
};