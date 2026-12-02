'use strict';
module.exports = (sequelize, DataTypes) => sequelize.define('ReportRun', {
  report_run_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  schedule_id: { type: DataTypes.INTEGER, allowNull: true },
  report_name: { type: DataTypes.STRING(120), allowNull: false },
  period_start: { type: DataTypes.DATE, allowNull: false },
  period_end: { type: DataTypes.DATE, allowNull: false },
  generated_at: { type: DataTypes.DATE, allowNull: false },
  payload: { type: DataTypes.JSON, allowNull: false }
}, { tableName: 'report_runs', timestamps: true, indexes: [{ fields: ['tenant_id', 'generated_at'] }] });
