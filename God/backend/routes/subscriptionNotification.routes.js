const express = require('express');
const router = express.Router();

const {
    createSubscriptionNotification,
    getAllSubscriptionNotifications,
    getSubscriptionNotificationById,
    updateSubscriptionNotificationReadStatus
} = require('../controllers/subscriptionNotification.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAllSubscriptionNotifications
);


router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    createSubscriptionNotification
);


router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getSubscriptionNotificationById
);


router.patch(
    '/:id/read-status',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    updateSubscriptionNotificationReadStatus
);


module.exports = router;