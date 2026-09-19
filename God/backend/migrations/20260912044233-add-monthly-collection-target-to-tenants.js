'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.addColumn(
            'tenants',
            'monthly_collection_target',
            {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: false,
                defaultValue: 0
            }
        );

    },

    async down(queryInterface) {

        await queryInterface.removeColumn(
            'tenants',
            'monthly_collection_target'
        );

    }
};