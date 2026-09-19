'use strict';

const express = require('express');
const router = express.Router();

const {
    createInteraction,
    getAllInteractions,
    getInteractionsByAccount,
    getInteractionById
} = require('../controllers/interaction.controller');

const {
    verifyAccessToken
} = require('../helpers/jwtHelper');


// ==========================================
// INTERACTIONS
// ==========================================

// Create interaction
router.post(
    '/',
    verifyAccessToken,
    createInteraction
);


// Get all interactions
router.get(
    '/',
    verifyAccessToken,
    getAllInteractions
);


// Get interactions for a specific account
router.get(
    '/account/:account_id',
    verifyAccessToken,
    getInteractionsByAccount
);


// Get interaction by ID
router.get(
    '/:interaction_id',
    verifyAccessToken,
    getInteractionById
);


module.exports = router;