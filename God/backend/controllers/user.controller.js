const { User } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

// Get all users
const getAllUsers = async (req, res) => {
    try {

        const where = {};

        // Tenant Admin can only see users
        // belonging to their own tenant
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

        // Tenant Admin can only view users from their own tenant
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


// Create user
const createUser = async (req, res) => {
    try {

        const {
            email,
            password,
            role,
            tenant_id
        } = req.body;


        // Validate required fields
        if (!email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: 'Email, password and role are required'
            });
        }


        // Tenant Admin must create users inside their own tenant
        let assignedTenantId = tenant_id;

        if (req.user.role === 'TENANT_ADMIN') {
            assignedTenantId = req.user.tenantId;
        }


        // Check if tenant is required
        if (
            role !== 'SUPER_ADMIN' &&
            !assignedTenantId
        ) {
            return res.status(400).json({
                success: false,
                message: 'Tenant is required for this user'
            });
        }


        // Check duplicate email
        const existingUser = await User.findOne({
            where: {
                email
            }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'A user with this email already exists'
            });
        }


        // Create user
        const user = await User.create({
            email,
            password,
            role,
            tenant_id: assignedTenantId
        });

        await createAuditLog({
            userId: req.user.userId,
            tenantId: req.user.tenantId,
            action: 'CREATE_USER',
            entityType: 'USER',
            entityId: user.user_id,
            description: `Created user ${user.email}`,
            req
        });


        return res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: {
                id: user.user_id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id,
                status: user.status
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
// Update user
const updateUser = async (req, res) => {
    try {

        const { id } = req.params;

        const {
            email,
            role,
            status
        } = req.body;


        // Find user
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }


        // Tenant Admin can only update users from their own tenant
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(user.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this user'
            });
        }


        // Tenant Admin cannot create/change someone into SUPER_ADMIN
        if (
            req.user.role === 'TENANT_ADMIN' &&
            role === 'SUPER_ADMIN'
        ) {
            return res.status(403).json({
                success: false,
                message: 'Tenant Admin cannot assign SUPER_ADMIN role'
            });
        }


        // Check duplicate email
        if (email && email !== user.email) {

            const existingUser = await User.findOne({
                where: {
                    email
                }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: 'A user with this email already exists'
                });
            }
        }


        // Update fields
        if (email) {
            user.email = email;
        }

        if (role) {
            user.role = role;
        }

        if (status) {
    user.status = status;
}

await user.save();

let auditAction = 'UPDATE_USER';
let auditDescription = `Updated user ${user.email}`;

if (status === 'ACTIVE') {
    auditAction = 'ACTIVATE_USER';
    auditDescription = `Activated user ${user.email}`;
}

if (status === 'INACTIVE') {
    auditAction = 'DEACTIVATE_USER';
    auditDescription = `Deactivated user ${user.email}`;
}

await createAuditLog({
    userId: req.user.userId,
    tenantId: req.user.tenantId,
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

        // Validate password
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

        // Find user
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Tenant Admin can only reset passwords
        // for users in their own tenant
        if (
            req.user.role !== 'SUPER_ADMIN' &&
            Number(user.tenant_id) !== Number(req.user.tenantId)
        ) {
            return res.status(403).json({
                success: false,
                message: 'You do not have access to this user'
            });
        }

        // Tenant Admin cannot reset SUPER_ADMIN password
        if (
            req.user.role === 'TENANT_ADMIN' &&
            user.role === 'SUPER_ADMIN'
        ) {
            return res.status(403).json({
                success: false,
                message: 'Tenant Admin cannot reset SUPER_ADMIN password'
            });
        }

        // Set new password
        // The model's beforeUpdate hook will hash it
        user.password = newPassword;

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
// Delete user
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Find user
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Only SUPER_ADMIN can permanently delete users
        if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Only SUPER_ADMIN can delete users'
            });
        }

        // Prevent deleting yourself
        if (Number(user.user_id) === Number(req.user.userId)) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        const deletedUserId = user.user_id;
        const deletedUserEmail = user.email;

        await user.destroy();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: req.user.tenantId,
            action: 'DELETE_USER',
            entityType: 'USER',
            entityId: deletedUserId,
            description: `Deleted user ${deletedUserEmail}`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'User deleted successfully'
        });

    } catch (error) {
        console.error('Delete user error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    resetPassword,
    deleteUser
};