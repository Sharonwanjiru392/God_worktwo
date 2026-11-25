
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      await queryInterface.createTable('campaign_accounts', {
        campaign_account_id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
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

        campaign_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'campaigns',
            key: 'campaign_id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },

        account_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'accounts',
            key: 'account_id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },

        assigned_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },

        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },

        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        }
      }, { transaction });

      await queryInterface.addIndex(
        'campaign_accounts',
        ['campaign_id', 'account_id'],
        {
          unique: true,
          name: 'uq_campaign_accounts_campaign_account',
          transaction
        }
      );

      await queryInterface.addIndex(
        'campaign_accounts',
        ['tenant_id'],
        {
          name: 'idx_campaign_accounts_tenant',
          transaction
        }
      );

      await queryInterface.addIndex(
        'campaign_accounts',
        ['account_id'],
        {
          name: 'idx_campaign_accounts_account',
          transaction
        }
      );

      // Preserve existing single-campaign account assignments.
      await queryInterface.sequelize.query(`
        INSERT INTO campaign_accounts
          (tenant_id, campaign_id, account_id, assigned_at, created_at, updated_at)
        SELECT
          tenant_id,
          campaign_id,
          account_id,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        FROM accounts
        WHERE campaign_id IS NOT NULL
      `, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('campaign_accounts');
  }
};
