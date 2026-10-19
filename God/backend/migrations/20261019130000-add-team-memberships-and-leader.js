
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Allow a user to lead a team, whether or not they are an agent.
        await queryInterface.addColumn('teams', 'team_leader_user_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'users',
                key: 'user_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });

        // Connect teams and agents so an agent can join multiple teams.
        await queryInterface.createTable('team_members', {
            team_member_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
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

        // Prevent adding the same agent to the same team twice.
        await queryInterface.addConstraint('team_members', {
            fields: ['team_id', 'agent_id'],
            type: 'unique',
            name: 'unique_team_agent_membership'
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('team_members');

        await queryInterface.removeColumn(
            'teams',
            'team_leader_user_id'
        );
    }
};
