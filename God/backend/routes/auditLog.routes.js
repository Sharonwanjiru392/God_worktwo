const express = require('express');
const router = express.Router();
const { getAllAuditLogs, getTenantAuditLogs, getAuditLogById } = require('../controllers/auditLog.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');

router.get('/', verifyAccessToken, restrict('SUPER_ADMIN'), getAllAuditLogs);
router.get('/tenant', verifyAccessToken, restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'), getTenantAuditLogs);
router.get('/:id', verifyAccessToken, restrict('SUPER_ADMIN'), getAuditLogById);

module.exports = router;
