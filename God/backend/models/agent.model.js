module.exports = (sequelize, DataTypes) => {

    const Agent = sequelize.define(
        'Agent',
        {
            agent_id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },
            
            first_name: {
                type: DataTypes.STRING,
                allowNull: false
            },

            last_name: {
                type: DataTypes.STRING,
                allowNull: false
            },

            extension_number: {
                type: DataTypes.STRING,
                allowNull: true
            },

            status: {
                type: DataTypes.ENUM(
                    'AVAILABLE',
                    'BUSY',
                    'LUNCH',
                    'BREAK',
                    'OFFLINE'
                ),
                allowNull: false,
                defaultValue: 'OFFLINE'
            },

            tenant_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },

            user_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },
            team_id: {
                type: DataTypes.INTEGER,
                allowNull: true
            },

            is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }
        },
        {
            tableName: 'agents',
            timestamps: true
        }
    );

    return Agent;
};