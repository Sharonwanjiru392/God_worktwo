'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('agents', {

            agent_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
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

            tenant_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'tenants',
                    key: 'tenant_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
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

            createdAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },

            updatedAt: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }

        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('agents');
    }
};