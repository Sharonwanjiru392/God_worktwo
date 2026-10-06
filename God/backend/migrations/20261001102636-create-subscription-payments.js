'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('subscription_payments', {
      payment_id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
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

      amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false
      },

      currency: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'KES'
      },

      payment_method: {
        type: Sequelize.ENUM(
          'MPESA',
          'BANK_TRANSFER',
          'CARD',
          'CASH',
          'CHEQUE',
          'OTHER'
        ),
        allowNull: false
      },

      transaction_reference: {
        type: Sequelize.STRING(255),
        allowNull: true
      },

      payment_date: {
        type: Sequelize.DATE,
        allowNull: false
      },

      status: {
        type: Sequelize.ENUM(
          'PENDING',
          'COMPLETED',
          'FAILED',
          'REFUNDED'
        ),
        allowNull: false,
        defaultValue: 'PENDING'
      },

      notes: {
        type: Sequelize.TEXT,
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
    await queryInterface.dropTable('subscription_payments');
  }
};