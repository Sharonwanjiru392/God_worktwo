const express = require('express');

const router = express.Router();

const {
    createCampaign,
    getCampaigns,
    getCampaignById,
    updateCampaign,
    deleteCampaign
} = require('../controllers/campaign.controller');

const {
    verifyAccessToken
} = require('../helpers/jwtHelper');


// =========================
// CAMPAIGN ROUTES
// =========================

// Create campaign
router.post(
    '/',
    verifyAccessToken,
    createCampaign
);


// Get all campaigns
router.get(
    '/',
    verifyAccessToken,
    getCampaigns
);


// Get one campaign
router.get(
    '/:id',
    verifyAccessToken,
    getCampaignById
);


// Update campaign
router.patch(
    '/:id',
    verifyAccessToken,
    updateCampaign
);


// Delete campaign
router.delete(
    '/:id',
    verifyAccessToken,
    deleteCampaign
);



module.exports = router;