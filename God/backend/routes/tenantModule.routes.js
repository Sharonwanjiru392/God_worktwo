const express = require('express');
const router = express.Router();
const { getCatalog, getMyModules, getTenantModules, updateTenantModules } = require('../controllers/tenantModule.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');

router.get('/catalog', verifyAccessToken, restrict('SUPER_ADMIN'), getCatalog);
router.get('/me', verifyAccessToken, restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER', 'AGENT'), getMyModules);
router.get('/tenant/:tenant_id', verifyAccessToken, restrict('SUPER_ADMIN'), getTenantModules);
router.put('/tenant/:tenant_id', verifyAccessToken, restrict('SUPER_ADMIN'), updateTenantModules);

module.exports = router;
