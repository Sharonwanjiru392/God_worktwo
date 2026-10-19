const crypto = require('crypto');
const { Agent, User, Tenant, Account,Interaction, sequelize } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

// Create Agent
const createAgent = async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            extension_number,
            status,
            user_id,
            tenant_id
        } = req.body;


        // Validate required fields
        if (!first_name || !last_name) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required'
            });
        }


        // Determine tenant
        let assignedTenantId = tenant_id;

        // Tenant Admin can only create agents in their own tenant
        if (req.user.role === 'TENANT_ADMIN') {
            assignedTenantId = req.user.tenantId;
        }


        // Tenant is required
        if (!assignedTenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required for this agent'
            });
        }


        // Check tenant exists
        const tenant = await Tenant.findByPk(assignedTenantId);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }


        // If user account is linked, check it exists
        if (user_id) {
            const user = await User.findByPk(user_id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Linked user account not found'
                });
            }

            // Important: User must belong to same tenant
            if (Number(user.tenant_id) !== Number(assignedTenantId)) {
                return res.status(400).json({
                    success: false,
                    message: 'User must belong to the same tenant as the agent'
                });
            }
        }


        // Create agent
        const agent = await Agent.create({
            first_name,
            last_name,
            extension_number,
            status: status || 'OFFLINE',
            tenant_id: assignedTenantId,
            user_id: user_id || null
        });


        return res.status(201).json({
            success: true,
            message: 'Agent created successfully',
            data: agent
        });

    } catch (error) {

        console.error('Create agent error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Get all agents
const getAllAgents = async (req, res) => {
    try {

        let where = {};

        // Super Admin sees all agents
        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

       const agents = await Agent.findAll({
    where,
    include: [
        {
            model: User,
            as: 'user',
            attributes: [
                'user_id',
                'email',
                'role',
                'status',
                'profile_photo'
            ]
        }
    ],
    order: [['createdAt', 'DESC']]
});

        return res.status(200).json({
            success: true,
            data: agents
        });

    } catch (error) {

        console.error('Get agents error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Get one agent
const getAgentById = async (req, res) => {
    try {

        const { id } = req.params;

        const agent = await Agent.findByPk(id, {
    include: [
        {
            model: User,
            as: 'user',
            attributes: [
                'user_id',
                'email',
                'role',
                'status',
                'profile_photo'
            ]
        }
    ]
});
        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(agent.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this agent'
            });
        }


        return res.status(200).json({
            success: true,
            data: agent
        });

    } catch (error) {

        console.error('Get agent error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Update Agent
const updateAgent = async (req, res) => {
    try {

        const { id } = req.params;

        const agent = await Agent.findByPk(id);

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(agent.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this agent'
            });
        }


        const {
            first_name,
            last_name,
            extension_number,
            user_id
        } = req.body;


        await agent.update({
            first_name: first_name ?? agent.first_name,
            last_name: last_name ?? agent.last_name,
            extension_number: extension_number ?? agent.extension_number,
            user_id: user_id ?? agent.user_id
        });


        return res.status(200).json({
            success: true,
            message: 'Agent updated successfully',
            data: agent
        });

    } catch (error) {

        console.error('Update agent error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Update Agent Status
const updateAgentStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'AVAILABLE',
            'BUSY',
            'LUNCH',
            'BREAK',
            'OFFLINE'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid agent status'
            });
        }


        const agent = await Agent.findByPk(id);

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(agent.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this agent'
            });
        }


        await agent.update({
            status
        });


        return res.status(200).json({
            success: true,
            message: 'Agent status updated successfully',
            data: agent
        });

    } catch (error) {

        console.error('Update agent status error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Deactivate Agent
const deactivateAgent = async (req, res) => {
    try {

        const { id } = req.params;

        const agent = await Agent.findByPk(id);

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }

        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(agent.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this agent'
            });
        }

        // Deactivate agent
        await agent.update({
            is_active: false
        });

        return res.status(200).json({
            success: true,
            message: 'Agent deactivated successfully',
            data: agent
        });

    } catch (error) {

        console.error('Deactivate agent error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Permanently delete an Agent and its linked User
const deleteAgent = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { id } = req.params;

        const agent = await Agent.findByPk(id, { transaction });

        if (!agent) {
            await transaction.rollback();

            return res.status(404).json({
                success: false,
                message: 'Agent not found'
            });
        }

        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(agent.tenant_id) !== Number(req.user.tenantId)
        ) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You do not have access to this agent'
            });
        }

        // Do not delete an agent that still has assigned accounts.
        const assignedAccounts = await Account.count({
            where: {
                assigned_agent_id: agent.agent_id
            },
            transaction
        });

        if (assignedAccounts > 0) {
            await transaction.rollback();

            return res.status(409).json({
                success: false,
                message:
                    'This agent has assigned accounts. Reassign those accounts before deleting the agent.'
            });
        }

        // Preserve interaction history.
        const interactionCount = await Interaction.count({
            where: {
                agent_id: agent.agent_id
            },
            transaction
        });

        if (interactionCount > 0) {
            await transaction.rollback();

            return res.status(409).json({
                success: false,
                message:
                    'This agent has interaction history. The agent cannot be permanently deleted until that history is safely reassigned or archived.'
            });
        }

        const linkedUser = agent.user_id
            ? await User.findByPk(agent.user_id, { transaction })
            : null;

        // Never let a Tenant Admin delete another administrator
        // through the linked Agent record.
        if (
            linkedUser &&
            req.user.role === 'TENANT_ADMIN' &&
            ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(linkedUser.role)
        ) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You cannot delete administrator accounts'
            });
        }

        // Protect against deleting the currently logged-in account.
        if (
            linkedUser &&
            Number(linkedUser.user_id) === Number(req.user.userId)
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        const deletedAgentId = agent.agent_id;
        const deletedUserId = linkedUser?.user_id;
        const deletedEmail = linkedUser?.email;

        // Delete the Agent first, then its linked User.
        await agent.destroy({ transaction });

        if (linkedUser) {
            await linkedUser.destroy({ transaction });
        }

        await transaction.commit();

        // Log after deletion, because audit records may reference users.
        try {
            await createAuditLog({
                userId: req.user.userId,
                tenantId: agent.tenant_id,
                action: 'DELETE_AGENT',
                entityType: 'AGENT',
                entityId: deletedAgentId,
                description: deletedUserId
                    ? `Deleted agent ${deletedAgentId} and linked user ${deletedEmail}`
                    : `Deleted unlinked agent ${deletedAgentId}`,
                req
            });
        } catch (auditError) {
            console.error('Delete agent audit log error:', auditError);
        }

        return res.status(200).json({
            success: true,
            message: deletedUserId
                ? 'Agent and linked user deleted successfully'
                : 'Agent deleted successfully'
        });
    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error('Delete agent error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not delete agent and linked user'
        });
    }
};


module.exports = {
    createAgent,
    getAllAgents,
    getAgentById,
    updateAgent,
    updateAgentStatus,
    deactivateAgent,
    deleteAgent
};