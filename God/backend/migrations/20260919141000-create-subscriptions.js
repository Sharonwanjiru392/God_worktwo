'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('subscriptions', {
            subscription_id: {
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
                onDelete: 'CASCADE'
            },

            plan: {
                type: Sequelize.ENUM(
                    'TRIAL',
                    'MONTHLY',
                    'YEARLY'
                ),
                allowNull: false,
                defaultValue: 'TRIAL'
            },

            status: {
                type: Sequelize.ENUM(
                    'TRIAL',
                    'ACTIVE',
                    'EXPIRED',
                    'SUSPENDED',
                    'CANCELLED'
                ),
                allowNull: false,
                defaultValue: 'TRIAL'
            },

            start_date: {
                type: Sequelize.DATE,
                allowNull: false
            },

            end_date: {
                type: Sequelize.DATE,
                allowNull: false
            },

            amount: {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: false,
                defaultValue: 0
            },

            currency: {
                type: Sequelize.STRING(10),
                allowNull: false,
                defaultValue: 'KES'
            },

            payment_status: {
                type: Sequelize.ENUM(
                    'PENDING',
                    'PAID',
                    'FAILED',
                    'REFUNDED'
                ),
                allowNull: false,
                defaultValue: 'PENDING'
            },

            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            },

            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('subscriptions');
    }
};