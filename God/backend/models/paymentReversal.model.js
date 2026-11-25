
module.exports = (sequelize, DataTypes) => {
    const PaymentReversal = sequelize.define(
        "PaymentReversal",
        {
            reversal_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false,
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: "tenants",
                    key: "tenant_id",
                },
            },

            payment_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: "payments",
                    key: "payment_id",
                },
            },

            amount: {
                type: DataTypes.DECIMAL(15, 2),
                allowNull: false,
                validate: {
                    isDecimal: true,
                    min: 0.01,
                },
            },

            reason: {
                type: DataTypes.TEXT,
                allowNull: false,
                validate: {
                    notEmpty: true,
                    len: [5, 2000],
                },
            },

            status: {
                type: DataTypes.ENUM(
                    "PENDING",
                    "APPROVED",
                    "REJECTED"
                ),
                allowNull: false,
                defaultValue: "PENDING",
            },

            requested_by: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: "users",
                    key: "user_id",
                },
            },

            reviewed_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                defaultValue: null,
                references: {
                    model: "users",
                    key: "user_id",
                },
            },

            review_notes: {
                type: DataTypes.TEXT,
                allowNull: true,
                defaultValue: null,
            },

            reviewed_at: {
                type: DataTypes.DATE,
                allowNull: true,
                defaultValue: null,
            },
        },
        {
            tableName: "payment_reversals",
            timestamps: true,
        }
    );

    return PaymentReversal;
};
