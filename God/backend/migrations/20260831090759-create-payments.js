'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('payments', {

            payment_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            tenant_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'tenants',
                    key: 'tenant_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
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
                defaultValue: Sequelize.NOW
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
                defaultValue: Sequelize.NOW
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW
            }

        });

        // Prevent duplicate transaction references
        await queryInterface.addIndex(
            'payments',
            ['tenant_id', 'transaction_reference'],
            {
                unique: true,
                name: 'payments_tenant_transaction_reference_unique'
            }
        );

        // Make account payment searches faster
        await queryInterface.addIndex(
            'payments',
            ['account_id'],
            {
                name: 'payments_account_id_index'
            }
        );

        // Make tenant payment searches faster
        await queryInterface.addIndex(
            'payments',
            ['tenant_id'],
            {
                name: 'payments_tenant_id_index'
            }
        );
    },

    async down(queryInterface, Sequelize) {

        await queryInterface.dropTable('payments');
    }
};