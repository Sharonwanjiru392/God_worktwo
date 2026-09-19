'use strict';

const {
    Model
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {

    class Campaign extends Model {

        static associate(models) {
            // Associations will be defined in modules/index.js
        }

    }

    Campaign.init({

        campaign_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        campaign_name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },

        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        status: {
            type: DataTypes.ENUM(
                'DRAFT',
                'ACTIVE',
                'PAUSED',
                'COMPLETED',
                'CANCELLED'
            ),
            allowNull: false,
            defaultValue: 'DRAFT'
        },

        start_date: {
            type: DataTypes.DATE,
            allowNull: true
        },

        end_date: {
            type: DataTypes.DATE,
            allowNull: true
        }

    }, {
        sequelize,
        modelName: 'Campaign',
        tableName: 'campaigns',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return Campaign;
};