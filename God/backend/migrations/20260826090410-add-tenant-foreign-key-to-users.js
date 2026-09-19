'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.addConstraint('users', {
            fields: ['tenant_id'],
            type: 'foreign key',
            name: 'fk_users_tenant_id',
            references: {
                table: 'tenants',
                field: 'tenant_id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        });

    },

    async down(queryInterface) {

        await queryInterface.removeConstraint(
            'users',
            'fk_users_tenant_id'
        );

    }
};