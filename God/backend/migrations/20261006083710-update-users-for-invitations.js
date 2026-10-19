'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        // Add PENDING to the users status enum
        await queryInterface.sequelize.query(`
            ALTER TABLE users
            MODIFY COLUMN status
            ENUM('PENDING', 'ACTIVE', 'INACTIVE')
            NOT NULL
            DEFAULT 'PENDING';
        `);

        // Add invitation token
        await queryInterface.addColumn('users', 'invitation_token', {
            type: Sequelize.STRING,
            allowNull: true
        });

        // Add invitation expiry
        await queryInterface.addColumn('users', 'invitation_expires_at', {
            type: Sequelize.DATE,
            allowNull: true
        });
    },

    async down(queryInterface, Sequelize) {

        // Remove invitation expiry
        await queryInterface.removeColumn(
            'users',
            'invitation_expires_at'
        );

        // Remove invitation token
        await queryInterface.removeColumn(
            'users',
            'invitation_token'
        );

        // Restore original status enum
        await queryInterface.sequelize.query(`
            ALTER TABLE users
            MODIFY COLUMN status
            ENUM('ACTIVE', 'INACTIVE')
            NOT NULL
            DEFAULT 'ACTIVE';
        `);
    }
};