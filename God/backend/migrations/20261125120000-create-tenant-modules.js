'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tenant_modules', {
      tenant_module_id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      module_key: { type: Sequelize.STRING(80), allowNull: false },
      enabled: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      enabled_by: { type: Sequelize.INTEGER, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
    });
    await queryInterface.addConstraint('tenant_modules', { fields: ['tenant_id', 'module_key'], type: 'unique', name: 'uq_tenant_modules_tenant_module' });
  },
  async down(queryInterface) { await queryInterface.dropTable('tenant_modules'); }
};
