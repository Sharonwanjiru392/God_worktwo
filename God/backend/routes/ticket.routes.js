'use strict';
const router=require('express').Router();const c=require('../controllers/ticket.controller');const {verifyAccessToken,restrict}=require('../helpers/jwtHelper');const {requireTenantModule}=require('../helpers/requireTenantModule');
router.use(verifyAccessToken,restrict('TENANT_ADMIN','MANAGER'),requireTenantModule('tickets_support'));
router.get('/',c.list);router.post('/',c.create);module.exports=router;
