const cron = require('node-cron');

const {
    expireSubscriptions
} = require('../services/subscriptionService');



// Run every hour
cron.schedule('0 * * * *', async () => {

    console.log(
        '[Subscription Job] Checking for expired subscriptions...'
    );

    const result = await expireSubscriptions();

    if (result.success) {

        console.log(
            `[Subscription Job] Expired ${result.expiredCount} subscription(s).`
        );

    } else {

        console.error(
            '[Subscription Job] Failed to process expired subscriptions.'
        );
    }
});


console.log(
    '[Subscription Job] Automatic subscription expiry scheduler started.'
);