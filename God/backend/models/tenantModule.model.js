module.exports = (sequelize, DataTypes) => sequelize.define('TenantModule', {
  tenant_module_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  module_key: { type: DataTypes.STRING(80), allowNull: false },
  enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  enabled_by: { type: DataTypes.INTEGER, allowNull: true }
}, {
  tableName: 'tenant_modules',
  timestamps: true,
  indexes: [{ unique: true, fields: ['tenant_id', 'module_key'] }]
});
