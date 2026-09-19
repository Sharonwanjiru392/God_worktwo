'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('platform_settings', {
            setting_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            setting_key: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },

            setting_value: {
                type: Sequelize.TEXT,
                allowNull: true
            },

            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },

            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            },

            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.fn('NOW')
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('platform_settings');
    }
};