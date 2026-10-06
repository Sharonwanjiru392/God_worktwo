const {
    User,
    Tenant,
    Subscription,
    PlatformSetting
} = require('../modules');

const { Op } = require('sequelize');

const {
    signAccessToken
} = require('../helpers/jwtHelper');

const {
    createAuditLog
} = require('../helpers/auditLogger');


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


        // 6. Check platform maintenance mode
        // Super Admin can always log in during maintenance.
        if (user.role !== 'SUPER_ADMIN') {

            const maintenanceSetting =
                await PlatformSetting.findOne({
                    where: {
                        setting_key: 'maintenance_mode'
                    }
                });

            const maintenanceMode =
                maintenanceSetting?.setting_value === 'true';

            if (maintenanceMode) {
                return res.status(503).json({
                    success: false,
                    message:
                        'The platform is currently under maintenance. Please try again later.'
                });
            }
        }


        // 7. Check tenant
        // Super Admin does not belong to a tenant.
        if (user.role !== 'SUPER_ADMIN') {

            if (!user.tenant_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Your account is not assigned to a tenant'
                });
            }


            const tenant = await Tenant.findByPk(
                user.tenant_id
            );


            if (!tenant) {
                return res.status(403).json({
                    success: false,
                    message:
                        'Your tenant account could not be found'
                });
            }


            // Check tenant status
            if (tenant.status !== 'ACTIVE') {
                return res.status(403).json({
                    success: false,
                    message:
                        'Your tenant account is inactive'
                });
            }


            // 8. Check subscription
            const subscription =
                await Subscription.findOne({
                    where: {
                        tenant_id: user.tenant_id,
                        status: {
                            [Op.in]: ['TRIAL', 'ACTIVE']
                        },
                        start_date: {
                            [Op.lte]: new Date()
                        },
                        end_date: {
                            [Op.gte]: new Date()
                        }
                    },
                    order: [
                        ['end_date', 'DESC']
                    ]
                });


            if (!subscription) {

                return res.status(403).json({
                    success: false,
                    message:
                        'Your subscription has expired or is inactive'
                });
            }
        }


        // 9. Check password
        const isPasswordValid =
            await user.isValidPassword(password);


        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }


        // 10. Create access token
        const accessToken = await signAccessToken(
            user.user_id,
            user.tenant_id,
            user.role
        );


        // 11. Create login audit log
        await createAuditLog({
            userId: user.user_id,
            tenantId: user.tenant_id,
            action: 'LOGIN',
            entityType: 'USER',
            entityId: user.user_id,
            description:
                `User ${user.email} logged in successfully`,
            req
        });


        // 12. Return successful response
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
