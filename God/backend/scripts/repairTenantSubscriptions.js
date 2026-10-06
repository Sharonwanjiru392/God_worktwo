require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const {
    sequelize,
    Tenant,
    Subscription,
    PlatformSetting
} = require('../modules');

const repairTenantSubscriptions = async () => {
    try {
        console.log('\n====================================');
        console.log('TENANT SUBSCRIPTION REPAIR');
        console.log('====================================\n');

        // Connect to database
        await sequelize.authenticate();

        console.log('Database connection successful.\n');

        // Get configured trial period
        const trialSetting = await PlatformSetting.findOne({
            where: {
                setting_key: 'trial_period_days'
            }
        });

        const trialPeriodDays = Number(
            trialSetting?.setting_value || 30
        );

        console.log(
            `Trial period: ${trialPeriodDays} days\n`
        );

        // Get all tenants
        const tenants = await Tenant.findAll({
            order: [['tenant_id', 'ASC']]
        });

        let createdCount = 0;
        let skippedCount = 0;

        for (const tenant of tenants) {

            // Check whether this tenant already has a subscription
            const existingSubscription =
                await Subscription.findOne({
                    where: {
                        tenant_id: tenant.tenant_id
                    },
                    order: [
                        ['end_date', 'DESC']
                    ]
                });

            // Do not touch tenants that already have subscriptions
            if (existingSubscription) {

                console.log(
                    `SKIPPED: Tenant ${tenant.tenant_id} - ${tenant.tenant_name}`
                );

                console.log(
                    `         Existing subscription: #${existingSubscription.subscription_id}`
                );

                console.log(
                    `         Status: ${existingSubscription.status}`
                );

                console.log('');

                skippedCount++;

                continue;
            }

            // Create trial dates
            const startDate = new Date();

            const endDate = new Date(startDate);

            endDate.setDate(
                endDate.getDate() + trialPeriodDays
            );

            // Create missing trial subscription
            const subscription =
                await Subscription.create({

                    tenant_id: tenant.tenant_id,

                    plan: 'TRIAL',

                    status: 'TRIAL',

                    start_date: startDate,

                    end_date: endDate,

                    amount: 0,

                    currency: 'KES',

                    payment_status: 'PENDING'
                });

            console.log(
                `CREATED: Tenant ${tenant.tenant_id} - ${tenant.tenant_name}`
            );

            console.log(
                `         Subscription: #${subscription.subscription_id}`
            );

            console.log(
                `         Plan: ${subscription.plan}`
            );

            console.log(
                `         Status: ${subscription.status}`
            );

            console.log(
                `         Trial ends: ${endDate.toLocaleString()}`
            );

            console.log('');

            createdCount++;
        }

        console.log('====================================');
        console.log('REPAIR COMPLETE');
        console.log('====================================');
        console.log(`Subscriptions created: ${createdCount}`);
        console.log(`Tenants skipped: ${skippedCount}`);
        console.log('====================================\n');

    } catch (error) {

        console.error(
            '\nSubscription repair failed:'
        );

        console.error(error);

        process.exitCode = 1;

    } finally {

        await sequelize.close();
    }
};

repairTenantSubscriptions();