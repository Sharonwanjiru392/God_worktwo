'use strict';
const crypto = require('crypto');
const { ApiKey, Tenant } = require('../modules');
const CATALOG = ['accounts','payments','payment-reversals','interactions','campaigns','agents','teams','clients','portfolios','reports','quality-evaluations','audit-logs','users','report-definitions','report-schedules','report-runs','tenant-notifications'];
const ACTIONS = ['read','create','update','delete','export','import'];
exports.catalog = (_req,res) => res.json({success:true, resources:CATALOG, actions:ACTIONS});
exports.list = async (req,res,next) => { try { const rows=await ApiKey.findAll({where:req.query.tenant_id?{tenant_id:req.query.tenant_id}:{},attributes:{exclude:['key_hash']},order:[['createdAt','DESC']]}); res.json({success:true,data:rows}); } catch(e){next(e);} };
exports.create = async (req,res,next) => { try {
  const tenantId=Number(req.body.tenant_id), name=String(req.body.name||'').trim(), scopes=req.body.scopes;
  if(!Number.isInteger(tenantId)||!name||name.length>100||!Array.isArray(scopes)||!scopes.length) return res.status(400).json({success:false,message:'Tenant, key name, and at least one scope are required.'});
  const tenant=await Tenant.findByPk(tenantId); if(!tenant) return res.status(404).json({success:false,message:'Tenant not found.'});
  const valid=new Set(CATALOG.flatMap(r=>ACTIONS.map(a=>`${r}:${a}`)));
  if(scopes.some(s=>!valid.has(s))) return res.status(400).json({success:false,message:'One or more API scopes are invalid.'});
  let expiresAt=null; if(req.body.expires_at){ expiresAt=new Date(req.body.expires_at); if(Number.isNaN(+expiresAt)||expiresAt<=new Date()) return res.status(400).json({success:false,message:'Expiry must be a future date.'}); }
  const token='cp_live_'+crypto.randomBytes(32).toString('base64url'), prefix=token.slice(0,19), hash=crypto.createHash('sha256').update(token).digest('hex');
  const row=await ApiKey.create({tenant_id:tenantId,name,key_prefix:prefix,key_hash:hash,scopes:[...new Set(scopes)],expires_at:expiresAt,created_by:req.user.userId});
  res.status(201).json({success:true,data:{...row.toJSON(),key_hash:undefined,token}});
 } catch(e){next(e);} };
exports.revoke=async(req,res,next)=>{try{const row=await ApiKey.findByPk(req.params.id);if(!row)return res.status(404).json({success:false,message:'API key not found.'}); if(!row.revoked_at){row.revoked_at=new Date();await row.save();}res.json({success:true,message:'API key revoked.'});}catch(e){next(e);}};
