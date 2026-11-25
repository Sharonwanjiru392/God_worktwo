
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class CampaignAccount extends Model {}

    CampaignAccount.init({
        campaign_account_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        campaign_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        account_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        assigned_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        }
    }, {
        sequelize,
        modelName: 'CampaignAccount',
        tableName: 'campaign_accounts',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return CampaignAccount;
};
