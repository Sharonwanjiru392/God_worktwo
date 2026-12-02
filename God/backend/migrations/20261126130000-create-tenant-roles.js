'use strict';
module.exports={
 async up(q,S){
  await q.createTable('tenant_roles',{
   tenant_role_id:{type:S.INTEGER,autoIncrement:true,primaryKey:true,allowNull:false},
   tenant_id:{type:S.INTEGER,allowNull:false,references:{model:'tenants',key:'tenant_id'},onUpdate:'CASCADE',onDelete:'CASCADE'},
   name:{type:S.STRING(80),allowNull:false},base_role:{type:S.ENUM('MANAGER','AGENT','FINANCE_OFFICER'),allowNull:false},
   permissions:{type:S.JSON,allowNull:false},created_by:{type:S.INTEGER,allowNull:true},
   createdAt:{type:S.DATE,allowNull:false,defaultValue:S.fn('NOW')},updatedAt:{type:S.DATE,allowNull:false,defaultValue:S.fn('NOW')}
  });
  await q.addIndex('tenant_roles',['tenant_id','name'],{unique:true,name:'idx_tenant_roles_name'});
  await q.addColumn('users','custom_role_id',{type:S.INTEGER,allowNull:true,references:{model:'tenant_roles',key:'tenant_role_id'},onUpdate:'CASCADE',onDelete:'SET NULL'});
  await q.addIndex('users',['tenant_id','custom_role_id'],{name:'idx_users_custom_role'});
 },
 async down(q){await q.removeIndex('users','idx_users_custom_role');await q.removeColumn('users','custom_role_id');await q.dropTable('tenant_roles');}
};
