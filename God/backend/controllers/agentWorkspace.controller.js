'use strict';
const { Op } = require('sequelize');
const { Agent, Account, Interaction, Payment, Campaign, TenantConfiguration, PlatformSetting, User, Team, Portfolio, Client, sequelize } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');
const todayStart = () => { const d=new Date(); d.setHours(0,0,0,0); return d; };
const monthStart = () => { const d=todayStart(); d.setDate(1); return d; };
const safeAccountAttributes=['account_id','account_number','product_name','debt_amount','total_paid','current_balance','customer_name','customer_phone','secondary_phone','email','address','collection_status','next_action_date','assigned_agent_id','team_id','portfolio_id','campaign_id','createdAt','updatedAt'];
async function resolveAgent(req) { return Agent.findOne({where:{user_id:req.user.userId,tenant_id:req.user.tenantId,is_active:true}}); }
exports.getWorkspace=async(req,res)=>{try{
  const agent=await resolveAgent(req); if(!agent)return res.status(404).json({success:false,message:'Agent profile not found.'});
  const tenantId=Number(req.user.tenantId), agentId=Number(agent.agent_id), start=todayStart(), month=monthStart(), now=new Date();
  const [accounts, interactions, todayInteractions, monthInteractions, paymentsToday, paymentsMonth, recentPayments, config]=await Promise.all([
    Account.findAll({where:{tenant_id:tenantId,assigned_agent_id:agentId},attributes:safeAccountAttributes,include:[{model:Team,as:'team',attributes:['team_id','team_name']},{model:Portfolio,as:'portfolio',attributes:['portfolio_id','portfolio_name'],include:[{model:Client,as:'client',attributes:['client_id','client_name']}]}],order:[['next_action_date','ASC'],['current_balance','DESC']]}),
    Interaction.findAll({where:{tenant_id:tenantId,agent_id:agentId},order:[['createdAt','DESC']],limit:100}),
    Interaction.findAll({where:{tenant_id:tenantId,agent_id:agentId,createdAt:{[Op.gte]:start}},attributes:['interaction_id','account_id','outcome','promise_amount','promise_date','next_action_date','createdAt']}),
    Interaction.findAll({where:{tenant_id:tenantId,agent_id:agentId,createdAt:{[Op.gte]:month}},attributes:['interaction_id','account_id','outcome','promise_amount','promise_date','next_action_date','createdAt']}),
    Payment.findAll({where:{tenant_id:tenantId,agent_id:agentId,status:'RECORDED',payment_date:{[Op.gte]:start}},attributes:['amount']}),
    Payment.findAll({where:{tenant_id:tenantId,agent_id:agentId,status:'RECORDED',payment_date:{[Op.gte]:month}},attributes:['amount']}),
    Payment.findAll({where:{tenant_id:tenantId,agent_id:agentId},order:[['payment_date','DESC']],limit:20}),
    TenantConfiguration.findOne({where:{tenant_id:tenantId}})
  ]);
  const touchedToday=new Set(todayInteractions.map(x=>Number(x.account_id)));
  const everTouched=await Interaction.findAll({where:{tenant_id:tenantId,agent_id:agentId,account_id:{[Op.in]:accounts.map(a=>a.account_id)}},attributes:['account_id'],group:['account_id']});
  const ever=new Set(everTouched.map(x=>Number(x.account_id)));
  const accountIds=new Set(accounts.map(a=>Number(a.account_id)));
  const ptps=interactions.filter(x=>x.outcome==='PROMISED_TO_PAY');
  const todaysPTP=ptps.filter(x=>x.promise_date && new Date(x.promise_date)>=start && new Date(x.promise_date)<new Date(start.getTime()+86400000));
  const brokenPTP=new Set(ptps.filter(x=>x.promise_date && new Date(x.promise_date)<start && accountIds.has(Number(x.account_id))).map(x=>Number(x.account_id)));
  const followups=accounts.filter(a=>a.next_action_date && new Date(a.next_action_date)<=new Date(start.getTime()+86400000));
  const campaignIds=[...new Set(accounts.filter(account=>account.campaign_id!==null&&account.campaign_id!==undefined).map(account=>Number(account.campaign_id)).filter(Number.isFinite))];
  const assignedCampaigns=campaignIds.length?await Campaign.findAll({where:{tenant_id:tenantId,campaign_id:{[Op.in]:campaignIds}}}):[];
  const contacted=todayInteractions.filter(x=>!['NO_ANSWER','UNREACHABLE','WRONG_NUMBER'].includes(x.outcome));
  const todayAmount=paymentsToday.reduce((s,p)=>s+Number(p.amount||0),0), monthAmount=paymentsMonth.reduce((s,p)=>s+Number(p.amount||0),0);
  const campaigns=await Promise.all(assignedCampaigns.map(async campaign=>{
    const campaignWhere={tenant_id:tenantId,campaign_id:campaign.campaign_id,agent_id:agentId};
    const [accountCount,collected,collectedMonth,contactCount,workedCount,ptpCount]=await Promise.all([
      Account.count({where:{tenant_id:tenantId,campaign_id:campaign.campaign_id,assigned_agent_id:agentId}}),
      Payment.sum('amount',{where:{...campaignWhere,status:'RECORDED'}}),
      Payment.sum('amount',{where:{...campaignWhere,status:'RECORDED',payment_date:{[Op.gte]:month}}}),
      Interaction.count({where:campaignWhere}),
      Interaction.count({where:campaignWhere,distinct:true,col:'account_id'}),
      Interaction.count({where:{...campaignWhere,outcome:'PROMISED_TO_PAY'}})
    ]);
    return {
      campaign_id:campaign.campaign_id,
      campaign_name:campaign.campaign_name,
      description:campaign.description,
      status:campaign.status,
      priority:campaign.priority,
      recovery_goal:campaign.recovery_goal,
      contact_goal:campaign.contact_goal,
      promise_to_pay_goal:campaign.promise_to_pay_goal,
      start_date:campaign.start_date,
      end_date:campaign.end_date,
      account_count:accountCount,
      worked_accounts:workedCount,
      collected:Number(collected||0),
      collected_month:Number(collectedMonth||0),
      contacts:contactCount,
      ptp_count:ptpCount
    };
  }));
  const campaignsById=new Map(campaigns.map(campaign=>[Number(campaign.campaign_id),campaign]));
  const lastInteractionByAccount=new Map();
  const latestPromiseByAccount=new Map();
  for(const interaction of interactions){
    const accountId=Number(interaction.account_id);
    if(!lastInteractionByAccount.has(accountId))lastInteractionByAccount.set(accountId,interaction);
    if(interaction.outcome==='PROMISED_TO_PAY'&&!latestPromiseByAccount.has(accountId))latestPromiseByAccount.set(accountId,interaction);
  }
  const usedAccounts=accounts.map(account=>{
    const accountId=Number(account.account_id);
    const lastInteraction=lastInteractionByAccount.get(accountId);
    const promise=latestPromiseByAccount.get(accountId);
    const campaign=campaignsById.get(Number(account.campaign_id));
    const promiseStatus=!promise?'NONE':promise.promise_date&&new Date(promise.promise_date)<start&&Number(account.current_balance)>0?'BROKEN':'MADE';
    return {
      ...account.toJSON(),
      campaign_name:campaign?.campaign_name||null,
      campaign_priority:campaign?.priority||null,
      contacted_today:touchedToday.has(accountId),
      never_contacted:!ever.has(accountId),
      last_contact_at:lastInteraction?.createdAt||null,
      last_contact_outcome:lastInteraction?.outcome||null,
      ptp_status:promiseStatus,
      attention_reason:account.next_action_date&&new Date(account.next_action_date)<start?'FOLLOW_UP_OVERDUE':promiseStatus==='BROKEN'?'BROKEN_PROMISE':account.collection_status==='PROMISED_TO_PAY'?'PROMISE_TO_PAY':'ACCOUNT_REVIEW'
    };
  });
  return res.json({success:true,data:{agent:{agent_id:agentId,first_name:agent.first_name,last_name:agent.last_name,extension_number:agent.extension_number,status:agent.status,user_id:agent.user_id},summary:{assigned_accounts:accounts.length,contacted_today:new Set(contacted.map(x=>Number(x.account_id))).size,attempts_today:todayInteractions.length,amount_today:todayAmount,amount_month:monthAmount,pending_followups:followups.length,ptp_today:todaysPTP.length,broken_ptp:brokenPTP.size,contact_rate:accounts.length?Math.round(touchedToday.size/accounts.length*100):0,collection_rate:accounts.reduce((s,a)=>s+Number(a.current_balance||0),0)?Math.round(monthAmount/(monthAmount+accounts.reduce((s,a)=>s+Number(a.current_balance||0),0))*100):0},accounts:usedAccounts,interactions:interactions.slice(0,30),payments:recentPayments,campaigns,targets:{daily_amount:null,monthly_amount:null,monthly_campaign_goal:campaigns.reduce((s,c)=>s+Number(c.recovery_goal||0),0)},payment_recording_enabled:config?.settings?.payments?.agent_can_record===true,tenant_settings:config?.settings||{}}});
 }catch(e){console.error('Agent workspace load failed:',e);return res.status(500).json({success:false,message:'Unable to load your collection workspace.'});}};

