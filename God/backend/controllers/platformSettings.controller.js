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