
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('campaign_teams', {
            campaign_team_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },

            tenant_id: {
                type: Sequelize.INTEGER,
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

        await queryInterface.addConstraint('campaign_teams', {
            fields: ['campaign_id', 'team_id'],
            type: 'unique',
            name: 'unique_campaign_team_assignment'
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('campaign_teams');
    }
};
