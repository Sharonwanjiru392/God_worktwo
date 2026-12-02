const express = require('express');
const router = express.Router();
const { getModuleConfig, saveModuleConfig, testModuleConnection } = require('../controllers/tenantModuleConfig.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');

router.get('/:module_key', verifyAccessToken, restrict('TENANT_ADMIN'), getModuleConfig);
router.put('/:module_key', verifyAccessToken, restrict('TENANT_ADMIN'), saveModuleConfig);
router.post('/:module_key/test', verifyAccessToken, restrict('TENANT_ADMIN'), testModuleConnection);
module.exports = router;
