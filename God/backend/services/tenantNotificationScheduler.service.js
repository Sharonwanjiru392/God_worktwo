'use strict';
const cron=require('node-cron');
const {Op}=require('sequelize');
const {Interaction,Account,Campaign,Agent,Tenant,TenantConfiguration,sequelize}=require('../modules');
const {createTenantNotification}=require('../helpers/tenantNotifications');

async function checkBrokenPromises(now=new Date()){
 const rows=await Interaction.findAll({where:{outcome:'PROMISED_TO_PAY',promise_date:{[Op.lt]:now}},include:[{model:Account,as:'account',required:true,where:{collection_status:'PROMISED_TO_PAY',current_balance:{[Op.gt]:0}},attributes:['account_id','tenant_id','account_number','current_balance']}],order:[['promise_date','ASC']],limit:500});
 for(const interaction of rows){
  const latest=await Interaction.findOne({where:{tenant_id:interaction.tenant_id,account_id:interaction.account_id,outcome:'PROMISED_TO_PAY'},order:[['createdAt','DESC'],['interaction_id','DESC']],attributes:['interaction_id']});
  if(Number(latest?.interaction_id)!==Number(interaction.interaction_id))continue;
  try{await createTenantNotification({tenantId:interaction.tenant_id,eventKey:`broken_ptp:${interaction.interaction_id}`,type:'BROKEN_PTP',preference:'broken_ptp',title:'Promise to pay is overdue',message:`The promise due ${new Date(interaction.promise_date).toLocaleDateString()} for account ${interaction.account?.account_number||interaction.account_id} was not met. Current balance: ${interaction.account?.current_balance}.`,entityType:'ACCOUNT',entityId:interaction.account_id});}catch(error){console.error('Broken PTP notification failed:',error.message);}
 }
 return rows.length;
}

async function checkOverdueFollowUps(now=new Date()){
 const rows=await Account.findAll({where:{next_action_date:{[Op.lt]:now},current_balance:{[Op.gt]:0},collection_status:{[Op.notIn]:['PAID','PROMISED_TO_PAY']}},attributes:['account_id','tenant_id','account_number','current_balance','next_action_date'],limit:500});
 for(const account of rows){const due=new Date(account.next_action_date).toISOString();try{await createTenantNotification({tenantId:account.tenant_id,eventKey:`overdue_account:${account.account_id}:${due}`,type:'OVERDUE_ACCOUNT',preference:'overdue_accounts',title:'Account follow-up is overdue',message:`Follow-up for account ${account.account_number||account.account_id} was due ${new Date(account.next_action_date).toLocaleDateString()}. Current balance: ${account.current_balance}.`,entityType:'ACCOUNT',entityId:account.account_id});}catch(error){console.error('Overdue account notification failed:',error.message);}}
 return rows.length;
}

async function checkCampaignExpiry(now=new Date()){
 const rows=await Campaign.findAll({where:{status:'ACTIVE',end_date:{[Op.lte]:now}},attributes:['campaign_id','tenant_id','campaign_name','end_date'],limit:500});
 for(const campaign of rows){const end=new Date(campaign.end_date).toISOString();try{await createTenantNotification({tenantId:campaign.tenant_id,eventKey:`campaign_expiry:${campaign.campaign_id}:${end}`,type:'CAMPAIGN_EXPIRY',preference:'campaign_expiry',title:'Campaign has reached its end date',message:`Campaign “${campaign.campaign_name}” reached its scheduled end date. Review its status and results.`,entityType:'CAMPAIGN',entityId:campaign.campaign_id});}catch(error){console.error('Campaign expiry notification failed:',error.message);}}
 return rows.length;
}

