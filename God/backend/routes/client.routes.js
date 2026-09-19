const express = require('express');

const router = express.Router();

const {
    createClient,
    getAllClients,
    getClientById,
    updateClient,
    updateClientStatus
} = require('../controllers/client.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Create Client
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    createClient,
    
);

// Get all clients
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getAllClients
);
// Get one client
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getClientById
);
// Update client status
router.patch(
    '/:id/status',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updateClientStatus
);


// Update client
router.patch(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updateClient
);
module.exports = router;