exports.recordPayment=async(req,res)=>{try{
 const agent=await resolveAgent(req);if(!agent)return res.status(404).json({success:false,message:'Agent profile not found.'});
 const cfg=await TenantConfiguration.findOne({where:{tenant_id:req.user.tenantId}});if(cfg?.settings?.payments?.agent_can_record!==true)return res.status(403).json({success:false,message:'Payment recording is disabled for agents by your organization.'});
 const account=await Account.findOne({where:{tenant_id:req.user.tenantId,account_id:req.body.account_id,assigned_agent_id:agent.agent_id}});if(!account)return res.status(404).json({success:false,message:'Assigned account not found.'});
 const amount=Number(req.body.amount),method=String(req.body.payment_method||'');if(!Number.isFinite(amount)||amount<=0||!['MPESA','BANK','CASH','CARD','OTHER'].includes(method))return res.status(400).json({success:false,message:'Enter a valid amount and supported payment method.'});
 const transaction=await sequelize.transaction();try{const payment=await Payment.create({tenant_id:req.user.tenantId,account_id:account.account_id,agent_id:agent.agent_id,team_id:account.team_id,campaign_id:account.campaign_id,amount,payment_method:method,payment_date:req.body.payment_date||new Date(),transaction_reference:req.body.transaction_reference||null,notes:req.body.notes||null,recorded_by:req.user.userId,status:'RECORDED'},{transaction});await account.update({total_paid:Number(account.total_paid||0)+amount,current_balance:Math.max(0,Number(account.current_balance||0)-amount),collection_status:Number(account.current_balance||0)<=amount?'PAID':account.collection_status},{transaction});await transaction.commit();await createAuditLog({userId:req.user.userId,tenantId:req.user.tenantId,action:'AGENT_RECORD_PAYMENT',entityType:'PAYMENT',entityId:payment.payment_id,description:`Agent recorded payment ${payment.payment_id} against assigned account ${account.account_id}.`,req});return res.status(201).json({success:true,data:payment});}catch(e){await transaction.rollback();throw e;}
 }catch(e){console.error('Agent payment recording failed:',e);return res.status(500).json({success:false,message:'Unable to record payment.'});}};

