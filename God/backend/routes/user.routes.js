const express = require('express');

const router = express.Router();
const multer = require('multer');

const uploadCsv = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        const isCsv =
            file.mimetype === 'text/csv' ||
            file.mimetype === 'application/vnd.ms-excel' ||
            file.originalname.toLowerCase().endsWith('.csv');

        if (isCsv) {
            return callback(null, true);
        }

        return callback(new Error('Only CSV files are allowed'));
    }
});
const uploadProfilePhoto = require('../helpers/profilePhotoUpload');
const {
    getAllUsers,
    exportUsers,
    importUsers,
    getUserById,
    createUser,
    activateUser,
    resendInvitation,
    updateUser,
    resetPassword,
    deleteUser,
    authorizeProfilePhoto,
    saveProfilePhoto
} = require('../controllers/user.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Activate account
// This route is public because the invited user
// does not have a login token yet.
router.post(
    '/activate',
    activateUser
);

// Upload a user's profile photo
router.post(
    '/:id/profile-photo',
    verifyAccessToken,
    authorizeProfilePhoto,
    uploadProfilePhoto.single('photo'),
    saveProfilePhoto
);

// Get all users
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getAllUsers
);

// Export users
router.get(
    '/export',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    exportUsers
);
router.post(
    '/import',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    uploadCsv.single('file'),
    importUsers
);
// Get one user
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    getUserById
);

// Resend an account activation invitation
router.post(
    '/:id/resend-invitation',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    resendInvitation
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
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    deleteUser
);


module.exports = router;