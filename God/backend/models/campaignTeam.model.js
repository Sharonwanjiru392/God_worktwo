
'use strict';

module.exports = (sequelize, DataTypes) => {
    const CampaignTeam = sequelize.define(
        'CampaignTeam',
        {
            campaign_team_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            campaign_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            team_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            }
        },
        {
            tableName: 'campaign_teams',
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at'
        }
    );

    return CampaignTeam;
};
