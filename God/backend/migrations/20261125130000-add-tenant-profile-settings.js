'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = {
      business_registration_number: { type: Sequelize.STRING, allowNull: true },
      business_address: { type: Sequelize.TEXT, allowNull: true },
      official_email: { type: Sequelize.STRING, allowNull: true },
      contact_phone: { type: Sequelize.STRING, allowNull: true },
      website: { type: Sequelize.STRING, allowNull: true },
      logo_url: { type: Sequelize.STRING, allowNull: true },
      default_language: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'en' },
      timezone: { type: Sequelize.STRING(64), allowNull: false, defaultValue: 'Africa/Nairobi' },
      date_format: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'DD/MM/YYYY' },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'KES' }
    };
    for (const [name, definition] of Object.entries(columns)) await queryInterface.addColumn('tenants', name, definition);
  },
  async down(queryInterface) {
    for (const name of ['currency','date_format','timezone','default_language','logo_url','website','contact_phone','official_email','business_address','business_registration_number']) await queryInterface.removeColumn('tenants', name);
  }
};
