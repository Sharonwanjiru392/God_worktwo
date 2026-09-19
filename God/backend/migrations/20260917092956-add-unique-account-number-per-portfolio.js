'use strict';

module.exports = {
    async up(queryInterface) {
        await queryInterface.addConstraint('accounts', {
            fields: [
                'tenant_id',
                'portfolio_id',
                'account_number'
            ],
            type: 'unique',
            name: 'unique_account_number_per_tenant_portfolio'
        });
    },

    async down(queryInterface) {
        await queryInterface.removeConstraint(
            'accounts',
            'unique_account_number_per_tenant_portfolio'
        );
    }
};