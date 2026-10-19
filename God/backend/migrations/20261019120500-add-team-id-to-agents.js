
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('agents', 'team_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'teams',
                key: 'team_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('agents', 'team_id');
    }
};
