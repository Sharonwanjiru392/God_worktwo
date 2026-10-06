const JWT = require("jsonwebtoken");
const createError = require("http-errors");
const { PlatformSetting } = require("../modules");

module.exports = {

    // Create access token
    signAccessToken: (userId, tenantId, userRole) => {
        return new Promise((resolve, reject) => {

            const payload = {
                userId,
                tenantId,
                role: userRole
            };

            const secret = process.env.ACCESS_TOKEN_SECRET;

            const options = {
                expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "1h",
                issuer: "SharonDebtCollectionAPI",
                audience: String(userId)
            };

            JWT.sign(payload, secret, options, (error, token) => {
                if (error) {
                    return reject(error);
                }

                resolve(token);
            });
        });
    },


    // Verify access token
    verifyAccessToken: (req, res, next) => {

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return next(createError.Unauthorized());
        }

        const token = authHeader.split(" ")[1];

        JWT.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET,
            async (err, payload) => {

                if (err) {
                    return next(createError.Unauthorized());
                }

                req.user = {
                    userId: payload.userId,
                    tenantId: payload.tenantId,
                    role: payload.role
                };


                // Check platform maintenance mode
                // SUPER_ADMIN can continue using the platform.
                if (payload.role !== "SUPER_ADMIN") {

                    try {

                        const maintenanceSetting =
                            await PlatformSetting.findOne({
                                where: {
                                    setting_key: "maintenance_mode"
                                }
                            });

                        const maintenanceMode =
                            maintenanceSetting?.setting_value === "true";

                        if (maintenanceMode) {
                            return res.status(503).json({
                                success: false,
                                message:
                                    "The platform is currently under maintenance. Please try again later."
                            });
                        }

                    } catch (maintenanceError) {

                        console.error(
                            "Maintenance mode check failed:",
                            maintenanceError
                        );

                        return next(
                            createError.InternalServerError()
                        );
                    }
                }


                next();
            }
        );
    },


    // Create refresh token
    signRefreshToken: (userId) => {
        return new Promise((resolve, reject) => {

            const payload = {};

            const secret = process.env.REFRESH_TOKEN_SECRET;

            const options = {
                expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "1y",
                issuer: "Sharon DebtCollectionAPI",
                audience: String(userId)
            };

            JWT.sign(payload, secret, options, (error, token) => {

                if (error) {
                    return reject(error);
                }

                resolve(token);
            });
        });
    },


    // Verify refresh token
    verifyRefreshToken: (refreshToken) => {
        return new Promise((resolve, reject) => {

            JWT.verify(
                refreshToken,
                process.env.REFRESH_TOKEN_SECRET,
                (err, payload) => {

                    if (err) {
                        return reject(createError.Unauthorized());
                    }

                    resolve(payload.aud);
                }
            );
        });
    },


    // Restrict access by role
    restrict: (...allowedRoles) => {
        return (req, res, next) => {

            const userRole = req.user?.role;

            if (!userRole || !allowedRoles.includes(userRole)) {
                return next(
                    createError.Forbidden(
                        "You do not have permission to perform this action"
                    )
                );
            }

            next();
        };
    }
};
