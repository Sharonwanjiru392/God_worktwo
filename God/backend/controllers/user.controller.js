const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { User, Tenant, Account, Agent, Interaction, TenantConfiguration, TenantRole, PlatformSetting, sequelize } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

// Get all users
const getAllUsers = async (req, res) => {
    try {
        const where = {};

        if (req.user.role === 'TENANT_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const users = await User.findAll({
            where,
            attributes: {
                exclude: ['password']
            },
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: users
        });

    } catch (error) {
        console.error('Get users error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Import users from CSV
const importUsers = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a CSV file'
            });
        }

        const csvContent = req.file.buffer.toString('utf8');

        let records;

        try {
            records = parse(csvContent, {
                bom: true,
                skip_empty_lines: true,
                trim: true,
                columns: (headers) =>
                    headers.map((header) =>
                        header.trim().toLowerCase()
                    ),
                relax_column_count: false
            });
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: 'Invalid CSV file. Please check its headers and rows.'
            });
        }

        if (records.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'The CSV file contains no user records'
            });
        }

        const requiredHeaders = ['email', 'role'];
        const actualHeaders = Object.keys(records[0] || {});

        const missingHeaders = requiredHeaders.filter(
            (header) => !actualHeaders.includes(header)
        );

        if (missingHeaders.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Missing required CSV columns: ${missingHeaders.join(', ')}`
            });
        }

        const allowedRoles = [
            'TENANT_ADMIN',
            'MANAGER',
            'AGENT',
            'FINANCE_OFFICER'
        ];

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const results = [];
        const seenEmails = new Set();

        let imported = 0;
        let failed = 0;
        let skipped = 0;

        for (let index = 0; index < records.length; index++) {
            const record = records[index];
            const rowNumber = index + 2;

            const email = String(record.email || '')
                .trim()
                .toLowerCase();

            const role = String(record.role || '')
                .trim()
                .toUpperCase();

            const tenantId = isSuperAdmin
                ? String(record.tenant_id || '').trim()
                : String(req.user.tenantId || '');

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                failed++;

                results.push({
                    row: rowNumber,
                    email: email || null,
                    status: 'FAILED',
                    message: 'A valid email address is required'
                });

                continue;
            }

            if (seenEmails.has(email)) {
                skipped++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'SKIPPED',
                    message: 'Duplicate email in this CSV file'
                });

                continue;
            }

            seenEmails.add(email);

            if (!allowedRoles.includes(role)) {
                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'Invalid role. Use TENANT_ADMIN, MANAGER, AGENT or FINANCE_OFFICER'
                });

                continue;
            }

            if (
                req.user.role === 'TENANT_ADMIN' &&
                role === 'TENANT_ADMIN'
            ) {
                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'Tenant Admins cannot bulk-create other Tenant Admin accounts'
                });

                continue;
            }

            if (!tenantId || !/^\d+$/.test(tenantId)) {
                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'A valid tenant_id is required'
                });

                continue;
            }

            const tenantExists = await Tenant.findByPk(Number(tenantId));

            if (!tenantExists) {
                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'The specified tenant does not exist'
                });

                continue;
            }

            // Agent rows require first_name and last_name.
            if (
                role === 'AGENT' &&
                (
                    typeof record.first_name !== 'string' ||
                    !record.first_name.trim() ||
                    typeof record.last_name !== 'string' ||
                    !record.last_name.trim()
                )
            ) {
                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'AGENT rows must include first_name and last_name CSV columns'
                });

                continue;
            }

            try {
                const existingUser = await User.findOne({
                    where: {
                        email,
                        tenant_id: Number(tenantId)
                    }
                });

                if (existingUser) {
                    skipped++;

                    results.push({
                        row: rowNumber,
                        email,
                        status: 'SKIPPED',
                        message: 'Email already exists in this tenant'
                    });

                    continue;
                }

                const temporaryPassword = crypto
                    .randomBytes(32)
                    .toString('hex');

                const invitationToken = crypto
                    .randomBytes(32)
                    .toString('hex');

                const invitationExpiresAt = new Date(
                    Date.now() + 24 * 60 * 60 * 1000
                );

                const user = await User.create({
                    email,
                    password: temporaryPassword,
                    role,
                    tenant_id: Number(tenantId),
                    status: 'PENDING',
                    invitation_token: invitationToken,
                    invitation_expires_at: invitationExpiresAt
                });

                // Automatically create the matching Agent profile.
                if (role === 'AGENT') {
                    try {
                        await Agent.create({
                            first_name: record.first_name.trim(),
                            last_name: record.last_name.trim(),
                            extension_number: record.extension_number
                                ? String(record.extension_number).trim()
                                : null,
                            tenant_id: Number(tenantId),
                            user_id: user.user_id,
                            status: 'OFFLINE',
                            is_active: true
                        });
                    } catch (agentError) {
                        await user.destroy();
                        throw agentError;
                    }
                }

                await createAuditLog({
                    userId: req.user.userId,
                    tenantId: Number(tenantId),
                    action: 'IMPORT_USER',
                    entityType: 'USER',
                    entityId: user.user_id,
                    description: `Imported user invitation for ${email}`,
                    req
                });

                imported++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'IMPORTED',
                    message: 'User invitation created successfully',
                    invitation_link: `http://localhost:5173/activate-account?token=${invitationToken}`
                });

            } catch (error) {
                console.error(
                    `Import user row ${rowNumber} error:`,
                    error
                );

                failed++;

                results.push({
                    row: rowNumber,
                    email,
                    status: 'FAILED',
                    message: 'Could not create this user'
                });
            }
        }

        await createAuditLog({
            userId: req.user.userId,
            tenantId: req.user.tenantId,
            action: 'IMPORT_USERS',
            entityType: 'USER',
            description: `Bulk user import completed: ${imported} imported, ${skipped} skipped, ${failed} failed`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'User import completed',
            summary: {
                total: records.length,
                imported,
                skipped,
                failed
            },
            results
        });

    } catch (error) {
        console.error('Import users error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not import users'
        });
    }
};


