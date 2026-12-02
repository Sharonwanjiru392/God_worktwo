'use strict';
const nodemailer = require('nodemailer');
const { TenantModuleConfig } = require('../modules');
const { getTenantModuleMap } = require('./tenantModule.controller');
const { encrypt, decrypt } = require('../helpers/secretEncryption');
const { createAuditLog } = require('../helpers/auditLogger');

const SECRET_FIELDS = {
  communication_telephony: ['password', 'api_key', 'api_secret'],
  email_services: ['password', 'oauth_client_secret'],
  tickets_support: ['api_key', 'api_secret'],
  customer_portal: ['api_secret']
};
const CONFIGURABLE = new Set(['communication_telephony', 'email_services', 'tickets_support', 'quality_assurance', 'customer_portal']);
const defaults = {
  communication_telephony: { provider: 'vicidial', base_url: '', username: '', password: '', api_key: '', api_secret: '' },
  email_services: { provider: 'smtp', host: '', port: 587, secure: false, username: '', password: '', from_email: '' },
  tickets_support: { support_email: '', default_queue: 'General', escalation_hours: 24 },
  quality_assurance: { minimum_score: 80, evaluations_per_agent: 5, review_frequency: 'weekly', auto_flag_below: 60 },
  customer_portal: { portal_url: '', allow_payment: true, allow_dispute: true, allow_ptp: true }
};
async function enabled(req, key) {
  if (!CONFIGURABLE.has(key)) return false;
  const modules = await getTenantModuleMap(req.user.tenantId);
  return Boolean(modules[key]);
}
async function readConfig(req, key) {
  const row = await TenantModuleConfig.findOne({ where: { tenant_id: req.user.tenantId, module_key: key } });
  if (!row) return { row: null, config: { ...defaults[key] } };
  return { row, config: JSON.parse(decrypt(row.config_encrypted)) };
}
function maskedConfig(config, key) {
  const safe = { ...config };
  const secrets = SECRET_FIELDS[key] || [];
  const configured = {};
  for (const field of secrets) { configured[field] = Boolean(safe[field]); if (configured[field]) safe[field] = ''; }
  return { config: safe, secrets_configured: configured };
}

const getModuleConfig = async (req, res) => {
  try {
    const key = req.params.module_key;
    if (!await enabled(req, key)) return res.status(403).json({ success: false, code: 'MODULE_DISABLED', message: 'This module is not enabled for your organization.' });
    const { row, config } = await readConfig(req, key);
    return res.json({ success: true, data: { ...maskedConfig(config, key), connection_status: row?.connection_status || 'NOT_TESTED', last_tested_at: row?.last_tested_at || null } });
  } catch (error) { console.error('Read tenant module config failed:', error); return res.status(500).json({ success: false, message: 'Unable to load module configuration.' }); }
};

const saveModuleConfig = async (req, res) => {
  try {
    const key = req.params.module_key;
    if (!await enabled(req, key)) return res.status(403).json({ success: false, code: 'MODULE_DISABLED', message: 'This module is not enabled for your organization.' });
    if (!req.body.config || typeof req.body.config !== 'object' || Array.isArray(req.body.config)) return res.status(400).json({ success: false, message: 'Configuration object is required.' });
    const allowed = new Set(Object.keys(defaults[key]));
    const unknown = Object.keys(req.body.config).filter((field) => !allowed.has(field));
    if (unknown.length) return res.status(400).json({ success: false, message: `Unsupported fields: ${unknown.join(', ')}` });
    const { row, config } = await readConfig(req, key);
    const next = { ...config };
    for (const [field, value] of Object.entries(req.body.config)) {
      if ((SECRET_FIELDS[key] || []).includes(field) && !value) continue;
      next[field] = value;
    }
    if (key === 'email_services') {
      const port = Number(next.port);
      if (!next.host || !Number.isInteger(port) || port < 1 || port > 65535 || !next.from_email) return res.status(400).json({ success: false, message: 'Valid SMTP host, port, and sender email are required.' });
      next.port = port;
      next.secure = Boolean(next.secure);
    }
    const encrypted = encrypt(JSON.stringify(next));
    const [saved] = await TenantModuleConfig.upsert({ tenant_id: req.user.tenantId, module_key: key, config_encrypted: encrypted, connection_status: 'NOT_TESTED', last_tested_at: null, updated_by: req.user.userId });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'UPDATE_TENANT_MODULE_CONFIG', entityType: 'TENANT_MODULE_CONFIG', entityId: saved?.tenant_module_config_id || null, description: `Updated configuration for module ${key}`, req });
    return res.json({ success: true, message: 'Module configuration saved.', data: maskedConfig(next, key) });
  } catch (error) { console.error('Save tenant module config failed:', error); return res.status(error.message.includes('INTEGRATION_ENCRYPTION_KEY') ? 503 : 500).json({ success: false, message: error.message.includes('INTEGRATION_ENCRYPTION_KEY') ? error.message : 'Unable to save module configuration.' }); }
};

const testModuleConnection = async (req, res) => {
  const key = req.params.module_key;
  if (!await enabled(req, key)) return res.status(403).json({ success: false, code: 'MODULE_DISABLED', message: 'This module is not enabled for your organization.' });
  if (key !== 'email_services') return res.status(501).json({ success: false, message: 'A live connection test is not available for this provider yet.' });
  try {
    const { row, config } = await readConfig(req, key);
    if (!row || !config.host || !config.username || !config.password) return res.status(400).json({ success: false, message: 'Save SMTP host, username, and password before testing.' });
    const transporter = nodemailer.createTransport({ host: config.host, port: Number(config.port), secure: Boolean(config.secure), auth: { user: config.username, pass: config.password }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
    await transporter.verify();
    await row.update({ connection_status: 'CONNECTED', last_tested_at: new Date() });
    return res.json({ success: true, message: 'SMTP connection verified.' });
  } catch (error) {
    await TenantModuleConfig.update({ connection_status: 'FAILED', last_tested_at: new Date() }, { where: { tenant_id: req.user.tenantId, module_key: key } }).catch(() => {});
    console.error('SMTP connection test failed:', error.message);
    return res.status(400).json({ success: false, message: 'SMTP connection failed. Check the host, port, security, and credentials.' });
  }
};

module.exports = { getModuleConfig, saveModuleConfig, testModuleConnection };
