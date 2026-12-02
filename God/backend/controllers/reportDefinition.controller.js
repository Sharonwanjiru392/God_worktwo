'use strict';
const { Op } = require('sequelize');
const { ReportDefinition } = require('../modules');
const { createAuditLog } = require('../helpers/auditLogger');

const columnsBySource = {
  agents: ['Agent','Assigned','Recovered','Outstanding','Interactions'],
  teams: ['Team','Status','Members','Accounts','Recovered','Outstanding','Interactions'],
  portfolios: ['Portfolio','Accounts','Recovery %','Recovered','Outstanding'],
  campaigns: ['Campaign','Status','Accounts','Paid','Recovered','Outstanding'],
  aging: ['Age','Accounts','Amount'],
  payments: ['Date','Account','Method','Reference','Status','Amount'],
  ptp: ['Promise date','Account','Customer','Agent','Promise amount','Balance','Notes'],
  quality: ['Date','Agent','Score','Result','Notes'],
  audit: ['When','Who','Role','Action','Entity','ID','Details'],
  activity: ['When','Type','Person','Activity']
};
const list = async (req, res) => {
  try { const data = await ReportDefinition.findAll({ where: { tenant_id: req.user.tenantId }, order: [['name','ASC']] }); return res.json({ success: true, data, columns_by_source: columnsBySource }); }
  catch (error) { console.error('Report definitions list failed:', error); return res.status(500).json({ success: false, message: 'Unable to load saved report views.' }); }
};
const validate = (body) => {
  const name = String(body.name || '').trim(); const source = String(body.source || ''); const available = columnsBySource[source];
  if (name.length < 2 || name.length > 100) return { error: 'Report name must be 2 to 100 characters.' };
  if (!available) return { error: 'Choose a supported report data source.' };
  if (!Array.isArray(body.columns) || body.columns.length < 1 || body.columns.some((column) => !available.includes(column)) || new Set(body.columns).size !== body.columns.length) return { error: 'Choose one or more valid columns for this data source.' };
  const start = body.start_date || null; const end = body.end_date || null;
  const validDate = (value) => value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)));
  if (!validDate(start) || !validDate(end) || (start && end && start > end)) return { error: 'Choose a valid date range.' };
  return { value: { name, source, columns: body.columns, start_date: start, end_date: end } };
};
const create = async (req, res) => {
  try {
    const checked = validate(req.body); if (checked.error) return res.status(400).json({ success: false, message: checked.error });
    const duplicate = await ReportDefinition.findOne({ where: { tenant_id: req.user.tenantId, name: checked.value.name } });
    if (duplicate) return res.status(409).json({ success: false, message: 'A saved report with this name already exists.' });
    const data = await ReportDefinition.create({ ...checked.value, tenant_id: req.user.tenantId, created_by: req.user.userId, updated_by: req.user.userId });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'CREATE_REPORT_DEFINITION', entityType: 'REPORT_DEFINITION', entityId: data.report_definition_id, description: `Saved custom report view ${data.name}.`, req });
    return res.status(201).json({ success: true, data });
  } catch (error) { console.error('Report definition create failed:', error); return res.status(500).json({ success: false, message: 'Unable to save report view.' }); }
};
const update = async (req, res) => {
  try {
    const row = await ReportDefinition.findOne({ where: { report_definition_id: req.params.id, tenant_id: req.user.tenantId } });
    if (!row) return res.status(404).json({ success: false, message: 'Saved report view not found.' });
    const checked = validate({ ...row.toJSON(), ...req.body }); if (checked.error) return res.status(400).json({ success: false, message: checked.error });
    const duplicate = await ReportDefinition.findOne({ where: { tenant_id: req.user.tenantId, name: checked.value.name, report_definition_id: { [Op.ne]: row.report_definition_id } } });
    if (duplicate) return res.status(409).json({ success: false, message: 'A saved report with this name already exists.' });
    await row.update({ ...checked.value, updated_by: req.user.userId });
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'UPDATE_REPORT_DEFINITION', entityType: 'REPORT_DEFINITION', entityId: row.report_definition_id, description: `Updated custom report view ${row.name}.`, req });
    return res.json({ success: true, data: row });
  } catch (error) { console.error('Report definition update failed:', error); return res.status(500).json({ success: false, message: 'Unable to update report view.' }); }
};
const remove = async (req, res) => {
  try {
    const row = await ReportDefinition.findOne({ where: { report_definition_id: req.params.id, tenant_id: req.user.tenantId } });
    if (!row) return res.status(404).json({ success: false, message: 'Saved report view not found.' });
    await row.destroy();
    await createAuditLog({ userId: req.user.userId, tenantId: req.user.tenantId, action: 'DELETE_REPORT_DEFINITION', entityType: 'REPORT_DEFINITION', entityId: row.report_definition_id, description: `Deleted custom report view ${row.name}.`, req });
    return res.json({ success: true });
  } catch (error) { console.error('Report definition delete failed:', error); return res.status(500).json({ success: false, message: 'Unable to delete report view.' }); }
};
module.exports = { list, create, update, remove };
