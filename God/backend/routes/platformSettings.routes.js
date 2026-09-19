const express = require('express');

const router = express.Router();

const {
    getPlatformSettings,
    updatePlatformSetting
} = require('../controllers/platformSettings.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');

router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getPlatformSettings
);

router.put(
    '/:setting_id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    updatePlatformSetting
);

module.exports = router;