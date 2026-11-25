const express = require("express");
const router = express.Router();

const {
    requestReversal,
    getAllReversals,
    getReversalById,
    getPaymentReversals,
    rejectReversal,
    approveReversal
} = require("../controllers/paymentReversal.controller");

const {
    verifyAccessToken
} = require("../helpers/jwtHelper");

// Request a payment reversal
router.post("/", verifyAccessToken, requestReversal);

// Get all reversal requests
router.get("/", verifyAccessToken, getAllReversals);

// Get reversal history for a payment
router.get(
    "/payment/:payment_id",
    verifyAccessToken,
    getPaymentReversals
);

// Get a specific reversal request
router.get(
    "/:reversal_id",
    verifyAccessToken,
    getReversalById
);

// Approve a reversal request
router.patch(
    "/:reversal_id/approve",
    verifyAccessToken,
    approveReversal
);

// Reject a reversal request
router.patch(
    "/:reversal_id/reject",
    verifyAccessToken,
    rejectReversal
);

module.exports = router;