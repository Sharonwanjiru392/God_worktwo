import { useAuth } from '../contexts/AuthContext';
import SuperAdminDashboard from './SuperAdminDashboard';
import TenantAdminDashboard from './TenantAdminDashboard';

const Dashboard = () => {
  const { isSuperAdmin, isTenantAdmin } = useAuth();

  if (isSuperAdmin) return <SuperAdminDashboard />;
  if (isTenantAdmin) return <TenantAdminDashboard />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
      <p className="text-gray-600 mt-2">No dashboard configured for your role yet.</p>
    </div>
  );
};

export default Dashboard;