// Get one user
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findByPk(id, {
            attributes: {
                exclude: ['password']
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(user.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this user'
            });
        }

        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error('Get user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Export users to CSV
const exportUsers = async (req, res) => {
    try {
        const where = {};

        if (req.user.role === 'TENANT_ADMIN') {
            where.tenant_id = req.user.tenantId;
        }

        const users = await User.findAll({
            where,
            attributes: [
                'user_id',
                'email',
                'role',
                'status',
                'tenant_id',
                'createdAt'
            ],
            order: [['createdAt', 'DESC']]
        });

        const escapeCsv = (value) => {
            const safeValue = String(value ?? '')
                .replace(/"/g, '""');

            return `"${safeValue}"`;
        };

        const headers = [
            'User ID',
            'Email',
            'Role',
            'Status',
            'Tenant ID',
            'Created At'
        ];

        const rows = users.map((user) => [
            user.user_id,
            user.email,
            user.role,
            user.status,
            user.tenant_id,
            user.createdAt
        ]);

        const csv = [
            headers,
            ...rows
        ]
            .map((row) => row.map(escapeCsv).join(','))
            .join('\r\n');

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
            'Content-Disposition',
            'attachment; filename="collectpro-users.csv"'
        );

        return res.status(200).send('\uFEFF' + csv);

    } catch (error) {
        console.error('Export users error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not export users'
        });
    }
};
// Create user
const createUser = async (req, res) => {
    try {
        const {
            email,
            role,
            tenant_id,
            first_name,
            last_name,
            extension_number,
            custom_role_id
        } = req.body;

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const isTenantAdmin = req.user.role === 'TENANT_ADMIN';

        if (!isSuperAdmin && !isTenantAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You are not allowed to create users'
            });
        }

        if (
            typeof email !== 'string' ||
            !email.trim() ||
            typeof role !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email and role are required'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedRole = role.trim().toUpperCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        // Agent profiles require a first and last name.
        if (
            normalizedRole === 'AGENT' &&
            (
                typeof first_name !== 'string' ||
                !first_name.trim() ||
                typeof last_name !== 'string' ||
                !last_name.trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required when creating an agent'
            });
        }

        const allowedRoles = isSuperAdmin
            ? [
                'SUPER_ADMIN',
                'TENANT_ADMIN',
                'MANAGER',
                'AGENT',
                'FINANCE_OFFICER',
                'QA_OFFICER'
            ]
            : [
                'MANAGER',
                'AGENT',
                'FINANCE_OFFICER',
                'QA_OFFICER'
            ];

        if (!allowedRoles.includes(normalizedRole)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role or insufficient permission to assign this role'
            });
        }

        // Tenant Admins can only create users in their own tenant.
        const assignedTenantId = isTenantAdmin
            ? req.user.tenantId
            : tenant_id;

        if (normalizedRole === 'SUPER_ADMIN') {
            if (!isSuperAdmin) {
                return res.status(403).json({
                    success: false,
                    message: 'Tenant Admin cannot create Super Admin accounts'
                });
            }
        } else if (
            assignedTenantId === undefined ||
            assignedTenantId === null ||
            !/^\d+$/.test(String(assignedTenantId)) ||
            Number(assignedTenantId) < 1
        ) {
            return res.status(400).json({
                success: false,
                message: 'A valid tenant is required for this user'
            });
        }

        if (normalizedRole !== 'SUPER_ADMIN') {
            const tenant = await Tenant.findByPk(
                Number(assignedTenantId)
            );

            if (!tenant) {
                return res.status(404).json({
                    success: false,
                    message: 'The specified tenant does not exist'
                });
            }
        }

        let customRoleId=null;
        if(custom_role_id!==undefined&&custom_role_id!==null&&String(custom_role_id)!==''){
            const customRole=await TenantRole.findOne({where:{tenant_role_id:Number(custom_role_id),tenant_id:Number(assignedTenantId),base_role:normalizedRole}});
            if(!customRole)return res.status(400).json({success:false,message:'The selected custom role does not belong to this tenant or user type.'});
            customRoleId=customRole.tenant_role_id;
        }

        const existingUser = await User.findOne({
            where: {
                email: normalizedEmail,
                tenant_id: normalizedRole === 'SUPER_ADMIN'
                    ? null
                    : Number(assignedTenantId)
            }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'A user with this email already exists in this tenant'
            });
        }

        const temporaryPassword = crypto
            .randomBytes(32)
            .toString('hex');

        const invitationToken = crypto
            .randomBytes(32)
            .toString('hex');

        const invitationExpiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        const user = await User.create({
            email: normalizedEmail,
            password: temporaryPassword,
            role: normalizedRole,
            custom_role_id: customRoleId,
            tenant_id: normalizedRole === 'SUPER_ADMIN'
                ? null
                : Number(assignedTenantId),
            status: 'PENDING',
            invitation_token: invitationToken,
            invitation_expires_at: invitationExpiresAt
        });

        // Automatically create an Agent profile for AGENT users.
        if (normalizedRole === 'AGENT') {
            try {
                await Agent.create({
                    first_name: first_name.trim(),
                    last_name: last_name.trim(),
                    extension_number: extension_number
                        ? String(extension_number).trim()
                        : null,
                    tenant_id: Number(assignedTenantId),
                    user_id: user.user_id,
                    status: 'OFFLINE',
                    is_active: true
                });
            } catch (agentError) {
                await user.destroy();
                throw agentError;
            }
        }

        await createAuditLog({
            userId: req.user.userId,
            tenantId: user.tenant_id,
            action: 'CREATE_USER',
            entityType: 'USER',
            entityId: user.user_id,
            description: `Created user invitation for ${user.email}`,
            req
        });

        const invitationLink =
            `http://localhost:5173/activate-account?token=${invitationToken}`;

        return res.status(201).json({
            success: true,
            message: 'User created successfully. Invitation generated.',
            data: {
                id: user.user_id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id,
                status: user.status,
                invitation_expires_at: user.invitation_expires_at,
                invitation_link: invitationLink
            }
        });

    } catch (error) {
        console.error('Create user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Activate user account
const activateUser = async (req, res) => {
    try {
        const {
            token,
            password,
            confirmPassword
        } = req.body;

        if (!token || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token, password and confirm password are required'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match'
            });
        }

        const user = await User.findOne({
            where: {
                invitation_token: token
            }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired invitation link'
            });
        }

        if (
            !user.invitation_expires_at ||
            new Date(user.invitation_expires_at) < new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: 'This invitation link has expired'
            });
        }

        if (user.status !== 'PENDING') {
            return res.status(400).json({
                success: false,
                message: 'This account has already been activated'
            });
        }

