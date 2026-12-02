'use strict';
const {TenantNotification,sequelize}=require('../modules');
const {Op}=require('sequelize');
const audienceWhere=(role)=>{
 const conditions=[sequelize.where(sequelize.fn('JSON_CONTAINS',sequelize.col('audience_roles'),JSON.stringify(role)),1)];
 // Old rows without an audience remain visible only to administrative roles.
 if(['TENANT_ADMIN','MANAGER'].includes(role))conditions.push({audience_roles:null});
 return {[Op.or]:conditions};
};
const list=async(req,res)=>{try{const where={tenant_id:req.user.tenantId,...audienceWhere(req.user.role)};const [notifications,unread_count]=await Promise.all([TenantNotification.findAll({where,order:[['createdAt','DESC']],limit:500}),TenantNotification.count({where:{...where,is_read:false}})]);return res.json({success:true,data:notifications,unread_count});}catch(error){console.error('Tenant notification list failed:',error);return res.status(500).json({success:false,message:'Unable to load tenant notifications.'});}};
const markRead=async(req,res)=>{try{const row=await TenantNotification.findOne({where:{notification_id:req.params.id,tenant_id:req.user.tenantId,...audienceWhere(req.user.role)}});if(!row)return res.status(404).json({success:false,message:'Notification not found.'});if(!row.is_read)await row.update({is_read:true});return res.json({success:true,data:row});}catch(error){console.error('Tenant notification update failed:',error);return res.status(500).json({success:false,message:'Unable to update notification.'});}};
module.exports={list,markRead};
