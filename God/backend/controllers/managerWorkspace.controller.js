'use strict';

const { Op } = require('sequelize');
const {
  Team, TeamManager, TeamMember, Agent, Account, Interaction, Payment,
  CampaignTeam, Campaign, TenantConfiguration, sequelize
} = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');
const paymentController = require('./payment.controller');

const todayStart = () => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; };
const monthStart = () => { const date = todayStart(); date.setDate(1); return date; };

async function getManagedTeams(req) {
  const tenantId = Number(req.user.tenantId);
  const userId = Number(req.user.userId);
  const [managedRows, ledRows] = await Promise.all([
    TeamManager.findAll({ where: { user_id: userId }, attributes: ['team_id'] }),
    Team.findAll({ where: { tenant_id: tenantId, team_leader_user_id: userId }, attributes: ['team_id'] })
  ]);
  const teamIds = [...new Set([...managedRows, ...ledRows].map(row => Number(row.team_id)).filter(Number.isSafeInteger))];
  if (!teamIds.length) return [];
  return Team.findAll({
    where: { tenant_id: tenantId, team_id: { [Op.in]: teamIds } },
    attributes: ['team_id', 'team_name', 'description', 'status'],
    include: [{ model: Agent, as: 'members', attributes: ['agent_id', 'first_name', 'last_name', 'status', 'is_active', 'user_id'], through: { attributes: [] }, required: false }],
    order: [['team_name', 'ASC']]
  });
}

async function findManagedAccount(req, accountId) {
  const teams = await getManagedTeams(req);
  const teamIds = teams.map(team => Number(team.team_id));
  if (!teamIds.length) return null;
  return Account.findOne({
    where: { tenant_id: req.user.tenantId, account_id: accountId, team_id: { [Op.in]: teamIds } },
    include: [{ model: Agent, as: 'agent', attributes: ['agent_id', 'first_name', 'last_name', 'status'], required: false }]
  });
}

