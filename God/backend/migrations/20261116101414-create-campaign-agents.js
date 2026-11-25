
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      await queryInterface.createTable('campaign_agents', {
        campaign_agent_id: {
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

        agent_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'agents',
            key: 'agent_id'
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
        'campaign_agents',
        ['campaign_id', 'agent_id'],
        {
          unique: true,
          name: 'uq_campaign_agents_campaign_agent',
          transaction
        }
      );

      await queryInterface.addIndex(
        'campaign_agents',
        ['tenant_id'],
        {
          name: 'idx_campaign_agents_tenant',
          transaction
        }
      );

      await queryInterface.addIndex(
        'campaign_agents',
        ['agent_id'],
        {
          name: 'idx_campaign_agents_agent',
          transaction
        }
      );

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('campaign_agents');
  }
};
