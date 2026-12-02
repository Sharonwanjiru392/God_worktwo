'use strict';
module.exports={
 async up(q,S){
  await q.addColumn('users','mfa_secret_encrypted',{type:S.TEXT,allowNull:true});
  await q.addColumn('users','mfa_enabled',{type:S.BOOLEAN,allowNull:false,defaultValue:false});
  await q.addColumn('users','mfa_failed_attempts',{type:S.INTEGER,allowNull:false,defaultValue:0});
 },
 async down(q){await q.removeColumn('users','mfa_failed_attempts');await q.removeColumn('users','mfa_enabled');await q.removeColumn('users','mfa_secret_encrypted');}
};
