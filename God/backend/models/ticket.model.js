'use strict';
module.exports=(sequelize,DataTypes)=>sequelize.define('Ticket',{
 ticket_id:{type:DataTypes.INTEGER,primaryKey:true,autoIncrement:true},tenant_id:{type:DataTypes.INTEGER,allowNull:false},
 account_id:{type:DataTypes.INTEGER,allowNull:true},assigned_agent_id:{type:DataTypes.INTEGER,allowNull:false},
 title:{type:DataTypes.STRING(180),allowNull:false},description:{type:DataTypes.TEXT,allowNull:false},customer_name:{type:DataTypes.STRING(180),allowNull:true},
 priority:{type:DataTypes.ENUM('LOW','NORMAL','HIGH','URGENT'),allowNull:false,defaultValue:'NORMAL'},status:{type:DataTypes.ENUM('OPEN','IN_PROGRESS','RESOLVED'),allowNull:false,defaultValue:'OPEN'},
 due_at:{type:DataTypes.DATE,allowNull:true},messages:{type:DataTypes.JSON,allowNull:false,defaultValue:[]},created_by:{type:DataTypes.INTEGER,allowNull:true}
},{tableName:'tickets',timestamps:true,indexes:[{fields:['tenant_id','assigned_agent_id','status']}]});
