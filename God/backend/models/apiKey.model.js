'use strict';
module.exports = (sequelize, DataTypes) => sequelize.define('ApiKey', {
  api_key_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(100), allowNull: false },
  key_prefix: { type: DataTypes.STRING(24), allowNull: false, unique: true },
  key_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  scopes: { type: DataTypes.JSON, allowNull: false },
  expires_at: { type: DataTypes.DATE, allowNull: true },
  revoked_at: { type: DataTypes.DATE, allowNull: true },
  last_used_at: { type: DataTypes.DATE, allowNull: true },
  created_by: { type: DataTypes.INTEGER, allowNull: true }
}, { tableName: 'api_keys', timestamps: true, indexes: [{ fields: ['tenant_id', 'revoked_at'] }] });
