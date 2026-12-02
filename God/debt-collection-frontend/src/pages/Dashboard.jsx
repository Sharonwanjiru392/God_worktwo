import { useAuth } from '../contexts/AuthContext';
import SuperAdminDashboard from './SuperAdminDashboard';
import TenantAdminDashboard from './TenantAdminDashboard';
import AgentWorkspace from './AgentWorkspace';
import ManagerWorkspace from './ManagerWorkspace';

const Dashboard = () => {
  const { isSuperAdmin, isTenantAdmin, user } = useAuth();

  if (isSuperAdmin) return <SuperAdminDashboard />;
  if (isTenantAdmin) return <TenantAdminDashboard />;
  if (user?.role === 'AGENT') return <AgentWorkspace />;
  if (user?.role === 'MANAGER') return <ManagerWorkspace />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
      <p className="text-gray-600 mt-2">No dashboard configured for your role yet.</p>
    </div>
  );
};

export default Dashboard;

