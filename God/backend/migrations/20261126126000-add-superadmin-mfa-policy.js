'use strict';
module.exports={
 async up(q){const result=await q.sequelize.query("SELECT setting_key FROM platform_settings WHERE setting_key='require_superadmin_mfa'");if(!result[0].length){const now=new Date();await q.bulkInsert('platform_settings',[{setting_key:'require_superadmin_mfa',setting_value:'false',description:'Require authenticator verification for Super Admin accounts.',created_at:now,updated_at:now}]);}},
 async down(q){await q.bulkDelete('platform_settings',{setting_key:'require_superadmin_mfa'});}
};
