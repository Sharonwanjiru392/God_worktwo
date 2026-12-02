const { PlatformSetting } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

const getPlatformSettings = async (req, res) => {
    try {
        const settings = await PlatformSetting.findAll({
            order: [['setting_key', 'ASC']]
        });

        return res.status(200).json({
            success: true,
            data: settings
        });
    } catch (error) {
        console.error('Failed to fetch platform settings:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch platform settings.'
        });
    }
};

const updatePlatformSetting = async (req, res) => {
    try {
        const { setting_id } = req.params;
        const { setting_value } = req.body;

        if (setting_value === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Setting value is required.'
            });
        }

        const setting = await PlatformSetting.findByPk(setting_id);

        if (!setting) {
            return res.status(404).json({
                success: false,
                message: 'Platform setting not found.'
            });
        }

        if (setting.setting_key === 'database_backup_last_local_date') return res.status(400).json({ success: false, message: 'This internal scheduling marker cannot be edited.' });

        const numericRules = { trial_period_days:[0,365], minimum_password_length:[8,64], password_expiry_days:[0,365], session_timeout_minutes:[5,1440], login_attempt_limit:[3,20], lockout_minutes:[1,1440], ptp_max_days:[1,180], follow_up_interval_hours:[1,720], max_contact_attempts:[1,30], escalation_after_days:[1,365], default_campaign_duration_days:[1,365], audit_log_retention_days:[30,3650], database_backup_retention_days:[1,3650] };
        if (numericRules[setting.setting_key]) { const [min,max]=numericRules[setting.setting_key]; const n=Number(setting_value); if(!Number.isInteger(n)||n<min||n>max)return res.status(400).json({success:false,message:`${setting.setting_key} must be an integer from ${min} to ${max}.`}); }
        if (['maintenance_mode','database_backups_enabled'].includes(setting.setting_key) && !['true','false'].includes(String(setting_value))) return res.status(400).json({success:false,message:`${setting.setting_key} must be true or false.`});
        if (setting.setting_key === 'require_superadmin_mfa' && !['true','false'].includes(String(setting_value))) return res.status(400).json({success:false,message:'Super Admin two-factor policy must be true or false.'});
        if (setting.setting_key === 'default_collection_status' && !['NO_STATUS','FOLLOW_UP_REQUIRED','UNREACHABLE','PROMISED_TO_PAY','REFUSED_TO_PAY','DISPUTE','PAID'].includes(String(setting_value))) return res.status(400).json({success:false,message:'Invalid default collection status.'});
        if (setting.setting_key === 'default_campaign_priority' && !['LOW','MEDIUM','HIGH'].includes(String(setting_value))) return res.status(400).json({success:false,message:'Campaign priority must be LOW, MEDIUM, or HIGH.'});
        if (setting.setting_key === 'supported_payment_methods' && String(setting_value).split(',').some(x=>!['MPESA','BANK','CASH','CARD','OTHER'].includes(x.trim()))) return res.status(400).json({success:false,message:'Payment method list contains an unsupported method.'});
        if (setting.setting_key === 'default_currency' && !/^[A-Z]{3}$/.test(String(setting_value))) return res.status(400).json({success:false,message:'Currency must be a three-letter code.'});
        if (setting.setting_key === 'platform_contact_email' && setting_value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(setting_value))) return res.status(400).json({success:false,message:'Enter a valid platform contact email.'});
        if (setting.setting_key === 'platform_contact_phone' && String(setting_value).length > 40) return res.status(400).json({success:false,message:'Platform contact phone must be 40 characters or fewer.'});
        if (setting.setting_key === 'platform_business_address' && String(setting_value).length > 500) return res.status(400).json({success:false,message:'Platform business address must be 500 characters or fewer.'});
        if (setting.setting_key === 'platform_logo_url' && setting_value && !/^(https?:\/\/|\/)[^\s]{1,490}$/i.test(String(setting_value))) return res.status(400).json({success:false,message:'Logo must be an HTTP(S) URL or an application-relative asset path.'});
        if (setting.setting_key === 'database_backup_time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(setting_value))) return res.status(400).json({success:false,message:'Backup time must use 24-hour HH:MM format.'});
        const oldValue = setting.setting_value;

        setting.setting_value = String(setting_value);
        await setting.save();

        await createAuditLog({
            userId: req.user.userId,
            tenantId: null,
            action: 'UPDATE_PLATFORM_SETTING',
            entityType: 'PLATFORM_SETTING',
            entityId: setting.setting_id,
            description: `Updated platform setting ${setting.setting_key} from "${oldValue}" to "${setting.setting_value}"`,
            req
        });

        return res.status(200).json({
            success: true,
            message: 'Platform setting updated successfully.',
            data: setting
        });
    } catch (error) {
        console.error('Failed to update platform setting:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update platform setting.'
        });
    }
};

module.exports = {
    getPlatformSettings,
    updatePlatformSetting
};
