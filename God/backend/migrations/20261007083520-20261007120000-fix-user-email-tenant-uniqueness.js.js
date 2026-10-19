'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Get the existing indexes on the users table
    const indexes = await queryInterface.showIndex('users');

    // Find the UNIQUE index currently used for email
    const emailIndex = indexes.find(
      (index) =>
        index.unique &&
        index.fields.length === 1 &&
        index.fields[0].attribute === 'email'
    );

    // Remove the old global email uniqueness
    if (emailIndex) {
      await queryInterface.removeIndex(
        'users',
        emailIndex.name
      );
    }

    // Add tenant + email uniqueness
    await queryInterface.addIndex(
      'users',
      ['tenant_id', 'email'],
      {
        unique: true,
        name: 'users_tenant_id_email_unique'
      }
    );
  },

  async down(queryInterface, Sequelize) {
    // Remove tenant + email uniqueness
    await queryInterface.removeIndex(
      'users',
      'users_tenant_id_email_unique'
    );

    // Restore global email uniqueness
    await queryInterface.addIndex(
      'users',
      ['email'],
      {
        unique: true,
        name: 'users_email_unique'
      }
    );
  }
};