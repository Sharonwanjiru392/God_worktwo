'use strict';

module.exports = (sequelize, DataTypes) => sequelize.define('AgentTask', {
  task_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  assigned_agent_id: { type: DataTypes.INTEGER, allowNull: false },
  account_id: { type: DataTypes.INTEGER, allowNull: true },
  title: { type: DataTypes.STRING(180), allowNull: false },
  task_type: { type: DataTypes.ENUM('FOLLOW_UP_CALL','PTP_DUE','BROKEN_PROMISE','HIGH_PRIORITY','CALLBACK','OTHER'), allowNull: false, defaultValue: 'OTHER' },
  priority: { type: DataTypes.ENUM('LOW','MEDIUM','HIGH','URGENT'), allowNull: false, defaultValue: 'MEDIUM' },
  due_at: { type: DataTypes.DATE, allowNull: true },
  status: { type: DataTypes.ENUM('PENDING','COMPLETED','CANCELLED'), allowNull: false, defaultValue: 'PENDING' },
  completed_at: { type: DataTypes.DATE, allowNull: true },
  completion_note: { type: DataTypes.TEXT, allowNull: true },
  created_by: { type: DataTypes.INTEGER, allowNull: true }
}, {
  tableName: 'agent_tasks',
  timestamps: true,
  indexes: [{ fields: ['tenant_id','assigned_agent_id','status','due_at'] }]
});
