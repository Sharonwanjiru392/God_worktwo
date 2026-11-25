
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('portfolio_teams', {
            portfolio_team_id: {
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

            team_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'teams',
                    key: 'team_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        await queryInterface.addConstraint('portfolio_teams', {
            fields: ['portfolio_id', 'team_id'],
            type: 'unique',
            name: 'unique_portfolio_team'
        });

        await queryInterface.addIndex(
            'portfolio_teams',
            ['tenant_id'],
            { name: 'idx_portfolio_teams_tenant' }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable('portfolio_teams');
    }
};