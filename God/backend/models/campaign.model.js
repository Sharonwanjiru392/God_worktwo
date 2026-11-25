
'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Campaign extends Model {
        static associate(models) {
            Campaign.belongsTo(models.Tenant, {
                foreignKey: 'tenant_id',
                as: 'tenant'
            });

            Campaign.belongsToMany(models.Account, {
                through: models.CampaignAccount,
                foreignKey: 'campaign_id',
                otherKey: 'account_id',
                as: 'accounts'
            });

            Campaign.belongsToMany(models.Agent, {
                through: models.CampaignAgent,
                foreignKey: 'campaign_id',
                otherKey: 'agent_id',
                as: 'agents'
            });

            Campaign.belongsToMany(models.Team, {
                through: models.CampaignTeam,
                foreignKey: 'campaign_id',
                otherKey: 'team_id',
                as: 'teams'
            });

            Campaign.belongsToMany(models.Portfolio, {
                through: models.CampaignPortfolio,
                foreignKey: 'campaign_id',
                otherKey: 'portfolio_id',
                as: 'portfolios'
            });

            Campaign.hasMany(models.Payment, {
                foreignKey: 'campaign_id',
                as: 'payments'
            });

            Campaign.hasMany(models.Interaction, {
                foreignKey: 'campaign_id',
                as: 'interactions'
            });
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

        priority: {
            type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH'),
            allowNull: false,
            defaultValue: 'MEDIUM'
        },

        recovery_goal: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: true,
            defaultValue: 0
        },

        contact_goal: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        },

        promise_to_pay_goal: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        },

        collection_rate_goal: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: 0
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
