'use strict';

const {
    Model
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {

    class Account extends Model {

        static associate(models) {
            // Associations are defined in modules/index.js
        }

    }

    Account.init({

        account_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        client_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        portfolio_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        
        campaign_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        // =========================
        // ACCOUNT IDENTIFICATION
        // =========================

        account_number: {
            type: DataTypes.STRING,
            allowNull: true
        },

        cfid: {
            type: DataTypes.STRING,
            allowNull: true
        },

        angaza_id: {
            type: DataTypes.STRING,
            allowNull: true
        },

        randomised_id: {
            type: DataTypes.STRING,
            allowNull: true
        },

        // =========================
        // LOCATION / PRODUCT
        // =========================

        region: {
            type: DataTypes.STRING,
            allowNull: true
        },

        area: {
            type: DataTypes.STRING,
            allowNull: true
        },

        registration_date: {
            type: DataTypes.DATE,
            allowNull: true
        },
        
        debt_start_date: {
            type: DataTypes.DATE,
            allowNull: true
        },
        
        product_name: {
            type: DataTypes.STRING,
            allowNull: true
        },

        // =========================
        // DEBT
        // =========================

        percent_paid_off: {
            type: DataTypes.DECIMAL(5, 2),
            defaultValue: 0
        },

        days_disabled: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },

        debt_amount: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },

        total_paid: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },

        current_balance: {
            type: DataTypes.DECIMAL(15, 2),
            defaultValue: 0
        },

        // =========================
        // CUSTOMER
        // =========================

        customer_name: {
            type: DataTypes.STRING,
            allowNull: false
        },

        customer_phone: {
            type: DataTypes.STRING,
            allowNull: true
        },

        secondary_phone: {
            type: DataTypes.STRING,
            allowNull: true
        },

        identification_number: {
            type: DataTypes.STRING,
            allowNull: true
        },

        email: {
            type: DataTypes.STRING,
            allowNull: true
        },

        address: {
            type: DataTypes.STRING,
            allowNull: true
        },

        // =========================
        // ALTERNATE CONTACTS
        // =========================

        alternate_contact_1: {
            type: DataTypes.STRING,
            allowNull: true
        },

        alternate_contact_2: {
            type: DataTypes.STRING,
            allowNull: true
        },

        alternate_contact_3: {
            type: DataTypes.STRING,
            allowNull: true
        },

        alternate_contact_4: {
            type: DataTypes.STRING,
            allowNull: true
        },

        alternate_contact_5: {
            type: DataTypes.STRING,
            allowNull: true
        },

        // =========================
        // COLLECTION
        // =========================

        assigned_agent_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        team_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        collection_status: {
            type: DataTypes.STRING,
            defaultValue: 'NO_STATUS'
        },

        next_action_date: {
            type: DataTypes.DATE,
            allowNull: true
        }

    }, {
        sequelize,
        modelName: 'Account',
        tableName: 'accounts'
    });

    return Account;
};