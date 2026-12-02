const {
    Tenant,
    User,
    PlatformSetting,
    Subscription
} = require('../modules');

const {
    createAuditLog
} = require('../helpers/auditLogger');

const {
    createTenantDatabase,
    runTenantMigrations
} = require('../services/tenantDatabase.service');

const {
    createTenantUser
} = require('../services/tenantUser.service');


// ==========================================
// CREATE TENANT
// ==========================================

const createTenant = async (req, res) => {

    try {

        const {
            tenant_name,
            admin_email,
            monthly_collection_target
        } = req.body;


        // ==========================================
        // VALIDATE REQUIRED FIELDS
        // ==========================================

        if (!tenant_name || !admin_email) {

            return res.status(400).json({
                success: false,
                message:
                    'Tenant name and admin email are required'
            });

        }


        // ==========================================
        // CHECK TENANT NAME
        // ==========================================

        const existingTenant =
            await Tenant.findOne({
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


        // ==========================================
        // GENERATE TEMPORARY PASSWORD
        // ==========================================

        const temporaryPassword =
            Math.random().toString(36).slice(-8) +
            Math.floor(Math.random() * 10);


        // ==========================================
        // GET TRIAL PERIOD
        // ==========================================

        const trialSetting =
            await PlatformSetting.findOne({
                where: {
                    setting_key: 'trial_period_days'
                }
            });

        const trialPeriodDays =
            Number(
                trialSetting?.setting_value || 30
            );


        // ==========================================
        // CALCULATE TRIAL DATES
        // ==========================================

        const trialStartDate = new Date();

        const trialEndDate =
            new Date(trialStartDate);

        trialEndDate.setDate(
            trialEndDate.getDate() +
            trialPeriodDays
        );


        // ==========================================
        // CREATE TENANT IN PLATFORM DATABASE
        // ==========================================

        const tenant =
            await Tenant.create({

                tenant_name,

                monthly_collection_target:
                    monthly_collection_target || 0,

                status: 'ACTIVE'

            });


        // ==========================================
        // CREATE TENANT DATABASE
        // ==========================================

        const databaseName =
            `collectpro_tenant_${tenant.tenant_id}`;


        await createTenantDatabase(
            databaseName
        );


        // ==========================================
        // CREATE TENANT TABLES
        // ==========================================

        await runTenantMigrations(
            databaseName
        );


        // ==========================================
        // CREATE TRIAL SUBSCRIPTION
        // ==========================================

        const subscription =
            await Subscription.create({

                tenant_id:
                    tenant.tenant_id,

                plan: 'TRIAL',

                status: 'TRIAL',

                start_date:
                    trialStartDate,

                end_date:
                    trialEndDate,

                amount: 0,

                currency: 'KES',

                payment_status: 'PENDING'

            });


        // ==========================================
        // CREATE TENANT ADMIN
        // ==========================================

        const admin =
            await createTenantUser({

                databaseName,

                email:
                    admin_email,

                password:
                    temporaryPassword,

                role:
                    'TENANT_ADMIN',

                status:
                    'ACTIVE'

            });


        // ==========================================
        // CREATE PLATFORM AUDIT LOG
        // ==========================================

        await createAuditLog({

            userId:
                req.user.userId,

            tenantId:
                tenant.tenant_id,

            action:
                'CREATE_TENANT',

            entityType:
                'TENANT',

            entityId:
                tenant.tenant_id,

            description:
                `Created tenant ${tenant.tenant_name}`,

            req

        });


        // ==========================================
        // RESPONSE
        // ==========================================

        return res.status(201).json({

            success: true,

            message:
                'Tenant, database and Tenant Admin created successfully',

            data: {

                tenant: {

                    tenant_id:
                        tenant.tenant_id,

                    tenant_name:
                        tenant.tenant_name,

                    database_name:
                        databaseName,

                    status:
                        tenant.status

                },

                subscription: {

                    subscription_id:
                        subscription.subscription_id,

                    plan:
                        subscription.plan,

                    status:
                        subscription.status,

                    start_date:
                        subscription.start_date,

                    end_date:
                        subscription.end_date,

                    amount:
                        subscription.amount,

                    currency:
                        subscription.currency,

                    payment_status:
                        subscription.payment_status

                },

                admin: {

                    user_id:
                        admin.user_id,

                    email:
                        admin.email,

                    role:
                        admin.role,

                    status:
                        admin.status

                },

                temporaryPassword

            }

        });

    } catch (error) {

        console.error(
            'Create tenant error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }

};


// ==========================================
// GET ALL TENANTS
// ==========================================

const getAllTenants = async (req, res) => {

    try {

        const tenants =
            await Tenant.findAll({

                order: [
                    ['createdAt', 'DESC']
                ]

            });

        return res.status(200).json({

            success: true,

            data: tenants

        });

    } catch (error) {

        console.error(
            'Get tenants error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }

};


// ==========================================
// GET ONE TENANT
// ==========================================

const getTenantById = async (req, res) => {

    try {

        const { id } = req.params;


        // Tenant Admin can only access own tenant
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(req.user.tenantId) !== Number(id)
        ) {

            return res.status(403).json({

                success: false,

                message:
                    'You do not have access to this tenant'

            });

        }


        const tenant =
            await Tenant.findByPk(id);

        if (!tenant) {

            return res.status(404).json({

                success: false,

                message:
                    'Tenant not found'

            });

        }


        return res.status(200).json({

            success: true,

            data: tenant

        });

    } catch (error) {

        console.error(
            'Get tenant error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }

};


// ==========================================
// UPDATE COLLECTION TARGET
// ==========================================


const updateTenantProfile = async (req, res) => {
    try {
        const { id } = req.params;
        if (req.user.role !== 'SUPER_ADMIN' && Number(req.user.tenantId) !== Number(id)) {
            return res.status(403).json({ success: false, message: 'You can only update your own tenant profile.' });
        }
        const fields = ['tenant_name','business_registration_number','business_address','official_email','contact_phone','website','logo_url','default_language','timezone','date_format','currency'];
        const updates = {};
        for (const field of fields) if (req.body[field] !== undefined) updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
        if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: 'At least one profile setting is required.' });
        if (updates.tenant_name !== undefined && !updates.tenant_name) return res.status(400).json({ success: false, message: 'Organization name cannot be empty.' });
        if (updates.official_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.official_email)) return res.status(400).json({ success: false, message: 'Enter a valid official email address.' });
        if (updates.currency && !/^[A-Z]{3}$/.test(updates.currency)) return res.status(400).json({ success: false, message: 'Currency must be a three-letter code.' });
          if (updates.default_language && !['en','sw'].includes(updates.default_language)) return res.status(400).json({ success:false, message:'Unsupported tenant language.' });
          if (updates.date_format && !['DD/MM/YYYY','MM/DD/YYYY','YYYY-MM-DD'].includes(updates.date_format)) return res.status(400).json({ success:false, message:'Unsupported date format.' });
          if (updates.timezone) { try { new Intl.DateTimeFormat('en-US',{timeZone:updates.timezone}); } catch { return res.status(400).json({success:false,message:'Enter a valid IANA time zone.'}); } }
        const tenant = await Tenant.findByPk(id);
        if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found.' });
        await tenant.update(updates);
        await createAuditLog({ userId: req.user.userId, tenantId: tenant.tenant_id, action: 'UPDATE_TENANT_PROFILE', entityType: 'TENANT', entityId: tenant.tenant_id, description: 'Updated tenant organization profile or regional preferences.', req });
        return res.json({ success: true, message: 'Tenant profile updated.', data: tenant });
    } catch (error) {
        console.error('Update tenant profile failed:', error);
        return res.status(500).json({ success: false, message: 'Failed to update tenant profile.' });
    }
};
const updateTenantCollectionTarget =
    async (req, res) => {

        try {

            const { id } = req.params;

            if (req.user.role !== 'SUPER_ADMIN' && Number(req.user.tenantId) !== Number(id)) {
                return res.status(403).json({ success: false, message: 'You can only update your own tenant settings' });
            }

            const {
                monthly_collection_target
            } = req.body;


            if (
                monthly_collection_target ===
                    undefined ||
                monthly_collection_target ===
                    null ||
                Number(
                    monthly_collection_target
                ) < 0
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        'A valid monthly collection target is required'

                });

            }


            const tenant =
                await Tenant.findByPk(id);

            if (!tenant) {

                return res.status(404).json({

                    success: false,

                    message:
                        'Tenant not found'

                });

            }


            tenant.monthly_collection_target =
                monthly_collection_target;

            await tenant.save();


            await createAuditLog({

                userId:
                    req.user.userId,

                tenantId:
                    tenant.tenant_id,

                action:
                    'UPDATE_TENANT',

                entityType:
                    'TENANT',

                entityId:
                    tenant.tenant_id,

                description:
                    `Updated monthly collection target for tenant ${tenant.tenant_name}`,

                req

            });


            return res.status(200).json({

                success: true,

                message:
                    'Monthly collection target updated successfully',

                data: {

                    tenant_id:
                        tenant.tenant_id,

                    tenant_name:
                        tenant.tenant_name,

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

                message:
                    'Internal server error'

            });

        }

    };


// ==========================================
// ACTIVATE TENANT
// ==========================================

const activateTenant = async (req, res) => {

    try {

        const { id } = req.params;

        const tenant =
            await Tenant.findByPk(id);

        if (!tenant) {

            return res.status(404).json({

                success: false,

                message:
                    'Tenant not found'

            });

        }


        if (tenant.status === 'ACTIVE') {

            return res.status(400).json({

                success: false,

                message:
                    'Tenant is already active'

            });

        }


        tenant.status = 'ACTIVE';

        await tenant.save();


        await createAuditLog({

            userId:
                req.user.userId,

            tenantId:
                tenant.tenant_id,

            action:
                'ACTIVATE_TENANT',

            entityType:
                'TENANT',

            entityId:
                tenant.tenant_id,

            description:
                `Activated tenant ${tenant.tenant_name}`,

            req

        });


        return res.status(200).json({

            success: true,

            message:
                'Tenant activated successfully',

            data: {

                tenant_id:
                    tenant.tenant_id,

                tenant_name:
                    tenant.tenant_name,

                status:
                    tenant.status

            }

        });

    } catch (error) {

        console.error(
            'Activate tenant error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }

};


// ==========================================
// DEACTIVATE TENANT
// ==========================================

const deactivateTenant = async (req, res) => {

    try {

        const { id } = req.params;

        const tenant =
            await Tenant.findByPk(id);

        if (!tenant) {

            return res.status(404).json({

                success: false,

                message:
                    'Tenant not found'

            });

        }


        if (tenant.status === 'INACTIVE') {

            return res.status(400).json({

                success: false,

                message:
                    'Tenant is already inactive'

            });

        }


        tenant.status = 'INACTIVE';

        await tenant.save();


        await createAuditLog({

            userId:
                req.user.userId,

            tenantId:
                tenant.tenant_id,

            action:
                'DEACTIVATE_TENANT',

            entityType:
                'TENANT',

            entityId:
                tenant.tenant_id,

            description:
                `Deactivated tenant ${tenant.tenant_name}`,

            req

        });


        return res.status(200).json({

            success: true,

            message:
                'Tenant deactivated successfully',

            data: {

                tenant_id:
                    tenant.tenant_id,

                tenant_name:
                    tenant.tenant_name,

                status:
                    tenant.status

            }

        });

    } catch (error) {

        console.error(
            'Deactivate tenant error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Internal server error'

        });

    }

};


module.exports = {
    getAllTenants,
    getTenantById,
    createTenant,
    updateTenantProfile,
    updateTenantCollectionTarget,
    activateTenant,
    deactivateTenant
};
