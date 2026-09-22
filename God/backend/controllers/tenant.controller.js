const {Tenant, User,PlatformSetting,Subscription} = require('../modules');

const { createAuditLog } = require('../helpers/auditLogger');

// Create tenant
const createTenant = async (req, res) => {
    try {
        const {
            tenant_name,
            admin_email,
            monthly_collection_target
        } = req.body;

        // Check required fields
        if (!tenant_name || !admin_email) {
            return res.status(400).json({
                success: false,
                message: 'Tenant name and admin email are required'
            });
        }

        // Check if tenant already exists
        const existingTenant = await Tenant.findOne({
            where: {
                tenant_name
            }
        });

        if (existingTenant) {
            return res.status(409).json({
                success: false,
                message: 'Tenant already exists'
            });
        }

        // Check if admin email already exists
        const existingUser = await User.findOne({
            where: {
                email: admin_email
            }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Admin email already exists'
            });
        }

        // Generate temporary password
        const temporaryPassword =
            Math.random().toString(36).slice(-8) +
            Math.floor(Math.random() * 10);

        // Get the platform trial period
        const trialSetting = await PlatformSetting.findOne({
            where: {
                setting_key: 'trial_period_days'
            }
        });

        const trialPeriodDays = Number(
            trialSetting?.setting_value || 30
        );

        // Calculate trial dates
        const trialStartDate = new Date();

        const trialEndDate = new Date(trialStartDate);

        trialEndDate.setDate(
            trialEndDate.getDate() + trialPeriodDays
        );

        // Create tenant
        const tenant = await Tenant.create({
            tenant_name,
            monthly_collection_target:
                monthly_collection_target || 0,
            status: 'ACTIVE'
        });

        // Create trial subscription
        const subscription = await Subscription.create({
            tenant_id: tenant.tenant_id,
            plan: 'TRIAL',
            status: 'TRIAL',
            start_date: trialStartDate,
            end_date: trialEndDate,
            amount: 0,
            currency: 'KES',
            payment_status: 'PENDING'
        });

        // Create Tenant Admin
        const admin = await User.create({
            email: admin_email,
            password: temporaryPassword,
            role: 'TENANT_ADMIN',
            tenant_id: tenant.tenant_id,
            status: 'ACTIVE'
        });

        // Create audit log
        await createAuditLog({
            userId: req.user.userId,
            tenantId: tenant.tenant_id,
            action: 'CREATE_TENANT',
            entityType: 'TENANT',
            entityId: tenant.tenant_id,
            description: `Created tenant ${tenant.tenant_name}`,
            req
        });

        return res.status(201).json({
            success: true,
            message: 'Tenant and Tenant Admin created successfully',
            data: {
                tenant: {
                    tenant_id: tenant.tenant_id,
                    tenant_name: tenant.tenant_name,
                    status: tenant.status
                },

                subscription: {
                    subscription_id:
                        subscription.subscription_id,
                    plan: subscription.plan,
                    status: subscription.status,
                    start_date: subscription.start_date,
                    end_date: subscription.end_date,
                    amount: subscription.amount,
                    currency: subscription.currency,
                    payment_status:
                        subscription.payment_status
                },

                admin: {
                    user_id: admin.user_id,
                    email: admin.email,
                    role: admin.role,
                    status: admin.status
                },

                temporaryPassword
            }
        });

    } catch (error) {
        console.error('Create tenant error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Get all tenants
const getAllTenants = async (req, res) => {
    try {
        const tenants = await Tenant.findAll({
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: tenants
        });

    } catch (error) {
        console.error('Get tenants error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Get one tenant
const getTenantById = async (req, res) => {
    try {
        const { id } = req.params;

        // Tenant Admin can only access their own tenant
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(req.user.tenantId) !== Number(id)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this tenant'
            });
        }

        const tenant = await Tenant.findByPk(id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: tenant
        });

    } catch (error) {
        console.error('Get tenant error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Update tenant monthly collection target
const updateTenantCollectionTarget = async (req, res) => {
    try {
        const { id } = req.params;
        const { monthly_collection_target } = req.body;

        // Validate target
        if (
            monthly_collection_target === undefined ||
            monthly_collection_target === null ||
            Number(monthly_collection_target) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid monthly collection target is required'
            });
        }

        const tenant = await Tenant.findByPk(id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        tenant.monthly_collection_target =
            monthly_collection_target;

        await tenant.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: tenant.tenant_id,
            action: 'UPDATE_TENANT',
            entityType: 'TENANT',
            entityId: tenant.tenant_id,
            description:
                `Updated monthly collection target for tenant ${tenant.tenant_name}`,
            req
        });

        return res.status(200).json({
            success: true,
            message:
                'Monthly collection target updated successfully',
            data: {
                tenant_id: tenant.tenant_id,
                tenant_name: tenant.tenant_name,
                monthly_collection_target:
                    tenant.monthly_collection_target
            }
        });

    } catch (error) {
        console.error(
            'Update tenant collection target error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Activate tenant
const activateTenant = async (req, res) => {
    try {
        const { id } = req.params;

        const tenant = await Tenant.findByPk(id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        if (tenant.status === 'ACTIVE') {
            return res.status(400).json({
                success: false,
                message: 'Tenant is already active'
            });
        }

        tenant.status = 'ACTIVE';

        await tenant.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: tenant.tenant_id,
            action: 'ACTIVATE_TENANT',
            entityType: 'TENANT',
            entityId: tenant.tenant_id,
            description:
                `Activated tenant ${tenant.tenant_name}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'Tenant activated successfully',
            data: {
                tenant_id: tenant.tenant_id,
                tenant_name: tenant.tenant_name,
                status: tenant.status
            }
        });

    } catch (error) {
        console.error('Activate tenant error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Deactivate tenant
const deactivateTenant = async (req, res) => {
    try {
        const { id } = req.params;

        const tenant = await Tenant.findByPk(id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        if (tenant.status === 'INACTIVE') {
            return res.status(400).json({
                success: false,
                message: 'Tenant is already inactive'
            });
        }

        tenant.status = 'INACTIVE';

        await tenant.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: tenant.tenant_id,
            action: 'DEACTIVATE_TENANT',
            entityType: 'TENANT',
            entityId: tenant.tenant_id,
            description:
                `Deactivated tenant ${tenant.tenant_name}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'Tenant deactivated successfully',
            data: {
                tenant_id: tenant.tenant_id,
                tenant_name: tenant.tenant_name,
                status: tenant.status
            }
        });

    } catch (error) {
        console.error('Deactivate tenant error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


module.exports = {
    getAllTenants,
    getTenantById,
    createTenant,
    updateTenantCollectionTarget,
    activateTenant,
    deactivateTenant
};
