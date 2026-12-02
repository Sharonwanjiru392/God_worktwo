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
const PortfolioTeamModel = require('../models/portfolioTeam.model');
const CampaignTeamModel = require('../models/campaignTeam.model');
const CampaignPortfolioModel = require('../models/campaignPortfolio.model');
const CampaignAccountModel = require('../models/campaign-account.model');
const CampaignAgentModel = require('../models/campaign-agent.model');
const Campaign = require('../models/campaign.model')(
    sequelize,
    DataTypes
);
const PaymentReversal = require("../models/paymentReversal.model")(
    sequelize,
    DataTypes
);
const PlatformSetting = require('../models/platformSetting.model')(
    sequelize,
    DataTypes
);
const TenantModule = require('../models/tenantModule.model')(sequelize, DataTypes);
const TenantModuleConfig = require('../models/tenantModuleConfig.model')(sequelize, DataTypes);
const QualityEvaluation = require('../models/qualityEvaluation.model')(sequelize, DataTypes);
const ReportSchedule = require('../models/reportSchedule.model')(sequelize, DataTypes);
const ReportRun = require('../models/reportRun.model')(sequelize, DataTypes);
const ReportDefinition = require('../models/reportDefinition.model')(sequelize, DataTypes);
const TenantConfiguration = require('../models/tenantConfiguration.model')(sequelize, DataTypes);
const TenantRole = require('../models/tenantRole.model')(sequelize, DataTypes);
const TenantNotification = require('../models/tenantNotification.model')(sequelize, DataTypes);
const PlatformBackupRun = require('../models/platformBackupRun.model')(sequelize, DataTypes);
const ApiKey = require('../models/apiKey.model')(sequelize, DataTypes);
const Ticket = require('../models/ticket.model')(sequelize, DataTypes);
const AgentTask = require('../models/agentTask.model')(sequelize, DataTypes);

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
const PortfolioTeam = PortfolioTeamModel(sequelize, DataTypes);
const CampaignTeam = CampaignTeamModel(sequelize, DataTypes);
const CampaignPortfolio = CampaignPortfolioModel(sequelize, DataTypes);
const CampaignAccount = CampaignAccountModel(sequelize, DataTypes);
const CampaignAgent = CampaignAgentModel(sequelize, DataTypes);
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

Account.belongsTo(Team, {
    foreignKey: 'team_id',
    as: 'team'
});

Team.hasMany(Account, {
    foreignKey: 'team_id',
    as: 'accounts'
});

 // =========================
// PORTFOLIO ↔ TEAMS
// =========================

Portfolio.belongsToMany(Team, {
    through: PortfolioTeam,
    foreignKey: 'portfolio_id',
    otherKey: 'team_id',
    as: 'teams'
});

Team.belongsToMany(Portfolio, {
    through: PortfolioTeam,
    foreignKey: 'team_id',
    otherKey: 'portfolio_id',
    as: 'portfolios'
});

// PortfolioTeam → Portfolio, Team, Tenant

PortfolioTeam.belongsTo(Portfolio, {
    foreignKey: 'portfolio_id',
    as: 'portfolio'
});

PortfolioTeam.belongsTo(Team, {
    foreignKey: 'team_id',
    as: 'team'
});

PortfolioTeam.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

Portfolio.hasMany(PortfolioTeam, {
    foreignKey: 'portfolio_id',
    as: 'portfolioTeamAssignments'
});

Team.hasMany(PortfolioTeam, {
    foreignKey: 'team_id',
    as: 'portfolioTeamAssignments'
});

Tenant.hasMany(PortfolioTeam, {
    foreignKey: 'tenant_id',
    as: 'portfolioTeamAssignments'
});

// =========================
// CAMPAIGN ↔ ACCOUNTS
// =========================

Campaign.belongsToMany(Account, {
    through: CampaignAccount,
    foreignKey: 'campaign_id',
    otherKey: 'account_id',
    as: 'accounts'
});

