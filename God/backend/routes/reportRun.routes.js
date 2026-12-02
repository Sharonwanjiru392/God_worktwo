'use strict';
const router=require('express').Router();
const {listRuns}=require('../controllers/reportSchedule.controller');
const {verifyAccessToken,restrict}=require('../helpers/jwtHelper');
const {requireTenantModule}=require('../helpers/requireTenantModule');
router.get('/',verifyAccessToken,restrict('TENANT_ADMIN','MANAGER'),requireTenantModule('advanced_reporting'),listRuns);
module.exports=router;
