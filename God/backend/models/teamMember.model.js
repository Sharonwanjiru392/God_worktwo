
module.exports = (sequelize, DataTypes) => {
    const TeamMember = sequelize.define(
        'TeamMember',
        {
            team_member_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },
            team_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            agent_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            }
        },
        {
            tableName: 'team_members',
            timestamps: true
        }
    );

    return TeamMember;
};