const tenantConfig = user.tenant_id ? await TenantConfiguration.findOne({ where:{ tenant_id:user.tenant_id } }) : null;
        const globalMinimum = await PlatformSetting.findOne({ where:{setting_key:'minimum_password_length'} });
        const minimumLength = Math.max(Number(tenantConfig?.settings?.security?.password_min_length || 8), Number(globalMinimum?.setting_value || 8));
        if (password.length < minimumLength) return res.status(400).json({ success:false, message:`Password must be at least ${minimumLength} characters long.` });

        user.password = password;
        user.password_changed_at = new Date();
        user.failed_login_attempts = 0;
        user.locked_until = null;
        user.status = 'ACTIVE';
        user.invitation_token = null;
        user.invitation_expires_at = null;

        await user.save();

        await createAuditLog({
            userId: user.user_id,
            tenantId: user.tenant_id,
            action: 'ACTIVATE_USER',
            entityType: 'USER',
            entityId: user.user_id,
            description: `User activated their account: ${user.email}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'Account activated successfully. You can now log in.'
        });

    } catch (error) {
        console.error('Activate user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


 // Resend an account activation invitation
const resendInvitation = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const isTenantAdmin = req.user.role === 'TENANT_ADMIN';

        if (!isSuperAdmin && !isTenantAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You are not allowed to resend invitations'
            });
        }

        // Tenant Admins can only resend invitations within their own tenant.
        if (
            isTenantAdmin &&
            (
                user.tenant_id == null ||
                Number(user.tenant_id) !== Number(req.user.tenantId)
            )
        ) {
            return res.status(403).json({
                success: false,
                message: 'You can only resend invitations for users in your own organization'
            });
        }

        // Tenant Admins cannot manage other administrator accounts.
        if (
            isTenantAdmin &&
            ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(user.role)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You cannot resend invitations for administrator accounts'
            });
        }

        // Only accounts awaiting activation can receive a new invitation.
        if (user.status !== 'PENDING') {
            return res.status(400).json({
                success: false,
                message: 'Only pending users can receive a new activation invitation'
            });
        }

        // Invalidate the old link and generate a new 24-hour invitation.
        const invitationToken = crypto.randomBytes(32).toString('hex');

        const invitationExpiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        user.invitation_token = invitationToken;
        user.invitation_expires_at = invitationExpiresAt;

        await user.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: user.tenant_id,
            action: 'RESEND_USER_INVITATION',
            entityType: 'USER',
            entityId: user.user_id,
            description: `Resent activation invitation for ${user.email}`,
            req
        });

        const invitationLink =
            `http://localhost:5173/activate-account?token=${invitationToken}`;

        return res.status(200).json({
            success: true,
            message: 'A new activation invitation has been generated successfully.',
            data: {
                id: user.user_id,
                email: user.email,
                status: user.status,
                invitation_expires_at: invitationExpiresAt,
                invitation_link: invitationLink
            }
        });
    } catch (error) {
        console.error('Resend invitation error:', error);

        return res.status(500).json({
            success: false,
            message: 'Could not resend the activation invitation'
        });
    }
};