exports.getMyPayments = async (req, res) => {
  try {
    const agent = await resolveAgent(req);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const tenantId = Number(req.user.tenantId);
    const agentId = Number(agent.agent_id);
    const assignedAccounts = await Account.findAll({
      where: { tenant_id: tenantId, assigned_agent_id: agentId },
      attributes: ['account_id'],
      raw: true
    });
    const accountIds = assignedAccounts.map(account => Number(account.account_id));
    const where = {
      tenant_id: tenantId,
      [Op.or]: [
        { agent_id: agentId },
        ...(accountIds.length ? [{ account_id: { [Op.in]: accountIds } }] : [])
      ]
    };
    if (req.query.start_date || req.query.end_date) {
      const startText = String(req.query.start_date || '1970-01-01');
      const endText = String(req.query.end_date || new Date().toISOString().slice(0, 10));
      const start = new Date(`${startText}T00:00:00`);
      const end = new Date(`${endText}T23:59:59.999`);
      if (Number.isNaN(+start) || Number.isNaN(+end) || start > end) {
        return res.status(400).json({ success: false, message: 'Choose a valid payment date range.' });
      }
      where.payment_date = { [Op.between]: [start, end] };
    }
    const payments = await Payment.findAll({
      where,
      include: [{ model: Account, as: 'account', attributes: ['account_id','account_number','customer_name'], where: { tenant_id: tenantId }, required: false }],
      order: [['payment_date','DESC']],
      limit: 500
    });
    return res.json({
      success: true,
      data: payments.map(payment => ({
        ...payment.toJSON(),
        recorded_by_me: Number(payment.agent_id) === agentId
      }))
    });
  } catch (error) {
    console.error('Agent payment history failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your payment history.' });
  }
};