exports.getDashboard = async (req, res) => {
  try {
    const tenantId = Number(req.user.tenantId);
    const teams = await getManagedTeams(req);
    const teamIds = teams.map(team => Number(team.team_id));
    if (!teamIds.length) return res.json({ success: true, data: { summary: { teams: 0, agents: 0, available_agents: 0, assigned_accounts: 0, unassigned_accounts: 0, accounts_needing_attention: 0, collected_month: 0, target_month: 0, target_progress: 0 }, teams: [], agents: [], accounts: [], activity: [] } });

    const requestedTeamId = req.query.team_id ? Number(req.query.team_id) : null;
    if (requestedTeamId && !teamIds.includes(requestedTeamId)) return res.status(403).json({ success: false, message: 'You can only monitor teams assigned to you.' });
    const visibleTeams = requestedTeamId ? teams.filter(team => Number(team.team_id) === requestedTeamId) : teams;
    const visibleTeamIds = visibleTeams.map(team => Number(team.team_id));
    const memberIds = [...new Set(visibleTeams.flatMap(team => (team.members || []).map(agent => Number(agent.agent_id))))];

    const accounts = await Account.findAll({
      where: { tenant_id: tenantId, team_id: { [Op.in]: visibleTeamIds } },
      attributes: ['account_id', 'account_number', 'customer_name', 'customer_phone', 'current_balance', 'total_paid', 'debt_amount', 'collection_status', 'next_action_date', 'team_id', 'assigned_agent_id', 'campaign_id', 'updatedAt'],
      include: [{ model: Agent, as: 'agent', attributes: ['agent_id', 'first_name', 'last_name', 'status'], required: false }],
      order: [['next_action_date', 'ASC'], ['current_balance', 'DESC']],
      limit: 1000
    });
    const accountIds = accounts.map(account => Number(account.account_id));
    const month = monthStart();
    const startToday = todayStart();
    const [paymentRows, interactions, campaignLinks] = await Promise.all([
      Payment.findAll({ where: { tenant_id: tenantId, team_id: { [Op.in]: visibleTeamIds }, status: 'RECORDED', payment_date: { [Op.gte]: month } }, attributes: ['team_id', 'agent_id', 'amount', 'payment_date', 'payment_id', 'account_id', 'recorded_by'], raw: true }),
      accountIds.length ? Interaction.findAll({ where: { tenant_id: tenantId, account_id: { [Op.in]: accountIds } }, attributes: ['interaction_id', 'account_id', 'agent_id', 'outcome', 'promise_date', 'next_action_date', 'createdAt'], order: [['createdAt', 'DESC']] }) : [],
      CampaignTeam.findAll({ where: { tenant_id: tenantId, team_id: { [Op.in]: visibleTeamIds } }, attributes: ['team_id', 'campaign_id'], raw: true })
    ]);
    const campaignIds = [...new Set(campaignLinks.map(link => Number(link.campaign_id)))];
    const campaigns = campaignIds.length ? await Campaign.findAll({ where: { tenant_id: tenantId, campaign_id: { [Op.in]: campaignIds }, status: 'ACTIVE' }, attributes: ['campaign_id', 'campaign_name', 'recovery_goal', 'end_date'] }) : [];
    const goalsByTeam = new Map(visibleTeamIds.map(teamId => [teamId, 0]));
    const campaignsById = new Map(campaigns.map(campaign => [Number(campaign.campaign_id), campaign]));
    campaignLinks.forEach(link => { const campaign = campaignsById.get(Number(link.campaign_id)); if (campaign) goalsByTeam.set(Number(link.team_id), (goalsByTeam.get(Number(link.team_id)) || 0) + Number(campaign.recovery_goal || 0)); });
    const latestInteraction = new Map();
    interactions.forEach(interaction => { const id = Number(interaction.account_id); if (!latestInteraction.has(id)) latestInteraction.set(id, interaction); });
    const interactionCounts = new Map();
    const interactionCountsByAgent = new Map();
    interactions.forEach(interaction => {
      const teamId = Number(accounts.find(account => Number(account.account_id) === Number(interaction.account_id))?.team_id);
      const key = `${teamId}:${interaction.outcome}`;
      interactionCounts.set(key, (interactionCounts.get(key) || 0) + 1);
      const agentId = Number(interaction.agent_id);
      if (agentId) interactionCountsByAgent.set(agentId, (interactionCountsByAgent.get(agentId) || 0) + 1);
    });
    const monthByTeam = new Map(visibleTeamIds.map(teamId => [teamId, 0]));
    const monthByAgent = new Map();
    paymentRows.forEach(payment => {
      const teamId = Number(payment.team_id);
      const amount = Number(payment.amount || 0);
      monthByTeam.set(teamId, (monthByTeam.get(teamId) || 0) + amount);
      if (payment.agent_id) monthByAgent.set(Number(payment.agent_id), (monthByAgent.get(Number(payment.agent_id)) || 0) + amount);
    });

    const agentRows = visibleTeams.flatMap(team => (team.members || []).filter(agent => agent.is_active).map(agent => {
      const assigned = accounts.filter(account => Number(account.assigned_agent_id) === Number(agent.agent_id));
      const collected = monthByAgent.get(Number(agent.agent_id)) || 0;
      return {
        agent_id: agent.agent_id,
        name: `${agent.first_name} ${agent.last_name}`.trim(),
        status: agent.status,
        team_id: team.team_id,
        team_name: team.team_name,
        assigned_accounts: assigned.length,
        open_accounts: assigned.filter(account => Number(account.current_balance) > 0).length,
        collected_month: collected,
        interactions_month: interactionCountsByAgent.get(Number(agent.agent_id)) || 0,
        overdue_followups: assigned.filter(account => account.next_action_date && new Date(account.next_action_date) < startToday).length
      };
    }));

    const teamRows = visibleTeams.map(team => {
      const teamAccounts = accounts.filter(account => Number(account.team_id) === Number(team.team_id));
      const collected = monthByTeam.get(Number(team.team_id)) || 0;
      const target = goalsByTeam.get(Number(team.team_id)) || 0;
      const open = teamAccounts.filter(account => Number(account.current_balance) > 0 && account.collection_status !== 'PAID');
      const members = (team.members || []).filter(agent => agent.is_active);
      return {
        team_id: team.team_id,
        team_name: team.team_name,
        status: team.status,
        agents: members.length,
        agents_online: members.filter(agent => agent.status === 'AVAILABLE').length,
        accounts: teamAccounts.length,
        unassigned_accounts: teamAccounts.filter(account => !account.assigned_agent_id && Number(account.current_balance) > 0).length,
        open_accounts: open.length,
        outstanding: open.reduce((total, account) => total + Number(account.current_balance || 0), 0),
        collected_month: collected,
        target_month: target,
        target_progress: target > 0 ? Math.min(100, Math.round(collected / target * 100)) : 0,
        overdue_followups: open.filter(account => account.next_action_date && new Date(account.next_action_date) < startToday).length,
        ptp_due: interactionCounts.get(`${Number(team.team_id)}:PROMISED_TO_PAY`) || 0
      };
    });
    const openAccounts = accounts.filter(account => Number(account.current_balance) > 0 && account.collection_status !== 'PAID');
    const attentionAccounts = openAccounts.filter(account => account.next_action_date && new Date(account.next_action_date) <= new Date());
    const totalCollected = teamRows.reduce((total, team) => total + team.collected_month, 0);
    const totalTarget = teamRows.reduce((total, team) => total + team.target_month, 0);
    const accountSummaries = openAccounts.slice(0, 100).map(account => {
      const last = latestInteraction.get(Number(account.account_id));
      return { ...account.toJSON(), last_contact_at: last?.createdAt || null, last_contact_outcome: last?.outcome || null, ptp_due_at: last?.outcome === 'PROMISED_TO_PAY' ? last.promise_date : null };
    });
    const activity = interactions.slice(0, 12).map(interaction => {
      const account = accounts.find(item => Number(item.account_id) === Number(interaction.account_id));
      const agent = agentRows.find(item => Number(item.agent_id) === Number(interaction.agent_id));
      return { id: interaction.interaction_id, kind: 'INTERACTION', account_id: interaction.account_id, account_number: account?.account_number, customer_name: account?.customer_name, actor: agent?.name || 'Team activity', outcome: interaction.outcome, occurred_at: interaction.createdAt };
    });
    const summary = {
      teams: teamRows.length,
      agents: agentRows.length,
      available_agents: agentRows.filter(agent => agent.status === 'AVAILABLE').length,
      assigned_accounts: accounts.filter(account => account.assigned_agent_id).length,
      unassigned_accounts: teamRows.reduce((total, team) => total + team.unassigned_accounts, 0),
      accounts_needing_attention: attentionAccounts.length,
      collected_month: totalCollected,
      target_month: totalTarget,
      target_progress: totalTarget > 0 ? Math.min(100, Math.round(totalCollected / totalTarget * 100)) : 0,
      outstanding: openAccounts.reduce((total, account) => total + Number(account.current_balance || 0), 0)
    };
    return res.json({ success: true, data: { summary, teams: teamRows, agents: agentRows, accounts: accountSummaries, activity } });
  } catch (error) {
    console.error('Manager workspace load failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load your manager workspace.' });
  }
};

