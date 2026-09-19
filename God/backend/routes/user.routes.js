const express = require('express');

const router = express.Router();

const {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    resetPassword,
    deleteUser
} = require('../controllers/user.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Get all users
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getAllUsers
);


// Get one user
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getUserById
);


// Create user
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    createUser
);
// Update user
router.patch(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    updateUser
);
// Reset user password
router.patch(
    '/:id/reset-password',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    resetPassword
);

// Delete user
router.delete(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN'),
    deleteUser
);
module.exports = router;