function localWorkday(now,timeZone){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).reduce((out,p)=>(out[p.type]=p.value,out),{});
 const localDate=`${parts.year}-${parts.month}-${parts.day}`;
 const dayBase=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));let dayStartMs=dayBase;
 for(let attempt=0;attempt<2;attempt++){const instant=new Date(dayStartMs);const midnightParts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(instant).reduce((out,p)=>(out[p.type]=p.value,out),{});const localAsUtc=Date.UTC(Number(midnightParts.year),Number(midnightParts.month)-1,Number(midnightParts.day),Number(midnightParts.hour),Number(midnightParts.minute));const offsetMs=localAsUtc-Math.floor(instant.getTime()/60000)*60000;dayStartMs=dayBase-offsetMs;}
 return {localDate,weekday:parts.weekday.toUpperCase(),localMinutes:Number(parts.hour)*60+Number(parts.minute),dayStart:new Date(dayStartMs)};
}

async function checkAgentPerformance(now=new Date()){
 const configurations=await TenantConfiguration.findAll({attributes:['tenant_id','settings']});let created=0;
 for(const configuration of configurations){
  const settings=configuration.settings||{};const teams=settings.teams||{};const notifications=settings.notifications||{};const threshold=Number(teams.min_daily_interactions||0);
  if(notifications.agent_performance!==true||threshold<1)continue;
  const tenant=await Tenant.findByPk(configuration.tenant_id,{attributes:['tenant_id','timezone']});if(!tenant)continue;
  let workday;try{workday=localWorkday(now,tenant.timezone||'UTC');}catch{workday=localWorkday(now,'UTC');}
  const workingDays=teams.working_days||['MON','TUE','WED','THU','FRI'];if(!workingDays.includes(workday.weekday))continue;
  const [endHour,endMinute]=String(teams.work_end||'17:00').split(':').map(Number);if(workday.localMinutes<endHour*60+endMinute)continue;
  const agents=await Agent.findAll({where:{tenant_id:configuration.tenant_id,is_active:true},attributes:['agent_id','first_name','last_name']});if(!agents.length)continue;
  const agentIds=agents.map(agent=>agent.agent_id);
  const counts=await Interaction.findAll({attributes:['agent_id',[sequelize.fn('COUNT',sequelize.col('interaction_id')),'interaction_count']],where:{tenant_id:configuration.tenant_id,agent_id:{[Op.in]:agentIds},createdAt:{[Op.gte]:workday.dayStart,[Op.lt]:now}},group:['agent_id'],raw:true});
  const countByAgent=new Map(counts.map(row=>[Number(row.agent_id),Number(row.interaction_count)]));
  for(const agent of agents){const actual=countByAgent.get(Number(agent.agent_id))||0;if(actual>=threshold)continue;
   try{const notification=await createTenantNotification({tenantId:configuration.tenant_id,eventKey:`agent_performance:${workday.localDate}:${agent.agent_id}`,type:'AGENT_PERFORMANCE',preference:'agent_performance',title:'Agent below daily interaction target',message:`${agent.first_name} ${agent.last_name} logged ${actual} interactions today; the tenant target is ${threshold}.`,entityType:'AGENT',entityId:agent.agent_id,audienceRoles:['TENANT_ADMIN','MANAGER']});if(notification)created++;}catch(error){console.error('Agent performance notification failed:',error.message);}
  }
 }
 return created;
}

async function runTenantNotificationScans(){const now=new Date();await Promise.all([checkBrokenPromises(now),checkOverdueFollowUps(now),checkCampaignExpiry(now),checkAgentPerformance(now)]);}
const startTenantNotificationScheduler=()=>{cron.schedule('*/15 * * * *',async()=>{try{await runTenantNotificationScans();}catch(error){console.error('[Scheduler] Tenant notification scans failed:',error);}});runTenantNotificationScans().catch(error=>console.error('[Scheduler] Initial tenant notification scan failed:',error));console.log('[Scheduler] Tenant notification scans started.');};
module.exports={startTenantNotificationScheduler,checkBrokenPromises,checkOverdueFollowUps,checkCampaignExpiry,checkAgentPerformance,runTenantNotificationScans};
