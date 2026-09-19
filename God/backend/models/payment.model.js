'use strict';

const {
    Model
} = require('sequelize');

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

        // =========================
        // TENANT
        // =========================

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        // =========================
        // ACCOUNT
        // =========================

        account_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        // =========================
        // PAYMENT DETAILS
        // =========================

        amount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false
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

        // =========================
        // RECORDING USER
        // =========================

        recorded_by: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        // =========================
        // NOTES
        // =========================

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