'use strict';
const cron=require('node-cron');
const {generateDueReports}=require('../controllers/reportSchedule.controller');
const startReportScheduleRunner=()=>{cron.schedule('* * * * *',async()=>{try{await generateDueReports();}catch(error){console.error('[Scheduler] Report generation runner failed:',error);}});console.log('[Scheduler] In-app report schedule runner started.');};
module.exports={startReportScheduleRunner};
