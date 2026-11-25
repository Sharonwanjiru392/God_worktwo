
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class CampaignAgent extends Model {}

    CampaignAgent.init({
        campaign_agent_id: {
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

        agent_id: {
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
        modelName: 'CampaignAgent',
        tableName: 'campaign_agents',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return CampaignAgent;
};
