'use strict';
const values = [
  ['platform_logo_url', '', 'Platform logo URL or application asset path.'],
  ['platform_business_address', '', 'CollectPro platform business address.'],
  ['platform_contact_email', '', 'CollectPro platform contact email address.'],
  ['platform_contact_phone', '', 'CollectPro platform contact phone number.']
];

module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query('SELECT setting_key FROM platform_settings');
    const keys = new Set(existing.map((row) => row.setting_key));
    const now = new Date();
    const rows = values.filter(([key]) => !keys.has(key)).map(([setting_key, setting_value, description]) => ({
      setting_key, setting_value, description, created_at: now, updated_at: now
    }));
    if (rows.length) await queryInterface.bulkInsert('platform_settings', rows);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('platform_settings', {
      setting_key: { [require('sequelize').Op.in]: values.map(([key]) => key) }
    });
  }
};
