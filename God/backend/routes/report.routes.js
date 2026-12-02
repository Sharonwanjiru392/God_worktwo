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
    getPTPDetails,
    getTeamPerformance,
    getRecentPayments,
    getAlerts,
    getRecentActivity
} = require('../controllers/report.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');
const { requireTenantModule } = require('../helpers/requireTenantModule');


// ==========================================
// REPORTS
// ==========================================
// Get dashboard summary
router.get(
    '/dashboard',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getDashboardSummary
);
// Get agent performance
router.get(
    '/agents',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getAgentPerformance
);

// Get collection performance
router.get(
    '/collection',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getCollectionPerformance
);
// Get monthly collection performance
router.get(
    '/collection/monthly',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getMonthlyCollectionPerformance
);
// Get target vs actual collection
router.get(
    '/collection/target-vs-actual',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getTargetVsActual
);
// Get recent payments
router.get(
    '/payments/recent',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getRecentPayments
);
// Get payment report
router.get(
    '/payments',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getPaymentReport
);

// Get portfolio performance report
router.get(
    '/portfolios',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getPortfolioPerformance
);

// Get debt aging report

router.get(
    '/aging',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getDebtAging
);

router.get(
    '/campaigns',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getCampaignPerformance
);
router.get('/teams', verifyAccessToken, restrict('TENANT_ADMIN','MANAGER','FINANCE_OFFICER'), requireTenantModule('advanced_reporting'), getTeamPerformance);
router.get('/ptp/details', verifyAccessToken, restrict('TENANT_ADMIN','MANAGER','FINANCE_OFFICER'), requireTenantModule('advanced_reporting'), getPTPDetails);
// Get PTP overview report
router.get(
    '/ptp',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getPTPOverview
);
// Get alerts report
router.get(
    '/alerts',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getAlerts
);
// Get recent activity report
router.get(
    '/activity/recent',
    verifyAccessToken,
    restrict('TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    requireTenantModule('advanced_reporting'),
    getRecentActivity
);
module.exports = router;
