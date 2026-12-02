'use strict';
module.exports={async up(q,S){const columns=await q.describeTable('tenant_notifications');if(!columns.audience_roles)await q.addColumn('tenant_notifications','audience_roles',{type:S.JSON,allowNull:true});},async down(q){const columns=await q.describeTable('tenant_notifications');if(columns.audience_roles)await q.removeColumn('tenant_notifications','audience_roles');}};
