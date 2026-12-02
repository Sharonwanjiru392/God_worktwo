'use strict';
module.exports=(sequelize,DataTypes)=>sequelize.define('TenantNotification',{
 notification_id:{type:DataTypes.INTEGER,primaryKey:true,autoIncrement:true},
 tenant_id:{type:DataTypes.INTEGER,allowNull:false},event_key:{type:DataTypes.STRING(190),allowNull:false},
 type:{type:DataTypes.STRING(40),allowNull:false},title:{type:DataTypes.STRING(160),allowNull:false},message:{type:DataTypes.STRING(700),allowNull:false},audience_roles:{type:DataTypes.JSON,allowNull:true},
 entity_type:{type:DataTypes.STRING(40),allowNull:true},entity_id:{type:DataTypes.INTEGER,allowNull:true},is_read:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false}
},{tableName:'tenant_notifications',timestamps:true,indexes:[{unique:true,fields:['tenant_id','event_key']},{fields:['tenant_id','is_read','createdAt']}]});
