'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (tables.includes('report_definitions')) return;
    await queryInterface.createTable('report_definitions', {
      report_definition_id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      name: { type: Sequelize.STRING(100), allowNull: false },
      source: { type: Sequelize.STRING(40), allowNull: false },
      columns: { type: Sequelize.JSON, allowNull: false },
      start_date: { type: Sequelize.DATEONLY, allowNull: true },
      end_date: { type: Sequelize.DATEONLY, allowNull: true },
      created_by: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'users', key: 'user_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'users', key: 'user_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await queryInterface.addIndex('report_definitions', ['tenant_id', 'name'], { unique: true, name: 'idx_report_definitions_tenant_name' });
  },
  async down(queryInterface) { await queryInterface.dropTable('report_definitions'); }
};
