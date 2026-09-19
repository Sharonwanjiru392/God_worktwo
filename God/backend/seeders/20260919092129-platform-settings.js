'use strict';

module.exports = {
    async up(queryInterface) {
        await queryInterface.bulkInsert('platform_settings', [
            {
                setting_key: 'platform_name',
                setting_value: 'CollectPro',
                description: 'Name displayed across the platform.',
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                setting_key: 'trial_period_days',
                setting_value: '30',
                description: 'Default trial period for new tenants in days.',
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                setting_key: 'default_currency',
                setting_value: 'KES',
                description: 'Default currency used across the platform.',
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                setting_key: 'maintenance_mode',
                setting_value: 'false',
                description: 'Controls whether platform maintenance mode is enabled.',
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                setting_key: 'support_email',
                setting_value: '',
                description: 'Platform support email address.',
                created_at: new Date(),
                updated_at: new Date()
            }
        ]);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('platform_settings', null, {});
    }
};