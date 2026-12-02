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


            business_registration_number: { type: DataTypes.STRING, allowNull: true },
            business_address: { type: DataTypes.TEXT, allowNull: true },
            official_email: { type: DataTypes.STRING, allowNull: true },
            contact_phone: { type: DataTypes.STRING, allowNull: true },
            website: { type: DataTypes.STRING, allowNull: true },
            logo_url: { type: DataTypes.STRING, allowNull: true },
            default_language: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'en' },
            timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'Africa/Nairobi' },
            date_format: { type: DataTypes.STRING(24), allowNull: false, defaultValue: 'DD/MM/YYYY' },
            currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'KES' },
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
