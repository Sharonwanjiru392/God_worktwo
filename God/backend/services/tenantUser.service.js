const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');


/**
 * Create a Sequelize connection to a specific tenant database.
 */
const getTenantConnection = (databaseName) => {

    return new Sequelize(
        databaseName,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            dialect: 'mysql',
            logging: false
        }
    );
};


/**
 * Create a Tenant User inside the tenant's own database.
 */
const createTenantUser = async ({
    databaseName,
    email,
    password,
    role = 'TENANT_ADMIN',
    status = 'ACTIVE'
}) => {

    const sequelize = getTenantConnection(databaseName);

    try {

        await sequelize.authenticate();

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
                        'TENANT_ADMIN',
                        'MANAGER',
                        'AGENT',
                        'FINANCE_OFFICER'
                    ),
                    allowNull: false
                },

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
                }
            },
            {
                tableName: 'users',
                timestamps: true
            }
        );


        // Check whether the email already exists
        const existingUser = await User.findOne({
            where: { email }
        });

        if (existingUser) {
            throw new Error(
                'A user with this email already exists in the tenant database'
            );
        }


        // Hash the password before saving
        const hashedPassword = await bcrypt.hash(
            password,
            12
        );


        // Create the user
        const user = await User.create({
            email,
            password: hashedPassword,
            role,
            status
        });


        return user;

    } finally {

        await sequelize.close();

    }
};

const getTenantAdmin = async (databaseName) => {
    if (!/^collectpro_tenant_\d+$/.test(databaseName)) throw new Error('Invalid tenant database name.');
    const sequelize = getTenantConnection(databaseName);
    try {
        await sequelize.authenticate();
        const [rows] = await sequelize.query("SELECT user_id, email, role, status FROM users WHERE role = 'TENANT_ADMIN' ORDER BY user_id ASC LIMIT 1");
        return rows[0] || null;
    } finally {
        await sequelize.close();
    }
};


module.exports = {
    createTenantUser,
    getTenantAdmin
};
