const express = require("express");

const router = express.Router();

const {
    createPayment,
    getAllPayments,
    getPaymentById,
    getPaymentsByAccount
} = require("../controllers/payment.controller");

const {
    getPaymentAnalytics
} = require("../controllers/paymentAnalytics.controller");

const {
    verifyAccessToken
} = require("../helpers/jwtHelper");
const { requireTenantModule } = require('../helpers/requireTenantModule');

// ==========================================
// PAYMENT ROLE PERMISSIONS
// ==========================================

const PAYMENT_VIEW_ROLES = [
    "TENANT_ADMIN",
    "FINANCE_OFFICER",
    "MANAGER"
];

const PAYMENT_CREATE_ROLES = [
    "TENANT_ADMIN"
];

// ==========================================
// PAYMENT AUTHORIZATION MIDDLEWARE
// ==========================================

const authorizePaymentRoles = (...allowedRoles) => {
    return (req, res, next) => {

        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (
            !Number.isSafeInteger(Number(user.tenantId)) ||
            Number(user.tenantId) <= 0 ||
            !Number.isSafeInteger(Number(user.userId)) ||
            Number(user.userId) <= 0
        ) {
            return res.status(403).json({
                success: false,
                message: "Invalid authenticated user or tenant"
            });
        }

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message:
                    "You do not have permission to perform this payment action"
            });
        }

        next();
    };
};

// ==========================================
// CREATE PAYMENT
// ==========================================

router.post(
    "/",
    verifyAccessToken,
    authorizePaymentRoles(...PAYMENT_CREATE_ROLES),
    createPayment
);

// ==========================================
// GET ALL PAYMENTS
// ==========================================

router.get(
    "/",
    verifyAccessToken,
    authorizePaymentRoles(...PAYMENT_VIEW_ROLES),
    getAllPayments
);

// ==========================================
// PAYMENT ANALYTICS
// ==========================================

router.get(
    "/analytics",
    verifyAccessToken,
    requireTenantModule('advanced_analytics'),
    authorizePaymentRoles(...PAYMENT_VIEW_ROLES),
    getPaymentAnalytics
);

// ==========================================
// GET PAYMENTS BY ACCOUNT
// ==========================================

router.get(
    "/account/:account_id",
    verifyAccessToken,
    authorizePaymentRoles(...PAYMENT_VIEW_ROLES),
    getPaymentsByAccount
);

// ==========================================
// GET PAYMENT BY ID
// ==========================================

router.get(
    "/:payment_id",
    verifyAccessToken,
    authorizePaymentRoles(...PAYMENT_VIEW_ROLES),
    getPaymentById
);

module.exports = router;
