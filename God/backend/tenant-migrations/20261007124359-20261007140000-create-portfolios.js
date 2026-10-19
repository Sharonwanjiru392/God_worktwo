'use strict';

module.exports = {

    up: async (queryInterface, Sequelize) => {

        await queryInterface.createTable('portfolios', {

            portfolio_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            client_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'clients',
                    key: 'client_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            portfolio_name: {
                type: Sequelize.STRING,
                allowNull: false
            },

            status: {
                type: Sequelize.ENUM(
                    'DRAFT',
                    'UPLOADED',
                    'ONGOING',
                    'COMPLETED',
                    'CLOSED'
                ),
                allowNull: false,
                defaultValue: 'DRAFT'
            },

            file_name: {
                type: Sequelize.STRING,
                allowNull: true
            },

            total_accounts: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },

            total_balance: {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: false,
                defaultValue: 0.00
            },

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            }

        });

    },

    down: async (queryInterface) => {

        await queryInterface.dropTable('portfolios');

    }

};