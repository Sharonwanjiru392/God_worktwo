
module.exports = (sequelize, DataTypes) => {
    const TeamManager = sequelize.define(
        'TeamManager',
        {
            team_manager_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },

            team_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            user_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            }
        },
        {
            tableName: 'team_managers',
            timestamps: true,
            indexes: [
                {
                    unique: true,
                    fields: ['team_id', 'user_id']
                }
            ]
        }
    );

    return TeamManager;
};
