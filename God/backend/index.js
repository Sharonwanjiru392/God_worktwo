require('dotenv').config();
if (process.env.NODE_ENV !== 'production' && process.env.LOAD_INTEGRATION_ENV === 'true') {
    require('dotenv').config({ path: require('path').join(__dirname, '.env.integration'), override: true });
}

const express = require('express');
const { auditMutations } = require('./middleware/auditMutations');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const tenantRoutes = require('./routes/tenant.routes');
const userRoutes = require('./routes/user.routes');
const agentRoutes = require('./routes/agent.routes');
const teamRoutes = require('./routes/team.routes');
const clientRoutes = require('./routes/client.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const accountRoutes = require('./routes/account.routes');
const paymentRoutes = require('./routes/payment.routes');
const interactionRoutes = require('./routes/interaction.routes');
const reportRoutes = require('./routes/report.routes');
const campaignRoutes = require('./routes/campaign.routes');
const auditLogRoutes = require('./routes/auditLog.routes');
const platformSettingsRoutes = require('./routes/platformSettings.routes');
const apiKeyRoutes = require('./routes/apiKey.routes');
const agentWorkspaceRoutes = require('./routes/agentWorkspace.routes');
const ticketRoutes = require('./routes/ticket.routes');
const agentTaskRoutes = require('./routes/agentTask.routes');
const managerWorkspaceRoutes = require('./routes/managerWorkspace.routes');
const platformHealthRoutes = require('./routes/platformHealth.routes');
const platformBackupRoutes = require('./routes/platformBackup.routes');
const tenantModuleRoutes = require('./routes/tenantModule.routes');
const tenantModuleConfigRoutes = require('./routes/tenantModuleConfig.routes');
const qualityEvaluationRoutes = require('./routes/qualityEvaluation.routes');
const reportScheduleRoutes = require('./routes/reportSchedule.routes');
const reportRunRoutes = require('./routes/reportRun.routes');
const reportDefinitionRoutes = require('./routes/reportDefinition.routes');
const tenantConfigurationRoutes = require('./routes/tenantConfiguration.routes');
const tenantRoleRoutes = require('./routes/tenantRole.routes');
const tenantNotificationRoutes = require('./routes/tenantNotification.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const subscribtionJob = require('./jobs/subscriptionJob');
const subscriptionPaymentRoutes = require('./routes/subscriptionPayment.routes');
const subscriptionRenewalRoutes = require('./routes/subscriptionRenewal.routes');
const subscriptionNotificationRoutes = require('./routes/subscriptionNotification.routes');
const {startSubscriptionNotificationScheduler} = require('./services/subscriptionScheduler.service');
const {startReportScheduleRunner} = require('./services/reportScheduleRunner.service');
const {startTenantNotificationScheduler} = require('./services/tenantNotificationScheduler.service');
const {startPlatformBackupScheduler} = require('./services/platformBackup.service');
const paymentReversalRoutes = require("./routes/paymentReversalRoutes");

const app = express();

app.use((req, res, next) => {
    console.log('REQUEST RECEIVED:', req.method, req.originalUrl);
    next();
});

// Security
app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: 'cross-origin'
        }
    })
);

// CORS
const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true
}));

// Read JSON requests
app.use(express.json());
app.use(auditMutations);

// Serve uploaded profile photos
const path = require('path');

app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // Allow up to 200 requests per IP in 15 minutes
    skip: (req) => req.method === 'GET' && req.originalUrl.split('?')[0] === '/api/agents',
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.'
    }
});

app.use('/api', limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/users', userRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/portfolios', portfolioRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/interactions', interactionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/platform-settings', platformSettingsRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/agent-workspace', agentWorkspaceRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/agent-tasks', agentTaskRoutes);
app.use('/api/manager-workspace', managerWorkspaceRoutes);
app.use('/api/platform/health', platformHealthRoutes);
app.use('/api/platform/backups', platformBackupRoutes);
app.use('/api/tenant-modules', tenantModuleRoutes);
app.use('/api/tenant-module-config', tenantModuleConfigRoutes);
app.use('/api/quality-evaluations', qualityEvaluationRoutes);
app.use('/api/report-schedules', reportScheduleRoutes);
app.use('/api/report-runs', reportRunRoutes);
app.use('/api/report-definitions', reportDefinitionRoutes);
app.use('/api/tenant-configuration', tenantConfigurationRoutes);
app.use('/api/tenant-roles', tenantRoleRoutes);
app.use('/api/tenant-notifications', tenantNotificationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/subscription-payments', subscriptionPaymentRoutes);
app.use('/api/subscription-renewals', subscriptionRenewalRoutes);
app.use('/api/subscription-notifications', subscriptionNotificationRoutes);
app.use("/api/payment-reversals", paymentReversalRoutes);

// Test route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Debt Collection API is running'
    });
});

// Start server
const PORT = process.env.PORT || 4000;

startSubscriptionNotificationScheduler();
startReportScheduleRunner();
startTenantNotificationScheduler();
startPlatformBackupScheduler();
app.listen(PORT, () => {
    console.log(`Now listening for requests on: ${PORT}`);
});
//this is one

