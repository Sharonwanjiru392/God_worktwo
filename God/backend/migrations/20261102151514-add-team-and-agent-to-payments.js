'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {

    async up(queryInterface, Sequelize) {

        await queryInterface.addColumn('payments', 'team_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'teams',
                key: 'team_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });

        await queryInterface.addColumn('payments', 'agent_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'agents',
                key: 'agent_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });

    },

    async down(queryInterface) {

        await queryInterface.removeColumn('payments', 'agent_id');
        await queryInterface.removeColumn('payments', 'team_id');

    }

};