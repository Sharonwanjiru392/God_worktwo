
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Payment extends Model {
        static associate(models) {
            // Associations are defined in modules/index.js
        }
    }

    Payment.init({
        payment_id: {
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

        // Historical account responsibility at payment time
        team_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        agent_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        amount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false,
            validate: {
                isDecimal: true,
                min: 0.01
            }
        },

        payment_date: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },

        payment_method: {
            type: DataTypes.ENUM(
                'MPESA',
                'BANK',
                'CASH',
                'CARD',
                'OTHER'
            ),
            allowNull: false
        },

        transaction_reference: {
            type: DataTypes.STRING(100),
            allowNull: true
        },

        recorded_by: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM("RECORDED", "REVERSED"),
            allowNull: false,
            defaultValue: "RECORDED",
        },
        
        reversed_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },

        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        }

    }, {
        sequelize,
        modelName: 'Payment',
        tableName: 'payments'
    });

    return Payment;
};
