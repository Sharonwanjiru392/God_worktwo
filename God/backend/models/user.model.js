const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {

    const User = sequelize.define(
        'User',
        {
            user_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            email: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true
            },

            password: {
                type: DataTypes.STRING,
                allowNull: false
            },

            role: {
                type: DataTypes.ENUM(
                    'SUPER_ADMIN',
                    'TENANT_ADMIN',
                    'MANAGER',
                    'AGENT',
                    'FINANCE_OFFICER'
                ),
                allowNull: false
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },
            custom_role_id: { type: DataTypes.INTEGER, allowNull: true },

            status: {
                type: DataTypes.ENUM(
                    'PENDING',
                    'ACTIVE',
                    'INACTIVE'
                ),
                allowNull: false,
                defaultValue: 'PENDING'
            },

            invitation_token: {
                type: DataTypes.STRING,
                allowNull: true
            },

            invitation_expires_at: {
                type: DataTypes.DATE,
                allowNull: true
            },
            
            failed_login_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
            locked_until: { type: DataTypes.DATE, allowNull: true },
            password_changed_at: { type: DataTypes.DATE, allowNull: true },
            mfa_secret_encrypted: { type: DataTypes.TEXT, allowNull: true },
            mfa_enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
            mfa_failed_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
            profile_photo: {
                type: DataTypes.STRING(500),
                allowNull: true,
                defaultValue: null
            },
            agent_preferences: { type: DataTypes.JSON, allowNull: true, defaultValue: {} }
        },
        {
            tableName: 'users',
            timestamps: true
        }
    );

    // Hash password before creating user
    User.beforeCreate(async (user) => {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
    });

    // Hash password before updating user
    User.beforeUpdate(async (user) => {
        if (user.changed('password')) {
            const salt = await bcrypt.genSalt(12);
            user.password = await bcrypt.hash(user.password, salt);
        }
    });

    // Check password during login
    User.prototype.isValidPassword = async function (password) {
        return await bcrypt.compare(password, this.password);
    };

    return User;
};
