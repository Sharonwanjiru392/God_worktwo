'use strict';

const { Op } = require('sequelize');
const { Agent, AgentTask, Account, Interaction } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

const todayStart = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

exports.getAgentTasks = async (req, res) => {
  try {
    const agent = await Agent.findOne({ where: { user_id: req.user.userId, tenant_id: req.user.tenantId, is_active: true } });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });

    const [assignedTasks, accounts, interactions] = await Promise.all([
      AgentTask.findAll({ where: { tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id }, order: [['due_at','ASC'],['createdAt','DESC']] }),
      Account.findAll({ where: { tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id }, attributes: ['account_id','account_number','customer_name','customer_phone','current_balance','collection_status','next_action_date','campaign_id'] }),
      Interaction.findAll({ where: { tenant_id: req.user.tenantId, agent_id: agent.agent_id, outcome: 'PROMISED_TO_PAY' }, attributes: ['account_id','promise_date','createdAt'], order: [['createdAt','DESC']], limit: 500 })
    ]);

    const latestPromise = new Map();
    interactions.forEach((interaction) => {
      if (!latestPromise.has(Number(interaction.account_id))) latestPromise.set(Number(interaction.account_id), interaction);
    });
    const generatedTasks = [];
    const start = todayStart();
    const accountIdsWithFollowUp = new Set();

    accounts.forEach((account) => {
      const id = Number(account.account_id);
      if (account.next_action_date) {
        accountIdsWithFollowUp.add(id);
        const isPromiseDue = account.collection_status === 'PROMISED_TO_PAY' && new Date(account.next_action_date) <= new Date();
        generatedTasks.push({
          task_id: `generated-${isPromiseDue ? 'ptp' : 'followup'}-${id}`,
          source: 'ACCOUNT_FOLLOW_UP',
          task_type: isPromiseDue ? 'PTP_DUE' : 'FOLLOW_UP_CALL',
          title: isPromiseDue ? 'Promise to pay follow-up' : 'Scheduled account follow-up',
          due_at: account.next_action_date,
          priority: 'HIGH',
          status: 'PENDING',
          account_id: id,
          account: { account_id: id, account_number: account.account_number, customer_name: account.customer_name, customer_phone: account.customer_phone, current_balance: account.current_balance }
        });
      }
      const promise = latestPromise.get(id);
      if (promise?.promise_date && new Date(promise.promise_date) < start && Number(account.current_balance) > 0 && !accountIdsWithFollowUp.has(id)) {
        generatedTasks.push({
          task_id: `generated-broken-${id}`,
          source: 'BROKEN_PROMISE',
          task_type: 'BROKEN_PROMISE',
          title: 'Broken promise follow-up',
          due_at: promise.promise_date,
          priority: 'URGENT',
          status: 'PENDING',
          account_id: id,
          account: { account_id: id, account_number: account.account_number, customer_name: account.customer_name, customer_phone: account.customer_phone, current_balance: account.current_balance }
        });
      }
    });

    const assignedAccountById = new Map(accounts.map(account => [Number(account.account_id), account]));
    const tasks = [...assignedTasks.map((task) => {
      const row=task.toJSON();
      const account=assignedAccountById.get(Number(row.account_id));
      return {
        ...row,
        source: 'MANAGER_ASSIGNED',
        account: account ? {
          account_id: account.account_id,
          account_number: account.account_number,
          customer_name: account.customer_name,
          customer_phone: account.customer_phone,
          current_balance: account.current_balance
        } : null
      };
    }), ...generatedTasks]
      .sort((left, right) => new Date(left.due_at || '2999-12-31') - new Date(right.due_at || '2999-12-31'));
    const completedToday = await AgentTask.count({ where: { tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id, status: 'COMPLETED', completed_at: { [Op.gte]: start } } });
    return res.json({ success: true, data: tasks, completed_today: completedToday });
  } catch (error) {
    console.error('Agent task list failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your tasks.' });
  }
};

exports.completeAgentTask = async (req, res) => {
  try {
    const agent = await Agent.findOne({ where: { user_id: req.user.userId, tenant_id: req.user.tenantId, is_active: true } });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent profile not found.' });
    const note = String(req.body.note || '').trim().slice(0, 2000) || null;
    const taskId = String(req.params.taskId);

    if (taskId.startsWith('generated-')) {
      const accountId = Number(taskId.split('-').at(-1));
      const account = await Account.findOne({ where: { tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id, account_id: accountId } });
      if (!account) return res.status(404).json({ success: false, message: 'Assigned account task not found.' });
      await account.update({ next_action_date: null });
      await Interaction.create({ tenant_id: req.user.tenantId, account_id: account.account_id, agent_id: agent.agent_id, campaign_id: account.campaign_id, interaction_type: 'OTHER', outcome: 'OTHER', notes: `Follow-up task completed.${note ? ` ${note}` : ''}` });
      await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'COMPLETE_ACCOUNT_FOLLOW_UP', entityType: 'ACCOUNT', entityId: account.account_id, description: `Agent completed a scheduled task for assigned account ${account.account_id}.`, req });
      return res.json({ success: true, message: 'Follow-up marked complete.' });
    }

    const task = await AgentTask.findOne({ where: { task_id: taskId, tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id, status: 'PENDING' } });
    if (!task) return res.status(404).json({ success: false, message: 'Pending task not found.' });
    await task.update({ status: 'COMPLETED', completed_at: new Date(), completion_note: note });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'COMPLETE_AGENT_TASK', entityType: 'AGENT_TASK', entityId: task.task_id, description: `Agent completed assigned task ${task.task_id}.`, req });
    return res.json({ success: true, data: task });
  } catch (error) {
    console.error('Agent task completion failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to complete this task.' });
  }
};

exports.listTenantTasks = async (req, res) => {
  try {
    const tasks = await AgentTask.findAll({ where: { tenant_id: req.user.tenantId }, order: [['due_at','ASC'],['createdAt','DESC']] });
    return res.json({ success: true, data: tasks });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load tenant tasks.' });
  }
};

exports.createTenantTask = async (req, res) => {
  try {
    const agent = await Agent.findOne({ where: { agent_id: req.body.assigned_agent_id, tenant_id: req.user.tenantId, is_active: true } });
    if (!agent) return res.status(400).json({ success: false, message: 'Choose an active agent from your organization.' });
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ success: false, message: 'Task title is required.' });
    let accountId = null;
    if (req.body.account_id) {
      const account = await Account.findOne({ where: { account_id: req.body.account_id, tenant_id: req.user.tenantId } });
      if (!account) return res.status(400).json({ success: false, message: 'Related account must belong to this organization.' });
      accountId = account.account_id;
    }
    const task = await AgentTask.create({ tenant_id: req.user.tenantId, assigned_agent_id: agent.agent_id, account_id: accountId, title: title.slice(0,180), task_type: ['FOLLOW_UP_CALL','PTP_DUE','BROKEN_PROMISE','HIGH_PRIORITY','CALLBACK','OTHER'].includes(req.body.task_type) ? req.body.task_type : 'OTHER', priority: ['LOW','MEDIUM','HIGH','URGENT'].includes(req.body.priority) ? req.body.priority : 'MEDIUM', due_at: req.body.due_at || null, created_by: req.user.userId });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'CREATE_AGENT_TASK', entityType: 'AGENT_TASK', entityId: task.task_id, description: `Created and assigned task ${task.task_id} to agent ${agent.agent_id}.`, req });
    return res.status(201).json({ success: true, data: task });
  } catch (error) {
    console.error('Agent task creation failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to assign this task.' });
  }
};
