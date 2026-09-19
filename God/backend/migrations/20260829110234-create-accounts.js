'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('accounts', {

      account_id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },

      // =========================
      // OWNERSHIP / RELATIONSHIPS
      // =========================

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

      portfolio_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'portfolios',
          key: 'portfolio_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },

      // =========================
      // ACCOUNT IDENTIFICATION
      // =========================

      account_number: {
        type: Sequelize.STRING,
        allowNull: true
      },

      cfid: {
        type: Sequelize.STRING,
        allowNull: true
      },

      angaza_id: {
        type: Sequelize.STRING,
        allowNull: true
      },

      randomised_id: {
        type: Sequelize.STRING,
        allowNull: true
      },

      // =========================
      // LOCATION / PRODUCT
      // =========================

      region: {
        type: Sequelize.STRING,
        allowNull: true
      },

      area: {
        type: Sequelize.STRING,
        allowNull: true
      },

      registration_date: {
        type: Sequelize.DATE,
        allowNull: true
      },

      product_name: {
        type: Sequelize.STRING,
        allowNull: true
      },

      // =========================
      // DEBT INFORMATION
      // =========================

      percent_paid_off: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        defaultValue: 0
      },

      days_disabled: {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0
      },

      debt_amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0
      },

      total_paid: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0
      },

      current_balance: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0
      },

      // =========================
      // CUSTOMER INFORMATION
      // =========================

      customer_name: {
        type: Sequelize.STRING,
        allowNull: false
      },

      customer_phone: {
        type: Sequelize.STRING,
        allowNull: true
      },

      secondary_phone: {
        type: Sequelize.STRING,
        allowNull: true
      },

      identification_number: {
        type: Sequelize.STRING,
        allowNull: true
      },

      email: {
        type: Sequelize.STRING,
        allowNull: true
      },

      address: {
        type: Sequelize.STRING,
        allowNull: true
      },

      // =========================
      // ALTERNATE CONTACTS
      // =========================

      alternate_contact_1: {
        type: Sequelize.STRING,
        allowNull: true
      },

      alternate_contact_2: {
        type: Sequelize.STRING,
        allowNull: true
      },

      alternate_contact_3: {
        type: Sequelize.STRING,
        allowNull: true
      },

      alternate_contact_4: {
        type: Sequelize.STRING,
        allowNull: true
      },

      alternate_contact_5: {
        type: Sequelize.STRING,
        allowNull: true
      },

      // =========================
      // COLLECTION INFORMATION
      // =========================

      assigned_agent_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'agents',
          key: 'agent_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },

      collection_status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'NO_STATUS'
      },

      next_action_date: {
        type: Sequelize.DATE,
        allowNull: true
      },

      // =========================
      // TIMESTAMPS
      // =========================

      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },

      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal(
          'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
        )
      }

    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('accounts');
  }
};