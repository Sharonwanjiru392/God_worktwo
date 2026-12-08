'use strict';

module.exports = {
    async up(queryInterface) {
        const [references] = await queryInterface.sequelize.query(
            `SELECT CONSTRAINT_NAME
             FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'team_managers'
               AND COLUMN_NAME = 'team_id'
               AND REFERENCED_TABLE_NAME = 'teams'`
        );

        if (references.length === 0) {
            await queryInterface.addConstraint('team_managers', {
                fields: ['team_id'],
                type: 'foreign key',
                name: 'fk_team_managers_team_id',
                references: { table: 'teams', field: 'team_id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            });
        }
    },

    async down(queryInterface) {
        const [references] = await queryInterface.sequelize.query(
            `SELECT CONSTRAINT_NAME
             FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'team_managers'
               AND CONSTRAINT_NAME = 'fk_team_managers_team_id'`
        );

        if (references.length > 0) {
            await queryInterface.removeConstraint('team_managers', 'fk_team_managers_team_id');
        }
    }
};
