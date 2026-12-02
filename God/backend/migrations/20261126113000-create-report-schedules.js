'use strict';
module.exports = {
  async up(q, S) {
    await q.createTable('report_schedules', {
      schedule_id: { type:S.INTEGER, autoIncrement:true, primaryKey:true, allowNull:false },
      tenant_id: { type:S.INTEGER, allowNull:false, references:{model:'tenants',key:'tenant_id'}, onUpdate:'CASCADE', onDelete:'CASCADE' },
      recipient_email: { type:S.STRING(255), allowNull:false },
      frequency: { type:S.ENUM('DAILY','WEEKLY','MONTHLY'), allowNull:false },
      schedule_time: { type:S.STRING(5), allowNull:false, defaultValue:'08:00' },
      enabled: { type:S.BOOLEAN, allowNull:false, defaultValue:false },
      next_run_at: { type:S.DATE, allowNull:false }, last_run_at: { type:S.DATE, allowNull:true },
      last_error: { type:S.STRING(500), allowNull:true },
      createdAt: { type:S.DATE, allowNull:false, defaultValue:S.fn('NOW') }, updatedAt: { type:S.DATE, allowNull:false, defaultValue:S.fn('NOW') }
    });
    await q.addIndex('report_schedules',['tenant_id','enabled','next_run_at'],{name:'idx_report_schedule_due'});
  }, async down(q) { await q.dropTable('report_schedules'); }
};
