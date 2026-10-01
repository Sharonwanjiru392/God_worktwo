const express = require('express');

const router = express.Router();


const {
    processExpiredSubscriptions,
    getAllSubscriptions,
    getSubscriptionById,
    createSubscription
} = require('../controllers/subscription.controller');


const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// ======================================================
// GET ALL SUBSCRIPTIONS
// ======================================================

router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAllSubscriptions
);


// ======================================================
// CREATE / RENEW SUBSCRIPTION
// ======================================================

router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    createSubscription
);


// ======================================================
// PROCESS EXPIRED SUBSCRIPTIONS
// ======================================================

router.post(
    '/process-expired',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    processExpiredSubscriptions
);


// ======================================================
// GET SUBSCRIPTION BY ID
// ======================================================

router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getSubscriptionById
);


module.exports = router;