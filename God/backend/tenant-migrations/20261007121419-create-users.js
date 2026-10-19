module.exports = {
    up: async (queryInterface, Sequelize) => {

        await queryInterface.createTable('users', {

            user_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            email: {
                type: Sequelize.STRING,
                allowNull: false
            },

            password: {
                type: Sequelize.STRING,
                allowNull: false
            },

            role: {
                type: Sequelize.ENUM(
                    'TENANT_ADMIN',
                    'MANAGER',
                    'AGENT',
                    'FINANCE_OFFICER'
                ),
                allowNull: false
            },

            status: {
                type: Sequelize.ENUM(
                    'PENDING',
                    'ACTIVE',
                    'INACTIVE'
                ),
                allowNull: false,
                defaultValue: 'PENDING'
            },

            invitation_token: {
                type: Sequelize.STRING,
                allowNull: true
            },

            invitation_expires_at: {
                type: Sequelize.DATE,
                allowNull: true
            },

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            }

        });

    },

    down: async (queryInterface) => {

        await queryInterface.dropTable('users');

    }
};