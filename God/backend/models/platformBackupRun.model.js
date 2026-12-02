'use strict';
module.exports = (sequelize, DataTypes) => sequelize.define('PlatformBackupRun', {
  backup_run_id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  status: { type: DataTypes.ENUM('RUNNING', 'SUCCEEDED', 'FAILED'), allowNull: false },
  file_name: { type: DataTypes.STRING(255), allowNull: true },
  file_size_bytes: { type: DataTypes.BIGINT, allowNull: true },
  started_at: { type: DataTypes.DATE, allowNull: false },
  completed_at: { type: DataTypes.DATE, allowNull: true },
  error_message: { type: DataTypes.STRING(500), allowNull: true },
  initiated_by: { type: DataTypes.INTEGER, allowNull: true }
}, { tableName: 'platform_backup_runs', timestamps: true, indexes: [{ fields: ['status', 'started_at'] }] });
