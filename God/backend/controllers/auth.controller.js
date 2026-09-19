const { User, Tenant } = require('../modules');
const { signAccessToken } = require('../helpers/jwtHelper');
const { createAuditLog } = require('../helpers/auditLogger');

const login = async (req, res) => {
    try {

        // 1. Get email and password
        const { email, password } = req.body;

        // 2. Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // 3. Find user
        const user = await User.findOne({
            where: {
                email: email
            }
        });

        // 4. Check if user exists
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // 5. Check user status
        if (user.status !== 'ACTIVE') {
            return res.status(403).json({
                success: false,
                message: 'Your account is inactive'
            });
        }

        // 6. Check tenant status
        // Super Admin does not belong to a tenant.
        if (user.role !== 'SUPER_ADMIN') {

            if (!user.tenant_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Your account is not assigned to a tenant'
                });
            }

            const tenant = await Tenant.findByPk(user.tenant_id);

            if (!tenant) {
                return res.status(403).json({
                    success: false,
                    message: 'Your tenant account could not be found'
                });
            }

            if (tenant.status !== 'ACTIVE') {
                return res.status(403).json({
                    success: false,
                    message: 'Your tenant account is inactive'
                });
            }
        }

        // 7. Check password
        const isPasswordValid = await user.isValidPassword(password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // 8. Create access token
        const accessToken = await signAccessToken(
            user.user_id,
            user.tenant_id,
            user.role
        );

        // 9. Create login audit log
        await createAuditLog({
            userId: user.user_id,
            tenantId: user.tenant_id,
            action: 'LOGIN',
            entityType: 'USER',
            entityId: user.user_id,
            description: `User ${user.email} logged in successfully`,
            req
        });

        // 10. Return successful response
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user.user_id,
                    email: user.email,
                    role: user.role,
                    tenant_id: user.tenant_id,
                    status: user.status
                },
                accessToken
            }
        });

    } catch (error) {

        console.error('Login error:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    login
};