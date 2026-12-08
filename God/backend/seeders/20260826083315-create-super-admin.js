'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
    async up(queryInterface, Sequelize) {

        const password = await bcrypt.hash('Admin@12345', 12);

        // Create tenant
        await queryInterface.bulkInsert('tenants', [
            {
                tenant_name: 'ABC Collections',
                status: 'ACTIVE',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ]);

        // Get the tenant we just created
        const [tenants] = await queryInterface.sequelize.query(
            `SELECT tenant_id FROM tenants WHERE tenant_name = 'ABC Collections' LIMIT 1`
        );

        const tenantId = tenants[0].tenant_id;

        // Create tenant admin
        await queryInterface.bulkInsert('users', [
            {
                email: 'business@identitycontactcenter.com',
                password: password,
                role: 'TENANT_ADMIN',
                tenant_id: tenantId,
                status: 'ACTIVE',
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ]);
    },

    async down(queryInterface, Sequelize) {

        await queryInterface.bulkDelete(
            'users',
            {
                email: 'business@identitycontactcenter.com'
            }
        );

        await queryInterface.bulkDelete(
            'tenants',
            {
                tenant_name: 'ABC Collections'
            }
        );
    }
};