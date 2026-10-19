
module.exports = (sequelize, DataTypes) => {
    const Team = sequelize.define(
        'Team',
        {
            team_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },

            team_name: {
                type: DataTypes.STRING(100),
                allowNull: false
            },

            description: {
                type: DataTypes.TEXT,
                allowNull: true
            },

            status: {
                type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
                allowNull: false,
                defaultValue: 'ACTIVE'
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            team_leader_user_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            }
        },
        {
            tableName: 'teams',
            timestamps: true
        }
    );

    return Team;
};
