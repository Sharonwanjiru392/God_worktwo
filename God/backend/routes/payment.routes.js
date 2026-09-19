const express = require('express');

const router = express.Router();

const {
    createPayment,
    getAllPayments,
    getPaymentById,
    getPaymentsByAccount
} = require('../controllers/payment.controller');

const {
    verifyAccessToken
} = require('../helpers/jwtHelper');

// =========================
// CREATE PAYMENT
// =========================

router.post(
    '/',
    verifyAccessToken,
    createPayment
);

// =========================
// GET ALL PAYMENTS
// =========================

router.get(
    '/',
    verifyAccessToken,
    getAllPayments
);

// =========================
// GET PAYMENT BY ID
// =========================

router.get(
    '/:payment_id',
    verifyAccessToken,
    getPaymentById
);

// =========================
// GET PAYMENTS BY ACCOUNT
// =========================

router.get(
    '/account/:account_id',
    verifyAccessToken,
    getPaymentsByAccount
);

module.exports = router;

