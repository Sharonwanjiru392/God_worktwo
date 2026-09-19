import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTenants } from '../services/tenantService';

const SuperAdminDashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const [recentTenants, setRecentTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getTenants();
        const tenants = response.data || [];

        const active = tenants.filter(
          (t) => t.status === 'ACTIVE'
        ).length;

        const inactive = tenants.filter(
          (t) => t.status !== 'ACTIVE'
        ).length;

        setStats({
          total: tenants.length,
          active,
          inactive,
        });

        // Show latest 5 tenants
        setRecentTenants(tenants.slice(0, 5));
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="w-full">

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Super Admin Dashboard
        </h1>

        <p className="text-gray-500 dark:text-slate-400 mt-1">
          Platform-wide overview
        </p>
      </div>


      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

        {/* Total Tenants */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm transition-colors">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Total Tenants
          </p>

          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {loading ? '—' : stats.total}
          </p>
        </div>


        {/* Active Tenants */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm transition-colors">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Active Tenants
          </p>

          <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">
            {loading ? '—' : stats.active}
          </p>
        </div>


        {/* Inactive Tenants */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm transition-colors">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Inactive / Other
          </p>

          <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-1">
            {loading ? '—' : stats.inactive}
          </p>
        </div>

      </div>


      {/* Recent Tenants */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden transition-colors">

        {/* Section Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex items-center justify-between">

          <h2 className="font-semibold text-gray-800 dark:text-white">
            Recent Tenants
          </h2>

          <Link
            to="/tenants"
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline"
          >
            View all →
          </Link>

        </div>


        {/* Loading */}
        {loading ? (
          <div className="p-8 text-center text-gray-500 dark:text-slate-400">
            Loading...
          </div>

        ) : recentTenants.length === 0 ? (

          /* Empty State */
          <div className="p-8 text-center text-gray-500 dark:text-slate-400">
            No tenants yet
          </div>

        ) : (

          /* Table */
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px]">

              <thead className="bg-gray-50 dark:bg-slate-900/60">
                <tr>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Tenant
                  </th>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Status
                  </th>

                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Created
                  </th>

                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
                    Action
                  </th>

                </tr>
              </thead>


              <tbody className="divide-y divide-gray-100 dark:divide-slate-700">

                {recentTenants.map((tenant) => (
                  <tr
                    key={tenant.tenant_id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-700/40 transition-colors"
                  >

                    {/* Tenant */}
                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                      {tenant.tenant_name}
                    </td>


                    {/* Status */}
                    <td className="px-6 py-4">

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          tenant.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {tenant.status}
                      </span>

                    </td>


                    {/* Created */}
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-400">
                      {new Date(
                        tenant.createdAt
                      ).toLocaleDateString()}
                    </td>


                    {/* Action */}
                    <td className="px-6 py-4 text-right">

                      <Link
                        to={`/tenants/${tenant.tenant_id}`}
                        className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium"
                      >
                        View
                      </Link>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>
          </div>
        )}

      </div>

    </div>
  );
};

export default SuperAdminDashboard;

