
const { Team, Agent, User, TeamMember, TeamManager, sequelize } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

// Get the tenant ID for the logged-in user.
const getTenantId = (req) => {
    if (req.user.role === 'SUPER_ADMIN') {
        return req.query.tenant_id || req.body.tenant_id || null;
    }

    return req.user.tenantId;
};

// Check whether a user can access a team.
const hasTeamAccess = (req, team) => {
    return (
        req.user.role === 'SUPER_ADMIN' ||
        Number(team.tenant_id) === Number(req.user.tenantId)
    );
};

// Find a team and verify tenant access.
const findAccessibleTeam = async (req, res) => {
    const team = await Team.findByPk(req.params.id);

    if (!team) {
        res.status(404).json({
            success: false,
            message: 'Team not found'
        });
        return null;
    }

    if (!hasTeamAccess(req, team)) {
        res.status(403).json({
            success: false,
            message: 'You do not have access to this team'
        });
        return null;
    }

    return team;
};

// Validate a team leader.
// An AGENT must have an agent record and already belong to this team.
// A MANAGER can lead a team without being an agent.



const validateTeamLeader = async (userId, team, transaction = null) => {
    if (!userId) {
        return null;
    }

    const user = await User.findOne({
        where: {
            user_id: userId,
            tenant_id: team.tenant_id,
            role: 'MANAGER',
            status: 'ACTIVE'
        },
        transaction
    });

    if (!user) {
        throw new Error(
            'Team leader must be an active MANAGER in the same tenant'
        );
    }

    return user;
};




// Reusable team details, including legacy and multiple-team memberships.
const getTeamDetails = (teamId, transaction = null) => {
    const options = transaction ? { transaction } : {};

    return Team.findByPk(teamId, {
        ...options,
        include: [
            {
                model: Agent,
                as: 'agents',
                attributes: [
                    'agent_id',
                    'first_name',
                    'last_name',
                    'status',
                    'is_active'
                ],
                required: false
            },
            {
                model: Agent,
                as: 'members',
                attributes: [
                    'agent_id',
                    'first_name',
                    'last_name',
                    'extension_number',
                    'status',
                    'is_active',
                    'tenant_id',
                    'user_id'
                ],
                through: {
                    attributes: []
                },
                required: false
            },
            {
                model: User,
                as: 'teamLeader',
                attributes: [
                    'user_id',
                    'email',
                    'role',
                    'status'
                ],
                required: false
            },
            {
    model: User,
    as: 'teamManagers',
    attributes: [
        'user_id',
        'email',
        'role',
        'status'
    ],
    through: {
        attributes: []
    },
    required: false
}
        ]
    });
};

// Create Team
const createTeam = async (req, res) => {
    try {
        const { team_name, description, status } = req.body;
        const tenantId = getTenantId(req);

        if (!team_name || !team_name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Team name is required'
            });
        }

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required'
            });
        }

        if (status && !['ACTIVE', 'INACTIVE'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid team status'
            });
        }

        const team = await Team.create({
            team_name: team_name.trim(),
            description: description || null,
            status: status || 'ACTIVE',
            tenant_id: tenantId
        });

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId,
                action: 'CREATE_TEAM',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Created team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Create team audit log error:', auditError);
        }

        return res.status(201).json({
            success: true,
            message: 'Team created successfully',
            data: team
        });
    } catch (error) {
        console.error('Create team error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not create team'
        });
    }
};

// Get all Teams
const getAllTeams = async (req, res) => {
    try {
        const where = {};

        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        } else if (req.query.tenant_id) {
            where.tenant_id = req.query.tenant_id;
        }

        const teams = await Team.findAll({
            where,
            include: [
                {
                    model: Agent,
                    as: 'agents',
                    attributes: [
                        'agent_id',
                        'first_name',
                        'last_name',
                        'status',
                        'is_active'
                    ],
                    required: false
                },
                {
                    model: Agent,
                    as: 'members',
                    attributes: [
                        'agent_id',
                        'first_name',
                        'last_name',
                        'extension_number',
                        'status',
                        'is_active',
                        'tenant_id',
                        'user_id'
                    ],
                    through: {
                        attributes: []
                    },
                    required: false
                },
                {
                    model: User,
                    as: 'teamLeader',
                    attributes: [
                        'user_id',
                        'email',
                        'role',
                        'status'
                    ],
                    required: false
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: teams
        });
    } catch (error) {
        console.error('Get teams error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve teams'
        });
    }
};

