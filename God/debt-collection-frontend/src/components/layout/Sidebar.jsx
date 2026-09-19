import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Sidebar = () => {
  const { user, isSuperAdmin, isTenantAdmin } = useAuth();

  const superAdminLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/tenants', label: 'Tenants' },
    { to: '/system-users', label: 'System Users' },
    { to: '/audit-logs', label: 'Audit Logs' },
    { to: '/platform-settings', label: 'Platform Settings' },
  ];

  const tenantAdminLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/users', label: 'Users' },
    { to: '/agents', label: 'Agents' },
    { to: '/teams', label: 'Teams' },
    { to: '/clients', label: 'Clients' },
    { to: '/portfolios', label: 'Portfolios' },
    { to: '/accounts', label: 'Accounts' },
    { to: '/campaigns', label: 'Campaigns' },
    { to: '/payments', label: 'Payments' },
    { to: '/reports', label: 'Reports' },
    { to: '/settings', label: 'Settings' },
  ];

  const links = isSuperAdmin ? superAdminLinks : isTenantAdmin ? tenantAdminLinks : [];

  return (
    <aside className="w-64 bg-slate-900 text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-2xl font-bold tracking-tight">CollectPro</h1>
        <p className="text-xs text-slate-400 mt-1">
          {isSuperAdmin ? 'Platform Administration' : 'Tenant Administration'}
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `block px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-700 text-xs text-slate-500">
        Logged in as {user?.role?.replace('_', ' ')}
      </div>
    </aside>
  );
};

export default Sidebar;