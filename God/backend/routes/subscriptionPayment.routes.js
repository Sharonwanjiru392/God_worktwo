const express = require('express');

const router = express.Router();

const {
    createSubscriptionPayment,
    getAllSubscriptionPayments,
    getSubscriptionPaymentById,
    updateSubscriptionPaymentStatus
} = require('../controllers/subscriptionPayment.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');

// ========================================
// SUBSCRIPTION PAYMENT ROUTES
// ========================================

// Get all subscription payments
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAllSubscriptionPayments
);

// Create subscription payment
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    createSubscriptionPayment
);

// Get subscription payment by ID
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getSubscriptionPaymentById
);

// Update subscription payment status
router.patch(
    '/:id/status',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    updateSubscriptionPaymentStatus
);

module.exports = router;