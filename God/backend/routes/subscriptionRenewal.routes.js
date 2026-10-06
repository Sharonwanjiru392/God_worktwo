const express = require('express');

const router = express.Router();

const {
    renewSubscription
} = require('../controllers/subscriptionRenewal.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Renew a subscription
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    renewSubscription
);


module.exports = router;