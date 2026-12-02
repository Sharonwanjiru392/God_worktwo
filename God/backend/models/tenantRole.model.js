'use strict';
module.exports=(sequelize,DataTypes)=>sequelize.define('TenantRole',{
 tenant_role_id:{type:DataTypes.INTEGER,primaryKey:true,autoIncrement:true},
 tenant_id:{type:DataTypes.INTEGER,allowNull:false},
 name:{type:DataTypes.STRING(80),allowNull:false},
 base_role:{type:DataTypes.ENUM('MANAGER','AGENT','FINANCE_OFFICER'),allowNull:false},
 permissions:{type:DataTypes.JSON,allowNull:false,defaultValue:[]},
 created_by:{type:DataTypes.INTEGER,allowNull:true}
},{tableName:'tenant_roles',timestamps:true,indexes:[{unique:true,fields:['tenant_id','name']}]});
