const express = require('express');

const router = express.Router();

const {
    createTenant,
    getAllTenants,
    getTenantById,
    updateTenantCollectionTarget,
    updateTenantProfile,
    activateTenant,
    deactivateTenant
} = require('../controllers/tenant.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');
// Create tenant
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    createTenant
);
// Get all tenants
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    getAllTenants
);


// Get tenant by ID
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'),
    getTenantById
);

// Update tenant monthly collection target

router.patch(
    '/:id/profile',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updateTenantProfile
);
router.patch(
    '/:id/collection-target',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updateTenantCollectionTarget
);


// Activate tenant
router.patch(
    '/:id/activate',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    activateTenant
);

// Deactivate tenant
router.patch(
    '/:id/deactivate',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    deactivateTenant
);

module.exports = router;