Account.belongsToMany(Campaign, {
    through: CampaignAccount,
    foreignKey: 'account_id',
    otherKey: 'campaign_id',
    as: 'campaigns'
});

Campaign.hasMany(CampaignAccount, {
    foreignKey: 'campaign_id',
    as: 'campaignAccountAssignments'
});

CampaignAccount.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Account.hasMany(CampaignAccount, {
    foreignKey: 'account_id',
    as: 'campaignAssignments'
});

CampaignAccount.belongsTo(Account, {
    foreignKey: 'account_id',
    as: 'account'
});

Tenant.hasMany(CampaignAccount, {
    foreignKey: 'tenant_id',
    as: 'campaignAccountAssignments'
});

CampaignAccount.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});

// =========================
// CAMPAIGN ↔ AGENTS
// =========================

Campaign.belongsToMany(Agent, {
    through: CampaignAgent,
    foreignKey: 'campaign_id',
    otherKey: 'agent_id',
    as: 'agents'
});

Agent.belongsToMany(Campaign, {
    through: CampaignAgent,
    foreignKey: 'agent_id',
    otherKey: 'campaign_id',
    as: 'campaigns'
});

Campaign.hasMany(CampaignAgent, {
    foreignKey: 'campaign_id',
    as: 'campaignAgentAssignments'
});

CampaignAgent.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Agent.hasMany(CampaignAgent, {
    foreignKey: 'agent_id',
    as: 'campaignAssignments'
});

CampaignAgent.belongsTo(Agent, {
    foreignKey: 'agent_id',
    as: 'agent'
});

Tenant.hasMany(CampaignAgent, {
    foreignKey: 'tenant_id',
    as: 'campaignAgentAssignments'
});

CampaignAgent.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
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

Payment.belongsTo(Team, {
    foreignKey: 'team_id',
    as: 'team'
});

Payment.belongsTo(Agent, {
    foreignKey: 'agent_id',
    as: 'agent'
});


// ==========================================
// PAYMENT REVERSAL ASSOCIATIONS
// ==========================================

// Payment -> Reversal history

Payment.hasMany(PaymentReversal, {
    foreignKey: "payment_id",
    as: "reversals",
    onDelete: "RESTRICT",
});

PaymentReversal.belongsTo(Payment, {
    foreignKey: "payment_id",
    as: "payment",
    onDelete: "RESTRICT",
});

// Tenant -> Payment reversals

Tenant.hasMany(PaymentReversal, {
    foreignKey: "tenant_id",
    as: "paymentReversals",
    onDelete: "RESTRICT",
});

PaymentReversal.belongsTo(Tenant, {
    foreignKey: "tenant_id",
    as: "tenant",
    onDelete: "RESTRICT",
});

// User -> Requested reversals

User.hasMany(PaymentReversal, {
    foreignKey: "requested_by",
    as: "requestedReversals",
    onDelete: "RESTRICT",
});

PaymentReversal.belongsTo(User, {
    foreignKey: "requested_by",
    as: "requestedBy",
    onDelete: "RESTRICT",
});

// User -> Reviewed reversals

User.hasMany(PaymentReversal, {
    foreignKey: "reviewed_by",
    as: "reviewedReversals",
    onDelete: "RESTRICT",
});

