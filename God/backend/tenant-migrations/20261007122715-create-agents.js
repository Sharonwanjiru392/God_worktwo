module.exports = {
    up: async (queryInterface, Sequelize) => {

        await queryInterface.createTable('agents', {

            agent_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            first_name: {
                type: Sequelize.STRING,
                allowNull: false
            },

            last_name: {
                type: Sequelize.STRING,
                allowNull: false
            },

            extension_number: {
                type: Sequelize.STRING,
                allowNull: true
            },

            status: {
                type: Sequelize.ENUM(
                    'AVAILABLE',
                    'BUSY',
                    'LUNCH',
                    'BREAK',
                    'OFFLINE'
                ),
                allowNull: false,
                defaultValue: 'OFFLINE'
            },

            user_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'user_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },

            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true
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

        await queryInterface.dropTable('agents');

    }
};