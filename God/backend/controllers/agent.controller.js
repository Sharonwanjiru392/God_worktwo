const { Agent, User, Tenant } = require('../modules');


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


module.exports = {
    createAgent,
    getAllAgents,
    getAgentById,
    updateAgent,
    updateAgentStatus,
    deactivateAgent
};