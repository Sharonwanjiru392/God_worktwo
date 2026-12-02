'use strict';
const {TenantConfiguration,TenantNotification}=require('../modules');
async function createTenantNotification({tenantId,eventKey,type,preference,title,message,entityType=null,entityId=null,audienceRoles=['TENANT_ADMIN','MANAGER']}){
 const config=await TenantConfiguration.findOne({where:{tenant_id:tenantId}});
 if(config?.settings?.notifications?.[preference]===false)return null;
 const [row]=await TenantNotification.findOrCreate({where:{tenant_id:tenantId,event_key:eventKey},defaults:{tenant_id:tenantId,event_key:eventKey,type,title,message,audience_roles:audienceRoles,entity_type:entityType,entity_id:entityId,is_read:false}});
 return row;
}
module.exports={createTenantNotification};
