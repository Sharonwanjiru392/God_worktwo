const express = require('express');
const router = express.Router();

const {
    createTeam,
    getAllTeams,
    getTeamById,
    updateTeam,
    assignTeamMembers,
    removeTeamMember,
    updateTeamLeader,
    deactivateTeam,
    assignTeamManagers,
    removeTeamManager
} = require('../controllers/team.controller');

const {
    verifyAccessToken,
    restrict
} = require('../helpers/jwtHelper');

const teamManagers = [
    verifyAccessToken,
    restrict('SUPER_ADMIN', 'TENANT_ADMIN', 'MANAGER')
];

// Create Team
router.post(
    '/',
    ...teamManagers,
    createTeam
);

// Get all Teams
router.get(
    '/',
    ...teamManagers,
    getAllTeams
);

// Get one Team
router.get(
    '/:id',
    ...teamManagers,
    getTeamById
);

// Add agents to a team
router.post(
    '/:id/members',
    ...teamManagers,
    assignTeamMembers
);

// Remove an agent from a team
router.delete(
    '/:id/members/:agentId',
    ...teamManagers,
    removeTeamMember
);

// Assign multiple managers to a team
router.post(
    '/:id/managers',
    ...teamManagers,
    assignTeamManagers
);

// Remove a manager from a team
router.delete(
    '/:id/managers/:userId',
    ...teamManagers,
    removeTeamManager
);

// Assign or clear a team leader
router.patch(
    '/:id/leader',
    ...teamManagers,
    updateTeamLeader
);

// Update Team
router.patch(
    '/:id',
    ...teamManagers,
    updateTeam
);

// Deactivate Team
router.patch(
    '/:id/deactivate',
    ...teamManagers,
    deactivateTeam
);

module.exports = router;