// Update user

const updateUser = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const { id } = req.params;
        const {
            email,
            role,
            status,
            first_name,
            last_name,
            extension_number,
            custom_role_id
        } = req.body;

        const user = await User.findByPk(id, { transaction });

        if (!user) {
            await transaction.rollback();

            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const isTenantAdmin = req.user.role === 'TENANT_ADMIN';

        if (!isSuperAdmin && !isTenantAdmin) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You are not allowed to edit users'
            });
        }

        if (
            isTenantAdmin &&
            (
                user.tenant_id == null ||
                Number(user.tenant_id) !== Number(req.user.tenantId)
            )
        ) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You do not have access to this user'
            });
        }

        if (
            isTenantAdmin &&
            ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(user.role)
        ) {
            await transaction.rollback();

            return res.status(403).json({
                success: false,
                message: 'You cannot modify this administrator account'
            });
        }

        const allowedRoles = isSuperAdmin
            ? [
                'SUPER_ADMIN',
                'TENANT_ADMIN',
                'MANAGER',
                'AGENT',
                'FINANCE_OFFICER',
                'QA_OFFICER'
            ]
            : [
                'MANAGER',
                'AGENT',
                'FINANCE_OFFICER',
                'QA_OFFICER'
            ];

        if (
            role !== undefined &&
            !allowedRoles.includes(role)
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'Invalid role or insufficient permission to assign this role'
            });
        }

        const allowedStatuses = ['PENDING', 'ACTIVE', 'INACTIVE'];

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'Invalid user status'
            });
        }

        if (
            user.status === 'PENDING' &&
            status !== undefined &&
            status !== 'PENDING'
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'This user must complete invitation activation before their status can be changed'
            });
        }

        if (
            user.status !== 'PENDING' &&
            status === 'PENDING'
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'An activated account cannot be changed back to PENDING'
            });
        }

        if (email !== undefined) {
            if (typeof email !== 'string' || !email.trim()) {
                await transaction.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'A valid email address is required'
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                await transaction.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'Please provide a valid email address'
                });
            }

            if (normalizedEmail !== user.email.toLowerCase()) {
                const existingUser = await User.findOne({
                    where: {
                        email: normalizedEmail,
                        tenant_id: user.tenant_id
                    },
                    transaction
                });

                if (existingUser) {
                    await transaction.rollback();

                    return res.status(409).json({
                        success: false,
                        message: 'A user with this email already exists in this tenant'
                    });
                }
            }

            user.email = normalizedEmail;
        }

        const previousRole = user.role;
        const nextRole = role ?? user.role;
        let nextCustomRoleId=user.custom_role_id;
        if(custom_role_id!==undefined){
            if(custom_role_id===null||String(custom_role_id)==='')nextCustomRoleId=null;
            else{
                const customRole=await TenantRole.findOne({where:{tenant_role_id:Number(custom_role_id),tenant_id:user.tenant_id,base_role:nextRole},transaction});
                if(!customRole){await transaction.rollback();return res.status(400).json({success:false,message:'The selected custom role does not belong to this tenant or user type.'});}
                nextCustomRoleId=customRole.tenant_role_id;
            }
        }else if(role!==undefined&&nextRole!==previousRole&&nextCustomRoleId){
            const customRole=await TenantRole.findOne({where:{tenant_role_id:nextCustomRoleId,tenant_id:user.tenant_id,base_role:nextRole},transaction});
            if(!customRole){await transaction.rollback();return res.status(400).json({success:false,message:'Clear or replace this custom role before changing the user type.'});}
        }

        const agent = await Agent.findOne({
            where: { user_id: user.user_id },
            transaction
        });

        // A user being assigned the AGENT role must have
        // a corresponding Agent profile.
        if (
            role === 'AGENT' &&
            !agent &&
            (
                typeof first_name !== 'string' ||
                !first_name.trim() ||
                typeof last_name !== 'string' ||
                !last_name.trim()
            )
        ) {
            await transaction.rollback();

            return res.status(400).json({
                success: false,
                message: 'First name and last name are required to create the Agent profile'
            });
        }

        // Do not remove an Agent profile that is still referenced
        // by accounts or interactions.
        if (previousRole === 'AGENT' && nextRole !== 'AGENT' && agent) {
            const accountCount = await Account.count({
                where: { assigned_agent_id: agent.agent_id },
                transaction
            });

            const interactionCount = await Interaction.count({
                where: { agent_id: agent.agent_id },
                transaction
            });

            if (accountCount > 0 || interactionCount > 0) {
                await transaction.rollback();

                return res.status(409).json({
                    success: false,
                    message: 'This agent has linked accounts or interactions. Reassign those records before changing the user role.'
                });
            }

            await agent.destroy({ transaction });
        }

        if (role !== undefined) {
            user.role = role;
        }
        user.custom_role_id=nextCustomRoleId;

        if (status !== undefined) {
            user.status = status;
        }

        await user.save({ transaction });

        // Synchronize the Agent profile when the user remains an AGENT.
        if (nextRole === 'AGENT') {
            if (agent) {
                if (first_name !== undefined) {
                    agent.first_name = first_name.trim();
                }

                if (last_name !== undefined) {
                    agent.last_name = last_name.trim();
                }

                if (extension_number !== undefined) {
                    agent.extension_number =
                        extension_number === null ||
                        String(extension_number).trim() === ''
                            ? null
                            : String(extension_number).trim();
                }

                await agent.save({ transaction });
            } else if (role === 'AGENT') {
                await Agent.create({
                    first_name: first_name.trim(),
                    last_name: last_name.trim(),
                    extension_number:
                        extension_number == null ||
                        String(extension_number).trim() === ''
                            ? null
                            : String(extension_number).trim(),
                    tenant_id: user.tenant_id,
                    user_id: user.user_id,
                    status: 'OFFLINE',
                    is_active: true
                }, { transaction });
            }
        }

        await transaction.commit();

        let auditAction = 'UPDATE_USER';
        let auditDescription = `Updated user ${user.email}`;

        if (status === 'ACTIVE') {
            auditAction = 'ACTIVATE_USER';
            auditDescription = `Activated user ${user.email}`;
        } else if (status === 'INACTIVE') {
            auditAction = 'DEACTIVATE_USER';
            auditDescription = `Deactivated user ${user.email}`;
        }

        await createAuditLog({
            userId: req.user.userId,
            tenantId: user.tenant_id,
            action: auditAction,
            entityType: 'USER',
            entityId: user.user_id,
            description: auditDescription,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: {
                id: user.user_id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id,
                status: user.status,
                updatedAt: user.updatedAt
            }
        });

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        console.error('Update user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Reset user password
const resetPassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;

        if (!newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password is required'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long'
            });
        }

        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(user.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this user'
            });
        }

        if (
            req.user.role === 'TENANT_ADMIN' &&
            ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(user.role)
        ) {
            return res.status(403).json({
                success: false,
                message: 'Tenant Admin cannot reset administrator passwords'
            });
        }

