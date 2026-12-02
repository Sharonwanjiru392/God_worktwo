'use strict';
const path = require('node:path');
const { PlatformBackupRun } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');
const { runPlatformBackup, getBackupDirectory } = require('../services/platformBackup.service');

const listBackups = async (_req, res) => {
  try {
    const data = await PlatformBackupRun.findAll({ order: [['started_at', 'DESC']], limit: 50 });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Platform backup list failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load backup history.' });
  }
};

const runBackup = async (req, res) => {
  try {
    const row = await runPlatformBackup({ initiatedBy: req.user.userId });
    try { await createAuditLog({ userId: req.user.userId, tenantId: null, action: 'CREATE_PLATFORM_BACKUP', entityType: 'PLATFORM_BACKUP', entityId: row.backup_run_id, description: 'Created a compressed platform database backup.', req }); }
    catch (auditError) { console.error('Backup audit record failed:', auditError.message); }
    return res.status(201).json({ success: true, message: 'Database backup completed.', data: row });
  } catch (error) {
    console.error('Platform backup failed:', error.message);
    return res.status(500).json({ success: false, message: error.message || 'Unable to create database backup.' });
  }
};

const downloadBackup = async (req, res) => {
  try {
    const row = await PlatformBackupRun.findByPk(req.params.id);
    if (!row || row.status !== 'SUCCEEDED' || !row.file_name || !/^collectpro-db-\d{8}T\d{6}Z-\d+\.sql\.gz$/.test(row.file_name)) return res.status(404).json({ success: false, message: 'Backup file not found.' });
    const filePath = path.join(getBackupDirectory(), row.file_name);
    return res.download(filePath, row.file_name, (error) => { if (error && !res.headersSent) res.status(404).json({ success: false, message: 'Backup file is no longer available.' }); });
  } catch (error) {
    console.error('Platform backup download failed:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to download backup.' });
  }
};

module.exports = { listBackups, runBackup, downloadBackup };
