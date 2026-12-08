import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTenants, activateTenant, deactivateTenant, deleteTenant } from '../../services/tenantService';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/api\/?$/, '');

const TenantsList = () => {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // tenant_id being processed

  const fetchTenants = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getTenants(search ? { search } : {});
      setTenants(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tenants');
      setTenants([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTenants();
  };

  const handleActivate = async (id) => {
    if (!window.confirm('Are you sure you want to activate this tenant?')) return;

    try {
      setActionLoading(id);
      await activateTenant(id);
      await fetchTenants(); // refresh list
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to activate tenant');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate this tenant?')) return;

    try {
      setActionLoading(id);
      await deactivateTenant(id);
      await fetchTenants();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to deactivate tenant');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (tenant) => {
    if (tenant.status !== 'INACTIVE') {
      alert('Deactivate this tenant before deleting it.');
      return;
    }
    const typedName = window.prompt(`Permanently delete ${tenant.tenant_name} and all of its data? Type the tenant name to continue.`);
    if (typedName !== tenant.tenant_name) return;
    if (!window.confirm('This permanently deletes the tenant database and tenant records. This cannot be undone. Continue?')) return;
    try {
      setActionLoading(tenant.tenant_id);
      await deleteTenant(tenant.tenant_id, typedName);
      await fetchTenants();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete tenant');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      ACTIVE: 'bg-green-100 text-green-700',
      INACTIVE: 'bg-gray-100 text-gray-700',
      TRIAL: 'bg-blue-100 text-blue-700',
      LOCKED: 'bg-red-100 text-red-700',
    };

    return (
      <span
        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
          styles[status] || 'bg-gray-100 text-gray-700'
        }`}
      >
        {status || 'Unknown'}
      </span>
    );
  };

  const formatCurrency = (value) => {
    if (!value) return '—';
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(Number(value));
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Tenants</h1>
          <p className="text-gray-500 mt-1">Manage all companies on the platform</p>
        </div>

        <Link
          to="/tenants/create"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition"
        >
          + Create Tenant
        </Link>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Search by tenant name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition"
          >
            Search
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading tenants...</div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No tenants found.</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Tenant
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Tenant Admin
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Monthly Target
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tenants.map((tenant) => (
                <tr key={tenant.tenant_id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {tenant.logo_url ? <img src={`${API_ORIGIN}${tenant.logo_url}`} alt="" className="h-10 w-10 rounded-lg border border-gray-200 object-cover"/> : <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">{tenant.tenant_name?.slice(0, 1)?.toUpperCase() || 'T'}</span>}
                      <div><div className="font-medium text-gray-900">{tenant.tenant_name}</div>
                    <div className="text-sm text-gray-500">ID: {tenant.tenant_id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {tenant.admin_email || tenant.users?.[0]?.email || '—'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {formatCurrency(tenant.monthly_collection_target)}
                  </td>
                  <td className="px-6 py-4">{getStatusBadge(tenant.status)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {tenant.createdAt
                      ? new Date(tenant.createdAt).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-right space-x-3">
                    <Link
                      to={`/tenants/${tenant.tenant_id}`}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      View
                    </Link>

                    {tenant.status === 'ACTIVE' ? (
                      <button
                        onClick={() => handleDeactivate(tenant.tenant_id)}
                        disabled={actionLoading === tenant.tenant_id}
                        className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                      >
                        {actionLoading === tenant.tenant_id ? '...' : 'Deactivate'}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleActivate(tenant.tenant_id)}
                        disabled={actionLoading === tenant.tenant_id}
                        className="text-green-600 hover:text-green-700 text-sm font-medium disabled:opacity-50"
                      >
                        {actionLoading === tenant.tenant_id ? '...' : 'Activate'}
                      </button>
                    )}
                    {tenant.status === 'INACTIVE' && <button onClick={() => handleDelete(tenant)} disabled={actionLoading === tenant.tenant_id} className="ml-3 text-red-800 hover:text-red-950 text-sm font-semibold disabled:opacity-50">Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default TenantsList;
