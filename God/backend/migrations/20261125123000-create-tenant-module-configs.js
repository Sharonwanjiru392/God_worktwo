'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tenant_module_configs', {
      tenant_module_config_id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      module_key: { type: Sequelize.STRING(80), allowNull: false },
      config_encrypted: { type: Sequelize.TEXT, allowNull: false },
      connection_status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'NOT_TESTED' },
      last_tested_at: { type: Sequelize.DATE, allowNull: true },
      updated_by: { type: Sequelize.INTEGER, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
    });
    await queryInterface.addConstraint('tenant_module_configs', { fields: ['tenant_id', 'module_key'], type: 'unique', name: 'uq_tenant_module_configs_tenant_module' });
  },
  async down(queryInterface) { await queryInterface.dropTable('tenant_module_configs'); }
};
