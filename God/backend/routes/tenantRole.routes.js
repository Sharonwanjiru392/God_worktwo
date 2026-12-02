'use strict';
const router=require('express').Router();
const {list,create,update,remove}=require('../controllers/tenantRole.controller');
const {verifyAccessToken,restrict}=require('../helpers/jwtHelper');
router.use(verifyAccessToken,restrict('TENANT_ADMIN'));
router.get('/',list);router.post('/',create);router.patch('/:id',update);router.delete('/:id',remove);
module.exports=router;
