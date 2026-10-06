import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { getUsers } from '../../services/userService';

const TenantAdminUsers = () => {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadUsers = async (showRefresh = false) => {
    try {
      setError('');

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getUsers();

      setUsers(response?.data || []);
    } catch (err) {
      console.error('Load tenant users error:', err);

      setError(
        err.response?.data?.message ||
          'Failed to load users. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.email?.toLowerCase().includes(query) ||
        String(user.user_id).includes(query);

      const matchesRole =
        roleFilter === 'ALL' || user.role === roleFilter;

      const matchesStatus =
        statusFilter === 'ALL' || user.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalUsers = users.length;

  const activeUsers = users.filter(
    (user) => user.status === 'ACTIVE'
  ).length;

  const inactiveUsers = users.filter(
    (user) => user.status === 'INACTIVE'
  ).length;

  const agentUsers = users.filter(
    (user) => user.role === 'AGENT'
  ).length;

  const getRoleLabel = (role) => {
    switch (role) {
      case 'TENANT_ADMIN':
        return 'Tenant Admin';
      case 'MANAGER':
        return 'Manager';
      case 'AGENT':
        return 'Agent';
      case 'FINANCE_OFFICER':
        return 'Finance Officer';
      case 'QA_OFFICER':
        return 'QA Officer';
      case 'SUPER_ADMIN':
        return 'Super Admin';
      default:
        return role || 'Unknown';
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'TENANT_ADMIN':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';

      case 'MANAGER':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';

      case 'AGENT':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300';

      case 'FINANCE_OFFICER':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';

      case 'QA_OFFICER':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300';

      default:
        return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'ACTIVE') {
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
    }

    return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Users
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage users and account access for your organization.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => loadUsers(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-slate-700 transition disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin' : ''}
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={() => navigate('/users/create')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
          >
            <Plus size={18} />
            Add User
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() => loadUsers()}
            className="text-sm font-medium text-red-700 dark:text-red-400 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Total Users
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '—' : totalUsers}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <UsersIcon
                size={20}
                className="text-blue-600 dark:text-blue-400"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Active Users
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '—' : activeUsers}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30">
              <UserCheck
                size={20}
                className="text-green-600 dark:text-green-400"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Inactive Users
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '—' : inactiveUsers}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-red-100 dark:bg-red-900/30">
              <UserX
                size={20}
                className="text-red-600 dark:text-red-400"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Agents
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? '—' : agentUsers}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
              <ShieldCheck
                size={20}
                className="text-indigo-600 dark:text-indigo-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm">
        <div className="p-4 md:p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-2">
                Search
              </label>

              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search email or user ID..."
                  className="w-full h-11 pl-10 pr-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            {/* Role */}
            <div>
              <label
                htmlFor="roleFilter"
                className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-2"
              >
                Role
              </label>

              <select
                id="roleFilter"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="ALL">All Roles</option>
                <option value="TENANT_ADMIN">Tenant Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="AGENT">Agent</option>
                <option value="FINANCE_OFFICER">
                  Finance Officer
                </option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label
                htmlFor="statusFilter"
                className="block text-xs font-medium text-gray-500 dark:text-slate-400 mb-2"
              >
                Status
              </label>

              <select
                id="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-11 px-3 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-700">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Organization Users
              </h2>

              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                {loading
                  ? 'Loading users...'
                  : `${filteredUsers.length} user${
                      filteredUsers.length === 1 ? '' : 's'
                    } shown`}
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center">
            <div className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
              <RefreshCw size={17} className="animate-spin" />
              Loading users...
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-700 flex items-center justify-center">
              <UsersIcon
                size={22}
                className="text-gray-400 dark:text-slate-400"
              />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-gray-900 dark:text-white">
              No users found
            </h3>

            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {search || roleFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try changing your search or filters.'
                : 'Create your first organization user to get started.'}
            </p>

            {!search &&
              roleFilter === 'ALL' &&
              statusFilter === 'ALL' && (
                <button
                  type="button"
                  onClick={() => navigate('/users/create')}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
                >
                  <Plus size={17} />
                  Add User
                </button>
              )}
          </div>
        ) : (
          <>
           {/* Desktop table */}
<div className="hidden md:block overflow-x-auto">
  <table className="w-full">
    <thead className="bg-gray-50 dark:bg-slate-900/50">
      <tr>
        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          User
        </th>

        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Role
        </th>

        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Status
        </th>

        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          User ID
        </th>

        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Created
        </th>

        <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Actions
        </th>
      </tr>
    </thead>

    <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
      {filteredUsers.map((user) => (
        <tr
          key={user.user_id}
          className="hover:bg-gray-50 dark:hover:bg-slate-700/30 transition"
        >
          {/* User */}
          <td className="px-5 py-4">
            <div className="font-medium text-sm text-gray-900 dark:text-white">
              {user.email}
            </div>
          </td>

          {/* Role */}
          <td className="px-5 py-4">
            <span
              className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getRoleBadge(
                user.role
              )}`}
            >
              {getRoleLabel(user.role)}
            </span>
          </td>

          {/* Status */}
          <td className="px-5 py-4">
            <span
              className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                user.status
              )}`}
            >
              {user.status}
            </span>
          </td>

          {/* User ID */}
          <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
            #{user.user_id}
          </td>

          {/* Created */}
          <td className="px-5 py-4 text-sm text-gray-500 dark:text-slate-400">
            {user.createdAt
              ? new Date(user.createdAt).toLocaleDateString()
              : '—'}
          </td>

          {/* Actions */}
          <td className="px-5 py-4">
            <button
              type="button"
              onClick={() =>
                navigate(`/users/${user.user_id}/edit`)
              }
              className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Edit
            </button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-gray-200 dark:divide-slate-700">
              {filteredUsers.map((user) => (
                <div
                  key={user.user_id}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white break-all">
                        {user.email}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                        User #{user.user_id}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                        user.status
                      )}`}
                    >
                      {user.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getRoleBadge(
                        user.role
                      )}`}
                    >
                      {getRoleLabel(user.role)}
                    </span>
                  </div>

                  <div className="mt-4 text-xs text-gray-500 dark:text-slate-400">
                    Created:{' '}
                    {user.createdAt
                      ? new Date(
                          user.createdAt
                        ).toLocaleDateString()
                      : '—'}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TenantAdminUsers;