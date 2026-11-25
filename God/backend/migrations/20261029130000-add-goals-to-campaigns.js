
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('campaigns', 'priority', {
            type: Sequelize.ENUM('LOW', 'MEDIUM', 'HIGH'),
            allowNull: false,
            defaultValue: 'MEDIUM'
        });

        await queryInterface.addColumn('campaigns', 'recovery_goal', {
            type: Sequelize.DECIMAL(15, 2),
            allowNull: true,
            defaultValue: 0
        });

        await queryInterface.addColumn('campaigns', 'contact_goal', {
            type: Sequelize.INTEGER,
            allowNull: true,
            defaultValue: 0
        });

        await queryInterface.addColumn('campaigns', 'promise_to_pay_goal', {
            type: Sequelize.INTEGER,
            allowNull: true,
            defaultValue: 0
        });

        await queryInterface.addColumn('campaigns', 'collection_rate_goal', {
            type: Sequelize.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: 0
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('campaigns', 'collection_rate_goal');
        await queryInterface.removeColumn('campaigns', 'promise_to_pay_goal');
        await queryInterface.removeColumn('campaigns', 'contact_goal');
        await queryInterface.removeColumn('campaigns', 'recovery_goal');
        await queryInterface.removeColumn('campaigns', 'priority');
    }
};