PaymentReversal.belongsTo(User, {
    foreignKey: "reviewed_by",
    as: "reviewedBy",
    onDelete: "RESTRICT",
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

Campaign.hasMany(Payment, {
    foreignKey: 'campaign_id',
    as: 'payments'
});

Payment.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Campaign.hasMany(Interaction, {
    foreignKey: 'campaign_id',
    as: 'interactions'
});

Interaction.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

// =========================
// CAMPAIGN ↔ TEAMS
// =========================

Campaign.belongsToMany(Team, {
    through: CampaignTeam,
    foreignKey: 'campaign_id',
    otherKey: 'team_id',
    as: 'teams'
});

Team.belongsToMany(Campaign, {
    through: CampaignTeam,
    foreignKey: 'team_id',
    otherKey: 'campaign_id',
    as: 'campaigns'
});

Campaign.hasMany(CampaignTeam, {
    foreignKey: 'campaign_id',
    as: 'campaignTeamAssignments'
});

CampaignTeam.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Team.hasMany(CampaignTeam, {
    foreignKey: 'team_id',
    as: 'campaignTeamAssignments'
});

CampaignTeam.belongsTo(Team, {
    foreignKey: 'team_id',
    as: 'team'
});

Tenant.hasMany(CampaignTeam, {
    foreignKey: 'tenant_id',
    as: 'campaignTeamAssignments'
});

CampaignTeam.belongsTo(Tenant, {
    foreignKey: 'tenant_id',
    as: 'tenant'
});
// =========================
// CAMPAIGN ↔ PORTFOLIOS
// =========================

Campaign.belongsToMany(Portfolio, {
    through: CampaignPortfolio,
    foreignKey: 'campaign_id',
    otherKey: 'portfolio_id',
    as: 'portfolios'
});

Portfolio.belongsToMany(Campaign, {
    through: CampaignPortfolio,
    foreignKey: 'portfolio_id',
    otherKey: 'campaign_id',
    as: 'campaigns'
});

Campaign.hasMany(CampaignPortfolio, {
    foreignKey: 'campaign_id',
    as: 'campaignPortfolioAssignments'
});

CampaignPortfolio.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Portfolio.hasMany(CampaignPortfolio, {
    foreignKey: 'portfolio_id',
    as: 'campaignPortfolioAssignments'
});

CampaignPortfolio.belongsTo(Portfolio, {
    foreignKey: 'portfolio_id',
    as: 'portfolio'
});

Tenant.hasMany(CampaignPortfolio, {
    foreignKey: 'tenant_id',
    as: 'campaignPortfolioAssignments'
});

CampaignPortfolio.belongsTo(Tenant, {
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

Tenant.hasOne(TenantConfiguration, { foreignKey: 'tenant_id', as: 'configuration' });
Tenant.hasMany(TenantRole, { foreignKey: 'tenant_id', as: 'customRoles' });
TenantRole.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });
Tenant.hasMany(TenantNotification, { foreignKey: 'tenant_id', as: 'notifications' });
TenantNotification.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });
TenantRole.hasMany(User, { foreignKey: 'custom_role_id', as: 'users' });
User.belongsTo(TenantRole, { foreignKey: 'custom_role_id', as: 'customRole' });
TenantConfiguration.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });
Tenant.hasMany(ReportSchedule, { foreignKey: 'tenant_id', as: 'reportSchedules' });
ReportSchedule.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });
Tenant.hasMany(ReportRun, { foreignKey: 'tenant_id', as: 'reportRuns' });
ReportRun.belongsTo(Tenant, { foreignKey: 'tenant_id', as: 'tenant' });
ReportSchedule.hasMany(ReportRun, { foreignKey: 'schedule_id', as: 'runs' });
ReportRun.belongsTo(ReportSchedule, { foreignKey: 'schedule_id', as: 'schedule' });
Agent.hasMany(QualityEvaluation, { foreignKey: 'agent_id', as: 'qualityEvaluations' });
QualityEvaluation.belongsTo(Agent, { foreignKey: 'agent_id', as: 'agent' });

module.exports = {
    sequelize,
    User,
    Tenant,
    Agent,
    Team,
    TeamMember,
    TeamManager,
    PortfolioTeam,
    Client,
    Portfolio,
    Account,
    Payment,
    Interaction,
    Campaign,
    CampaignAccount,
    CampaignAgent,
    CampaignPortfolio,
    CampaignTeam,
    AuditLog,
    PlatformSetting,
    TenantModule,
    TenantModuleConfig,
    QualityEvaluation,
    ReportSchedule,
    ReportRun,
    ReportDefinition,
    TenantConfiguration,
    TenantRole,
    TenantNotification,
    PlatformBackupRun,
    ApiKey,
    Ticket,
    AgentTask,
    Subscription,
    SubscriptionPayment,
    SubscriptionNotification,
    PaymentReversal
};
