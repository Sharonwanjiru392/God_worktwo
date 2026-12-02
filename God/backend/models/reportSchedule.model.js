'use strict';
module.exports = (sequelize, DataTypes) => sequelize.define('ReportSchedule', {
  schedule_id: { type:DataTypes.INTEGER, primaryKey:true, autoIncrement:true },
  tenant_id: { type:DataTypes.INTEGER, allowNull:false },
  recipient_email: { type:DataTypes.STRING(255), allowNull:true },
  frequency: { type:DataTypes.ENUM('DAILY','WEEKLY','MONTHLY'), allowNull:false },
  schedule_time: { type:DataTypes.STRING(5), allowNull:false, defaultValue:'08:00' },
  enabled: { type:DataTypes.BOOLEAN, allowNull:false, defaultValue:false },
  next_run_at: { type:DataTypes.DATE, allowNull:false },
  last_run_at: { type:DataTypes.DATE, allowNull:true },
  last_error: { type:DataTypes.STRING(500), allowNull:true }
}, { tableName:'report_schedules', timestamps:true, indexes:[{fields:['tenant_id','enabled','next_run_at']}] });
