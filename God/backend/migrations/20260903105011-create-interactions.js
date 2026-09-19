'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {

        await queryInterface.createTable('interactions', {

            interaction_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },

            tenant_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'tenants',
                    key: 'tenant_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            account_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'accounts',
                    key: 'account_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            agent_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'agents',
                    key: 'agent_id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT'
            },

            interaction_type: {
                type: Sequelize.ENUM(
                    'CALL',
                    'SMS',
                    'WHATSAPP',
                    'EMAIL',
                    'VISIT'
                ),
                allowNull: false
            },

            outcome: {
                type: Sequelize.ENUM(
                    'PROMISED_TO_PAY',
                    'PAID',
                    'NO_ANSWER',
                    'REFUSED_TO_PAY',
                    'WRONG_NUMBER',
                    'CALL_BACK_LATER',
                    'DISPUTE',
                    'UNREACHABLE',
                    'OTHER'
                ),
                allowNull: false
            },

            notes: {
                type: Sequelize.TEXT,
                allowNull: true
            },

            promise_amount: {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: true
            },

            promise_date: {
                type: Sequelize.DATE,
                allowNull: true
            },

            next_action_date: {
                type: Sequelize.DATE,
                allowNull: true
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

        // Indexes for faster tenant/account/agent queries
        await queryInterface.addIndex('interactions', ['tenant_id']);

        await queryInterface.addIndex('interactions', ['account_id']);

        await queryInterface.addIndex('interactions', ['agent_id']);

        await queryInterface.addIndex('interactions', ['next_action_date']);
    },

    async down(queryInterface) {

        await queryInterface.dropTable('interactions');
    }
};