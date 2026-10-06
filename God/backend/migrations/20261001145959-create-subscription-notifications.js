'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('subscription_notifications', {
            notification_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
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

            subscription_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'subscriptions',
                    key: 'subscription_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },

            type: {
                type: Sequelize.ENUM(
                    'EXPIRING',
                    'EXPIRED',
                    'PAYMENT',
                    'RENEWAL',
                    'PAYMENT_FAILED'
                ),
                allowNull: false
            },

            title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },

            message: {
                type: Sequelize.TEXT,
                allowNull: false
            },

            is_read: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },

            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },

            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal(
                    'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
                )
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('subscription_notifications');
    }
};