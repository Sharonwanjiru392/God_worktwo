import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';

import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

import Dashboard from './pages/Dashboard';
import Login from './pages/auth/Login';

import TenantsList from './pages/tenants/TenantsList';
import CreateTenant from './pages/tenants/CreateTenant';
import TenantDetails from './pages/tenants/TenantDetails';

import CreateSystemUser from './pages/users/CreateSystemUser';
import UserDetails from './pages/users/UserDetails';
import SystemEditUser from './pages/users/EditUser';

import AuditLogs from './pages/super-admin/AuditLogs';
import PlatformSettings from './pages/super-admin/PlatformSettings';

import Users from './pages/Users';

import TenantAdminUsers from './pages/TenantAdmin/Users/Users';
import CreateUser from './pages/TenantAdmin/Users/CreateUser';
import TenantEditUser from './pages/TenantAdmin/Users/EditUser';

import Subscriptions from './pages/super-admin/Subscriptions';
import SubscriptionPayments from './pages/super-admin/SubscriptionPayments';
import SubscriptionRenewals from './pages/super-admin/SubscriptionRenewals';
import SubscriptionNotifications from './pages/super-admin/SubscriptionNotifications';
import ActivateAccount from './pages/auth/ActivateAccount';
import Agents from './pages/TenantAdmin/agent/Agents';
import CreateAgent from './pages/TenantAdmin/agent/CreateAgent';
import EditAgent from './pages/TenantAdmin/agent/EditAgent';
import TenantUserDetails from './pages/TenantAdmin/Users/UserDetails';
import Teams from './pages/TenantAdmin/Teams/Teams';
import CreateTeam from './pages/TenantAdmin/Teams/CreateTeam';
import ViewTeam from './pages/TenantAdmin/Teams/ViewTeam';
import ManageTeamMembers from './pages/TenantAdmin/Teams/ManageTeamMembers';
import EditTeam from './pages/TenantAdmin/Teams/EditTeam';
import Clients from './pages/TenantAdmin/Clients/Clients';
import CreateClient from './pages/TenantAdmin/Clients/CreateClient';
import EditClient from './pages/TenantAdmin/Clients/EditClient';
import ClientDetails from './pages/TenantAdmin/Clients/ClientDetails';
import Portfolios from './pages/TenantAdmin/Portfolios/Portfolios';
import CreatePortfolio from './pages/TenantAdmin/Portfolios/CreatePortfolio';
import PortfolioDetails from './pages/TenantAdmin/Portfolios/PortfolioDetails';
import PortfolioAccounts from './pages/TenantAdmin/Accounts/PortfolioAccounts';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>

            {/* =========================
                PUBLIC ROUTES
            ========================== */}

            <Route path="/login" element={<Login />} />

            {/* =========================
                PROTECTED APPLICATION
            ========================== */}

            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >

              {/* =========================
                  DASHBOARD
              ========================== */}

              <Route
                path="/"
                element={<Dashboard />}
              />

              {/* =========================
                  TENANT ADMIN - USERS
              ========================== */}

              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <TenantAdminUsers />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/users/create"
                element={
                  <ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <CreateUser />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/users/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                    <TenantEditUser />
                  </ProtectedRoute>
                }
              />

              {/* =========================
                  SUPER ADMIN - TENANTS
              ========================== */}

              <Route
                path="/tenants"
                element={<TenantsList />}
              />

              <Route
                path="/tenants/create"
                element={<CreateTenant />}
              />

              <Route
                path="/tenants/:id"
                element={<TenantDetails />}
              />

              {/* =========================
                  SUPER ADMIN - SYSTEM USERS
              ========================== */}

              <Route
                path="/system-users"
                element={<Users />}
              />

              <Route
                path="/system-users/create"
                element={<CreateSystemUser />}
              />

              <Route
                path="/system-users/:id"
                element={<UserDetails />}
              />

              <Route
                path="/system-users/:id/edit"
                element={<SystemEditUser />}
              />

              {/* =========================
                  SUPER ADMIN - AUDIT LOGS
              ========================== */}

              <Route
                path="/audit-logs"
                element={<AuditLogs />}
              />

              {/* =========================
                  SUPER ADMIN - PLATFORM SETTINGS
              ========================== */}

              <Route
                path="/platform-settings"
                element={<PlatformSettings />}
              />

              {/* =========================
                  SUPER ADMIN - SUBSCRIPTIONS
              ========================== */}

              <Route
                path="/subscriptions"
                element={<Subscriptions />}
              />

              <Route
                path="/subscription-payments"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SubscriptionPayments />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/subscription-renewals"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SubscriptionRenewals />
                  </ProtectedRoute>
                }
              />
              <Route path="/activate-account" element={<ActivateAccount />} />

              <Route
                path="/subscription-notifications"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SubscriptionNotifications />
                  </ProtectedRoute>
                }
              />
              <Route path="/agents" element={<Agents />} />
              <Route path="/agents/create"element={<CreateAgent />}/>
              <Route path="/agents/:id/edit" element={<EditAgent />} />
              <Route path="/users/:id" element={
                <ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                  <TenantUserDetails /></ProtectedRoute>}/>
              <Route path="/teams" element={<Teams />} />
              <Route path="/teams/create" element={<CreateTeam />} />
              <Route path="/teams/:id/edit" element={<EditTeam />} />
              <Route path="/teams/:id" element={<ViewTeam />} />
              <Route path="/teams/:id/members" element={<ManageTeamMembers />} />
              {/* TENANT ADMIN - CLIENTS */}
              <Route path="/clients" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <Clients /></ProtectedRoute>}/>

              <Route path="/clients/create" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <CreateClient /></ProtectedRoute>}/>

              <Route path="/clients/:id/edit" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <EditClient /></ProtectedRoute>}/>

              <Route path="/clients/:id" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <ClientDetails /></ProtectedRoute>}/>

                {/* TENANT ADMIN - PORTFOLIOS */}
              <Route path="/portfolios" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <Portfolios /></ProtectedRoute>}/>

              <Route path="/portfolios/create" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <CreatePortfolio /></ProtectedRoute>}/>

              <Route path="/portfolios/:id" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <PortfolioDetails /></ProtectedRoute>}/>

              <Route path="/portfolios/:id/accounts" element={<ProtectedRoute allowedRoles={['TENANT_ADMIN']}>
                <PortfolioAccounts /></ProtectedRoute>}/>
              
            </Route>

          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;