exports.getAccountHistory = async (req, res) => {
  try {
    const account = await findManagedAccount(req, Number(req.params.id));
    if (!account) return res.status(404).json({ success: false, message: 'Account is not assigned to a team you manage.' });
    const [interactions, payments] = await Promise.all([
      Interaction.findAll({ where: { tenant_id: req.user.tenantId, account_id: account.account_id }, order: [['createdAt', 'DESC']], limit: 100 }),
      Payment.findAll({ where: { tenant_id: req.user.tenantId, account_id: account.account_id }, order: [['payment_date', 'DESC']], limit: 100 })
    ]);
    return res.json({ success: true, data: { account, interactions, payments } });
  } catch (error) {
    console.error('Manager account history failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to load account work history.' });
  }
};

exports.recordInteraction = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const account = await findManagedAccount(req, Number(req.params.id));
    if (!account) { await transaction.rollback(); return res.status(404).json({ success: false, message: 'Account is not assigned to a team you manage.' }); }
    if (!account.assigned_agent_id) { await transaction.rollback(); return res.status(409).json({ success: false, message: 'Assign this account to an agent on the managed team before logging collection activity.' }); }
    const interactionType = String(req.body.interaction_type || 'CALL').toUpperCase();
    const outcome = String(req.body.outcome || '').toUpperCase();
    const validTypes = ['CALL','SMS','WHATSAPP','EMAIL','VISIT'];
    const validOutcomes = ['PROMISED_TO_PAY','PAID','NO_ANSWER','REFUSED_TO_PAY','WRONG_NUMBER','CALL_BACK_LATER','DISPUTE','UNREACHABLE','OTHER'];
    if (!validTypes.includes(interactionType) || !validOutcomes.includes(outcome)) { await transaction.rollback(); return res.status(400).json({ success: false, message: 'Choose a valid interaction type and outcome.' }); }
    let promiseAmount = null;
    let promiseDate = null;
    if (outcome === 'PROMISED_TO_PAY') {
      promiseAmount = Number(req.body.promise_amount);
      promiseDate = req.body.promise_date ? new Date(req.body.promise_date) : null;
      const configuration = await TenantConfiguration.findOne({ where: { tenant_id: req.user.tenantId }, transaction });
      let settings = configuration?.settings;
      if (typeof settings === 'string') { try { settings = JSON.parse(settings); } catch { settings = {}; } }
      const maxDays = Number(settings?.collection?.ptp_max_days || 30);
      if (!Number.isFinite(promiseAmount) || promiseAmount <= 0 || promiseAmount > Number(account.current_balance || 0) || !promiseDate || Number.isNaN(+promiseDate) || promiseDate <= new Date() || promiseDate > new Date(Date.now() + maxDays * 86400000)) {
        await transaction.rollback(); return res.status(400).json({ success: false, message: `Enter a valid promise amount and date within ${maxDays} days.` });
      }
    }
    const nextActionDate = req.body.next_action_date ? new Date(req.body.next_action_date) : null;
    if (nextActionDate && Number.isNaN(+nextActionDate)) { await transaction.rollback(); return res.status(400).json({ success: false, message: 'Follow-up date is invalid.' }); }
    const interaction = await Interaction.create({
      tenant_id: req.user.tenantId, account_id: account.account_id, campaign_id: account.campaign_id,
      agent_id: account.assigned_agent_id, interaction_type: interactionType, outcome,
      notes: String(req.body.notes || '').trim().slice(0, 5000) || null,
      promise_amount: promiseAmount, promise_date: promiseDate, next_action_date: nextActionDate
    }, { transaction });
    const status = outcome === 'PROMISED_TO_PAY' ? 'PROMISED_TO_PAY' : outcome === 'CALL_BACK_LATER' || outcome === 'NO_ANSWER' ? 'FOLLOW_UP_REQUIRED' : outcome === 'UNREACHABLE' ? 'UNREACHABLE' : outcome === 'REFUSED_TO_PAY' ? 'REFUSED_TO_PAY' : outcome === 'DISPUTE' ? 'DISPUTE' : account.collection_status;
    await account.update({ collection_status: status, next_action_date: nextActionDate || account.next_action_date }, { transaction });
    await transaction.commit();
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'MANAGER_LOG_COLLECTION_ACTIVITY', entityType: 'INTERACTION', entityId: interaction.interaction_id, description: `Manager recorded ${interactionType} activity for managed team account ${account.account_id}; assigned agent ${account.assigned_agent_id}.`, req });
    return res.status(201).json({ success: true, data: interaction });
  } catch (error) {
    if (!transaction.finished) await transaction.rollback();
    console.error('Manager collection activity failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to save collection activity.' });
  }
};

exports.recordPayment = async (req, res) => {
  try {
    const account = await findManagedAccount(req, Number(req.params.id));
    if (!account) return res.status(404).json({ success: false, message: 'Account is not assigned to a team you manage.' });
    req.body = { ...req.body, account_id: account.account_id };
    return paymentController.createPayment(req, res);
  } catch (error) {
    console.error('Manager payment recording failed:', error);
    return res.status(500).json({ success: false, message: 'Unable to record payment.' });
  }
};
