'use strict';
const router=require('express').Router();
const {list,markRead}=require('../controllers/tenantNotification.controller');
const {verifyAccessToken,restrict}=require('../helpers/jwtHelper');
router.use(verifyAccessToken,restrict('TENANT_ADMIN','MANAGER','AGENT','FINANCE_OFFICER'));
router.get('/',list);router.patch('/:id/read',markRead);
module.exports=router;
