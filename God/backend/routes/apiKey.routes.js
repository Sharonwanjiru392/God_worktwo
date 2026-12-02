'use strict';
const router=require('express').Router(); const {verifyAccessToken,restrict}=require('../helpers/jwtHelper'); const c=require('../controllers/apiKey.controller');
router.use(verifyAccessToken,restrict('SUPER_ADMIN'));
router.get('/catalog',c.catalog); router.get('/',c.list); router.post('/',c.create); router.delete('/:id',c.revoke);
module.exports=router;
