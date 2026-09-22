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
import EditUser from './pages/users/EditUser';
import AuditLogs from './pages/super-admin/AuditLogs';
import PlatformSettings from './pages/super-admin/PlatformSettings';
import Users from './pages/Users';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>

            <Route path="/login" element={<Login />} />

            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Dashboard />} />

              <Route path="/tenants" element={<TenantsList />} />
              <Route path="/tenants/create" element={<CreateTenant />} />
              <Route path="/tenants/:id" element={<TenantDetails />} />

              <Route path="/system-users" element={<Users />} />
              <Route path="/system-users/create" element={<CreateSystemUser />} />
              <Route path="/system-users/:id" element={<UserDetails />} />
              <Route path="/system-users/:id/edit" element={<EditUser />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
              <Route path="/platform-settings" element={<PlatformSettings />} />

            </Route>

          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;