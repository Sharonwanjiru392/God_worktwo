'use strict';
const { TenantModule } = require('../modules');
const { MODULES } = require('../controllers/tenantModule.controller');

const requireTenantModule = (moduleKey) => async (req, res, next) => {
  if (req.user?.role === 'SUPER_ADMIN') return next();
  const definition = MODULES.find((module) => module.key === moduleKey);
  if (!definition) return res.status(500).json({ success: false, message: 'Unknown module gate.' });
  try {
    const record = await TenantModule.findOne({ where: { tenant_id: req.user?.tenantId, module_key: moduleKey } });
    const enabled = record ? Boolean(record.enabled) : Boolean(definition.default_enabled);
    if (!enabled) return res.status(403).json({ success: false, code: 'MODULE_DISABLED', module: moduleKey, message: 'This feature is not enabled for your organization.' });
    return next();
  } catch (error) {
    console.error(`Failed checking tenant module ${moduleKey}:`, error);
    return res.status(500).json({ success: false, message: 'Unable to verify module access.' });
  }
};

module.exports = { requireTenantModule };
