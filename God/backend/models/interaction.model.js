
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Interaction extends Model {
        static associate(models) {
            // Associations are defined in modules/index.js
        }
    }

    Interaction.init({
        interaction_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        account_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        campaign_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        agent_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        interaction_type: {
            type: DataTypes.ENUM(
                'CALL',
                'SMS',
                'WHATSAPP',
                'EMAIL',
                'VISIT'
            ),
            allowNull: false
        },

        outcome: {
            type: DataTypes.ENUM(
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
            type: DataTypes.TEXT,
            allowNull: true
        },

        promise_amount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: true
        },

        promise_date: {
            type: DataTypes.DATE,
            allowNull: true
        },

        next_action_date: {
            type: DataTypes.DATE,
            allowNull: true
        }

    }, {
        sequelize,
        modelName: 'Interaction',
        tableName: 'interactions',
        timestamps: true
    });

    return Interaction;
};
