'use strict';

module.exports = {

    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('payments', {

            payment_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            account_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'accounts',
                    key: 'account_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            amount: {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: false
            },

            payment_date: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            },

            payment_method: {
                type: Sequelize.ENUM(
                    'MPESA',
                    'BANK',
                    'CASH',
                    'CARD',
                    'OTHER'
                ),
                allowNull: false
            },

            transaction_reference: {
                type: Sequelize.STRING(100),
                allowNull: true
            },

            recorded_by: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'user_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },

            notes: {
                type: Sequelize.TEXT,
                allowNull: true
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

    async down(queryInterface) {

        await queryInterface.dropTable('payments');

    }

};