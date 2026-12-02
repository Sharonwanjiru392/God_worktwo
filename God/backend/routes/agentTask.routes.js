'use strict';

const router = require('express').Router();
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');
const controller = require('../controllers/agentTask.controller');

router.use(verifyAccessToken, restrict('TENANT_ADMIN','MANAGER'));
router.get('/', controller.listTenantTasks);
router.post('/', controller.createTenantTask);

module.exports = router;
