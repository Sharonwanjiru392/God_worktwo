const express = require('express');

const router = express.Router();

const {
    getAllAuditLogs,
    getAuditLogById
} = require('../controllers/auditLog.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');

router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAllAuditLogs
);

router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAuditLogById
);

module.exports = router;