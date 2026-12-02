'use strict';
const router = require('express').Router();
const { listBackups, runBackup, downloadBackup } = require('../controllers/platformBackup.controller');
const { verifyAccessToken, restrict } = require('../helpers/jwtHelper');

router.use(verifyAccessToken, restrict('SUPER_ADMIN'));
router.get('/', listBackups);
router.post('/run', runBackup);
router.get('/:id/download', downloadBackup);
module.exports = router;
