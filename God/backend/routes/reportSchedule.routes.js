'use strict';
const router=require('express').Router();
const {list,create,update,remove}=require('../controllers/reportSchedule.controller');
const {verifyAccessToken,restrict}=require('../helpers/jwtHelper');
const {requireTenantModule}=require('../helpers/requireTenantModule');
router.use(verifyAccessToken,restrict('TENANT_ADMIN','MANAGER'),requireTenantModule('advanced_reporting'));
router.get('/',list);router.post('/',create);router.patch('/:id',update);router.delete('/:id',remove);
module.exports=router;
