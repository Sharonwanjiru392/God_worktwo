'use strict';

module.exports = {

    up: async (queryInterface, Sequelize) => {

        await queryInterface.createTable('clients', {

            client_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            client_name: {
                type: Sequelize.STRING(150),
                allowNull: false
            },

            status: {
                type: Sequelize.ENUM(
                    'ACTIVE',
                    'INACTIVE'
                ),
                allowNull: false,
                defaultValue: 'ACTIVE'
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

        await queryInterface.dropTable('clients');

    }

};