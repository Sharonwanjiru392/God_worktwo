const { DataTypes } = require('sequelize');

const sequelize = require('../config/database');

const UserModel = require('../models/user.model');
const TenantModel = require('../models/tenant.model');
const AgentModel = require('../models/agent.model');
const ClientModel = require('../models/client');
const PortfolioModel = require('../models/portfolio');
const AccountModel = require('../models/account.model');
const PaymentModel = require('../models/payment.model');
const InteractionModel = require('../models/interaction.model');
const AuditLogModel = require('../models/auditLog.model');
const Campaign = require('../models/campaign.model')(sequelize, DataTypes);
const PlatformSetting = require('../models/platformSetting.model')(sequelize,DataTypes);
const Subscription = require('../models/subscription.model')(sequelize,DataTypes);

// Initialize models
const User = UserModel(sequelize, DataTypes);
const Tenant = TenantModel(sequelize, DataTypes);
const Agent = AgentModel(sequelize, DataTypes);
const Client = ClientModel(sequelize, DataTypes);
const Portfolio = PortfolioModel(sequelize, DataTypes);
const Account = AccountModel(sequelize, DataTypes);
const Payment = PaymentModel(sequelize, DataTypes);
const Interaction = InteractionModel(sequelize, DataTypes);
const AuditLog = AuditLogModel(sequelize, DataTypes);

// =========================
// RELATIONSHIPS
// =========================

// Tenant → Users
Tenant.hasMany(User, {
    foreignKey: 'tenant_id',
    as: 'users'
});

User.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});


// Tenant → Agents
Tenant.hasMany(Agent, {
    foreignKey: 'tenant_id',
    as: 'agents'
});

Agent.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});


// User → Agent
User.hasOne(Agent, {
    foreignKey: 'user_id',
    as: 'agent'
});

Agent.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// Tenant → Clients

Tenant.hasMany(Client, {
    foreignKey: 'tenant_id',
    as: 'clients'
});

Client.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// Tenant → Portfolios

Tenant.hasMany(Portfolio, {
    foreignKey: 'tenant_id',
    as: 'portfolios'
});

Portfolio.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});


// Client → Portfolios

Client.hasMany(Portfolio, {
    foreignKey: 'client_id',
    as: 'portfolios'
});

Portfolio.belongsTo(Client, {
    foreignKey: 'client_id',
    as: 'client'
});
//Portfolio → Accounts
Portfolio.hasMany(Account, {
    foreignKey: 'portfolio_id',
    as: 'accounts'
});

Account.belongsTo(Portfolio, {
    foreignKey: 'portfolio_id',
    as: 'portfolio'
});

// Campaign → Accounts

Campaign.hasMany(Account, {

    foreignKey: 'campaign_id',

    as: 'accounts'

});

Account.belongsTo(Campaign, {

    foreignKey: 'campaign_id',

    as: 'campaign'

});
// Client → Accounts
Client.hasMany(Account, {
    foreignKey: 'client_id',
    as: 'accounts'
});

Account.belongsTo(Client, {
    foreignKey: 'client_id',
    as: 'client'
});
// Tenant → Accounts
Tenant.hasMany(Account, {
    foreignKey: 'tenant_id',
    as: 'accounts'
});

Account.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});
// Agent → Accounts
Agent.hasMany(Account, {
    foreignKey: 'assigned_agent_id',
    as: 'accounts'
});

Account.belongsTo(Agent, {
    foreignKey: 'assigned_agent_id',
    as: 'agent'
});

// Account → Payments

Account.hasMany(Payment, {
    foreignKey: 'account_id',
    as: 'payments'
});

Payment.belongsTo(Account, {
    foreignKey: 'account_id',
    as: 'account'
});
// Tenant → Payments

Tenant.hasMany(Payment, {
    foreignKey: 'tenant_id',
    as: 'payments'
});

Payment.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});
// User → Payments

User.hasMany(Payment, {
    foreignKey: 'recorded_by',
    as: 'recordedPayments'
});

Payment.belongsTo(User, {
    foreignKey: 'recorded_by',
    as: 'recordedBy'
});

// =========================
// INTERACTIONS
// =========================

// Tenant → Interactions

Tenant.hasMany(Interaction, {
    foreignKey: 'tenant_id',
    as: 'interactions'
});

Interaction.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});


// =========================
// CAMPAIGNS
// =========================

// Tenant → Campaigns
Tenant.hasMany(Campaign, {
    foreignKey: 'tenant_id',
    as: 'campaigns'
});

Campaign.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});
// Account → Interactions

Account.hasMany(Interaction, {
    foreignKey: 'account_id',
    as: 'interactions'
});

Interaction.belongsTo(Account, {
    foreignKey: 'account_id',
    as: 'account'
});

// Agent → Interactions

Agent.hasMany(Interaction, {
    foreignKey: 'agent_id',
    as: 'interactions'
});

Interaction.belongsTo(Agent, {
    foreignKey: 'agent_id',
    as: 'agent'
});

// =========================
// AUDIT LOGS
// =========================

// User → Audit Logs
User.hasMany(AuditLog, {
    foreignKey: 'user_id',
    as: 'auditLogs'
});

AuditLog.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// Tenant → Audit Logs
Tenant.hasMany(AuditLog, {
    foreignKey: 'tenant_id',
    as: 'auditLogs'
});

AuditLog.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

Tenant.hasMany(Subscription, {
    foreignKey: 'tenant_id',
    as: 'subscriptions'
});

Subscription.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});
module.exports = {
    sequelize,
    User,
    Tenant,
    Agent,
    Client,
    Portfolio,
    Account,
    Payment,
    Interaction,
    Campaign,
    AuditLog,
    PlatformSetting,
    Subscription
};
// Think of modules/index.js as the meeting point for your models.It loads:user.model.js tenant.model.js
