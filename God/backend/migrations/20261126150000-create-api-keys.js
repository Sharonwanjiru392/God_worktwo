'use strict';
module.exports = {
  async up(q, S) {
    const tables = await q.showAllTables();
    if (tables.includes('api_keys')) return;
    await q.createTable('api_keys', {
      api_key_id: { type: S.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: S.INTEGER, allowNull: false, references: { model: 'tenants', key: 'tenant_id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      name: { type: S.STRING(100), allowNull: false }, key_prefix: { type: S.STRING(24), allowNull: false, unique: true }, key_hash: { type: S.STRING(64), allowNull: false, unique: true },
      scopes: { type: S.JSON, allowNull: false }, expires_at: { type: S.DATE, allowNull: true }, revoked_at: { type: S.DATE, allowNull: true }, last_used_at: { type: S.DATE, allowNull: true },
      created_by: { type: S.INTEGER, allowNull: true, references: { model: 'users', key: 'user_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      createdAt: { type: S.DATE, allowNull: false }, updatedAt: { type: S.DATE, allowNull: false }
    });
    await q.addIndex('api_keys', ['tenant_id', 'revoked_at'], { name: 'idx_api_keys_tenant_revoked' });
  },
  async down(q) { await q.dropTable('api_keys'); }
};
