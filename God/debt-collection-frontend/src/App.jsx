import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';

import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';

import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

import Dashboard from './pages/Dashboard';
import AgentWorkspace from './pages/AgentWorkspace';
import Login from './pages/auth/Login';
import ActivateAccount from './pages/auth/ActivateAccount';

// Super Admin - Tenants

import TenantsList from './pages/tenants/TenantsList';
import CreateTenant from './pages/tenants/CreateTenant';
import TenantDetails from './pages/tenants/TenantDetails';

// Super Admin - Users

import Users from './pages/Users';
import CreateSystemUser from './pages/users/CreateSystemUser';
import UserDetails from './pages/users/UserDetails';
import SystemEditUser from './pages/users/EditUser';

// Super Admin - Settings

import AuditLogs from './pages/super-admin/AuditLogs';
import PlatformSettings from './pages/super-admin/PlatformSettings';
import FeatureManagement from './pages/super-admin/FeatureManagement';
import QualityAssurance from './pages/TenantAdmin/QualityAssurance';
import Tickets from './pages/TenantAdmin/Tickets';
import AgentTasksManager from './pages/TenantAdmin/AgentTasksManager';

// Super Admin - Subscriptions

import Subscriptions from './pages/super-admin/Subscriptions';
import SubscriptionPayments from './pages/super-admin/SubscriptionPayments';
import SubscriptionRenewals from './pages/super-admin/SubscriptionRenewals';
import SubscriptionNotifications from './pages/super-admin/SubscriptionNotifications';

// Tenant Admin - Users

import TenantAdminUsers from './pages/TenantAdmin/Users/Users';
import CreateUser from './pages/TenantAdmin/Users/CreateUser';
import TenantEditUser from './pages/TenantAdmin/Users/EditUser';
import TenantUserDetails from './pages/TenantAdmin/Users/UserDetails';

// Tenant Admin - Agents

import Agents from './pages/TenantAdmin/agent/Agents';
import CreateAgent from './pages/TenantAdmin/agent/CreateAgent';
import EditAgent from './pages/TenantAdmin/agent/EditAgent';

// Tenant Admin - Teams

import Teams from './pages/TenantAdmin/Teams/Teams';
import CreateTeam from './pages/TenantAdmin/Teams/CreateTeam';
import ViewTeam from './pages/TenantAdmin/Teams/ViewTeam';
import ManageTeamMembers from './pages/TenantAdmin/Teams/ManageTeamMembers';
import EditTeam from './pages/TenantAdmin/Teams/EditTeam';

// Tenant Admin - Clients

import Clients from './pages/TenantAdmin/Clients/Clients';
import CreateClient from './pages/TenantAdmin/Clients/CreateClient';
import EditClient from './pages/TenantAdmin/Clients/EditClient';
import ClientDetails from './pages/TenantAdmin/Clients/ClientDetails';

// Tenant Admin - Portfolios

import Portfolios from './pages/TenantAdmin/Portfolios/Portfolios';
import CreatePortfolio from './pages/TenantAdmin/Portfolios/CreatePortfolio';
import PortfolioDetails from './pages/TenantAdmin/Portfolios/PortfolioDetails';
import EditPortfolio from './pages/TenantAdmin/Portfolios/EditPortfolio';

// Tenant Admin - Accounts

import PortfolioAccounts from './pages/TenantAdmin/Accounts/PortfolioAccounts';
import AccountDetails from './pages/TenantAdmin/Accounts/AccountDetails';
import Accounts from './pages/TenantAdmin/Accounts/Accounts';

// Tenant Admin - Campaigns

import Campaigns from './pages/TenantAdmin/Campaigns/Campaigns';
import CampaignDetails from './pages/TenantAdmin/Campaigns/CampaignDetails';
import CampaignEdit from './pages/TenantAdmin/Campaigns/CampaignEdit';

// Payments

import Payments from './pages/TenantAdmin/Payments/Payments';
import CreatePayment from './pages/TenantAdmin/Payments/CreatePayment';
import PaymentDetails from './pages/TenantAdmin/Payments/PaymentDetails';
import PaymentAnalytics from './pages/TenantAdmin/Payments/Analytics/PaymentAnalytics';
import Reports from './pages/TenantAdmin/Reports';
import TenantSettings from './pages/TenantAdmin/Settings';
import TenantModuleSettings from './pages/TenantAdmin/TenantModuleSettings';
import TenantAuditLogs from './pages/TenantAdmin/TenantAuditLogs';

