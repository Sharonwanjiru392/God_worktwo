module.exports = (sequelize, DataTypes) => sequelize.define('TenantModuleConfig', {
  tenant_module_config_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  module_key: { type: DataTypes.STRING(80), allowNull: false },
  config_encrypted: { type: DataTypes.TEXT, allowNull: false },
  connection_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'NOT_TESTED' },
  last_tested_at: { type: DataTypes.DATE, allowNull: true },
  updated_by: { type: DataTypes.INTEGER, allowNull: true }
}, {
  tableName: 'tenant_module_configs',
  timestamps: true,
  indexes: [{ unique: true, fields: ['tenant_id', 'module_key'] }]
});
