const express = require('express');
const router = express.Router();
const { listQualityEvaluations, createQualityEvaluation } = require('../controllers/qualityEvaluation.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');
const { requireTenantModule } = require('../helpers/requireTenantModule');
router.get('/', verifyAccessToken, restrict('TENANT_ADMIN','MANAGER','QA_OFFICER'), requireTenantModule('quality_assurance'), listQualityEvaluations);
router.post('/', verifyAccessToken, restrict('TENANT_ADMIN','MANAGER','QA_OFFICER'), requireTenantModule('quality_assurance'), createQualityEvaluation);
module.exports = router;
