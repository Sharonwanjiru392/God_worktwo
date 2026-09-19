'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {

  async up(queryInterface, Sequelize) {

    await queryInterface.createTable('portfolios', {

      portfolio_id: {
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
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },

      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }

    });

  },

  async down(queryInterface, Sequelize) {

    await queryInterface.dropTable('portfolios');

  }

};