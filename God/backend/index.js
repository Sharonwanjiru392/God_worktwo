require('dotenv').config();

const express = require('express');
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
const subscriptionRoutes = require('./routes/subscription.routes');
const subscribtionJob = require('./jobs/subscriptionJob');
const subscriptionPaymentRoutes = require('./routes/subscriptionPayment.routes');
const subscriptionRenewalRoutes = require('./routes/subscriptionRenewal.routes');
const subscriptionNotificationRoutes = require('./routes/subscriptionNotification.routes');
const {startSubscriptionNotificationScheduler} = require('./services/subscriptionScheduler.service');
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
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true
}));

// Read JSON requests
app.use(express.json());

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
app.listen(PORT, () => {
    console.log(`Now listening for requests on: http://localhost:${PORT}`);
});
//this is one