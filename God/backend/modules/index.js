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
const TeamModel = require('../models/team.model');
const TeamMemberModel = require('../models/teamMember.model');
const TeamManagerModel = require('../models/teamManager.model');
const Campaign = require('../models/campaign.model')(
    sequelize,
    DataTypes
);

const PlatformSetting = require('../models/platformSetting.model')(
    sequelize,
    DataTypes
);

const Subscription = require('../models/subscription.model')(
    sequelize,
    DataTypes
);

const SubscriptionPayment = require(
    '../models/subscriptionPayment.model'
)(
    sequelize,
    DataTypes
);

const SubscriptionNotification = require('../models/subscriptionNotification.model')(
    sequelize,
    DataTypes
);
// =========================
// INITIALIZE MODELS
// =========================
const Team = TeamModel(sequelize, DataTypes);
const TeamMember = TeamMemberModel(sequelize, DataTypes);
const TeamManager = TeamManagerModel(sequelize, DataTypes);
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

// =========================
// TENANT → USERS
// =========================

Tenant.hasMany(User, {
    foreignKey: 'tenant_id',
    as: 'users'
});

User.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// TENANT → AGENTS
// =========================

Tenant.hasMany(Agent, {
    foreignKey: 'tenant_id',
    as: 'agents'
});

Agent.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// TENANT → TEAMS
// =========================

Tenant.hasMany(Team, {
    foreignKey: 'tenant_id',
    as: 'teams'
});

Team.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// TEAM → AGENTS
// =========================

Team.hasMany(Agent, {
    foreignKey: 'team_id',
    as: 'agents'
});

Agent.belongsTo(Team, {
    foreignKey: 'team_id',
    as: 'team'
});
// =========================
// USER → AGENT
// =========================

User.hasOne(Agent, {
    foreignKey: 'user_id',
    as: 'agent'
});

Agent.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// =========================
// TENANT → CLIENTS
// =========================

Tenant.hasMany(Client, {
    foreignKey: 'tenant_id',
    as: 'clients'
});

Client.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// TENANT → PORTFOLIOS
// =========================

Tenant.hasMany(Portfolio, {
    foreignKey: 'tenant_id',
    as: 'portfolios'
});

Portfolio.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// CLIENT → PORTFOLIOS
// =========================

Client.hasMany(Portfolio, {
    foreignKey: 'client_id',
    as: 'portfolios'
});

Portfolio.belongsTo(Client, {
    foreignKey: 'client_id',
    as: 'client'
});

// =========================
// PORTFOLIO → ACCOUNTS
// =========================

Portfolio.hasMany(Account, {
    foreignKey: 'portfolio_id',
    as: 'accounts'
});

Account.belongsTo(Portfolio, {
    foreignKey: 'portfolio_id',
    as: 'portfolio'
});

// =========================
// CAMPAIGN → ACCOUNTS
// =========================

Campaign.hasMany(Account, {
    foreignKey: 'campaign_id',
    as: 'accounts'
});

Account.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

// =========================
// CLIENT → ACCOUNTS
// =========================

Client.hasMany(Account, {
    foreignKey: 'client_id',
    as: 'accounts'
});

Account.belongsTo(Client, {
    foreignKey: 'client_id',
    as: 'client'
});

// =========================
// TENANT → ACCOUNTS
// =========================

Tenant.hasMany(Account, {
    foreignKey: 'tenant_id',
    as: 'accounts'
});

Account.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// AGENT → ACCOUNTS
// =========================

Agent.hasMany(Account, {
    foreignKey: 'assigned_agent_id',
    as: 'accounts'
});

Account.belongsTo(Agent, {
    foreignKey: 'assigned_agent_id',
    as: 'agent'
});

// =========================
// ACCOUNT → PAYMENTS
// =========================

Account.hasMany(Payment, {
    foreignKey: 'account_id',
    as: 'payments'
});

Payment.belongsTo(Account, {
    foreignKey: 'account_id',
    as: 'account'
});

// =========================
// TENANT → PAYMENTS
// =========================

Tenant.hasMany(Payment, {
    foreignKey: 'tenant_id',
    as: 'payments'
});

Payment.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// USER → PAYMENTS
// =========================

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

// =========================
// SUBSCRIPTIONS
// =========================

// Tenant → Subscriptions

Tenant.hasMany(Subscription, {
    foreignKey: 'tenant_id',
    as: 'subscriptions'
});

Subscription.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// SUBSCRIPTION PAYMENTS
// =========================

// Subscription → Subscription Payments

Subscription.hasMany(SubscriptionPayment, {
    foreignKey: 'subscription_id',
    as: 'payments'
});

SubscriptionPayment.belongsTo(Subscription, {
    foreignKey: 'subscription_id',
    as: 'subscription'
});

// Tenant → Subscription Payments

Tenant.hasMany(SubscriptionPayment, {
    foreignKey: 'tenant_id',
    as: 'subscriptionPayments'
});

SubscriptionPayment.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// User → Subscription Payments

SubscriptionPayment.belongsTo(User, {
    foreignKey: 'recorded_by',
    as: 'paymentRecorder'
});

User.hasMany(SubscriptionPayment, {
    foreignKey: 'recorded_by',
    as: 'subscriptionPaymentsRecorded'
});

Subscription.hasMany(SubscriptionNotification, {
    foreignKey: 'subscription_id',
    as: 'notifications'
});

SubscriptionNotification.belongsTo(Subscription, {
    foreignKey: 'subscription_id',
    as: 'subscription'
});

Tenant.hasMany(SubscriptionNotification, {
    foreignKey: 'tenant_id',
    as: 'subscriptionNotifications'
});

SubscriptionNotification.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// Many-to-many relationship between teams and agents
Team.belongsToMany(Agent, {
    through: TeamMember,
    foreignKey: 'team_id',
    otherKey: 'agent_id',
    as: 'members'
});

Agent.belongsToMany(Team, {
    through: TeamMember,
    foreignKey: 'agent_id',
    otherKey: 'team_id',
    as: 'teams'
});

// Team leader relationship
Team.belongsTo(User, {
    foreignKey: 'team_leader_user_id',
    as: 'teamLeader'
});

User.hasMany(Team, {
    foreignKey: 'team_leader_user_id',
    as: 'ledTeams'
});

// =========================
// TEAM → MULTIPLE MANAGERS
// =========================

Team.belongsToMany(User, {
    through: TeamManager,
    foreignKey: 'team_id',
    otherKey: 'user_id',
    as: 'teamManagers'
});

User.belongsToMany(Team, {
    through: TeamManager,
    foreignKey: 'user_id',
    otherKey: 'team_id',
    as: 'managedTeams'
});

// =========================
// EXPORT MODELS
// =========================

module.exports = {
    sequelize,
    User,
    Tenant,
    Agent,
    Team,
    TeamMember,
    TeamManager,
    Client,
    Portfolio,
    Account,
    Payment,
    Interaction,
    Campaign,
    AuditLog,
    PlatformSetting,
    Subscription,
    SubscriptionPayment,
    SubscriptionNotification
};