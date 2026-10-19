    'use strict';

    module.exports = (sequelize, DataTypes) => {

        const Client = sequelize.define('Client', {

            client_id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            client_name: {
                type: DataTypes.STRING(150),
                allowNull: false
            },

            status: {
                type: DataTypes.ENUM(
                    'ACTIVE',
                    'INACTIVE'
                ),
                allowNull: false,
                defaultValue: 'ACTIVE'
            }

        }, {

            tableName: 'clients',

            timestamps: true

        });

        return Client;
    };