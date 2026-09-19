'use strict';

const {
    Model
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {

    class Portfolio extends Model {

        static associate(models) {
            // Relationships are defined in modules/index.js
        }

    }

    Portfolio.init({

        portfolio_id: {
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

        portfolio_name: {
            type: DataTypes.STRING,
            allowNull: false
        },

        status: {
            type: DataTypes.ENUM(
                'DRAFT',
                'UPLOADED',
                'ONGOING',
                'COMPLETED',
                'CLOSED'
            ),
            allowNull: false,
            defaultValue: 'DRAFT'
        },

        file_name: {
            type: DataTypes.STRING,
            allowNull: true
        },

        total_accounts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },

        total_balance: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: false,
            defaultValue: 0.00
        }

    }, {
        sequelize,
        modelName: 'Portfolio',
        tableName: 'portfolios',
        timestamps: true
    });

    return Portfolio;
};