const express = require('express');

const router = express.Router();

const {
    createTenant,
    getAllTenants,
    getTenantById,
    updateTenantCollectionTarget,
    updateTenantProfile,
    activateTenant,
    deactivateTenant,
    resetTenantAdminPassword,
    uploadTenantLogo,
    deleteTenant
} = require('../controllers/tenant.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');
const uploadTenantLogoFile = require('../helpers/tenantLogoUpload');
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
router.put(
    '/:id/admin-password',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    resetTenantAdminPassword
);
router.post(
    '/:id/logo',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    uploadTenantLogoFile.single('logo'),
    uploadTenantLogo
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
router.delete(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    deleteTenant
);

module.exports = router;
