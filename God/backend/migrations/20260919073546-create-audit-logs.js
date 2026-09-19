'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('audit_logs', {
            audit_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true
            },

            user_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },

            tenant_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },

            action: {
                type: Sequelize.STRING,
                allowNull: false
            },

            entity_type: {
                type: Sequelize.STRING,
                allowNull: true
            },

            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },

            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },

            ip_address: {
                type: Sequelize.STRING,
                allowNull: true
            },

            user_agent: {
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
        await queryInterface.dropTable('audit_logs');
    }
};