'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (tables.includes('agent_tasks')) return;
    await queryInterface.createTable('agent_tasks', {
      task_id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      assigned_agent_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: 'agents', key: 'agent_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      account_id: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'accounts', key: 'account_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      title: { type: Sequelize.STRING(180), allowNull: false },
      task_type: { type: Sequelize.ENUM('FOLLOW_UP_CALL','PTP_DUE','BROKEN_PROMISE','HIGH_PRIORITY','CALLBACK','OTHER'), allowNull: false, defaultValue: 'OTHER' },
      priority: { type: Sequelize.ENUM('LOW','MEDIUM','HIGH','URGENT'), allowNull: false, defaultValue: 'MEDIUM' },
      due_at: { type: Sequelize.DATE, allowNull: true },
      status: { type: Sequelize.ENUM('PENDING','COMPLETED','CANCELLED'), allowNull: false, defaultValue: 'PENDING' },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      completion_note: { type: Sequelize.TEXT, allowNull: true },
      created_by: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'users', key: 'user_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await queryInterface.addIndex('agent_tasks', ['tenant_id','assigned_agent_id','status','due_at'], { name: 'idx_agent_tasks_tenant_agent_status_due' });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('agent_tasks');
  }
};