exports.getAccountHistory = async (req, res) => {
  try {
    const agent = await resolveAgent(req);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const account = await Account.findOne({
      where: { tenant_id: req.user.tenantId, account_id: req.params.id, assigned_agent_id: agent.agent_id },
      attributes: safeAccountAttributes,
      include: [
        { model: Team, as: 'team', attributes: ['team_id','team_name'] },
        { model: Portfolio, as: 'portfolio', attributes: ['portfolio_id','portfolio_name'], include: [{ model: Client, as: 'client', attributes: ['client_id','client_name'] }] }
      ]
    });
    if (!account) return res.status(404).json({ success: false, message: 'Assigned account not found.' });
    const [interactions, payments] = await Promise.all([
      Interaction.findAll({ where: { tenant_id: req.user.tenantId, account_id: account.account_id }, order: [['createdAt','DESC']], limit: 100 }),
      Payment.findAll({ where: { tenant_id: req.user.tenantId, account_id: account.account_id }, order: [['payment_date','DESC']], limit: 100 })
    ]);
    return res.json({ success: true, data: { account, interactions, payments } });
  } catch (error) {
    console.error('Agent account history failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load account history.' });
  }
};

exports.createInteraction=async(req,res)=>{try{const agent=await resolveAgent(req);if(!agent)return res.status(404).json({success:false,message:'Agent profile not found.'});const account=await Account.findOne({where:{tenant_id:req.user.tenantId,account_id:req.params.id,assigned_agent_id:agent.agent_id}});if(!account)return res.status(404).json({success:false,message:'Assigned account not found.'});const type=String(req.body.interaction_type||'CALL'), outcome=String(req.body.outcome||''), validTypes=['CALL','SMS','WHATSAPP','EMAIL','VISIT'],validOutcomes=['PROMISED_TO_PAY','PAID','NO_ANSWER','REFUSED_TO_PAY','WRONG_NUMBER','CALL_BACK_LATER','DISPUTE','UNREACHABLE','OTHER'];if(!validTypes.includes(type)||!validOutcomes.includes(outcome))return res.status(400).json({success:false,message:'Select a valid contact method and outcome.'});let promiseAmount=null,promiseDate=null;if(outcome==='PROMISED_TO_PAY'){promiseAmount=Number(req.body.promise_amount);promiseDate=new Date(req.body.promise_date);const maxDays=Number((await TenantConfiguration.findOne({where:{tenant_id:req.user.tenantId}}))?.settings?.collection?.ptp_max_days||30);if(!Number.isFinite(promiseAmount)||promiseAmount<=0||Number.isNaN(+promiseDate)||promiseDate<=new Date()||promiseDate>new Date(Date.now()+maxDays*86400000))return res.status(400).json({success:false,message:`Enter a valid promise amount and date within ${maxDays} days.`});}const nextAction=req.body.next_action_date?new Date(req.body.next_action_date):null;if(nextAction&&Number.isNaN(+nextAction))return res.status(400).json({success:false,message:'Follow-up date is invalid.'});const interaction=await Interaction.create({tenant_id:req.user.tenantId,account_id:account.account_id,agent_id:agent.agent_id,campaign_id:account.campaign_id,interaction_type:type,outcome,notes:String(req.body.notes||'').slice(0,5000)||null,promise_amount:promiseAmount,promise_date:promiseDate,next_action_date:nextAction});const status=outcome==='PROMISED_TO_PAY'?'PROMISED_TO_PAY':outcome==='PAID'&&Number(account.current_balance)<=0?'PAID':outcome==='CALL_BACK_LATER'?'FOLLOW_UP_REQUIRED':outcome==='NO_ANSWER'||outcome==='UNREACHABLE'?'UNREACHABLE':outcome==='REFUSED_TO_PAY'?'REFUSED_TO_PAY':outcome==='DISPUTE'?'DISPUTE':account.collection_status;await account.update({collection_status:status,next_action_date:nextAction||account.next_action_date});await createAuditLog({userId:req.user.userId,tenantId:req.user.tenantId,action:'AGENT_LOG_INTERACTION',entityType:'INTERACTION',entityId:interaction.interaction_id,description:`Agent logged ${type} on assigned account ${account.account_id} with outcome ${outcome}.`,req});return res.status(201).json({success:true,data:interaction});}catch(e){console.error('Agent interaction failed:',e);return res.status(500).json({success:false,message:'Unable to save collection activity.'});}};

