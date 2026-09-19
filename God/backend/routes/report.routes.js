'use strict';

const express = require('express');
const router = express.Router();

const {
    getDashboardSummary,
    getAgentPerformance,
    getCollectionPerformance,
    getPaymentReport,
    getPortfolioPerformance,
    getMonthlyCollectionPerformance,
    getTargetVsActual,
    getDebtAging,
    getCampaignPerformance,
    getPTPOverview,
    getRecentPayments,
    getAlerts,
    getRecentActivity
} = require('../controllers/report.controller');

const {
    verifyAccessToken
} = require('../helpers/jwtHelper');


// ==========================================
// REPORTS
// ==========================================
// Get dashboard summary
router.get(
    '/dashboard',
    verifyAccessToken,
    getDashboardSummary
);
// Get agent performance
router.get(
    '/agents',
    verifyAccessToken,
    getAgentPerformance
);

// Get collection performance
router.get(
    '/collection',
    verifyAccessToken,
    getCollectionPerformance
);
// Get monthly collection performance
router.get(
    '/collection/monthly',
    verifyAccessToken,
    getMonthlyCollectionPerformance
);
// Get target vs actual collection
router.get(
    '/collection/target-vs-actual',
    verifyAccessToken,
    getTargetVsActual
);
// Get recent payments
router.get(
    '/payments/recent',
    verifyAccessToken,
    getRecentPayments
);
// Get payment report
router.get(
    '/payments',
    verifyAccessToken,
    getPaymentReport
);

// Get portfolio performance report
router.get(
    '/portfolios',
    verifyAccessToken,
    getPortfolioPerformance
);

// Get debt aging report

router.get(
    '/aging',
    verifyAccessToken,
    getDebtAging
);

router.get(
    '/campaigns',
    verifyAccessToken,
    getCampaignPerformance
);
// Get PTP overview report
router.get(
    '/ptp',
    verifyAccessToken,
    getPTPOverview
);
// Get alerts report
router.get(
    '/alerts',
    verifyAccessToken,
    getAlerts
);
// Get recent activity report
router.get(
    '/activity/recent',
    verifyAccessToken,
    getRecentActivity
);
module.exports = router;