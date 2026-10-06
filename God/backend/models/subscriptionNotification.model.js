module.exports = (sequelize, DataTypes) => {
    const SubscriptionNotification = sequelize.define(
        'SubscriptionNotification',
        {
            notification_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            subscription_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            type: {
                type: DataTypes.ENUM(
                    'EXPIRING',
                    'EXPIRED',
                    'PAYMENT',
                    'RENEWAL',
                    'PAYMENT_FAILED'
                ),
                allowNull: false
            },

            title: {
                type: DataTypes.STRING(255),
                allowNull: false
            },

            message: {
                type: DataTypes.TEXT,
                allowNull: false
            },

            is_read: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            }
        },
        {
            tableName: 'subscription_notifications',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return SubscriptionNotification;
};