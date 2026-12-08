const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const {
    Tenant,
    User,
    PlatformSetting,
    Subscription,
    sequelize
} = require('../modules');

const {
    createAuditLog
} = require('../helpers/auditLogger');

const {
    createTenantDatabase,
    runTenantMigrations,
    dropTenantDatabase
} = require('../services/tenantDatabase.service');

const {
    createTenantUser,
    getTenantAdmin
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

        const normalizedEmail = String(admin_email).trim().toLowerCase();
        const existingAdmin = await User.findOne({ where: { email: normalizedEmail } });
        if (existingAdmin) {
            return res.status(409).json({ success: false, message: 'A user with this admin email already exists.' });
        }
        const temporaryPassword = crypto.randomBytes(12).toString('base64url');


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

        await createTenantUser({

                databaseName,

                email:
                    normalizedEmail,

                password:
                    temporaryPassword,

                role:
                    'TENANT_ADMIN',

                status:
                    'ACTIVE'

            });

        // Login authenticates against the platform User table, so add the
        // tenant admin there as well as to the tenant database.
        const platformAdmin = await User.create({
            email: normalizedEmail,
            password: temporaryPassword,
            role: 'TENANT_ADMIN',
            tenant_id: tenant.tenant_id,
            status: 'ACTIVE'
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
                        platformAdmin.user_id,

                    email:
                        platformAdmin.email,

                    role:
                        platformAdmin.role,

                    status:
                        platformAdmin.status

                }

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

                include: [{
                    model: User,
                    as: 'users',
                    attributes: ['user_id', 'email', 'status'],
                    where: { role: 'TENANT_ADMIN' },
                    required: false
                }],

                order: [
                    ['createdAt', 'DESC']
                ]

            });

        const result = [];
        for (const tenant of tenants) {
            const item = tenant.toJSON();
            let admin = item.users?.[0] || null;
            if (!admin) {
                try { admin = await getTenantAdmin(`collectpro_tenant_${tenant.tenant_id}`); }
                catch (error) { console.warn(`Could not read admin contact for tenant ${tenant.tenant_id}:`, error.message); }
            }
            item.admin_email = admin?.email || null;
            result.push(item);
        }

        return res.status(200).json({

            success: true,

            data: result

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
            await Tenant.findByPk(id, {
                include: [{
                    model: User,
                    as: 'users',
                    attributes: ['user_id', 'email', 'status'],
                    where: { role: 'TENANT_ADMIN' },
                    required: false
                }]
            });

        if (!tenant) {

            return res.status(404).json({

                success: false,

                message:
                    'Tenant not found'

            });

        }


        const result = tenant.toJSON();
        let admin = result.users?.[0] || null;
        if (!admin) {
            try { admin = await getTenantAdmin(`collectpro_tenant_${tenant.tenant_id}`); }
            catch (error) { console.warn(`Could not read admin contact for tenant ${tenant.tenant_id}:`, error.message); }
        }
        result.admin_email = admin?.email || null;

        return res.status(200).json({

            success: true,

            data: result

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

const resetTenantAdminPassword = async (req, res) => {
    try {
        const tenantId = Number(req.params.id);
        const password = String(req.body?.password || '');
        const tenant = await Tenant.findByPk(tenantId);
        if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found.' });
        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters.' });
        }

        let admin = await User.findOne({ where: { tenant_id: tenantId, role: 'TENANT_ADMIN' }, order: [['createdAt', 'ASC']] });
        if (!admin) {
            const email = String(req.body?.admin_email || '').trim().toLowerCase();
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return res.status(400).json({ success: false, message: 'Enter the Tenant Admin email to restore login access.' });
            }
            const tenantAdmin = await getTenantAdmin(`collectpro_tenant_${tenantId}`);
            if (!tenantAdmin || String(tenantAdmin.email).trim().toLowerCase() !== email) {
                return res.status(400).json({ success: false, message: 'That email does not match the Tenant Admin account stored for this tenant.' });
            }
            const emailOwner = await User.findOne({ where: { email } });
            if (emailOwner) return res.status(409).json({ success: false, message: 'That email is already used by another account.' });
            admin = await User.create({ email, password, role: 'TENANT_ADMIN', tenant_id: tenantId, status: 'ACTIVE' });
        } else {
            await admin.update({ password, status: 'ACTIVE', failed_login_attempts: 0, locked_until: null, password_changed_at: new Date() });
        }

        await createAuditLog({ userId: req.user.userId, tenantId, action: 'RESET_TENANT_ADMIN_PASSWORD', entityType: 'USER', entityId: admin.user_id, description: `Reset Tenant Admin password for ${tenant.tenant_name}.`, req });
        return res.json({ success: true, message: 'Tenant Admin password updated.', data: { user_id: admin.user_id, email: admin.email } });
    } catch (error) {
        console.error('Tenant Admin password reset failed:', error);
        return res.status(500).json({ success: false, message: 'Could not update the Tenant Admin password.' });
    }
};

const uploadTenantLogo = async (req, res) => {
    try {
        const tenant = await Tenant.findByPk(req.params.id);
        if (!tenant) {
            if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(404).json({ success: false, message: 'Tenant not found.' });
        }
        if (!req.file) return res.status(400).json({ success: false, message: 'Choose a JPG, PNG, or WEBP logo.' });

        const oldLogo = tenant.logo_url;
        const logoUrl = `/uploads/tenant-logos/${req.file.filename}`;
        await tenant.update({ logo_url: logoUrl });
        await createAuditLog({ userId: req.user.userId, tenantId: tenant.tenant_id, action: 'UPLOAD_TENANT_LOGO', entityType: 'TENANT', entityId: tenant.tenant_id, description: `Uploaded a logo for ${tenant.tenant_name}.`, req });

        if (oldLogo?.startsWith('/uploads/tenant-logos/')) {
            const oldPath = path.join(__dirname, '..', oldLogo.replace(/^\/+/, ''));
            if (oldPath !== req.file.path) fs.promises.unlink(oldPath).catch(() => {});
        }
        return res.json({ success: true, message: 'Tenant logo uploaded.', data: { logo_url: logoUrl } });
    } catch (error) {
        if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
        console.error('Tenant logo upload failed:', error);
        return res.status(500).json({ success: false, message: 'Could not upload the tenant logo.' });
    }
};

const deleteTenant = async (req, res) => {
    const tenantId = Number(req.params.id);
    let transaction;
    let foreignKeysDisabled = false;
    try {
        const tenant = await Tenant.findByPk(tenantId);
        if (!tenant) return res.status(404).json({ success: false, message: 'Tenant not found.' });
        if (tenant.status !== 'INACTIVE') return res.status(409).json({ success: false, message: 'Deactivate the tenant before deleting it.' });
        if (String(req.body?.confirm_name || '').trim() !== tenant.tenant_name) {
            return res.status(400).json({ success: false, message: 'Type the exact tenant name to confirm permanent deletion.' });
        }

        const databaseName = `collectpro_tenant_${tenantId}`;
        await dropTenantDatabase(databaseName);

        transaction = await sequelize.transaction();
        await sequelize.query('SET FOREIGN_KEY_CHECKS = 0', { transaction });
        foreignKeysDisabled = true;
        const [tables] = await sequelize.query(
            "SELECT TABLE_NAME AS table_name FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'tenant_id' AND TABLE_NAME <> 'tenants' GROUP BY TABLE_NAME",
            { transaction }
        );
        for (const row of tables) {
            const tableName = String(row.table_name || row.TABLE_NAME || '');
            if (!/^[A-Za-z0-9_]+$/.test(tableName)) continue;
            if (tableName === 'audit_logs') {
                await sequelize.query('UPDATE `audit_logs` SET `tenant_id` = NULL, `user_id` = NULL WHERE `tenant_id` = :tenantId', { replacements: { tenantId }, transaction });
            } else {
                await sequelize.query(`DELETE FROM \`${tableName}\` WHERE \`tenant_id\` = :tenantId`, { replacements: { tenantId }, transaction });
            }
        }
        await sequelize.query('SET FOREIGN_KEY_CHECKS = 1', { transaction });
        foreignKeysDisabled = false;
        await tenant.destroy({ transaction });
        await transaction.commit();
        transaction = null;

        if (tenant.logo_url?.startsWith('/uploads/tenant-logos/')) {
            const logoPath = path.join(__dirname, '..', tenant.logo_url.replace(/^\/+/, ''));
            fs.promises.unlink(logoPath).catch(() => {});
        }
        await createAuditLog({ userId: req.user.userId, tenantId: null, action: 'DELETE_TENANT', entityType: 'TENANT', entityId: tenantId, description: `Permanently deleted tenant ${tenant.tenant_name} and its tenant database.`, req });
        return res.json({ success: true, message: 'Tenant and its tenant database were permanently deleted.' });
    } catch (error) {
        if (transaction && !transaction.finished) {
            if (foreignKeysDisabled) await sequelize.query('SET FOREIGN_KEY_CHECKS = 1', { transaction }).catch(() => {});
            await transaction.rollback().catch(() => {});
        }
        console.error('Tenant deletion failed:', error);
        return res.status(500).json({ success: false, message: 'Could not completely delete the tenant. If the tenant was deactivated, it remains inactive; try the delete again.' });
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
    resetTenantAdminPassword,
    uploadTenantLogo,
    deleteTenant,
    activateTenant,
    deactivateTenant
};
