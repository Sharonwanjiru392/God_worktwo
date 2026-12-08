import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAgentLanguage } from '../../contexts/AgentLanguageContext';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, isSuperAdmin, isTenantAdmin, tenantModules } = useAuth();
  const { t } = useAgentLanguage();
  const role = user?.role;

  const superAdminLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/tenants', label: 'Tenants' },
    { to: '/system-users', label: 'System Users' },
    { to: '/subscriptions', label: 'Subscriptions' },
    { to: '/subscription-payments', label: 'Subscription Payments' },
    { to: '/subscription-renewals', label: 'Subscription Renewals' },
    { to: '/subscription-notifications', label: 'Subscription Notifications' },
    { to: '/audit-logs', label: 'Audit Logs' },
    { to: '/platform-settings', label: 'Platform Settings' },
    { to: '/feature-management', label: 'Feature Management' },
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
    { to: '/reports', label: 'Reports', moduleKey: 'advanced_reporting' },
    { to: '/settings', label: 'Settings' },
    { to: '/tenant-audit-logs', label: 'Audit & Activity' },
    { to: '/tickets', label: 'Tickets', moduleKey: 'tickets_support' },
    { to: '/agent-tasks', label: 'Agent Tasks' },
  ];

  // Managers can oversee collection operations and view payment reporting.
  // Finance Officers can access financial records and reports, but not
  // operational administration such as users, agents, teams or campaigns.
  const managerLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/agents', label: 'Agents' },
    { to: '/teams', label: 'Teams' },
    { to: '/accounts', label: 'Accounts' },
    { to: '/campaigns', label: 'Campaigns' },
    { to: '/payments', label: 'Payments' },
    { to: '/reports', label: 'Reports', moduleKey: 'advanced_reporting' },
    { to: '/tickets', label: 'Tickets', moduleKey: 'tickets_support' },
    { to: '/agent-tasks', label: 'Agent Tasks' },
  ];

  const financeOfficerLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/clients', label: 'Clients' },
    { to: '/portfolios', label: 'Portfolios' },
    { to: '/accounts', label: 'Accounts' },
    { to: '/payments', label: 'Payments' },
    { to: '/reports', label: 'Reports', moduleKey: 'advanced_reporting' },
  ];

  const agentLinks = [
    { to: '/', label: 'Dashboard' },
    { to: '/my-accounts', label: 'My Accounts' },
    { to: '/my-campaigns', label: 'My Campaigns' },
    { to: '/my-tasks', label: 'My Tasks' },
    { to: '/my-payments', label: 'Payments' },
    { to: '/my-performance', label: 'My Performance' },
    { to: '/my-notifications', label: 'Notifications' },
    { to: '/my-profile', label: 'My Account' },
    ...(tenantModules.communication_telephony ? [
      { to: '/agent-telephony', label: 'Telephony' },
      { to: '/agent-sms', label: 'SMS' },
    ] : []),
    ...(tenantModules.tickets_support ? [{ to: '/agent-tickets', label: 'My Tickets' }] : []),
  ];

  const tenantModuleLinks = isTenantAdmin ? [
    { key: 'communication_telephony', label: 'Communication & Telephony' },
    { key: 'email_services', label: 'Email Services' },
    { key: 'tickets_support', label: 'Ticketing & Support' },
    { key: 'quality_assurance', label: 'Quality Assurance' },
    { key: 'customer_portal', label: 'Customer Portal' },
  ].filter((item) => tenantModules[item.key]).map((item) => ({ to: '/tenant-modules/' + item.key, label: item.label })) : [];

  const links = isSuperAdmin
    ? superAdminLinks
    : isTenantAdmin
      ? [...tenantAdminLinks, ...tenantModuleLinks]
      : role === 'MANAGER'
        ? managerLinks
        : role === 'FINANCE_OFFICER'
          ? financeOfficerLinks
          : role === 'AGENT'
            ? agentLinks
            : [];

  const roleDescription = isSuperAdmin
    ? 'Platform Administration'
    : isTenantAdmin
      ? 'Tenant Administration'
      : role === 'MANAGER'
        ? 'Collection Management'
        : role === 'FINANCE_OFFICER'
          ? 'Finance'
            : role === 'AGENT'
              ? 'Collection Workspace'
          : 'CollectPro';

  const handleNavigation = () => {
    onClose?.();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          w-64
          bg-slate-900
          text-white
          min-h-screen
          flex flex-col
          transform
          transition-transform
          duration-300
          ease-in-out
          md:static
          md:translate-x-0
          md:z-auto
          md:shrink-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="p-5 sm:p-6 border-b border-slate-700 shrink-0">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                CollectPro
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {roleDescription}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="md:hidden p-2 -mr-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-3 sm:p-4 space-y-1 overflow-y-auto">
          {links.filter((link) => !link.moduleKey || isSuperAdmin || tenantModules[link.moduleKey]).map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={handleNavigation}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {role==='AGENT'?t(link.label):link.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-700 text-xs text-slate-500 shrink-0">
          Logged in as{' '}
          {role?.replace(/_/g, ' ') || 'Unknown user'}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
