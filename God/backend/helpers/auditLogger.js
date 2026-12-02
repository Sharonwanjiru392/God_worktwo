const { AuditLog } = require('../modules');

const createAuditLog = async ({
    userId,
    tenantId = null,
    action,
    entityType = null,
    entityId = null,
    description = null,
    req = null
}) => {
    try {
        await AuditLog.create({
            user_id: userId || null,
            tenant_id: tenantId || null,
            action,
            entity_type: entityType,
            entity_id: entityId,
            description,
            ip_address: req?.ip || null,
            user_agent: req?.get('user-agent') || null
        });
        if (req) req.auditEventWritten = true;
    } catch (error) {
        console.error('Failed to create audit log:', error);
    }
};

module.exports = {
    createAuditLog
};
