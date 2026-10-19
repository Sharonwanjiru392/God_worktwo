
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('team_managers', {
            team_manager_id: {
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

            user_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'user_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false
            }
        });

        await queryInterface.addConstraint('team_managers', {
            fields: ['team_id', 'user_id'],
            type: 'unique',
            name: 'unique_team_manager_assignment'
        });

        await queryInterface.addIndex(
            'team_managers',
            ['team_id'],
            { name: 'idx_team_managers_team_id' }
        );

        await queryInterface.addIndex(
            'team_managers',
            ['user_id'],
            { name: 'idx_team_managers_user_id' }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable('team_managers');
    }
};
