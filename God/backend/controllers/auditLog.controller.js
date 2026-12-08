const { AuditLog, User, Tenant } = require('../modules');
const { Op } = require('sequelize');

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


const getTenantAuditLogs = async (req, res) => {
    try {
        const tenantId = Number(req.user?.tenantId);
        if (!Number.isSafeInteger(tenantId) || tenantId < 1) {
            return res.status(403).json({ success: false, message: 'A valid tenant session is required to view audit activity.' });
        }
        const { start_date, end_date, action, entity_type, search } = req.query;
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
        const where = { tenant_id: tenantId };

        if (action) where.action = action;
        if (entity_type) where.entity_type = entity_type;
        if (start_date || end_date) {
            where.created_at = {};
            if (start_date) where.created_at[Op.gte] = new Date(`${start_date}T00:00:00.000Z`);
            if (end_date) where.created_at[Op.lte] = new Date(`${end_date}T23:59:59.999Z`);
        }
        if (search) {
            where[Op.or] = [
                { action: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } },
                { entity_type: { [Op.like]: `%${search}%` } },
                { '$user.email$': { [Op.like]: `%${search}%` } },
                { '$user.role$': { [Op.like]: `%${search}%` } }
            ];
        }

        const { rows, count } = await AuditLog.findAndCountAll({
            where,
            include: [{ model: User, as: 'user', attributes: ['user_id', 'email', 'role'] }],
            order: [['created_at', 'DESC']],
            limit,
            offset: (page - 1) * limit
        });

        return res.status(200).json({
            success: true,
            data: rows,
            pagination: { page, limit, total: count, pages: Math.ceil(count / limit) }
        });
    } catch (error) {
        console.error('Failed to fetch tenant audit logs:', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch audit activity.' });
    }
};
module.exports = {
    getAllAuditLogs,
    getTenantAuditLogs,
    getAuditLogById
};
