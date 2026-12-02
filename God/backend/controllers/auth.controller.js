const {
    User,
    Tenant,
    Subscription,
    PlatformSetting,
    TenantConfiguration,
    Agent
} = require('../modules');

const { Op } = require('sequelize');
const JWT = require('jsonwebtoken');
const { encrypt, decrypt } = require('../helpers/secretEncryption');
const { verifyToken } = require('../helpers/totp');

const {
    signAccessToken
} = require('../helpers/jwtHelper');

const {
    createAuditLog
} = require('../helpers/auditLogger');


const login = async (req, res) => {
    try {

        // 1. Get email and password
        const { email, password, mfa_code: mfaCode } = req.body;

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


        const tenantConfigRow = user.tenant_id ? await TenantConfiguration.findOne({ where:{ tenant_id:user.tenant_id } }) : null;
        const tenantSecurity = tenantConfigRow?.settings?.security || {};
        const globalSecurityRows = await PlatformSetting.findAll({where:{setting_key:{[Op.in]:['password_expiry_days','session_timeout_minutes','login_attempt_limit','lockout_minutes','require_superadmin_mfa']}}});
        const globalSecurity = Object.fromEntries(globalSecurityRows.map((setting)=>[setting.setting_key,setting.setting_value]));
        const platformMfaSetting = globalSecurity.require_superadmin_mfa ? { setting_value:globalSecurity.require_superadmin_mfa } : null;
        const platformTimeoutSetting = globalSecurity.session_timeout_minutes ? { setting_value:globalSecurity.session_timeout_minutes } : null;
        const globalExpiry=Number(globalSecurity.password_expiry_days||0),tenantExpiry=Number(tenantSecurity.password_expiry_days||0);
        const globalAttempts=Number(globalSecurity.login_attempt_limit||5),tenantAttempts=Number(tenantSecurity.login_attempt_limit||globalAttempts);
        const globalLockout=Number(globalSecurity.lockout_minutes||15),tenantLockout=Number(tenantSecurity.lockout_minutes||globalLockout);
        const globalTimeout=Number(globalSecurity.session_timeout_minutes||60),tenantTimeout=Number(tenantSecurity.session_timeout_minutes||globalTimeout);
        const effectiveSecurity=user.role==='SUPER_ADMIN'
            ? {password_expiry_days:globalExpiry,login_attempt_limit:globalAttempts,lockout_minutes:globalLockout,session_timeout_minutes:globalTimeout}
            : {password_expiry_days:globalExpiry&&tenantExpiry?Math.min(globalExpiry,tenantExpiry):Math.max(globalExpiry,tenantExpiry),login_attempt_limit:Math.min(globalAttempts,tenantAttempts),lockout_minutes:Math.max(globalLockout,tenantLockout),session_timeout_minutes:Math.min(globalTimeout,tenantTimeout)};
        const mfaRequired = user.role === 'SUPER_ADMIN' ? platformMfaSetting?.setting_value === 'true' : tenantSecurity.two_factor_authentication === true;
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return res.status(423).json({ success:false, code:'ACCOUNT_LOCKED', message:'Account locked after repeated failed logins. Try again later or contact your administrator.' });
        }
        const expiryDays = Number(effectiveSecurity.password_expiry_days || 0);
        const passwordUpdatedAt=user.password_changed_at||user.createdAt;
        if (expiryDays > 0 && passwordUpdatedAt && Date.now() - new Date(passwordUpdatedAt).getTime() > expiryDays * 86400000) {
            return res.status(403).json({ success:false, code:'PASSWORD_EXPIRED', message:'Your password has expired. Ask your tenant administrator to reset it.' });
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
            const attempts = Number(user.failed_login_attempts || 0) + 1;
            const limit = effectiveSecurity.login_attempt_limit;
            const lockMinutes = effectiveSecurity.lockout_minutes;
            const lockedUntil = attempts >= limit ? new Date(Date.now() + lockMinutes * 60000) : null;
            await user.update({ failed_login_attempts: lockedUntil ? 0 : attempts, locked_until: lockedUntil });
            return res.status(lockedUntil ? 423 : 401).json({ success:false, code:lockedUntil ? 'ACCOUNT_LOCKED' : 'INVALID_CREDENTIALS', message:lockedUntil ? `Account locked for ${lockMinutes} minutes after repeated failed logins.` : 'Invalid email or password' });
        }
        let mfaVerified = false;
        if (mfaRequired) {
            if (!user.mfa_enabled || !user.mfa_secret_encrypted) {
                const setupToken = await new Promise((resolve,reject)=>JWT.sign({userId:user.user_id,tenantId:user.tenant_id,role:user.role,mfaEnrollmentOnly:true},process.env.ACCESS_TOKEN_SECRET,{expiresIn:'10m',issuer:'SharonDebtCollectionAPI',audience:String(user.user_id)},(err,token)=>err?reject(err):resolve(token)));
                return res.status(200).json({success:true,message:'Your organization requires authenticator setup.',data:{mfa_setup_required:true,setupToken,user:{id:user.user_id,email:user.email,role:user.role,tenant_id:user.tenant_id,status:user.status}}});
            }
            if (!mfaCode) return res.status(401).json({success:false,code:'MFA_REQUIRED',message:'Enter the current six-digit code from your authenticator app.'});
            let secret='';try{secret=decrypt(user.mfa_secret_encrypted);}catch{console.error('Could not decrypt a stored tenant MFA secret.');}
            const validMfa=secret&&verifyToken(secret,mfaCode);
            if (!validMfa) {
                const attempts=Number(user.mfa_failed_attempts||0)+1;
                const limit=effectiveSecurity.login_attempt_limit;
                const lockedUntil=attempts>=limit?new Date(Date.now()+effectiveSecurity.lockout_minutes*60000):null;
                await user.update({mfa_failed_attempts:lockedUntil?0:attempts,...(lockedUntil?{locked_until:lockedUntil}:{})});
                return res.status(lockedUntil?423:401).json({success:false,code:lockedUntil?'ACCOUNT_LOCKED':'INVALID_MFA_CODE',message:lockedUntil?'Account locked after repeated invalid verification codes.': 'The authenticator code is invalid.'});
            }
            mfaVerified=true;
        }
        await user.update({ failed_login_attempts:0, locked_until:null, mfa_failed_attempts:0 });
        if (user.role === 'AGENT') {
            await Agent.update({ status: 'AVAILABLE' }, { where: { user_id: user.user_id, tenant_id: user.tenant_id, is_active: true } });
        }


        // 10. Create access token
        const accessToken = await signAccessToken(user.user_id, user.tenant_id, user.role, effectiveSecurity.session_timeout_minutes || platformTimeoutSetting?.setting_value, mfaVerified);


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

const { generateSecret } = require('../helpers/totp');
const setupMfa = async (req,res)=>{try{const user=await User.findByPk(req.user.userId);if(!user)return res.status(404).json({success:false,message:'User account not found.'});if(req.user.mfaEnrollmentOnly&&user.mfa_enabled)return res.status(409).json({success:false,message:'Authenticator is already enabled for this account.'});const secret=generateSecret();await user.update({mfa_secret_encrypted:encrypt(secret),mfa_enabled:false,mfa_failed_attempts:0});const label=encodeURIComponent(`CollectPro:${user.email}`);const issuer=encodeURIComponent('CollectPro');return res.json({success:true,data:{secret,otpauth_url:`otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`}});}catch(error){console.error('MFA setup failed:',error.message);return res.status(500).json({success:false,message:'Unable to start authenticator setup.'});}};
const confirmMfa = async (req,res)=>{try{const user=await User.findByPk(req.user.userId);if(!user?.mfa_secret_encrypted)return res.status(400).json({success:false,message:'Start authenticator setup first.'});const secret=decrypt(user.mfa_secret_encrypted);if(!verifyToken(secret,req.body.code))return res.status(400).json({success:false,message:'The authenticator code is invalid. Try the current code shown in your app.'});await user.update({mfa_enabled:true,mfa_failed_attempts:0});if(user.role==='AGENT')await Agent.update({status:'AVAILABLE'},{where:{user_id:user.user_id,tenant_id:user.tenant_id,is_active:true}});await createAuditLog({userId:user.user_id,tenantId:user.tenant_id,action:'ENABLE_MFA',entityType:'USER',entityId:user.user_id,description:'Enabled authenticator-based multi-factor authentication.',req});if(req.user.mfaEnrollmentOnly){const row=user.tenant_id?await TenantConfiguration.findOne({where:{tenant_id:user.tenant_id}}):null;const settings=row?.settings?.security||{};const globalTimeout=user.role==='SUPER_ADMIN'?await PlatformSetting.findOne({where:{setting_key:'session_timeout_minutes'}}):null;const accessToken=await signAccessToken(user.user_id,user.tenant_id,user.role,settings.session_timeout_minutes||globalTimeout?.setting_value,true);return res.json({success:true,message:'Authenticator enabled.',data:{accessToken,user:{id:user.user_id,email:user.email,role:user.role,tenant_id:user.tenant_id,status:user.status}}});}return res.json({success:true,message:'Authenticator enabled.'});}catch(error){console.error('MFA confirmation failed:',error.message);return res.status(500).json({success:false,message:'Unable to confirm authenticator setup.'});}};


module.exports = {
    login,
    setupMfa,
    confirmMfa
};
