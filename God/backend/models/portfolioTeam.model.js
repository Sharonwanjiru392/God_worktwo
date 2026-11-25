
'use strict';

module.exports = (sequelize, DataTypes) => {
    const PortfolioTeam = sequelize.define(
        'PortfolioTeam',
        {
            portfolio_team_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            portfolio_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            team_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            }
        },
        {
            tableName: 'portfolio_teams',
            timestamps: true
        }
    );

    return PortfolioTeam;
};