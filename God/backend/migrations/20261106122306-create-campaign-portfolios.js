'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('campaign_portfolios', {
            campaign_portfolio_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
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

            portfolio_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'portfolios',
                    key: 'portfolio_id'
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
        });

        await queryInterface.addIndex(
            'campaign_portfolios',
            ['campaign_id', 'portfolio_id'],
            {
                unique: true,
                name: 'unique_campaign_portfolio'
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable('campaign_portfolios');
    }
};