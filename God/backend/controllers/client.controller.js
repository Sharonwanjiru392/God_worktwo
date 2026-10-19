const { Client, Tenant } = require('../modules');


// Create Client
const createClient = async (req, res) => {
    try {

        const {
            client_name,
            tenant_id
        } = req.body;


        // Validate required fields
        if (!client_name) {
            return res.status(400).json({
                success: false,
                message: 'Client name is required'
            });
        }


        // Determine tenant
        let assignedTenantId = tenant_id;

        // Tenant Admin can only create clients
        // inside their own tenant
        if (req.user.role === 'TENANT_ADMIN') {
            assignedTenantId = req.user.tenantId;
        }


        // Tenant is required
        if (!assignedTenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required for this client'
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


        // Check duplicate client
        const existingClient = await Client.findOne({
            where: {
                tenant_id: assignedTenantId,
                client_name
            }
        });

        if (existingClient) {
            return res.status(409).json({
                success: false,
                message: 'This client already exists in this tenant'
            });
        }


        // Create client
        const client = await Client.create({
            client_name,
            tenant_id: assignedTenantId,
            status: 'ACTIVE'
        });


        return res.status(201).json({
            success: true,
            message: 'Client created successfully',
            data: client
        });

    } catch (error) {

        console.error('Create client error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
// Get all clients
const getAllClients = async (req, res) => {
    try {

        let where = {};

        // Super Admin can see all clients
        if (req.user.role !== 'SUPER_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const clients = await Client.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: clients
        });

    } catch (error) {

        console.error('Get clients error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get one client
const getClientById = async (req, res) => {
    try {

        const { id } = req.params;

        const client = await Client.findByPk(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: 'Client not found'
            });
        }


        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(client.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this client'
            });
        }


        return res.status(200).json({
            success: true,
            data: client
        });

    } catch (error) {

        console.error('Get client error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update Client

const updateClient = async (req, res) => {
    try {
        const { id } = req.params;
        const { client_name, status } = req.body;

        const client = await Client.findByPk(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: 'Client not found'
            });
        }

        // Ensure users can only update clients in their own tenant.
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(client.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this client'
            });
        }

        // Validate the client name if provided.
        if (
            client_name !== undefined &&
            (typeof client_name !== 'string' || !client_name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: 'Client name cannot be empty'
            });
        }

        // Validate status if provided.
        if (
            status !== undefined &&
            !['ACTIVE', 'INACTIVE'].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid client status'
            });
        }

        // Prevent duplicate client names within the same tenant.
        const updatedName =
            client_name !== undefined
                ? client_name.trim()
                : client.client_name;

        if (updatedName !== client.client_name) {
            const existingClient = await Client.findOne({
                where: {
                    tenant_id: client.tenant_id,
                    client_name: updatedName
                }
            });

            if (existingClient) {
                return res.status(409).json({
                    success: false,
                    message: 'This client already exists in this tenant'
                });
            }
        }

        // Save both fields when provided.
        await client.update({
            client_name: updatedName,
            status: status ?? client.status
        });

        return res.status(200).json({
            success: true,
            message: 'Client updated successfully',
            data: client
        });

    } catch (error) {
        console.error('Update client error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Update Client Status
const updateClientStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'ACTIVE',
            'INACTIVE'
        ];

        // Validate status
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid client status'
            });
        }

        const client = await Client.findByPk(id);

        if (!client) {
            return res.status(404).json({
                success: false,
                message: 'Client not found'
            });
        }

        // Tenant isolation
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(client.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this client'
            });
        }

        await client.update({
            status
        });

        return res.status(200).json({
            success: true,
            message: 'Client status updated successfully',
            data: client
        });

    } catch (error) {

        console.error('Update client status error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createClient,
    getAllClients,
    getClientById,
    updateClient,
    updateClientStatus
};