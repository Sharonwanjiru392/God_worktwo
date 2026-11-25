const express = require('express');

const upload = require('../middleware/upload.middleware');

const router = express.Router();

const {
    createAccount,
    getAllAccounts,
    getAccountById,
    assignAccountToAgent,
    getMyCases,
    bulkUploadAccounts,
    bulkAssignAccountsToAgent,
    bulkDistributeAccountsToAgents,
    updateAccount
} = require('../controllers/account.controller');

const {
    verifyAccessToken
} = require('../helpers/jwtHelper');


// =========================
// CREATE ACCOUNT
// =========================

router.post(
    '/',
    verifyAccessToken,
    createAccount
);


// =========================
// GET ALL ACCOUNTS
// =========================

router.get(
    '/',
    verifyAccessToken,
    getAllAccounts
);


// =========================
// GET MY CASES
// =========================
// IMPORTANT:
// This must come before /:id
// so Express does not treat "my-cases" as an ID.

router.get(
    '/my-cases',
    verifyAccessToken,
    getMyCases
);


// =========================
// BULK UPLOAD ACCOUNTS
// =========================

router.post(
    '/bulk-upload',
    verifyAccessToken,
    upload.single('file'),
    bulkUploadAccounts
);


// =========================
// BULK ASSIGN ACCOUNTS
// =========================
// IMPORTANT:
// These must come before /:id
// so "bulk-assign-agent" is not treated as an account ID.

router.patch(
    '/bulk-assign-agent',
    verifyAccessToken,
    bulkAssignAccountsToAgent
);


// =========================
// BULK DISTRIBUTE ACCOUNTS
// =========================

router.patch(
    '/bulk-distribute',
    verifyAccessToken,
    bulkDistributeAccountsToAgents
);
    

// =========================
// ASSIGN ONE ACCOUNT TO AGENT
// =========================

router.patch(
    '/:id/assign-agent',
    verifyAccessToken,
    assignAccountToAgent
);


// =========================
// GET ACCOUNT BY ID
// =========================

router.get(
    '/:id',
    verifyAccessToken,
    getAccountById
);


// =========================
// UPDATE ACCOUNT
// =========================
// Keep this AFTER the specific PATCH routes above.

router.patch(
    '/:id',
    verifyAccessToken,
    updateAccount
);


module.exports = router;

