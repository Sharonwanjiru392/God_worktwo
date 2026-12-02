'use strict';
const { createAuditLog } = require('../helpers/auditLogger');

const entityNames = {
  accounts: 'ACCOUNT', payments: 'PAYMENT', interactions: 'INTERACTION', campaigns: 'CAMPAIGN',
  users: 'USER', agents: 'AGENT', teams: 'TEAM', clients: 'CLIENT', portfolios: 'PORTFOLIO',
  tenants: 'TENANT', 'quality-evaluations': 'QUALITY_EVALUATION', 'tenant-roles': 'TENANT_ROLE',
  'tenant-configuration': 'TENANT_CONFIGURATION', 'tenant-module-config': 'TENANT_MODULE_CONFIG',
  'tenant-modules': 'TENANT_MODULE', 'report-schedules': 'REPORT_SCHEDULE', 'platform-settings': 'PLATFORM_SETTING',
  'platform': 'PLATFORM', subscriptions: 'SUBSCRIPTION', 'subscription-payments': 'SUBSCRIPTION_PAYMENT',
  'payment-reversals': 'PAYMENT_REVERSAL', 'report-definitions': 'REPORT_DEFINITION'
};
const idFor = (data, entity) => {
  if (!data || typeof data !== 'object') return null;
  const preferred = `${entity.toLowerCase()}_id`;
  if (data[preferred] !== null && data[preferred] !== undefined && data[preferred] !== '' && Number.isInteger(Number(data[preferred]))) return Number(data[preferred]);
  for (const [key, value] of Object.entries(data)) if (key.endsWith('_id') && value !== null && value !== undefined && value !== '' && Number.isInteger(Number(value))) return Number(value);
  return null;
};

function auditMutations(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const url = String(req.originalUrl || '').split('?')[0];
  if (url.startsWith('/api/auth/') || url.startsWith('/api/audit-logs')) return next();
  const segments = url.split('/').filter(Boolean);
  const resource = segments[1] || 'platform';
  const entity = entityNames[resource] || resource.replace(/s$/, '').replace(/-/g, '_').toUpperCase();
  let responseData = null;
  const originalJson = res.json.bind(res);
  res.json = (body) => { responseData = body?.data || null; return originalJson(body); };

  res.on('finish', () => {
    if (!req.user || req.auditEventWritten || res.statusCode < 200 || res.statusCode >= 300) return;
    const action = ({ POST: 'CREATE', PUT: 'UPDATE', PATCH: 'UPDATE', DELETE: 'DELETE' })[req.method];
    const idParam = req.params?.id || req.params?.account_id || req.params?.payment_id || req.params?.campaign_id;
    const entityId = idParam && Number.isInteger(Number(idParam)) ? Number(idParam) : idFor(responseData, entityNames[resource] || entity);
    createAuditLog({
      userId: req.user.userId,
      tenantId: req.user.tenantId ?? null,
      action: `${action}_${entity}`.slice(0, 255),
      entityType: entity,
      entityId,
      description: `${req.user.apiKeyId ? `API key ${req.user.apiKeyName || req.user.apiKeyId}` : (req.user.email || `User ${req.user.userId}`)} ${action.toLowerCase()}d ${entity.toLowerCase().replace(/_/g, ' ')} through ${req.method} ${url} (HTTP ${res.statusCode}).`,
      req
    });
  });
  return next();
}

module.exports = { auditMutations };
