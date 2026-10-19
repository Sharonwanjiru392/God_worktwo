
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  RefreshCw,
  Pencil,
  Eye,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  X,
  Trash2,
  Mail,
  Copy,
} from 'lucide-react';

import {
  getUsers,
  importUsers,
  exportUsers,
  deleteUser,
  resendInvitation,
} from '../../../services/userService';

const TenantAdminUsers = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [resendingUserId, setResendingUserId] = useState(null);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [importReport, setImportReport] = useState(null);

  const [invitationLink, setInvitationLink] = useState('');
  const [invitationEmail, setInvitationEmail] = useState('');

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
        err?.response?.data?.message ||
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

    if (status === 'PENDING') {
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300';
    }

    return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
  };

  const formatDate = (date) => {
    if (!date) return '—';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '—';

    return parsedDate.toLocaleDateString();
  };

  const viewUser = (userId) => {
    navigate(`/users/${userId}`);
  };

  const editUser = (userId) => {
    navigate(`/users/${userId}/edit`);
  };

  const handleDeleteUser = async (user) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${user.email}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccessMessage('');

      await deleteUser(user.user_id);

      setUsers((currentUsers) =>
        currentUsers.filter(
          (currentUser) => currentUser.user_id !== user.user_id
        )
      );

      setSuccessMessage(
        `User ${user.email} was deleted successfully.`
      );
    } catch (err) {
      console.error('Delete user error:', err);

      setError(
        err?.response?.data?.message ||
          'Failed to delete user. Please try again.'
      );
    }
  };

  // Generate a new activation link for a pending user.
  const handleResendInvitation = async (user) => {
    try {
      setError('');
      setSuccessMessage('');
      setInvitationLink('');
      setResendingUserId(user.user_id);

      const response = await resendInvitation(user.user_id);

      const newLink =
        response?.data?.invitation_link ||
        response?.invitation_link;

      if (!newLink) {
        throw new Error(
          'The server did not return an activation link.'
        );
      }

      setInvitationLink(newLink);
      setInvitationEmail(user.email);

      setSuccessMessage(
        `A new activation link was generated for ${user.email}.`
      );
    } catch (err) {
      console.error('Resend invitation error:', err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to generate a new invitation link.'
      );
    } finally {
      setResendingUserId(null);
    }
  };

  // Copy the new activation link.
  const handleCopyInvitationLink = async () => {
    try {
      await navigator.clipboard.writeText(invitationLink);

      setSuccessMessage(
        `Activation link copied for ${invitationEmail}.`
      );
    } catch (err) {
      console.error('Copy invitation link error:', err);

      setError(
        'Could not copy the link automatically. Select the link and copy it manually.'
      );
    }
  };

  const openImportPicker = () => {
    setError('');
    setSuccessMessage('');
    fileInputRef.current?.click();
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again later.
    event.target.value = '';

    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file ending in .csv.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('The CSV file is too large. Maximum size is 5 MB.');
      return;
    }

    try {
      setImporting(true);
      setError('');
      setSuccessMessage('');
      setImportReport(null);

      const response = await importUsers(file);
      setImportReport(response);

      const summary = response?.summary || {};
      const imported = Number(summary.imported || 0);
      const skipped = Number(summary.skipped || 0);
      const failed = Number(summary.failed || 0);

      if (response?.success) {
        setSuccessMessage(
          `Import completed: ${imported} imported, ${skipped} skipped, ${failed} failed.`
        );
      } else {
        setError(
          response?.message || 'The import could not be completed.'
        );
      }

      await loadUsers(true);
    } catch (err) {
      console.error('Import users error:', err);

      const serverResponse = err?.response?.data;

      if (serverResponse?.summary || serverResponse?.results) {
        setImportReport(serverResponse);
      }

      setError(
        serverResponse?.message ||
          'Failed to import users. Check your CSV file and try again.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      setError('');
      setSuccessMessage('');

      const blob = await exportUsers();

      const downloadUrl = window.URL.createObjectURL(
        new Blob([blob], { type: 'text/csv;charset=utf-8;' })
      );

      const link = document.createElement('a');

      link.href = downloadUrl;
      link.download = `collectpro-users-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      setSuccessMessage('Users exported successfully.');
    } catch (err) {
      console.error('Export users error:', err);

      setError(
        err?.response?.data?.message ||
          'Failed to export users. Please try again.'
      );
    } finally {
      setExporting(false);
    }
  };

  const closeImportReport = () => {
    setImportReport(null);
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => loadUsers(true)}
            disabled={loading || refreshing || importing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw
              size={17}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || importing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {exporting ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Download size={17} />
            )}
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>

          <button
            type="button"
            onClick={openImportPicker}
            disabled={importing || exporting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300 dark:hover:bg-blue-900/40"
          >
            {importing ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Upload size={17} />
            )}
            {importing ? 'Importing...' : 'Import CSV'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/users/create')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Add User
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImport}
            className="hidden"
          />
        </div>
      </div>

      {/* CSV import help */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
        <FileSpreadsheet
          size={20}
          className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
        />

        <div className="min-w-0">
          <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
            Bulk user import
          </p>

          <p className="mt-1 text-sm text-blue-800 dark:text-blue-300">
            Upload a CSV file with <strong>email</strong> and{' '}
            <strong>role</strong> columns. Your backend may also require{' '}
            <strong>tenant_id</strong> for Super Admin imports. Files must
            be 5 MB or smaller.
          </p>

          <p className="mt-1 text-xs text-blue-700 dark:text-blue-400">
            Supported roles depend on your backend import rules. Duplicate
            users may be skipped.
          </p>
        </div>
      </div>

      {/* Success message */}
      {successMessage && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20">
          <CheckCircle2
            size={19}
            className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
          />

          <p className="text-sm text-green-800 dark:text-green-300">
            {successMessage}
          </p>

          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="ml-auto text-green-700 hover:opacity-70 dark:text-green-300"
            aria-label="Dismiss success message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-red-800 dark:bg-red-900/20">
          <div className="flex items-start gap-2">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />
            <p className="text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadUsers()}
            className="text-sm font-medium text-red-700 hover:underline dark:text-red-400"
          >
            Try again
          </button>
        </div>
      )}

      {/* New activation link modal */}
      {invitationLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  New Activation Link
                </h2>

                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  Send this link to {invitationEmail} so they can activate
                  their account.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setInvitationLink('')}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700"
                aria-label="Close activation link"
              >
                <X size={18} />
              </button>
            </div>

            <label
              htmlFor="newInvitationLink"
              className="mb-2 mt-5 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Activation URL
            </label>

            <textarea
              id="newInvitationLink"
              value={invitationLink}
              readOnly
              rows={3}
              onFocus={(event) => event.target.select()}
              className="w-full break-all rounded-lg border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            />

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setInvitationLink('')}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleCopyInvitationLink}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Copy size={16} />
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import report */}
      {importReport && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-slate-700">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                CSV Import Results
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                Review the results returned by the server.
              </p>
            </div>

            <button
              type="button"
              onClick={closeImportReport}
              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700"
              aria-label="Close import results"
            >
              <X size={19} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
            {[
              {
                label: 'Imported',
                value: importReport.summary?.imported ?? 0,
                style:
                  'border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-900/20 dark:text-green-200',
              },
              {
                label: 'Skipped',
                value: importReport.summary?.skipped ?? 0,
                style:
                  'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-900 dark:bg-yellow-900/20 dark:text-yellow-200',
              },
              {
                label: 'Failed',
                value: importReport.summary?.failed ?? 0,
                style:
                  'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-900/20 dark:text-red-200',
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-lg border p-4 ${item.style}`}
              >
                <p className="text-sm">{item.label}</p>
                <p className="mt-1 text-2xl font-bold">{item.value}</p>
              </div>
            ))}
          </div>

          {Array.isArray(importReport.results) &&
            importReport.results.length > 0 && (
              <div className="border-t border-gray-200 dark:border-slate-700">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-slate-900/50">
                      <tr>
                        {['Row', 'Email', 'Result', 'Details'].map(
                          (heading) => (
                            <th
                              key={heading}
                              className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400"
                            >
                              {heading}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                      {importReport.results.map((item, index) => {
                        const status = String(
                          item.status || 'UNKNOWN'
                        ).toUpperCase();

                        const succeeded = [
                          'IMPORTED',
                          'SUCCESS',
                        ].includes(status);

                        const skipped = status === 'SKIPPED';

                        return (
                          <tr
                            key={`${item.email || 'row'}-${item.row || index}`}
                          >
                            <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                              {item.row ?? '—'}
                            </td>

                            <td className="break-all px-5 py-4 text-sm text-gray-900 dark:text-white">
                              {item.email || '—'}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                                  succeeded
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                    : skipped
                                      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                }`}
                              >
                                {succeeded ? (
                                  <CheckCircle2 size={13} />
                                ) : skipped ? (
                                  <AlertCircle size={13} />
                                ) : (
                                  <XCircle size={13} />
                                )}
                                {status}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                              <div>
                                {item.message ||
                                  item.reason ||
                                  (succeeded
                                    ? 'User created successfully.'
                                    : 'See the import result for details.')}
                              </div>

                              {item.invitation_link && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    window.open(
                                      item.invitation_link,
                                      '_blank',
                                      'noopener,noreferrer'
                                    )
                                  }
                                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                                >
                                  <ExternalLink size={14} />
                                  Open activation link
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Users',
            value: totalUsers,
            icon: UsersIcon,
            iconStyle: 'bg-blue-100 dark:bg-blue-900/30',
            iconColor: 'text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Active Users',
            value: activeUsers,
            icon: UserCheck,
            iconStyle: 'bg-green-100 dark:bg-green-900/30',
            iconColor: 'text-green-600 dark:text-green-400',
          },
          {
            label: 'Inactive Users',
            value: inactiveUsers,
            icon: UserX,
            iconStyle: 'bg-red-100 dark:bg-red-900/30',
            iconColor: 'text-red-600 dark:text-red-400',
          },
          {
            label: 'Agents',
            value: agentUsers,
            icon: ShieldCheck,
            iconStyle: 'bg-indigo-100 dark:bg-indigo-900/30',
            iconColor: 'text-indigo-600 dark:text-indigo-400',
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                    {loading ? '—' : item.value}
                  </p>
                </div>

                <div className={`rounded-lg p-3 ${item.iconStyle}`}>
                  <Icon size={20} className={item.iconColor} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="p-4 md:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="userSearch"
                className="mb-2 block text-xs font-medium text-gray-500 dark:text-slate-400"
              >
                Search
              </label>

              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />

                <input
                  id="userSearch"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search email or user ID..."
                  className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="roleFilter"
                className="mb-2 block text-xs font-medium text-gray-500 dark:text-slate-400"
              >
                Role
              </label>

              <select
                id="roleFilter"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              >
                <option value="ALL">All Roles</option>
                <option value="TENANT_ADMIN">Tenant Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="AGENT">Agent</option>
                <option value="FINANCE_OFFICER">Finance Officer</option>
                <option value="QA_OFFICER">QA Officer</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="statusFilter"
                className="mb-2 block text-xs font-medium text-gray-500 dark:text-slate-400"
              >
                Status
              </label>

              <select
                id="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PENDING">Pending</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Users table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-slate-700">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Organization Users
          </h2>

          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            {loading
              ? 'Loading users...'
              : `${filteredUsers.length} user${filteredUsers.length === 1 ? '' : 's'} shown`}
          </p>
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
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-slate-700">
              <UsersIcon size={22} className="text-gray-400 dark:text-slate-400" />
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
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Add User
                </button>
              )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-slate-900/50">
                  <tr>
                    {[
                      'User',
                      'Role',
                      'Status',
                      'User ID',
                      'Created',
                      'Actions',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.user_id}
                      className="transition hover:bg-gray-50 dark:hover:bg-slate-700/30"
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => viewUser(user.user_id)}
                          className="break-all text-left text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          {user.email}
                        </button>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleBadge(user.role)}`}
                        >
                          {getRoleLabel(user.role)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusBadge(user.status)}`}
                        >
                          {user.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-300">
                        #{user.user_id}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500 dark:text-slate-400">
                        {formatDate(user.createdAt || user.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <button
                            type="button"
                            onClick={() => viewUser(user.user_id)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                          >
                            <Eye size={15} />
                            View
                          </button>

                          <button
                            type="button"
                            onClick={() => editUser(user.user_id)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                          >
                            <Pencil size={15} />
                            Edit
                          </button>

                          {user.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleResendInvitation(user)}
                              disabled={
                                resendingUserId === user.user_id
                              }
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-400"
                            >
                              {resendingUserId === user.user_id ? (
                                <RefreshCw
                                  size={15}
                                  className="animate-spin"
                                />
                              ) : (
                                <Mail size={15} />
                              )}

                              {resendingUserId === user.user_id
                                ? 'Generating...'
                                : 'Resend Invite'}
                            </button>
                          )}

                          {user.role !== 'SUPER_ADMIN' &&
                            user.role !== 'TENANT_ADMIN' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user)}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:underline dark:text-red-400"
                              >
                                <Trash2 size={15} />
                                Delete
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-gray-200 dark:divide-slate-700 md:hidden">
              {filteredUsers.map((user) => (
                <div key={user.user_id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => viewUser(user.user_id)}
                        className="break-all text-left text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {user.email}
                      </button>

                      <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                        User #{user.user_id}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${getStatusBadge(user.status)}`}
                    >
                      {user.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleBadge(user.role)}`}
                    >
                      {getRoleLabel(user.role)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col gap-3">
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      Created: {formatDate(user.createdAt || user.created_at)}
                    </p>

                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => viewUser(user.user_id)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400"
                      >
                        <Eye size={15} />
                        View
                      </button>

                      <button
                        type="button"
                        onClick={() => editUser(user.user_id)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      {user.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleResendInvitation(user)}
                          disabled={resendingUserId === user.user_id}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-600 disabled:opacity-50 dark:text-amber-400"
                        >
                          {resendingUserId === user.user_id ? (
                            <RefreshCw
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <Mail size={15} />
                          )}

                          {resendingUserId === user.user_id
                            ? 'Generating...'
                            : 'Resend Invite'}
                        </button>
                      )}

                      {user.role !== 'SUPER_ADMIN' &&
                        user.role !== 'TENANT_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400"
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        )}
                    </div>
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
