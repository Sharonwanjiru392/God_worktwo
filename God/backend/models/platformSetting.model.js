module.exports = (sequelize, DataTypes) => {
    const PlatformSetting = sequelize.define(
        'PlatformSetting',
        {
            setting_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            setting_key: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true
            },

            setting_value: {
                type: DataTypes.TEXT,
                allowNull: true
            },

            description: {
                type: DataTypes.TEXT,
                allowNull: true
            }
        },
        {
            tableName: 'platform_settings',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return PlatformSetting;
};