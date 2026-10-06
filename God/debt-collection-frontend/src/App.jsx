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

import TenantAdminUsers from './pages/TenantAdmin/Users';
import CreateUser from './pages/TenantAdmin/CreateUser';
import TenantEditUser from './pages/TenantAdmin/EditUser';

import Subscriptions from './pages/super-admin/Subscriptions';
import SubscriptionPayments from './pages/super-admin/SubscriptionPayments';
import SubscriptionRenewals from './pages/super-admin/SubscriptionRenewals';
import SubscriptionNotifications from './pages/super-admin/SubscriptionNotifications';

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

              <Route
                path="/subscription-notifications"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SubscriptionNotifications />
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