
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDirectory = path.join(
    __dirname,
    '../uploads/profile-photos'
);

// Create the upload folder automatically if it does not exist.
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = allowedTypes[file.mimetype];
        const uniqueName = `${crypto.randomUUID()}${extension}`;

        callback(null, uniqueName);
    }
});

const fileFilter = (req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
        return callback(
            new Error('Only JPG, PNG and WEBP images are allowed.')
        );
    }

    callback(null, true);
};

const uploadProfilePhoto = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

module.exports = uploadProfilePhoto;
