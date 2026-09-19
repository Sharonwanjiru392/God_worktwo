const { AuditLog, User, Tenant } = require('../modules');

const getAllAuditLogs = async (req, res) => {
    try {
        const logs = await AuditLog.findAll({
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['user_id', 'email', 'role']
                },
                {
                    model: Tenant,
                    as: 'tenant',
                    attributes: ['tenant_id', 'tenant_name']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        res.status(200).json({
            success: true,
            data: logs
        });
    } catch (error) {
        console.error('Failed to fetch audit logs:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch audit logs.'
        });
    }
};

const getAuditLogById = async (req, res) => {
    try {
        const { id } = req.params;

        const log = await AuditLog.findByPk(id, {
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['user_id', 'email', 'role']
                },
                {
                    model: Tenant,
                    as: 'tenant',
                    attributes: ['tenant_id', 'tenant_name']
                }
            ]
        });

        if (!log) {
            return res.status(404).json({
                success: false,
                message: 'Audit log not found.'
            });
        }

        res.status(200).json({
            success: true,
            data: log
        });
    } catch (error) {
        console.error('Failed to fetch audit log:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch audit log.'
        });
    }
};

module.exports = {
    getAllAuditLogs,
    getAuditLogById
};