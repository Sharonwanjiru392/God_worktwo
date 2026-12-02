'use strict';
const { Op } = require('sequelize');
const { QualityEvaluation, Agent } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

const listQualityEvaluations = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const where = { tenant_id: req.user.tenantId };
    if (req.query.agent_id) where.agent_id = req.query.agent_id;
    if (req.query.start_date || req.query.end_date) {
      where.createdAt = {};
      if (req.query.start_date) where.createdAt[Op.gte] = new Date(`${req.query.start_date}T00:00:00`);
      if (req.query.end_date) where.createdAt[Op.lte] = new Date(`${req.query.end_date}T23:59:59.999`);
    }
    const { rows, count } = await QualityEvaluation.findAndCountAll({ where, include: [{ model: Agent, as: 'agent', attributes: ['agent_id','first_name','last_name'] }], order: [['createdAt','DESC']], limit, offset: (page - 1) * limit });
    return res.json({ success: true, data: rows, pagination: { page, limit, total: count, pages: Math.ceil(count / limit) } });
  } catch (error) { console.error('Quality evaluations query failed:', error); return res.status(500).json({ success: false, message: 'Unable to load quality evaluations.' }); }
};

const createQualityEvaluation = async (req, res) => {
  try {
    const score = Number(req.body.score);
    const agentId = Number(req.body.agent_id);
    if (!Number.isInteger(score) || score < 0 || score > 100 || !Number.isInteger(agentId)) return res.status(400).json({ success: false, message: 'Agent and a score from 0 to 100 are required.' });
    const agent = await Agent.findOne({ where: { agent_id: agentId, tenant_id: req.user.tenantId } });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found for this tenant.' });
    const evaluation = await QualityEvaluation.create({ tenant_id: req.user.tenantId, agent_id: agentId, interaction_id: req.body.interaction_id || null, evaluator_id: req.user.userId, score, result: score >= Number(req.body.pass_score || 80) ? 'PASS' : 'NEEDS_COACHING', notes: String(req.body.notes || '').slice(0, 5000) });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'CREATE_QA_EVALUATION', entityType: 'QUALITY_EVALUATION', entityId: evaluation.evaluation_id, description: `Recorded a quality evaluation for agent ${agentId}.`, req });
    return res.status(201).json({ success: true, data: evaluation });
  } catch (error) { console.error('Quality evaluation creation failed:', error); return res.status(500).json({ success: false, message: 'Unable to save quality evaluation.' }); }
};
module.exports = { listQualityEvaluations, createQualityEvaluation };
