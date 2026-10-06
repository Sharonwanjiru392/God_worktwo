const cron = require('node-cron');

const {
    checkExpiringSubscriptions,
    checkExpiredSubscriptions
} = require('./subscriptionNotification.service');

// ========================================
// SUBSCRIPTION NOTIFICATION SCHEDULER
// ========================================

const startSubscriptionNotificationScheduler = () => {

    // Run every day at 8:00 AM
    cron.schedule('0 8 * * *', async () => {

        console.log(
            '[Scheduler] Running subscription notification checks...'
        );

        try {

            const expiringResult =
                await checkExpiringSubscriptions();

            console.log(
                '[Scheduler] Expiring check:',
                expiringResult
            );

            const expiredResult =
                await checkExpiredSubscriptions();

            console.log(
                '[Scheduler] Expired check:',
                expiredResult
            );

        } catch (error) {

            console.error(
                '[Scheduler] Subscription notification error:',
                error
            );

        }

    });

    console.log(
        '[Scheduler] Subscription notification scheduler started.'
    );
};

module.exports = {
    startSubscriptionNotificationScheduler
};