'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
    async up(queryInterface, Sequelize) {

        const password = await bcrypt.hash('SuperAdmin@12345', 12);

        await queryInterface.bulkInsert('users', [
            {
                email: 'business@identitycontactcenter.com',
                password: password,
                role: 'SUPER_ADMIN',
                tenant_id: null,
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
                email: 'superadmin@system.com'
            }
        );
    }
};
//The Super Admin belongs to the entire system, not to ABC Collections or any other individual tenant.