const tenantConfig = user.tenant_id ? await TenantConfiguration.findOne({ where:{ tenant_id:user.tenant_id } }) : null;
        const globalMinimum = await PlatformSetting.findOne({ where:{setting_key:'minimum_password_length'} });
        const minimumLength = Math.max(Number(tenantConfig?.settings?.security?.password_min_length || 8), Number(globalMinimum?.setting_value || 8));
        if (newPassword.length < minimumLength) return res.status(400).json({ success:false, message:`Password must be at least ${minimumLength} characters long.` });

        user.password = newPassword;
        user.password_changed_at = new Date();
        user.failed_login_attempts = 0;
        user.locked_until = null;

        await user.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: req.user.tenantId,
            action: 'RESET_PASSWORD',
            entityType: 'USER',
            entityId: user.user_id,
            description: `Reset password for user ${user.email}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'Password reset successfully'
        });

    } catch (error) {
        console.error('Reset password error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Permanently delete a user
const deleteUser = async (req, res) => {
    let transaction;

    try {
        const { id } = req.params;

        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
        const isTenantAdmin = req.user.role === 'TENANT_ADMIN';

        if (!isSuperAdmin && !isTenantAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You are not allowed to delete users'
            });
        }

        if (Number(user.user_id) === Number(req.user.userId)) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        if (
            isTenantAdmin &&
            (
                user.tenant_id == null ||
                Number(user.tenant_id) !== Number(req.user.tenantId)
            )
        ) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete users in your own organization'
            });
        }

        if (
            isTenantAdmin &&
            ['SUPER_ADMIN', 'TENANT_ADMIN'].includes(user.role)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You cannot delete administrator accounts'
            });
        }

        const linkedAgent = await Agent.findOne({
            where: { user_id: user.user_id }
        });

        if (linkedAgent) {
            const assignedAccounts = await Account.count({
                where: {
                    assigned_agent_id: linkedAgent.agent_id
                }
            });

            if (assignedAccounts > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'This user is an Agent with assigned accounts. Reassign those accounts before deleting this user.'
                });
            }

            const interactionCount = await Interaction.count({
                where: {
                    agent_id: linkedAgent.agent_id
                }
            });

            if (interactionCount > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'This Agent has interaction history. The user cannot be deleted until that history is safely reassigned or archived.'
                });
            }
        }

        const deletedUserId = user.user_id;
        const deletedUserEmail = user.email;
        const deletedTenantId = user.tenant_id;

        transaction = await sequelize.transaction();

        // Remove the Agent profile first, if one exists.
        if (linkedAgent) {
            await linkedAgent.destroy({ transaction });
        }

        await user.destroy({ transaction });

        await transaction.commit();
        transaction = null;

        await createAuditLog({
            userId: req.user.userId,
            tenantId: deletedTenantId,
            action: 'DELETE_USER',
            entityType: 'USER',
            entityId: deletedUserId,
            description: linkedAgent
                ? `Deleted user ${deletedUserEmail} and linked Agent profile ${linkedAgent.agent_id}`
                : `Deleted user ${deletedUserEmail}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: linkedAgent
                ? 'User and linked Agent profile deleted successfully'
                : 'User deleted successfully'
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Delete user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};