// Get one Team
const getTeamById = async (req, res) => {
    try {
        const team = await getTeamDetails(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        return res.status(200).json({
            success: true,
            data: team
        });
    } catch (error) {
        console.error('Get team error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not retrieve team'
        });
    }
};

// Update Team details and optionally its leader.
const updateTeam = async (req, res) => {
    try {
        const team = await Team.findByPk(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const { team_name, description, status, team_leader_user_id } =
            req.body;

        if (
            team_name !== undefined &&
            (!team_name || !team_name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Team name cannot be empty'
            });
        }

        if (
            status !== undefined &&
            !['ACTIVE', 'INACTIVE'].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid team status'
            });
        }

        if (
            team_leader_user_id !== undefined &&
            team_leader_user_id !== null &&
            (
                !Number.isInteger(Number(team_leader_user_id)) ||
                Number(team_leader_user_id) <= 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid team leader user ID'
            });
        }

        if (team_leader_user_id !== undefined) {
            const validation = await validateTeamLeader(
                team_leader_user_id,
                team
            );

            if (!validation.valid) {
                return res.status(400).json({
                    success: false,
                    message: validation.message
                });
            }
        }

        await team.update({
            team_name: team_name === undefined
                ? team.team_name
                : team_name.trim(),
            description: description === undefined
                ? team.description
                : description,
            status: status ?? team.status,
            ...(team_leader_user_id !== undefined
                ? {
                    team_leader_user_id:
                        team_leader_user_id === null ||
                        team_leader_user_id === ''
                            ? null
                            : Number(team_leader_user_id)
                }
                : {})
        });

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'UPDATE_TEAM',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Updated team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Update team audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Team updated successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        console.error('Update team error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not update team'
        });
    }
};

// Add one or more agents to a team.
// Existing memberships are preserved.
const assignTeamMembers = async (req, res) => {
    const transaction = await require('../modules').sequelize.transaction();

    try {
        const team = await Team.findByPk(req.params.id, { transaction });

        if (!team) {
            await transaction.rollback();

            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const { agent_ids } = req.body;

        if (
            !Array.isArray(agent_ids) ||
            agent_ids.length === 0 ||
            agent_ids.some(
                id => !Number.isInteger(Number(id)) || Number(id) <= 0
            )
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'Provide a non-empty array of valid agent_ids'
            });
        }

        const uniqueAgentIds = [...new Set(agent_ids.map(Number))];

        const agents = await Agent.findAll({
            where: {
                agent_id: uniqueAgentIds,
                tenant_id: team.tenant_id
            },
            transaction
        });

        if (agents.length !== uniqueAgentIds.length) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'One or more agents do not exist in this tenant'
            });
        }

        for (const agent of agents) {
            await TeamMember.findOrCreate({
                where: {
                    team_id: team.team_id,
                    agent_id: agent.agent_id
                },
                defaults: {
                    team_id: team.team_id,
                    agent_id: agent.agent_id
                },
                transaction
            });
        }

        await transaction.commit();

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'ASSIGN_TEAM_MEMBERS',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Assigned ${agents.length} agent(s) to team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Assign team members audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Team members assigned successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error('Assign team members error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not assign team members'
        });
    }
};

// Remove one agent from a team without deleting the agent.
const removeTeamMember = async (req, res) => {
    try {
        const team = await Team.findByPk(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const agentId = Number(req.params.agentId);

        if (!Number.isInteger(agentId) || agentId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid agent ID'
            });
        }

        const agent = await Agent.findOne({
            where: {
                agent_id: agentId,
                tenant_id: team.tenant_id
            }
        });

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found in this tenant'
            });
        }

        const membership = await TeamMember.findOne({
            where: {
                team_id: team.team_id,
                agent_id: agent.agent_id
            }
        });

        if (!membership) {
            return res.status(404).json({
                success: false,
                message: 'Agent is not a member of this team'
            });
        }

        // A team leader who is an agent must remain a member.
        if (
            team.team_leader_user_id &&
            Number(agent.user_id) === Number(team.team_leader_user_id)
        ) {
            return res.status(409).json({
                success: false,
                message: 'Assign another team leader before removing this agent'
            });
        }

        await membership.destroy();

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'REMOVE_TEAM_MEMBER',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Removed agent ${agent.agent_id} from team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Remove team member audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Agent removed from team successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        console.error('Remove team member error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not remove team member'
        });
    }
};

