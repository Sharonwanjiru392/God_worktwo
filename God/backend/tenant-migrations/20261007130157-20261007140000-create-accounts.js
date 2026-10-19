'use strict';

module.exports = {

    up: async (queryInterface, Sequelize) => {

        await queryInterface.createTable('accounts', {

            account_id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            client_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'clients',
                    key: 'client_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            portfolio_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'portfolios',
                    key: 'portfolio_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            campaign_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'campaigns',
                    key: 'campaign_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },

            account_number: {
                type: Sequelize.STRING,
                allowNull: true
            },

            cfid: {
                type: Sequelize.STRING,
                allowNull: true
            },

            angaza_id: {
                type: Sequelize.STRING,
                allowNull: true
            },

            randomised_id: {
                type: Sequelize.STRING,
                allowNull: true
            },

            region: {
                type: Sequelize.STRING,
                allowNull: true
            },

            area: {
                type: Sequelize.STRING,
                allowNull: true
            },

            registration_date: {
                type: Sequelize.DATE,
                allowNull: true
            },

            debt_start_date: {
                type: Sequelize.DATE,
                allowNull: true
            },

            product_name: {
                type: Sequelize.STRING,
                allowNull: true
            },

            percent_paid_off: {
                type: Sequelize.DECIMAL(5, 2),
                defaultValue: 0
            },

            days_disabled: {
                type: Sequelize.INTEGER,
                defaultValue: 0
            },

            debt_amount: {
                type: Sequelize.DECIMAL(15, 2),
                defaultValue: 0
            },

            total_paid: {
                type: Sequelize.DECIMAL(15, 2),
                defaultValue: 0
            },

            current_balance: {
                type: Sequelize.DECIMAL(15, 2),
                defaultValue: 0
            },

            customer_name: {
                type: Sequelize.STRING,
                allowNull: false
            },

            customer_phone: {
                type: Sequelize.STRING,
                allowNull: true
            },

            secondary_phone: {
                type: Sequelize.STRING,
                allowNull: true
            },

            identification_number: {
                type: Sequelize.STRING,
                allowNull: true
            },

            email: {
                type: Sequelize.STRING,
                allowNull: true
            },

            address: {
                type: Sequelize.STRING,
                allowNull: true
            },

            alternate_contact_1: {
                type: Sequelize.STRING,
                allowNull: true
            },

            alternate_contact_2: {
                type: Sequelize.STRING,
                allowNull: true
            },

            alternate_contact_3: {
                type: Sequelize.STRING,
                allowNull: true
            },

            alternate_contact_4: {
                type: Sequelize.STRING,
                allowNull: true
            },

            alternate_contact_5: {
                type: Sequelize.STRING,
                allowNull: true
            },

            assigned_agent_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'agents',
                    key: 'agent_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },

            collection_status: {
                type: Sequelize.STRING,
                defaultValue: 'NO_STATUS'
            },

            next_action_date: {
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

        await queryInterface.dropTable('accounts');

    }

};