// Payment Reversals

import PaymentReversals from './pages/TenantAdmin/Payments/Reversals/PaymentReversals';
import ReversalDetailsPage from './pages/TenantAdmin/Payments/Reversals/ReversalDetailsPage';

/* ========================================
   ROLE GROUPS
======================================== */

const TENANT_ADMIN_ROLES = [
  'TENANT_ADMIN'
];

const TENANT_ADMIN_MANAGER_ROLES = [
  'TENANT_ADMIN',
  'MANAGER'
];

const SUPER_ADMIN_ROLES = [
  'SUPER_ADMIN'
];

const PAYMENT_VIEW_ROLES = [
  'TENANT_ADMIN',
  'FINANCE_OFFICER',
  'MANAGER'
];

const PAYMENT_CREATE_ROLES = [
  'TENANT_ADMIN'
];

const REVERSAL_ROLES = [
  'TENANT_ADMIN',
  'FINANCE_OFFICER',
  'MANAGER'
];

const REPORT_ROLES = ['TENANT_ADMIN', 'MANAGER', 'FINANCE_OFFICER'];

function TenantModuleRoute() {
  const { moduleKey } = useParams();
  return <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES} requiredModule={moduleKey}><TenantModuleSettings /></ProtectedRoute>;
}
function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>

            {/* ========================================
                PUBLIC ROUTES
            ======================================== */}

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/activate-account"
              element={<ActivateAccount />}
            />

            {/* ========================================
                PROTECTED APPLICATION
            ======================================== */}

            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >

              {/* ========================================
                  DASHBOARD
              ======================================== */}

              <Route
                path="/"
                element={<Dashboard />}
              />

              <Route path="/my-campaigns/:campaignId" element={<ProtectedRoute allowedRoles={['AGENT']}><AgentWorkspace /></ProtectedRoute>} />
              {['/my-accounts','/my-campaigns','/my-tasks','/my-payments','/my-performance','/my-notifications','/my-profile','/my-settings'].map((path) => <Route key={path} path={path} element={<ProtectedRoute allowedRoles={['AGENT']}><AgentWorkspace /></ProtectedRoute>} />)}
              <Route path="/agent-telephony" element={<ProtectedRoute allowedRoles={['AGENT']} requiredModule="communication_telephony"><AgentWorkspace /></ProtectedRoute>} />
              <Route path="/agent-sms" element={<ProtectedRoute allowedRoles={['AGENT']} requiredModule="communication_telephony"><AgentWorkspace /></ProtectedRoute>} />
              <Route path="/agent-tickets" element={<ProtectedRoute allowedRoles={['AGENT']} requiredModule="tickets_support"><AgentWorkspace /></ProtectedRoute>} />

              {/* ========================================
                  SUPER ADMIN - TENANTS
              ======================================== */}

              <Route
                path="/tenants"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <TenantsList />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tenants/create"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <CreateTenant />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tenants/:id"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <TenantDetails />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  SUPER ADMIN - SYSTEM USERS
              ======================================== */}

              <Route
                path="/system-users"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <Users />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/system-users/create"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <CreateSystemUser />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/system-users/:id"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <UserDetails />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/system-users/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <SystemEditUser />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  SUPER ADMIN - AUDIT LOGS
              ======================================== */}

              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <AuditLogs />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  SUPER ADMIN - PLATFORM SETTINGS
              ======================================== */}

              <Route
                path="/feature-management"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <FeatureManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/platform-settings"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <PlatformSettings />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  SUPER ADMIN - SUBSCRIPTIONS
              ======================================== */}

              <Route
                path="/subscriptions"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <Subscriptions />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/subscription-payments"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <SubscriptionPayments />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/subscription-renewals"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <SubscriptionRenewals />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/subscription-notifications"
                element={
                  <ProtectedRoute allowedRoles={SUPER_ADMIN_ROLES}>
                    <SubscriptionNotifications />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  TENANT ADMIN - USERS
              ======================================== */}

              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <TenantAdminUsers />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/users/create"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <CreateUser />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/users/:id"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <TenantUserDetails />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/users/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <TenantEditUser />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  TENANT ADMIN - AGENTS
              ======================================== */}

              <Route
                path="/agents"
                element={<Agents />}
              />

              <Route
                path="/agents/create"
                element={<CreateAgent />}
              />

              <Route
                path="/agents/:id/edit"
                element={<EditAgent />}
              />

              {/* ========================================
                  TENANT ADMIN - TEAMS
              ======================================== */}

              <Route
                path="/teams"
                element={<Teams />}
              />

              <Route
                path="/teams/create"
                element={<CreateTeam />}
              />

              <Route
                path="/teams/:id"
                element={<ViewTeam />}
              />

              <Route
                path="/teams/:id/edit"
                element={<EditTeam />}
              />

              <Route
                path="/teams/:id/members"
                element={<ManageTeamMembers />}
              />

              {/* ========================================
                  TENANT ADMIN - CLIENTS
              ======================================== */}

              <Route
                path="/clients"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <Clients />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/clients/create"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <CreateClient />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/clients/:id"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <ClientDetails />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/clients/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <EditClient />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  TENANT ADMIN - PORTFOLIOS
              ======================================== */}

              <Route
                path="/portfolios"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <Portfolios />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/portfolios/create"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <CreatePortfolio />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/portfolios/:id"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <PortfolioDetails />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/portfolios/:id/accounts"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <PortfolioAccounts />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/portfolios/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <EditPortfolio />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  TENANT ADMIN - ACCOUNTS
              ======================================== */}

              <Route
                path="/accounts"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_MANAGER_ROLES}>
                    <Accounts />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/accounts/:id"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_MANAGER_ROLES}>
                    <AccountDetails />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  TENANT ADMIN - CAMPAIGNS
              ======================================== */}

              <Route
                path="/campaigns"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_MANAGER_ROLES}>
                    <Campaigns />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/campaigns/:id"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_MANAGER_ROLES}>
                    <CampaignDetails />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/campaigns/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <CampaignEdit />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  PAYMENTS
              ======================================== */}

              <Route
                path="/tenant-modules/quality_assurance/evaluations"
                element={<ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES} requiredModule="quality_assurance"><QualityAssurance /></ProtectedRoute>}
              />
              <Route
                path="/tenant-modules/:moduleKey"
                element={<TenantModuleRoute />}
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}>
                    <TenantSettings />
                  </ProtectedRoute>
                }
              />
              <Route path="/tickets" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN','MANAGER']} requiredModule="tickets_support"><Tickets /></ProtectedRoute>} />
              <Route path="/agent-tasks" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN','MANAGER']}><AgentTasksManager /></ProtectedRoute>} />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute allowedRoles={REPORT_ROLES} requiredModule="advanced_reporting">
                    <Reports />
                  </ProtectedRoute>
                }
              />
              <Route path="/tenant-audit-logs" element={<ProtectedRoute allowedRoles={TENANT_ADMIN_ROLES}><TenantAuditLogs /></ProtectedRoute>} />

              <Route
                path="/payments"
                element={
                  <ProtectedRoute allowedRoles={PAYMENT_VIEW_ROLES}>
                    <Payments />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/payments/create"
                element={
                  <ProtectedRoute allowedRoles={PAYMENT_CREATE_ROLES}>
                    <CreatePayment />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/payments/analytics"
                element={
                  <ProtectedRoute allowedRoles={PAYMENT_VIEW_ROLES} requiredModule="advanced_analytics">
                    <PaymentAnalytics />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/payments/:payment_id"
                element={
                  <ProtectedRoute allowedRoles={PAYMENT_VIEW_ROLES}>
                    <PaymentDetails />
                  </ProtectedRoute>
                }
              />

              {/* ========================================
                  PAYMENT REVERSALS
              ======================================== */}

              <Route
                path="/payments/reversals"
                element={
                  <ProtectedRoute allowedRoles={REVERSAL_ROLES}>
                    <PaymentReversals />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/payments/reversals/:reversal_id"
                element={
                  <ProtectedRoute allowedRoles={REVERSAL_ROLES}>
                    <ReversalDetailsPage />
                  </ProtectedRoute>
                }
              />

            </Route>

          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