// Authorize profile-photo uploads
const authorizeProfilePhoto = async (req, res, next) => {
    try {
        const { id } = req.params;

        const targetUser = await User.findByPk(id);

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isOwnAccount =
            Number(targetUser.user_id) === Number(req.user.userId);

        const isSuperAdmin = req.user.role === 'SUPER_ADMIN';

        const isSameTenant =
            targetUser.tenant_id != null &&
            Number(targetUser.tenant_id) === Number(req.user.tenantId);

        const isTenantAdminInSameTenant =
            req.user.role === 'TENANT_ADMIN' && isSameTenant;

        if (
            !isOwnAccount &&
            !isSuperAdmin &&
            !isTenantAdminInSameTenant
        ) {
            return res.status(403).json({
                success: false,
                message: 'You are not allowed to change this profile photo'
            });
        }

        req.profilePhotoTargetUser = targetUser;

        next();

    } catch (error) {
        console.error('Authorize profile photo error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};


// Save uploaded profile photo
const saveProfilePhoto = async (req, res) => {
    let uploadedFilePath = null;

    try {
        const user = req.profilePhotoTargetUser;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select a profile photo'
            });
        }

        uploadedFilePath = req.file.path;

        const oldPhoto = user.profile_photo;

        user.profile_photo =
            `/uploads/profile-photos/${req.file.filename}`;

        await user.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: user.tenant_id,
            action: 'UPDATE_PROFILE_PHOTO',
            entityType: 'USER',
            entityId: user.user_id,
            description: `Updated profile photo for ${user.email}`,
            req
        });

        if (oldPhoto) {
            const oldFilename = path.basename(oldPhoto);

            const oldFilePath = path.join(
                __dirname,
                '../uploads/profile-photos',
                oldFilename
            );

            if (
                oldPhoto.startsWith('/uploads/profile-photos/') &&
                oldFilename !== req.file.filename &&
                fs.existsSync(oldFilePath)
            ) {
                fs.unlink(oldFilePath, (error) => {
                    if (error) {
                        console.error(
                            'Could not remove old profile photo:',
                            error
                        );
                    }
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Profile photo uploaded successfully',
            data: {
                user_id: user.user_id,
                profile_photo: user.profile_photo
            }
        });

    } catch (error) {
        console.error('Save profile photo error:', error);

        if (
            uploadedFilePath &&
            fs.existsSync(uploadedFilePath)
        ) {
            fs.unlink(uploadedFilePath, (unlinkError) => {
                if (unlinkError) {
                    console.error(
                        'Could not remove failed upload:',
                        unlinkError
                    );
                }
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Could not save profile photo'
        });
    }
};


module.exports = {
    getAllUsers,
    getUserById,
    exportUsers,
    importUsers,
    createUser,
    activateUser,
    resendInvitation,
    updateUser,
    resetPassword,
    deleteUser,
    authorizeProfilePhoto,
    saveProfilePhoto
};
