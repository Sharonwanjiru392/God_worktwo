'use strict';

module.exports = (sequelize, DataTypes) => {
    const CampaignPortfolio = sequelize.define('CampaignPortfolio', {
        campaign_portfolio_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },

        campaign_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        portfolio_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        tenant_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'campaign_portfolios',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                unique: true,
                fields: ['campaign_id', 'portfolio_id']
            }
        ]
    });

    return CampaignPortfolio;
};