'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('tenants', {

            tenant_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },

            tenant_name: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },

            status: {
                type: Sequelize.ENUM('ACTIVE', 'INACTIVE'),
                allowNull: false,
                defaultValue: 'ACTIVE'
            },

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false
            }

        });

    },

    async down(queryInterface) {

        await queryInterface.dropTable('tenants');

    }
};