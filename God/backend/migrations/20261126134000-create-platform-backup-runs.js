'use strict';
const values = [
  ['database_backups_enabled', 'false', 'Enable scheduled database backups to the current user’s protected local application data folder.'],
  ['database_backup_time', '02:00', 'Daily database backup time in the platform time zone.'],
  ['database_backup_retention_days', '30', 'Number of days to retain compressed database backups.'],
  ['database_backup_last_local_date', '', 'Internal date marker preventing duplicate scheduled backups.']
];
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    if (!tables.includes('platform_backup_runs')) await queryInterface.createTable('platform_backup_runs', {
      backup_run_id: { type: Sequelize.BIGINT, autoIncrement: true, primaryKey: true, allowNull: false },
      status: { type: Sequelize.ENUM('RUNNING', 'SUCCEEDED', 'FAILED'), allowNull: false },
      file_name: { type: Sequelize.STRING(255), allowNull: true },
      file_size_bytes: { type: Sequelize.BIGINT, allowNull: true },
      started_at: { type: Sequelize.DATE, allowNull: false },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      error_message: { type: Sequelize.STRING(500), allowNull: true },
      initiated_by: { type: Sequelize.INTEGER, allowNull: true, references: { model: 'users', key: 'user_id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await queryInterface.addIndex('platform_backup_runs', ['status', 'started_at'], { name: 'idx_platform_backup_runs_status_started' }).catch(() => {});
    const [existing] = await queryInterface.sequelize.query('SELECT setting_key FROM platform_settings');
    const known = new Set(existing.map((row) => row.setting_key));
    const now = new Date();
    const rows = values.filter(([key]) => !known.has(key)).map(([setting_key, setting_value, description]) => ({ setting_key, setting_value, description, created_at: now, updated_at: now }));
    if (rows.length) await queryInterface.bulkInsert('platform_settings', rows);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('platform_backup_runs');
    await queryInterface.bulkDelete('platform_settings', { setting_key: { [require('sequelize').Op.in]: values.map(([key]) => key) } });
  }
};
