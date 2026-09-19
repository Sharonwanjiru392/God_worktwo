module.exports = (sequelize, DataTypes) => {
    const AuditLog = sequelize.define(
        'AuditLog',
        {
            audit_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            user_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },

            action: {
                type: DataTypes.STRING,
                allowNull: false
            },

            entity_type: {
                type: DataTypes.STRING,
                allowNull: true
            },

            entity_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },

            description: {
                type: DataTypes.TEXT,
                allowNull: true
            },

            ip_address: {
                type: DataTypes.STRING,
                allowNull: true
            },

            user_agent: {
                type: DataTypes.TEXT,
                allowNull: true
            }
        },
        {
            tableName: 'audit_logs',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return AuditLog;
};