// Update the team leader for a team.   
const updateTeamLeader = async (req, res) => {
    try {
        const team = await Team.findByPk(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const { team_leader_user_id } = req.body;

        if (team_leader_user_id === undefined) {
            return res.status(400).json({
                success: false,
                message:
                    'Provide team_leader_user_id, or null to clear the leader'
            });
        }

        let leaderId = null;

        if (
            team_leader_user_id !== null &&
            team_leader_user_id !== ''
        ) {
            leaderId = Number(team_leader_user_id);

            if (!Number.isInteger(leaderId) || leaderId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid team leader ID'
                });
            }

            const leader = await User.findOne({
                where: {
                    user_id: leaderId,
                    tenant_id: team.tenant_id,
                    role: 'MANAGER',
                    status: 'ACTIVE'
                }
            });

            if (!leader) {
                return res.status(400).json({
                    success: false,
                    message:
                        'Team leader must be an active MANAGER in the same tenant'
                });
            }
        }

        await team.update({
            team_leader_user_id: leaderId
        });

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'UPDATE_TEAM_LEADER',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: leaderId
                    ? `Updated leader for team ${team.team_name}`
                    : `Cleared leader for team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error(
                'Update team leader audit log error:',
                auditError
            );
        }

        return res.status(200).json({
            success: true,
            message: 'Team leader updated successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        console.error('Update team leader error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not update team leader'
        });
    }
};

// Deactivate Team
const deactivateTeam = async (req, res) => {
    try {
        const team = await Team.findByPk(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        await team.update({ status: 'INACTIVE' });

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'DEACTIVATE_TEAM',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Deactivated team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Deactivate team audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Team deactivated successfully',
            data: team
        });
    } catch (error) {
        console.error('Deactivate team error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not deactivate team'
        });
    }
};


const assignTeamManagers = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const team = await Team.findByPk(req.params.id, { transaction });

        if (!team) {
            await transaction.rollback();
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            await transaction.rollback();
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const { manager_user_ids } = req.body;

        if (
            !Array.isArray(manager_user_ids) ||
            manager_user_ids.length === 0 ||
            manager_user_ids.some(
                id => !Number.isInteger(Number(id)) || Number(id) <= 0
            )
        ) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: 'Provide a non-empty array of valid manager_user_ids'
            });
        }

        const ids = [...new Set(manager_user_ids.map(Number))];

        const managers = await User.findAll({
            where: {
                user_id: ids,
                tenant_id: team.tenant_id,
                role: 'MANAGER',
                status: 'ACTIVE'
            },
            transaction
        });

        if (managers.length !== ids.length) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: 'Every selected manager must be an active MANAGER in this tenant'
            });
        }

        for (const manager of managers) {
            await TeamManager.findOrCreate({
                where: {
                    team_id: team.team_id,
                    user_id: manager.user_id
                },
                defaults: {
                    team_id: team.team_id,
                    user_id: manager.user_id
                },
                transaction
            });
        }

        await transaction.commit();

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'ASSIGN_TEAM_MANAGERS',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Assigned ${managers.length} manager(s) to team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Assign team managers audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Team managers assigned successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error('Assign team managers error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not assign team managers'
        });
    }
};

const removeTeamManager = async (req, res) => {
    try {
        const team = await Team.findByPk(req.params.id);

        if (!team) {
            return res.status(404).json({
                success: false,
                message: 'Team not found'
            });
        }

        if (!hasTeamAccess(req, team)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this team'
            });
        }

        const managerUserId = Number(req.params.userId);

        if (!Number.isInteger(managerUserId) || managerUserId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid manager user ID'
            });
        }

        const assignment = await TeamManager.findOne({
            where: {
                team_id: team.team_id,
                user_id: managerUserId
            }
        });

        if (!assignment) {
            return res.status(404).json({
                success: false,
                message: 'Manager is not assigned to this team'
            });
        }

        await assignment.destroy();

        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: team.tenant_id,
                action: 'REMOVE_TEAM_MANAGER',
                entityType: 'TEAM',
                entityId: team.team_id,
                description: `Removed manager ${managerUserId} from team ${team.team_name}`,
                req
            });
        } catch (auditError) {
            console.error('Remove team manager audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: 'Team manager removed successfully',
            data: await getTeamDetails(team.team_id)
        });
    } catch (error) {
        console.error('Remove team manager error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not remove team manager'
        });
    }
};


module.exports = {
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
};