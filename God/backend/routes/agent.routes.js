const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();

const agentListLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Please wait before refreshing the agent list again.' }
});

const {
    createAgent,
    getAllAgents,
    getAgentById,
    updateAgent,
    updateAgentStatus,
    deactivateAgent,
    deleteAgent
} = require('../controllers/agent.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');


// Create Agent
router.post(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER'),
    createAgent
);


// Get all Agents
router.get(
    '/',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER'),
    agentListLimiter,
    getAllAgents
);


// Get one Agent
router.get(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER'),
    getAgentById
);


// Update Agent
router.patch(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER'),
    updateAgent
);


// Update Agent working status
router.patch(
    '/:id/status',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER', 'AGENT'),
    updateAgentStatus
);

// Deactivate Agent
router.patch(
    '/:id/deactivate',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER'),
    deactivateAgent
);

// Permanently delete Agent and linked User
router.delete(
    '/:id',
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN'),
    deleteAgent
);
module.exports = router;