exports.getMe = async (req, res) => {
  try {
    const agent = await Agent.findOne({
      where: { user_id: req.user.userId, tenant_id: req.user.tenantId, is_active: true },
      include: [{ model: Team, as: 'teams', attributes: ['team_id','team_name'], through: { attributes: [] }, required: false }]
    });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const user = await User.findOne({
      where: { user_id: req.user.userId, tenant_id: req.user.tenantId },
      attributes: ['user_id','email','role','profile_photo','status','mfa_enabled','password_changed_at','agent_preferences']
    });
    return res.json({ success: true, data: { user, agent } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load your profile.' });
  }
};

exports.updateMyStatus = async (req, res) => {
  try {
    const agent = await resolveAgent(req);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const status = String(req.body.status || '').toUpperCase();
    if (!['AVAILABLE','BUSY','LUNCH','BREAK','OFFLINE'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Choose a valid availability status.' });
    }
    await agent.update({ status });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'AGENT_UPDATE_OWN_STATUS', entityType: 'AGENT', entityId: agent.agent_id, description: `Agent changed availability to ${status}.`, req });
    return res.json({ success: true, data: { status } });
  } catch (error) {
    console.error('Agent availability update failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to update your availability.' });
  }
};

exports.updateMyPreferences = async (req, res) => {
  try {
    const user = await User.findOne({ where: { user_id: req.user.userId, tenant_id: req.user.tenantId, role: 'AGENT' } });
    if (!user) return res.status(404).json({ success: false, message: 'Agent account not found.' });
    const input = req.body.preferences || {};
    const landing = input.default_landing_page || 'overview';
    if (!['overview','tasks','campaigns'].includes(landing)) return res.status(400).json({ success: false, message: 'Choose a valid dashboard landing page.' });
    const timezone = String(input.timezone || 'Africa/Nairobi');
    try { new Intl.DateTimeFormat('en', { timeZone: timezone }); } catch { return res.status(400).json({ success: false, message: 'Choose a valid time zone.' }); }
    const notificationInput = input.notifications || {};
    const allowedNotifications = ['in_app','email','ptp_reminders','task_reminders','campaign_updates','system_announcements'];
    if (allowedNotifications.some(key => typeof notificationInput[key] !== 'boolean')) return res.status(400).json({ success: false, message: 'Notification preferences must be selected for each category.' });
    const language = String(input.language || 'en').slice(0,10);
    const preferences = { default_landing_page: landing, timezone, language, notifications: Object.fromEntries(allowedNotifications.map(key => [key, notificationInput[key]])) };
    await user.update({ agent_preferences: preferences });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'UPDATE_AGENT_PREFERENCES', entityType: 'USER', entityId: user.user_id, description: 'Agent updated personal dashboard and notification preferences.', req });
    return res.json({ success: true, data: preferences });
  } catch (error) {
    console.error('Agent preferences update failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to save your preferences.' });
  }
};

exports.changeMyPassword = async (req, res) => {
  try {
    const { current_password: currentPassword, new_password: newPassword, confirm_password: confirmPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmPassword) return res.status(400).json({ success: false, message: 'Current, new, and confirmed passwords are required.' });
    if (newPassword !== confirmPassword) return res.status(400).json({ success: false, message: 'New passwords do not match.' });
    const user = await User.findOne({ where: { user_id: req.user.userId, tenant_id: req.user.tenantId, role: 'AGENT' } });
    if (!user || !(await user.isValidPassword(currentPassword))) return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    const [tenantConfig, globalMinimum] = await Promise.all([
      TenantConfiguration.findOne({ where: { tenant_id: req.user.tenantId } }),
      PlatformSetting.findOne({ where: { setting_key: 'minimum_password_length' } })
    ]);
    const minimumLength = Math.max(Number(tenantConfig?.settings?.security?.password_min_length || 8), Number(globalMinimum?.setting_value || 8));
    if (newPassword.length < minimumLength) return res.status(400).json({ success: false, message: `Your password must be at least ${minimumLength} characters long.` });
    if (await user.isValidPassword(newPassword)) return res.status(400).json({ success: false, message: 'Choose a new password that is different from your current one.' });
    await user.update({ password: newPassword, password_changed_at: new Date() });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'AGENT_CHANGE_PASSWORD', entityType: 'USER', entityId: user.user_id, description: 'Agent changed their own password.', req });
    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Agent password update failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to update your password.' });
  }
};

