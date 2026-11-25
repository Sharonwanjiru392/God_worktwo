
const express = require('express');
const router = express.Router();

const {
    createCampaign,
    getCampaigns,
    getCampaignById,
    getCampaignAccounts,
    getActiveCampaignAccountIds,
    getCampaignActivity,
    updateCampaign,
    updateCampaignConfiguration,
    deleteCampaign,
    assignAccountsToCampaign,
    transferCampaignAccount,
    assignAgentsToCampaign
} = require('../controllers/campaign.controller');

const { verifyAccessToken } = require('../helpers/jwtHelper');

router.post('/', verifyAccessToken, createCampaign);

router.get('/', verifyAccessToken, getCampaigns);

router.patch('/:id/accounts', verifyAccessToken, assignAccountsToCampaign);
router.get(
    '/active-account-ids',
    verifyAccessToken,
    getActiveCampaignAccountIds
);
router.post(
    '/:id/transfer-account',
    verifyAccessToken,
    transferCampaignAccount
);

router.patch(
    '/:id/configuration',
    verifyAccessToken,
    updateCampaignConfiguration
);
router.get('/:id/accounts', verifyAccessToken, getCampaignAccounts);

// Campaign activity timeline
router.get('/:id/activity', verifyAccessToken, getCampaignActivity);

router.get('/:id', verifyAccessToken, getCampaignById);

router.patch('/:id', verifyAccessToken, updateCampaign);

router.delete('/:id', verifyAccessToken, deleteCampaign);

router.patch('/:id/agents', verifyAccessToken, assignAgentsToCampaign);

module.exports = router;
