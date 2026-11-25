
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('accounts', 'team_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'teams',
                key: 'team_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });

        await queryInterface.addIndex(
            'accounts',
            ['team_id'],
            {
                name: 'idx_accounts_team_id'
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.removeIndex(
            'accounts',
            'idx_accounts_team_id'
        );

        await queryInterface.removeColumn('accounts', 'team_id');
    }
};
