'use strict';
module.exports = (sequelize, DataTypes) => sequelize.define('ReportDefinition', {
  report_definition_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(100), allowNull: false },
  source: { type: DataTypes.STRING(40), allowNull: false },
  columns: { type: DataTypes.JSON, allowNull: false },
  start_date: { type: DataTypes.DATEONLY, allowNull: true },
  end_date: { type: DataTypes.DATEONLY, allowNull: true },
  created_by: { type: DataTypes.INTEGER, allowNull: true },
  updated_by: { type: DataTypes.INTEGER, allowNull: true }
}, { tableName: 'report_definitions', timestamps: true, indexes: [{ unique: true, fields: ['tenant_id', 'name'] }] });
