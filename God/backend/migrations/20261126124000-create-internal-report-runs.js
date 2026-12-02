'use strict';
module.exports = {
  async up(q, S) {
    await q.changeColumn('report_schedules', 'recipient_email', { type: S.STRING(255), allowNull: true });
    await q.createTable('report_runs', {
      report_run_id: { type: S.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: S.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      schedule_id: { type: S.INTEGER, allowNull: true, references: { model: 'report_schedules', key: 'schedule_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      report_name: { type: S.STRING(120), allowNull: false },
      period_start: { type: S.DATE, allowNull: false }, period_end: { type: S.DATE, allowNull: false },
      generated_at: { type: S.DATE, allowNull: false }, payload: { type: S.JSON, allowNull: false },
      createdAt: { type: S.DATE, allowNull: false, defaultValue: S.fn('NOW') }, updatedAt: { type: S.DATE, allowNull: false, defaultValue: S.fn('NOW') }
    });
    await q.addIndex('report_runs', ['tenant_id', 'generated_at'], { name: 'idx_report_runs_tenant_generated' });
  },
  async down(q) {
    await q.dropTable('report_runs');
    await q.changeColumn('report_schedules', 'recipient_email', { type: require('sequelize').DataTypes.STRING(255), allowNull: false });
  }
};
