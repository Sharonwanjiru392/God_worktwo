module.exports = (sequelize, DataTypes) => {
    const Subscription = sequelize.define(
        'Subscription',
        {
            subscription_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            plan: {
                type: DataTypes.ENUM(
                    'TRIAL',
                    'MONTHLY',
                    'YEARLY'
                ),
                allowNull: false,
                defaultValue: 'TRIAL'
            },

            status: {
                type: DataTypes.ENUM(
                    'TRIAL',
                    'ACTIVE',
                    'EXPIRED',
                    'SUSPENDED',
                    'CANCELLED'
                ),
                allowNull: false,
                defaultValue: 'TRIAL'
            },

            start_date: {
                type: DataTypes.DATE,
                allowNull: false
            },

            end_date: {
                type: DataTypes.DATE,
                allowNull: false
            },

            amount: {
                type: DataTypes.DECIMAL(15, 2),
                allowNull: false,
                defaultValue: 0
            },

            currency: {
                type: DataTypes.STRING(10),
                allowNull: false,
                defaultValue: 'KES'
            },

            payment_status: {
                type: DataTypes.ENUM(
                    'PENDING',
                    'PAID',
                    'FAILED',
                    'REFUNDED'
                ),
                allowNull: false,
                defaultValue: 'PENDING'
            }
        },
        {
            tableName: 'subscriptions',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return Subscription;
};