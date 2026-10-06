module.exports = (sequelize, DataTypes) => {
    const SubscriptionPayment = sequelize.define(
        'SubscriptionPayment',
        {
            payment_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            subscription_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            amount: {
                type: DataTypes.DECIMAL(15, 2),
                allowNull: false
            },

            currency: {
                type: DataTypes.STRING(10),
                allowNull: false,
                defaultValue: 'KES'
            },

            payment_method: {
                type: DataTypes.ENUM(
                    'MPESA',
                    'BANK_TRANSFER',
                    'CARD',
                    'CASH',
                    'CHEQUE',
                    'OTHER'
                ),
                allowNull: false
            },

            transaction_reference: {
                type: DataTypes.STRING(255),
                allowNull: true
            },

            payment_date: {
                type: DataTypes.DATE,
                allowNull: false
            },

            status: {
                type: DataTypes.ENUM(
                    'PENDING',
                    'COMPLETED',
                    'FAILED',
                    'REFUNDED'
                ),
                allowNull: false,
                defaultValue: 'PENDING'
            },

            notes: {
                type: DataTypes.TEXT,
                allowNull: true
            },

            recorded_by: {
                type: DataTypes.INTEGER,
                allowNull: true
            }
        },
        {
            tableName: 'subscription_payments',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return SubscriptionPayment;
};