const JWT = require("jsonwebtoken");
const createError = require("http-errors");
const { PlatformSetting } = require("../modules");

module.exports = {

    // Create access token
    signAccessToken: (userId, tenantId, userRole, timeoutMinutes, mfaVerified = false) => {
        return new Promise((resolve, reject) => {

            const payload = {
                userId,
                tenantId,
                role: userRole,
                mfaVerified: mfaVerified === true
            };

            const secret = process.env.ACCESS_TOKEN_SECRET;

            const options = {
                expiresIn: timeoutMinutes ? `${Number(timeoutMinutes)}m` : (process.env.ACCESS_TOKEN_EXPIRES_IN || "1h"),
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
                    if (token.startsWith('cp_live_')) {
                        try {
                            const crypto = require('crypto');
                            const { ApiKey, Tenant, PlatformSetting } = require('../modules');
                            const prefix = token.slice(0, 19);
                            const record = await ApiKey.findOne({ where: { key_prefix: prefix, revoked_at: null } });
                            const digest = crypto.createHash('sha256').update(token).digest();
                            const expected = record && Buffer.from(record.key_hash, 'hex');
                            if (!record || !expected || expected.length !== digest.length || !crypto.timingSafeEqual(expected, digest) || (record.expires_at && new Date(record.expires_at) <= new Date())) return next(createError.Unauthorized('Invalid or expired API key.'));
                            const path = String(req.originalUrl || '').split('?')[0];
                            const parts = path.split('/').filter(Boolean);
                            const resource = parts[1] || '';
                            if (!path.startsWith('/api/') || ['auth','platform-settings','platform','tenant-modules','tenant-module-config','subscriptions','subscription-payments','subscription-renewals','subscription-notifications','api-keys'].includes(resource)) return next(createError.Forbidden('API keys cannot access platform or authentication endpoints.'));
                            let action = ({GET:'read',POST:'create',PUT:'update',PATCH:'update',DELETE:'delete'})[req.method] || '';
                            if (parts.includes('export')) action='export'; if (parts.includes('import')) action='import';
                            if (!action || !record.scopes.includes(`${resource}:${action}`)) return res.status(403).json({success:false,message:`API key lacks ${action || req.method} scope for ${resource}.`});
                            const tenant = await Tenant.findByPk(record.tenant_id, { attributes: ['tenant_id','status'] });
                            if (!tenant || tenant.status !== 'ACTIVE') return res.status(403).json({success:false,message:'The API key tenant is inactive.'});
                            const maintenance = await PlatformSetting.findOne({where:{setting_key:'maintenance_mode'}});
                            if (maintenance?.setting_value === 'true') return res.status(503).json({success:false,message:'The platform is currently under maintenance.'});
                            req.user = { userId: record.created_by, tenantId: record.tenant_id, role: 'TENANT_ADMIN', mfaVerified: true, apiKeyId: record.api_key_id, apiKeyName: record.name };
                            record.update({last_used_at:new Date()}).catch(()=>{});
                            return next();
                        } catch (apiKeyError) { console.error('API key authentication failed:', apiKeyError); return next(createError.InternalServerError()); }
                    }
                    return next(createError.Unauthorized());
                }

                req.user = {
                    userId: payload.userId,
                    tenantId: payload.tenantId,
                    role: payload.role,
                    mfaVerified: payload.mfaVerified === true,
                    mfaEnrollmentOnly: payload.mfaEnrollmentOnly === true
                };

                if (payload.mfaEnrollmentOnly === true && !/\/api\/auth\/mfa\/(setup|confirm)$/.test(req.originalUrl || '')) return res.status(403).json({success:false,message:'This temporary session can only be used to enroll multi-factor authentication.'});

                if (payload.role === 'AGENT') {
                    const agentPath=String(req.originalUrl||'').split('?')[0];
                    const ownPhotoUpload=req.method==='POST' && /^\/api\/users\/\d+\/profile-photo$/.test(agentPath);
                    const allowed=agentPath.startsWith('/api/agent-workspace') || agentPath==='/api/auth/me' || agentPath==='/api/tenant-modules/me' || agentPath==='/api/tenant-notifications' || /^\/api\/tenant-notifications\/\d+\/read$/.test(agentPath) || ownPhotoUpload;
                    if(!allowed)return res.status(403).json({success:false,message:'Agents can only access their own workspace, notifications, and profile.'});
                }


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

                        const { TenantConfiguration } = require('../modules');
                        const tenantConfig = await TenantConfiguration.findOne({ where: { tenant_id: payload.tenantId } });
                        if (tenantConfig?.settings?.security?.two_factor_authentication === true && payload.mfaVerified !== true && payload.mfaEnrollmentOnly !== true) return res.status(403).json({success:false,code:'MFA_SESSION_EXPIRED',message:'Your tenant requires multi-factor authentication. Sign in again to verify or enroll your authenticator.'});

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
                else {
                    try {
                        const globalMfa = await PlatformSetting.findOne({where:{setting_key:'require_superadmin_mfa'}});
                        if (globalMfa?.setting_value === 'true' && payload.mfaVerified !== true && payload.mfaEnrollmentOnly !== true) return res.status(403).json({success:false,code:'MFA_SESSION_EXPIRED',message:'Platform policy requires multi-factor authentication. Sign in again to verify or enroll your authenticator.'});
                    } catch (globalMfaError) { console.error('Platform MFA policy check failed:',globalMfaError); return next(createError.InternalServerError()); }
                }

                if (payload.role !== 'SUPER_ADMIN') {
                    try {
                        const { User, TenantRole } = require('../modules');
                        const actor = await User.findByPk(payload.userId,{attributes:['tenant_id','custom_role_id','role','status']});
                        if (!actor || actor.status!=='ACTIVE' || actor.role!==payload.role) return next(createError.Unauthorized('This user session is no longer active.'));
                        if (Number(actor.tenant_id)!==Number(payload.tenantId)) return next(createError.Forbidden('This user session belongs to a different tenant.'));
                        if (actor.custom_role_id) {
                            const path=String(req.originalUrl||'').split('?')[0];
                            if (!path.startsWith('/api/auth/mfa/') && path!=='/api/auth/me' && !(req.method==='GET' && path==='/api/tenant-modules/me')) {
                                const parts=path.split('/').filter(Boolean);
                                const resource=parts[1]||'';
                                let action=({GET:'read',POST:'create',PUT:'update',PATCH:'update',DELETE:'delete'})[req.method]||'';
                                if (parts.includes('export')) action='export';
                                if (parts.includes('import')) action='import';
                                if (parts.includes('profile-photo')) action='update';
                                const role=await TenantRole.findOne({where:{tenant_role_id:actor.custom_role_id,tenant_id:actor.tenant_id,base_role:payload.role}});
                                if (!role || !Array.isArray(role.permissions) || !role.permissions.includes(`${resource}:${action}`)) return res.status(403).json({success:false,message:`Your custom role does not allow ${action||req.method} access to ${resource||'this resource'}.`});
                            }
                        }
                    } catch (permissionError) {
                        console.error('Custom role permission enforcement failed:',permissionError);
                        return next(createError.InternalServerError());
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
        return async (req, res, next) => {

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
