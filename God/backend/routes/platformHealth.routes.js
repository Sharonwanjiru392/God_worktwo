'use strict';
const router = require('express').Router();
const { getPlatformHealth } = require('../controllers/platformHealth.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');

router.get('/', verifyAccessToken, restrict('SUPER_ADMIN'), getPlatformHealth);
module.exports = router;
