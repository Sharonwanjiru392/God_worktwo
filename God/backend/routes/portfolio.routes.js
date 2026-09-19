const express = require('express');

const router = express.Router();

const {
    createPortfolio,
    getAllPortfolios,
    getPortfolioById,
    updatePortfolio,
    updatePortfolioStatus
} = require('../controllers/portfolio.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Create portfolio
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    createPortfolio
);

// Get all portfolios
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getAllPortfolios
);

// Get one portfolio
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getPortfolioById
);

// Update portfolio
router.patch(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updatePortfolio
);

router.patch(
    '/:id/status',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updatePortfolioStatus
);

module.exports = router;