exports.getPerformance = async (req, res) => {
  try {
    const agent = await resolveAgent(req);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const defaultEnd = new Date();
    const defaultStart = new Date(defaultEnd);
    defaultStart.setDate(defaultStart.getDate() - 29);
    const startText = String(req.query.start_date || defaultStart.toISOString().slice(0, 10));
    const endText = String(req.query.end_date || defaultEnd.toISOString().slice(0, 10));
    const start = new Date(`${startText}T00:00:00`);
    const end = new Date(`${endText}T23:59:59.999`);
    if (Number.isNaN(+start) || Number.isNaN(+end) || start > end) {
      return res.status(400).json({ success: false, message: 'Choose a valid start and end date.' });
    }

    const tenantId = Number(req.user.tenantId);
    const agentId = Number(agent.agent_id);
    const [payments, interactions, assignedAccounts] = await Promise.all([
      Payment.findAll({
        where: { tenant_id: tenantId, agent_id: agentId, status: 'RECORDED', payment_date: { [Op.between]: [start, end] } },
        attributes: ['amount', 'payment_date', 'campaign_id'],
        order: [['payment_date', 'ASC']]
      }),
      Interaction.findAll({
        where: { tenant_id: tenantId, agent_id: agentId, createdAt: { [Op.between]: [start, end] } },
        attributes: ['account_id', 'campaign_id', 'outcome', 'promise_date', 'createdAt'],
        order: [['createdAt', 'DESC']]
      }),
      Account.findAll({ where: { tenant_id: tenantId, assigned_agent_id: agentId }, attributes: ['account_id', 'current_balance'] })
    ]);

    const paymentTotal = payments.reduce((total, payment) => total + Number(payment.amount || 0), 0);
    const contactedIds = new Set(interactions
      .filter(item => !['NO_ANSWER','UNREACHABLE','WRONG_NUMBER'].includes(item.outcome))
      .map(item => Number(item.account_id)));
    const promises = interactions.filter(item => item.outcome === 'PROMISED_TO_PAY');
    const latestPromises = new Map();
    for (const item of interactions) {
      if (item.outcome === 'PROMISED_TO_PAY' && !latestPromises.has(Number(item.account_id))) {
        latestPromises.set(Number(item.account_id), item);
      }
    }
    const balances = new Map(assignedAccounts.map(account => [Number(account.account_id), Number(account.current_balance || 0)]));
    const brokenPromises = [...latestPromises.entries()].filter(([accountId, promise]) =>
      promise.promise_date && new Date(promise.promise_date) < end && (balances.get(accountId) || 0) > 0
    ).length;
    const daily = new Map();
    const ensureDay = value => {
      const key = new Date(value).toISOString().slice(0, 10);
      if (!daily.has(key)) daily.set(key, { date: key, collected: 0, payments: 0, contacts: 0, promises: 0 });
      return daily.get(key);
    };
    for (const payment of payments) {
      const day = ensureDay(payment.payment_date);
      day.collected += Number(payment.amount || 0);
      day.payments += 1;
    }
    for (const interaction of interactions) {
      const day = ensureDay(interaction.createdAt);
      day.contacts += 1;
      if (interaction.outcome === 'PROMISED_TO_PAY') day.promises += 1;
    }
    const outstanding = assignedAccounts.reduce((total, account) => total + Number(account.current_balance || 0), 0);
    return res.json({
      success: true,
      data: {
        start_date: startText,
        end_date: endText,
        collected: paymentTotal,
        payment_count: payments.length,
        interaction_count: interactions.length,
        contacted_accounts: contactedIds.size,
        contact_rate: assignedAccounts.length ? Math.round(contactedIds.size / assignedAccounts.length * 100) : 0,
        promises_made: promises.length,
        broken_promises: brokenPromises,
        collection_rate: paymentTotal + outstanding ? Math.round(paymentTotal / (paymentTotal + outstanding) * 100) : 0,
        daily: [...daily.values()].sort((left, right) => left.date.localeCompare(right.date))
      }
    });
  } catch (error) {
    console.error('Agent performance report failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your performance for this period.' });
  }
};
