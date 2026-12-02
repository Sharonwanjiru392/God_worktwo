'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createGzip } = require('node:zlib');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const cron = require('node-cron');
const { Op, QueryTypes } = require('sequelize');
const { sequelize, PlatformSetting, PlatformBackupRun } = require('../modules');

let running = false;
const getBackupDirectory = () => process.env.PLATFORM_BACKUP_DIR || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'CollectPro', 'Backups');
const settingValue = async (key, fallback) => (await PlatformSetting.findOne({ where: { setting_key: key } }))?.setting_value ?? fallback;
const quoteIdentifier = (value) => sequelize.getQueryInterface().quoteIdentifier(value);
const quoteTable = (value) => sequelize.getQueryInterface().quoteTable(value);
const sqlValue = (value, generator) => {
  if (value === null || value === undefined) return 'NULL';
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (value instanceof Date) return generator.escape(value);
  if (typeof value === 'object') return generator.escape(JSON.stringify(value));
  return generator.escape(value);
};

async function* databaseSql(transaction) {
  const generator = sequelize.getQueryInterface().queryGenerator;
  yield '-- CollectPro logical database backup\nSET FOREIGN_KEY_CHECKS=0;\n';
  const tableRows = await sequelize.query('SHOW FULL TABLES', { type: QueryTypes.SELECT, transaction });
  for (const item of tableRows) {
    const [tableName, tableType] = Object.values(item);
    if (tableType !== 'BASE TABLE') continue;
    const quoted = quoteTable(tableName);
    const definitionRows = await sequelize.query(`SHOW CREATE TABLE ${quoted}`, { type: QueryTypes.SELECT, transaction });
    const definition = Object.values(definitionRows[0] || {})[1];
    if (!definition) throw new Error(`Could not read table definition for ${tableName}.`);
    yield `\n-- Table ${tableName}\n${definition};\n`;
    const rows = await sequelize.query(`SELECT * FROM ${quoted}`, { type: QueryTypes.SELECT, raw: true, transaction });
    if (!rows.length) continue;
    const columns = Object.keys(rows[0]);
    const columnSql = columns.map((column) => quoteIdentifier(column)).join(', ');
    for (let start = 0; start < rows.length; start += 200) {
      const values = rows.slice(start, start + 200).map((row) => `(${columns.map((column) => sqlValue(row[column], generator)).join(', ')})`).join(',\n');
      yield `INSERT INTO ${quoted} (${columnSql}) VALUES\n${values};\n`;
    }
  }
  yield '\nSET FOREIGN_KEY_CHECKS=1;\n';
}

async function pruneOldBackups(directory, retentionDays) {
  const entries = await fs.promises.readdir(directory, { withFileTypes: true });
  const cutoff = Date.now() - retentionDays * 86400000;
  for (const entry of entries) {
    if (!entry.isFile() || !/^collectpro-db-\d{8}T\d{6}Z-\d+\.sql\.gz$/.test(entry.name)) continue;
    const filePath = path.join(directory, entry.name);
    const stat = await fs.promises.stat(filePath);
    if (stat.mtimeMs < cutoff) await fs.promises.unlink(filePath);
  }
}

async function runPlatformBackup({ initiatedBy = null } = {}) {
  if (running) throw new Error('A platform database backup is already running.');
  running = true;
  const startedAt = new Date();
  let run = null;
  let tempPath = null;
  let transaction = null;
  try {
    run = await PlatformBackupRun.create({ status: 'RUNNING', started_at: startedAt, initiated_by: initiatedBy });
    await sequelize.authenticate();
    transaction = await sequelize.transaction({ isolationLevel: 'REPEATABLE READ', readOnly: true });
    const directory = path.resolve(getBackupDirectory());
    await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
    const stamp = startedAt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const fileName = `collectpro-db-${stamp}-${run.backup_run_id}.sql.gz`;
    const finalPath = path.join(directory, fileName);
    tempPath = `${finalPath}.partial`;
    const output = fs.createWriteStream(tempPath, { flags: 'wx', mode: 0o600 });
    await pipeline(Readable.from(databaseSql(transaction)), createGzip({ level: 9 }), output);
    await transaction.commit();
    transaction = null;
    await fs.promises.rename(tempPath, finalPath);
    tempPath = null;
    const stat = await fs.promises.stat(finalPath);
    const retentionDays = Math.max(1, Math.min(3650, Number(await settingValue('database_backup_retention_days', '30')) || 30));
    await pruneOldBackups(directory, retentionDays);
    await run.update({ status: 'SUCCEEDED', file_name: fileName, file_size_bytes: stat.size, completed_at: new Date(), error_message: null });
    return run;
  } catch (error) {
    if (transaction) await transaction.rollback().catch(() => {});
    if (tempPath) await fs.promises.rm(tempPath, { force: true }).catch(() => {});
    if (run) await run.update({ status: 'FAILED', completed_at: new Date(), error_message: String(error.message || 'Database backup failed').slice(0, 500) });
    throw error;
  } finally {
    running = false;
  }
}

function localClock(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).reduce((result, part) => (result[part.type] = part.value, result), {});
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

async function checkScheduledPlatformBackup(now = new Date()) {
  if (await settingValue('database_backups_enabled', 'false') !== 'true') return null;
  const [time, timeZone, marker] = await Promise.all([settingValue('database_backup_time', '02:00'), settingValue('timezone', 'Africa/Nairobi'), settingValue('database_backup_last_local_date', '')]);
  let clock; try { clock = localClock(timeZone, now); } catch { clock = localClock('UTC', now); }
  if (clock.time < time || marker === clock.date) return null;
  const [row] = await PlatformSetting.findOrCreate({ where: { setting_key: 'database_backup_last_local_date' }, defaults: { setting_value: '', description: 'Internal date marker preventing duplicate scheduled backups.' } });
  if (row.setting_value === clock.date) return null;
  await row.update({ setting_value: clock.date });
  return runPlatformBackup();
}

function startPlatformBackupScheduler() {
  cron.schedule('* * * * *', async () => {
    try { await checkScheduledPlatformBackup(); }
    catch (error) { console.error('[Scheduler] Platform backup failed:', error.message); }
  });
  console.log('[Scheduler] Platform database backup schedule started.');
}

module.exports = { runPlatformBackup, getBackupDirectory, checkScheduledPlatformBackup, startPlatformBackupScheduler };
