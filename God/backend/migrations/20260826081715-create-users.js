'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('users', {

            user_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            email: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },

            password: {
                type: Sequelize.STRING,
                allowNull: false
            },

            role: {
                type: Sequelize.ENUM(
                    'SUPER_ADMIN',
                    'TENANT_ADMIN',
                    'MANAGER',
                    'AGENT',
                    'FINANCE_OFFICER'
                ),
                allowNull: false
            },

            tenant_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },

            status: {
                type: Sequelize.ENUM(
                    'ACTIVE',
                    'INACTIVE'
                ),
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

        await queryInterface.dropTable('users');

    }
};