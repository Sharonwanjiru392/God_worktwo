'use strict';
const { Tenant, TenantModule } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

const MODULES = [
  { key: 'advanced_analytics', name: 'Advanced Analytics', description: 'Detailed payment, team, and collection analytics.', default_enabled: true },
  { key: 'advanced_reporting', name: 'Advanced Reporting', description: 'Report center, exports, and report submodules.', default_enabled: true },
  { key: 'communication_telephony', name: 'Communication & Telephony', description: 'Telephony, SMS, WhatsApp, and call recording modules.', default_enabled: false },
  { key: 'email_services', name: 'Email Services', description: 'SMTP and automated email integrations.', default_enabled: false },
  { key: 'tickets_support', name: 'Ticketing & Support', description: 'Customer support and complaints workflows.', default_enabled: false },
  { key: 'quality_assurance', name: 'Quality Assurance', description: 'Call review and quality scoring.', default_enabled: false },
  { key: 'customer_portal', name: 'Customer Self-Service Portal', description: 'Self-service access for customers.', default_enabled: false }
];
const moduleByKey = new Map(MODULES.map((item) => [item.key, item]));

async function getTenantModuleMap(tenantId) {
  const rows = await TenantModule.findAll({ where: { tenant_id: tenantId } });
  const stored = new Map(rows.map((row) => [row.module_key, Boolean(row.enabled)]));
  return Object.fromEntries(MODULES.map((item) => [item.key, stored.has(item.key) ? stored.get(item.key) : item.default_enabled]));
}

const getCatalog = async (_req, res) => res.json({ success: true, data: MODULES });

const getMyModules = async (req, res) => {
  try {
    const modules = await getTenantModuleMap(req.user.tenantId);
    return res.json({ success: true, data: modules });
  } catch (error) {
    console.error('Failed to read tenant modules:', error);
    return res.status(500).json({ success: false, message: 'Failed to load enabled modules.' });
  }
};

const getTenantModules = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.tenant_id);
    if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found.' });
    const modules = await getTenantModuleMap(tenant.tenant_id);
    return res.json({ success: true, data: { tenant, modules } });
  } catch (error) {
    console.error('Failed to read tenant modules:', error);
    return res.status(500).json({ success: false, message: 'Failed to load tenant modules.' });
  }
};

const updateTenantModules = async (req, res) => {
  try {
    const tenant = await Tenant.findByPk(req.params.tenant_id);
    if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found.' });
    const values = req.body.modules;
    if (!values || typeof values !== 'object' || Array.isArray(values)) return res.status(400).json({ success: false, message: 'A module key to enabled/disabled map is required.' });
    const unknown = Object.keys(values).filter((key) => !moduleByKey.has(key));
    if (unknown.length) return res.status(400).json({ success: false, message: `Unknown module keys: ${unknown.join(', ')}` });

    for (const enabledValue of Object.values(values)) {
      if (typeof enabledValue !== 'boolean') return res.status(400).json({ success: false, message: 'Module states must be true or false.' });
    }    const before = await getTenantModuleMap(tenant.tenant_id);
    for (const [key, enabledValue] of Object.entries(values)) {
      if (typeof enabledValue !== 'boolean') return res.status(400).json({ success: false, message: `Module ${key} must be true or false.` });
      await TenantModule.findOrCreate({ where: { tenant_id: tenant.tenant_id, module_key: key }, defaults: { enabled: enabledValue, enabled_by: req.user.userId } }).then(async ([row, created]) => {
        if (!created && Boolean(row.enabled) !== enabledValue) await row.update({ enabled: enabledValue, enabled_by: req.user.userId });
      });
    }
    const after = await getTenantModuleMap(tenant.tenant_id);
    const changed = Object.keys(values).filter((key) => before[key] !== after[key]);
    if (changed.length) await createAuditLog({ userId: req.user.userId, tenantId: tenant.tenant_id, action: 'UPDATE_TENANT_MODULES', entityType: 'TENANT_MODULES', entityId: tenant.tenant_id, description: `Updated tenant modules: ${changed.map((key) => `${key} ${after[key] ? 'enabled' : 'disabled'}`).join(', ')}`, req });
    return res.json({ success: true, message: 'Tenant modules updated.', data: after });
  } catch (error) {
    console.error('Failed to update tenant modules:', error);
    return res.status(500).json({ success: false, message: 'Failed to update tenant modules.' });
  }
};

module.exports = { MODULES, getTenantModuleMap, getCatalog, getMyModules, getTenantModules, updateTenantModules };


