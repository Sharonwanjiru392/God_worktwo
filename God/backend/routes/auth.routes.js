const express = require('express');

const router = express.Router();

const { login, setupMfa, confirmMfa } = require('../controllers/auth.controller');
//This line:imports the login function from:auth.controller
const {
    verifyAccessToken
} = require('../helpers/jwtHelper');

router.post('/login', login);
router.post('/mfa/setup', verifyAccessToken, setupMfa);
router.post('/mfa/confirm', verifyAccessToken, confirmMfa);

router.get('/me', verifyAccessToken, (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
});

module.exports = router;
