module.exports = (sequelize, DataTypes) => {

    const Tenant = sequelize.define(
        "Tenant",
        {
            tenant_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },

            tenant_name: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true
            },

            monthly_collection_target: {
                type: DataTypes.DECIMAL(15, 2),
                allowNull: false,
                defaultValue: 0
            },

            status: {
                type: DataTypes.ENUM("ACTIVE", "INACTIVE"),
                defaultValue: "ACTIVE",
                allowNull: false
            }
        },
        {
            tableName: "tenants",
            timestamps: true
        }
    );

    return Tenant;
};